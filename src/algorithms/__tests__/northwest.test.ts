import { computeNorthwest } from '../northwest';
import { TransportationProblem } from '../../types';

describe('Algoritmo de Esquina Noroeste', () => {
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

    const solution = computeNorthwest(problem);

    expect(solution.method).toBe('northwest');
    expect(solution.totalCost).toBeGreaterThan(0);
    expect(solution.assignments).toHaveLength(2);
    expect(solution.assignments[0]).toHaveLength(2);
    expect(solution.steps.length).toBeGreaterThan(0);
    expect(solution.basicVariables).toBeGreaterThanOrEqual(3); // m + n - 1 = 3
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

    const solution = computeNorthwest(problem);

    expect(solution.method).toBe('northwest');
    expect(solution.totalCost).toBeGreaterThan(0);
    expect(solution.assignments).toHaveLength(3);
    expect(solution.assignments[0]).toHaveLength(4);
    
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
      demand: [10, 15, 12], // Total demanda: 37, Oferta: 35
      balanced: false,
    };

    const solution = computeNorthwest(problem);

    expect(solution.totalCost).toBeGreaterThanOrEqual(0);
    // Debe agregar una fila artificial
    expect(solution.assignments.length).toBe(3); // 2 originales + 1 artificial
  });

  test('produce solución con variables básicas correctas', () => {
    const problem: TransportationProblem = {
      costs: [
        [3, 1],
        [2, 4],
      ],
      supply: [10, 10],
      demand: [8, 12],
      balanced: true,
    };

    const solution = computeNorthwest(problem);
    const m = problem.costs.length;
    const n = problem.costs[0].length;

    expect(solution.basicVariables).toBeGreaterThanOrEqual(m + n - 1);
  });
});

