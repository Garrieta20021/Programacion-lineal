/**
 * Web Worker para cálculos pesados de Simplex
 * 
 * Este worker ejecuta cálculos de Simplex en un hilo separado
 * para no bloquear la interfaz de usuario.
 */

import { GeneralLPProblem, SimplexSolution } from '../types/simplex';
import { solveSimplex } from '../utils/simplexComplete';

// Manejar mensajes del hilo principal
self.onmessage = (e: MessageEvent) => {
  const { type, payload } = e.data;

  try {
    switch (type) {
      case 'SOLVE_SIMPLEX':
        const problem: GeneralLPProblem = payload.problem;
        const useTwoPhase: boolean = payload.useTwoPhase || false;
        
        // Ejecutar cálculo
        const solution = solveSimplex(problem, useTwoPhase);
        
        // Enviar resultado de vuelta
        self.postMessage({
          type: 'SIMPLEX_SOLVED',
          payload: { solution },
        });
        break;

      case 'PING':
        // Responder para verificar que el worker está activo
        self.postMessage({ type: 'PONG' });
        break;

      default:
        self.postMessage({
          type: 'ERROR',
          payload: { error: `Tipo de mensaje desconocido: ${type}` },
        });
    }
  } catch (error) {
    // Enviar error de vuelta
    self.postMessage({
      type: 'ERROR',
      payload: {
        error: error instanceof Error ? error.message : 'Error desconocido',
        stack: error instanceof Error ? error.stack : undefined,
      },
    });
  }
};

// Notificar que el worker está listo
self.postMessage({ type: 'WORKER_READY' });

