/**
 * Gestor de Web Workers para cálculos pesados
 */

import { GeneralLPProblem, SimplexSolution } from '../types/simplex';
import { TransportationProblem, Solution } from '../types';

// Tipos de workers
type WorkerType = 'simplex' | 'transport';

// Cache de workers
const workers = new Map<WorkerType, Worker>();

/**
 * Obtiene o crea un worker del tipo especificado
 */
function getWorker(type: WorkerType): Worker {
  if (!workers.has(type)) {
    let worker: Worker;
    
    if (type === 'simplex') {
      // Crear worker de Simplex
      worker = new Worker(
        new URL('../workers/simplexWorker.ts', import.meta.url),
        { type: 'module' }
      );
    } else {
      // Crear worker de transporte
      worker = new Worker(
        new URL('../workers/transportWorker.ts', import.meta.url),
        { type: 'module' }
      );
    }
    
    workers.set(type, worker);
  }
  
  return workers.get(type)!;
}

/**
 * Termina todos los workers
 */
export function terminateAllWorkers(): void {
  workers.forEach(worker => worker.terminate());
  workers.clear();
}

/**
 * Resuelve un problema de Simplex usando Web Worker
 */
export function solveSimplexWithWorker(
  problem: GeneralLPProblem,
  useTwoPhase: boolean = false
): Promise<SimplexSolution> {
  return new Promise((resolve, reject) => {
    const worker = getWorker('simplex');
    
    const timeout = setTimeout(() => {
      worker.removeEventListener('message', handler);
      reject(new Error('Timeout: El cálculo de Simplex tardó demasiado'));
    }, 60000); // 60 segundos timeout
    
    const handler = (e: MessageEvent) => {
      const { type, payload } = e.data;
      
      if (type === 'SIMPLEX_SOLVED') {
        clearTimeout(timeout);
        worker.removeEventListener('message', handler);
        resolve(payload.solution);
      } else if (type === 'ERROR') {
        clearTimeout(timeout);
        worker.removeEventListener('message', handler);
        reject(new Error(payload.error));
      }
    };
    
    worker.addEventListener('message', handler);
    worker.postMessage({
      type: 'SOLVE_SIMPLEX',
      payload: { problem, useTwoPhase },
    });
  });
}

/**
 * Resuelve un problema de transporte usando Web Worker
 */
export function solveTransportWithWorker(
  problem: TransportationProblem,
  method: 'northwest' | 'least-cost' | 'vogel'
): Promise<Solution> {
  return new Promise((resolve, reject) => {
    const worker = getWorker('transport');
    
    const timeout = setTimeout(() => {
      worker.removeEventListener('message', handler);
      reject(new Error('Timeout: El cálculo tardó demasiado'));
    }, 30000); // 30 segundos timeout
    
    const handler = (e: MessageEvent) => {
      const { type, payload } = e.data;
      
      const responseTypes = {
        'northwest': 'NORTHWEST_SOLVED',
        'least-cost': 'LEAST_COST_SOLVED',
        'vogel': 'VOGEL_SOLVED',
      };
      
      if (type === responseTypes[method]) {
        clearTimeout(timeout);
        worker.removeEventListener('message', handler);
        resolve(payload.solution);
      } else if (type === 'ERROR') {
        clearTimeout(timeout);
        worker.removeEventListener('message', handler);
        reject(new Error(payload.error));
      }
    };
    
    worker.addEventListener('message', handler);
    
    const messageType = {
      'northwest': 'SOLVE_NORTHWEST',
      'least-cost': 'SOLVE_LEAST_COST',
      'vogel': 'SOLVE_VOGEL',
    }[method];
    
    worker.postMessage({
      type: messageType,
      payload: { problem },
    });
  });
}

/**
 * Optimiza una solución usando MODI con Web Worker
 */
export function optimizeMODIWithWorker(
  problem: TransportationProblem,
  initialSolution: Solution
): Promise<Solution> {
  return new Promise((resolve, reject) => {
    const worker = getWorker('transport');
    
    const timeout = setTimeout(() => {
      worker.removeEventListener('message', handler);
      reject(new Error('Timeout: La optimización MODI tardó demasiado'));
    }, 60000);
    
    const handler = (e: MessageEvent) => {
      const { type, payload } = e.data;
      
      if (type === 'MODI_OPTIMIZED') {
        clearTimeout(timeout);
        worker.removeEventListener('message', handler);
        resolve(payload.solution);
      } else if (type === 'ERROR') {
        clearTimeout(timeout);
        worker.removeEventListener('message', handler);
        reject(new Error(payload.error));
      }
    };
    
    worker.addEventListener('message', handler);
    worker.postMessage({
      type: 'OPTIMIZE_MODI',
      payload: { problem, initialSolution },
    });
  });
}

/**
 * Verifica si los workers están disponibles
 */
export async function checkWorkersAvailable(): Promise<boolean> {
  try {
    // Verificar si los workers pueden crearse
    const testWorker = new Worker(
      new URL('../workers/simplexWorker.ts', import.meta.url),
      { type: 'module' }
    );
    
    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        testWorker.terminate();
        resolve(false);
      }, 2000);
      
      testWorker.addEventListener('message', (e) => {
        if (e.data.type === 'WORKER_READY' || e.data.type === 'PONG') {
          clearTimeout(timeout);
          testWorker.terminate();
          resolve(true);
        }
      });
      
      testWorker.postMessage({ type: 'PING' });
    });
  } catch (error) {
    return false;
  }
}

