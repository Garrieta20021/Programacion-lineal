import { balanceProblem, isBalanced } from '../balance';
import { TransportationProblem } from '../../types';

describe('Utilidades de Balanceo', () => {
  test('identifica un problema balanceado', () => {
    const problem: TransportationProblem = {
      costs: [[3, 1], [2, 4]],
      supply: [10, 10],
      demand: [8, 12],
      balanced: false,
    };

    expect(isBalanced(problem)).toBe(true);
  });

  test('identifica un problema desbalanceado', () => {
    const problem: TransportationProblem = {
      costs: [[5, 8, 6], [7, 4, 9]],
      supply: [20, 15],
      demand: [10, 15, 12],
      balanced: false,
    };

    expect(isBalanced(problem)).toBe(false);
  });

  test('balancea agregando columna artificial cuando oferta > demanda', () => {
    const problem: TransportationProblem = {
      costs: [[5, 8], [7, 4]],
      supply: [20, 15],
      demand: [10, 15], // Total: 25, Oferta: 35
      balanced: false,
    };

    const balanced = balanceProblem(problem);

    expect(balanced.artificialCol).toBeDefined();
    expect(balanced.demand.length).toBe(3); // 2 originales + 1 artificial
    expect(balanced.costs[0].length).toBe(3);
    expect(balanced.costs[0][2]).toBe(0); // Costo artificial es 0
  });

  test('balancea agregando fila artificial cuando demanda > oferta', () => {
    const problem: TransportationProblem = {
      costs: [[5, 8], [7, 4]],
      supply: [20, 15],
      demand: [10, 15, 12], // Total: 37, Oferta: 35
      balanced: false,
    };

    const balanced = balanceProblem(problem);

    expect(balanced.artificialRow).toBeDefined();
    expect(balanced.supply.length).toBe(3); // 2 originales + 1 artificial
    expect(balanced.costs.length).toBe(3);
    expect(balanced.costs[2]).toEqual([0, 0, 0]); // Costos artificiales son 0
  });

  test('no modifica un problema ya balanceado', () => {
    const problem: TransportationProblem = {
      costs: [[3, 1], [2, 4]],
      supply: [10, 10],
      demand: [8, 12],
      balanced: false,
    };

    const balanced = balanceProblem(problem);

    expect(balanced.balanced).toBe(true);
    expect(balanced.artificialRow).toBeUndefined();
    expect(balanced.artificialCol).toBeUndefined();
  });
});

