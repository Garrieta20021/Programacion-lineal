import { computeLeastCost } from '../leastCost';
import { TransportationProblem } from '../../types';

describe('Algoritmo de Costo Mínimo', () => {
  test('resuelve un problema simple 2x2 balanceado', () => {
    const problem: TransportationProblem = {
      costs: [
        [3, 1],
        [2, 4],
      ],
      supply: [10, 10],
      demand: [8, 12],
      balanced: true,
    };

    const solution = computeLeastCost(problem);

    expect(solution.method).toBe('least-cost');
    expect(solution.totalCost).toBeGreaterThan(0);
    expect(solution.assignments).toHaveLength(2);
    expect(solution.assignments[0]).toHaveLength(2);
    expect(solution.steps.length).toBeGreaterThan(0);
  });

  test('selecciona siempre la celda con costo mínimo', () => {
    const problem: TransportationProblem = {
      costs: [
        [10, 2, 20, 11],
        [12, 7, 9, 20],
        [4, 14, 16, 18],
      ],
      supply: [15, 25, 10],
      demand: [5, 15, 15, 15],
      balanced: true,
    };

    const solution = computeLeastCost(problem);

    // Verificar que el primer paso selecciona la celda con costo mínimo (2 en posición [0,1])
    const firstStep = solution.steps[0];
    expect(firstStep.selectedCell.cost).toBe(2);
    expect(firstStep.selectedCell.row).toBe(0);
    expect(firstStep.selectedCell.col).toBe(1);
  });

  test('resuelve el ejemplo 3x4 del PDF', () => {
    const problem: TransportationProblem = {
      costs: [
        [10, 2, 20, 11],
        [12, 7, 9, 20],
        [4, 14, 16, 18],
      ],
      supply: [15, 25, 10],
      demand: [5, 15, 15, 15],
      balanced: true,
    };

    const solution = computeLeastCost(problem);

    expect(solution.method).toBe('least-cost');
    expect(solution.totalCost).toBeGreaterThan(0);
    
    // Verificar que todas las asignaciones suman correctamente
    const totalAssigned = solution.assignments
      .flat()
      .reduce((sum, val) => sum + val, 0);
    const totalSupply = problem.supply.reduce((sum, val) => sum + val, 0);
    expect(totalAssigned).toBe(totalSupply);
  });

  test('balancea automáticamente un problema desbalanceado', () => {
    const problem: TransportationProblem = {
      costs: [
        [5, 8, 6],
        [7, 4, 9],
      ],
      supply: [20, 15],
      demand: [10, 15, 12],
      balanced: false,
    };

    const solution = computeLeastCost(problem);
    expect(solution.totalCost).toBeGreaterThanOrEqual(0);
  });
});

