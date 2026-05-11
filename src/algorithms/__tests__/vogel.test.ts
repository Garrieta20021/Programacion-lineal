import { computeVogel } from '../vogel';
import { TransportationProblem } from '../../types';

describe('Algoritmo de Vogel', () => {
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

    const solution = computeVogel(problem);

    expect(solution.method).toBe('vogel');
    expect(solution.totalCost).toBeGreaterThan(0);
    expect(solution.assignments).toHaveLength(2);
    expect(solution.assignments[0]).toHaveLength(2);
    expect(solution.steps.length).toBeGreaterThan(0);
    
    // Verificar que los pasos incluyen información de penalización
    solution.steps.forEach(step => {
      expect(step.penalty).toBeDefined();
      expect(step.rowPenalties).toBeDefined();
      expect(step.colPenalties).toBeDefined();
    });
  });

  test('resuelve el ejemplo 3x4 del PDF con costo esperado', () => {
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

    const solution = computeVogel(problem);

    expect(solution.method).toBe('vogel');
    expect(solution.totalCost).toBe(475); // Costo esperado según el PDF
    
    // Verificar que todas las asignaciones suman correctamente
    const totalAssigned = solution.assignments
      .flat()
      .reduce((sum, val) => sum + val, 0);
    const totalSupply = problem.supply.reduce((sum, val) => sum + val, 0);
    expect(totalAssigned).toBe(totalSupply);
  });

  test('calcula penalizaciones correctamente', () => {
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

    const solution = computeVogel(problem);

    // Verificar que el primer paso tiene penalizaciones válidas
    const firstStep = solution.steps[0];
    expect(firstStep.penalty).toBeGreaterThanOrEqual(0);
    expect(firstStep.rowPenalties).toHaveLength(3);
    expect(firstStep.colPenalties).toHaveLength(4);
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

    const solution = computeVogel(problem);
    expect(solution.totalCost).toBeGreaterThanOrEqual(0);
  });
});

