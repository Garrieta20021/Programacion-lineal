/**
 * Algoritmo de Aproximación de Vogel para obtener solución inicial
 */

import { TransportationProblem, Step, Solution, Cell } from '../types';
import { balanceProblem } from '../utils/balance';

/**
 * Calcula las penalizaciones por fila (diferencia entre 1er y 2do costo mínimo)
 */
function calculateRowPenalties(
  costs: number[][],
  remainingSupply: number[],
  remainingDemand: number[]
): number[] {
  const penalties: number[] = [];

  for (let i = 0; i < costs.length; i++) {
    if (remainingSupply[i] === 0) {
      penalties.push(-1); // Fila agotada
      continue;
    }

    const rowCosts: number[] = [];
    for (let j = 0; j < costs[i].length; j++) {
      if (remainingDemand[j] > 0) {
        rowCosts.push(costs[i][j]);
      }
    }

    if (rowCosts.length === 0) {
      penalties.push(-1);
    } else if (rowCosts.length === 1) {
      penalties.push(rowCosts[0]);
    } else {
      rowCosts.sort((a, b) => a - b);
      penalties.push(rowCosts[1] - rowCosts[0]);
    }
  }

  return penalties;
}

/**
 * Calcula las penalizaciones por columna
 */
function calculateColPenalties(
  costs: number[][],
  remainingSupply: number[],
  remainingDemand: number[]
): number[] {
  const penalties: number[] = [];

  for (let j = 0; j < costs[0].length; j++) {
    if (remainingDemand[j] === 0) {
      penalties.push(-1); // Columna agotada
      continue;
    }

    const colCosts: number[] = [];
    for (let i = 0; i < costs.length; i++) {
      if (remainingSupply[i] > 0) {
        colCosts.push(costs[i][j]);
      }
    }

    if (colCosts.length === 0) {
      penalties.push(-1);
    } else if (colCosts.length === 1) {
      penalties.push(colCosts[0]);
    } else {
      colCosts.sort((a, b) => a - b);
      penalties.push(colCosts[1] - colCosts[0]);
    }
  }

  return penalties;
}

/**
 * Encuentra la celda con costo mínimo en una fila específica
 */
function findMinCostInRow(
  costs: number[][],
  row: number,
  remainingDemand: number[]
): Cell | null {
  let minCell: Cell | null = null;
  let minCost = Infinity;

  for (let j = 0; j < costs[row].length; j++) {
    if (remainingDemand[j] === 0) continue;
    if (costs[row][j] < minCost) {
      minCost = costs[row][j];
      minCell = { row, col: j, cost: costs[row][j] };
    }
  }

  return minCell;
}

/**
 * Encuentra la celda con costo mínimo en una columna específica
 */
function findMinCostInCol(
  costs: number[][],
  col: number,
  remainingSupply: number[]
): Cell | null {
  let minCell: Cell | null = null;
  let minCost = Infinity;

  for (let i = 0; i < costs.length; i++) {
    if (remainingSupply[i] === 0) continue;
    if (costs[i][col] < minCost) {
      minCost = costs[i][col];
      minCell = { row: i, col, cost: costs[i][col] };
    }
  }

  return minCell;
}

/**
 * Calcula la solución inicial usando el método de Vogel
 * @param problem - Problema de transporte (puede estar desbalanceado)
 * @returns Solución con asignaciones y pasos
 */
export function computeVogel(problem: TransportationProblem): Solution {
  const balanced = balanceProblem(problem);
  const m = balanced.costs.length;
  const n = balanced.costs[0].length;

  const assignments: number[][] = balanced.costs.map(() => new Array(n).fill(0));
  const steps: Step[] = [];
  let remainingSupply = [...balanced.supply];
  let remainingDemand = [...balanced.demand];
  let stepNumber = 0;

  while (true) {
    // Calcular penalizaciones
    const rowPenalties = calculateRowPenalties(balanced.costs, remainingSupply, remainingDemand);
    const colPenalties = calculateColPenalties(balanced.costs, remainingSupply, remainingDemand);

    // Encontrar la máxima penalización
    const maxRowPenalty = Math.max(...rowPenalties.filter(p => p >= 0));
    const maxColPenalty = Math.max(...colPenalties.filter(p => p >= 0));
    const maxPenalty = Math.max(maxRowPenalty, maxColPenalty);

    if (maxPenalty < 0) break; // No hay más celdas disponibles

    let selectedCell: Cell | null = null;

    // Seleccionar fila o columna con máxima penalización
    if (maxRowPenalty >= maxColPenalty) {
      const rowIndex = rowPenalties.indexOf(maxRowPenalty);
      selectedCell = findMinCostInRow(balanced.costs, rowIndex, remainingDemand);
    } else {
      const colIndex = colPenalties.indexOf(maxColPenalty);
      selectedCell = findMinCostInCol(balanced.costs, colIndex, remainingSupply);
    }

    if (!selectedCell) break;

    stepNumber++;
    const { row, col } = selectedCell;
    const assignment = Math.min(remainingSupply[row], remainingDemand[col]);
    
    assignments[row][col] = assignment;
    remainingSupply[row] -= assignment;
    remainingDemand[col] -= assignment;

    const step: Step = {
      stepNumber,
      description: `Asignación usando penalización de Vogel`,
      selectedCell: {
        ...selectedCell,
        assignment,
      },
      assignment,
      remainingSupply: [...remainingSupply],
      remainingDemand: [...remainingDemand],
      penalty: maxPenalty,
      rowPenalties: [...rowPenalties],
      colPenalties: [...colPenalties],
      explanation: `Penalización máxima: ${maxPenalty}. ` +
                   `Se selecciona la celda con costo mínimo (${selectedCell.cost}) en la fila/columna con mayor penalización. ` +
                   `Se asigna ${assignment} unidades desde el origen ${row + 1} al destino ${col + 1}.`,
    };

    steps.push(step);
  }

  // Calcular costo total
  let totalCost = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      totalCost += assignments[i][j] * balanced.costs[i][j];
    }
  }

  // Contar variables básicas
  const basicVariables = assignments.flat().filter(val => val > 0).length;
  const isDegenerate = basicVariables < m + n - 1;

  return {
    method: 'vogel',
    assignments,
    totalCost,
    steps,
    basicVariables,
    isDegenerate,
  };
}

