/**
 * Algoritmo de Costo Mínimo para obtener solución inicial
 */

import { TransportationProblem, Step, Solution, Cell } from '../types';
import { balanceProblem } from '../utils/balance';

/**
 * Encuentra la celda con el costo mínimo entre las celdas disponibles
 */
function findMinimumCostCell(
  costs: number[][],
  remainingSupply: number[],
  remainingDemand: number[]
): Cell | null {
  let minCell: Cell | null = null;
  let minCost = Infinity;

  for (let i = 0; i < costs.length; i++) {
    if (remainingSupply[i] === 0) continue;
    
    for (let j = 0; j < costs[i].length; j++) {
      if (remainingDemand[j] === 0) continue;
      
      if (costs[i][j] < minCost) {
        minCost = costs[i][j];
        minCell = { row: i, col: j, cost: costs[i][j] };
      }
    }
  }

  return minCell;
}

/**
 * Calcula la solución inicial usando el método de Costo Mínimo
 * @param problem - Problema de transporte (puede estar desbalanceado)
 * @returns Solución con asignaciones y pasos
 */
export function computeLeastCost(problem: TransportationProblem): Solution {
  const balanced = balanceProblem(problem);
  const m = balanced.costs.length;
  const n = balanced.costs[0].length;

  const assignments: number[][] = balanced.costs.map(() => new Array(n).fill(0));
  const steps: Step[] = [];
  let remainingSupply = [...balanced.supply];
  let remainingDemand = [...balanced.demand];
  let stepNumber = 0;

  while (true) {
    const minCell = findMinimumCostCell(balanced.costs, remainingSupply, remainingDemand);
    
    if (!minCell) break;

    stepNumber++;
    const { row, col } = minCell;
    const assignment = Math.min(remainingSupply[row], remainingDemand[col]);
    
    assignments[row][col] = assignment;
    remainingSupply[row] -= assignment;
    remainingDemand[col] -= assignment;

    const step: Step = {
      stepNumber,
      description: `Asignación en celda (${row + 1}, ${col + 1}) con costo mínimo`,
      selectedCell: {
        ...minCell,
        assignment,
      },
      assignment,
      remainingSupply: [...remainingSupply],
      remainingDemand: [...remainingDemand],
      explanation: `Se selecciona la celda con costo mínimo (${minCell.cost}) entre las no asignadas. ` +
                   `Se asigna ${assignment} unidades desde el origen ${row + 1} al destino ${col + 1}. ` +
                   `Oferta restante: ${remainingSupply[row]}, Demanda restante: ${remainingDemand[col]}.`,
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
    method: 'least-cost',
    assignments,
    totalCost,
    steps,
    basicVariables,
    isDegenerate,
  };
}

