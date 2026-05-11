/**
 * Web Worker para cálculos pesados de problemas de transporte
 */

import { TransportationProblem, Solution } from '../types';
import { computeNorthwest } from '../algorithms/northwest';
import { computeLeastCost } from '../algorithms/leastCost';
import { computeVogel } from '../algorithms/vogel';
import { optimizeWithMODI } from '../algorithms/modi';

self.onmessage = (e: MessageEvent) => {
  const { type, payload } = e.data;

  try {
    switch (type) {
      case 'SOLVE_NORTHWEST':
        const problem1: TransportationProblem = payload.problem;
        const solution1 = computeNorthwest(problem1);
        self.postMessage({
          type: 'NORTHWEST_SOLVED',
          payload: { solution: solution1 },
        });
        break;

      case 'SOLVE_LEAST_COST':
        const problem2: TransportationProblem = payload.problem;
        const solution2 = computeLeastCost(problem2);
        self.postMessage({
          type: 'LEAST_COST_SOLVED',
          payload: { solution: solution2 },
        });
        break;

      case 'SOLVE_VOGEL':
        const problem3: TransportationProblem = payload.problem;
        const solution3 = computeVogel(problem3);
        self.postMessage({
          type: 'VOGEL_SOLVED',
          payload: { solution: solution3 },
        });
        break;

      case 'OPTIMIZE_MODI':
        const problem4: TransportationProblem = payload.problem;
        const initialSolution: Solution = payload.initialSolution;
        const optimized = optimizeWithMODI(problem4, initialSolution);
        self.postMessage({
          type: 'MODI_OPTIMIZED',
          payload: { solution: optimized },
        });
        break;

      case 'PING':
        self.postMessage({ type: 'PONG' });
        break;

      default:
        self.postMessage({
          type: 'ERROR',
          payload: { error: `Tipo de mensaje desconocido: ${type}` },
        });
    }
  } catch (error) {
    self.postMessage({
      type: 'ERROR',
      payload: {
        error: error instanceof Error ? error.message : 'Error desconocido',
        stack: error instanceof Error ? error.stack : undefined,
      },
    });
  }
};

self.postMessage({ type: 'WORKER_READY' });

