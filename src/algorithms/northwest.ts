/**
 * Algoritmo de Esquina Noroeste para obtener solución inicial
 */

import { TransportationProblem, Step, Solution } from '../types';
import { balanceProblem } from '../utils/balance';

/**
 * Calcula la solución inicial usando el método de Esquina Noroeste
 * @param problem - Problema de transporte (puede estar desbalanceado)
 * @returns Solución con asignaciones y pasos
 */
export function computeNorthwest(problem: TransportationProblem): Solution {
  const balanced = balanceProblem(problem);
  const m = balanced.costs.length;
  const n = balanced.costs[0].length;

  const assignments: number[][] = balanced.costs.map(() => new Array(n).fill(0));
  const steps: Step[] = [];
  let remainingSupply = [...balanced.supply];
  let remainingDemand = [...balanced.demand];
  let stepNumber = 0;
  let row = 0;
  let col = 0;

  while (row < m && col < n) {
    stepNumber++;
    
    const assignment = Math.min(remainingSupply[row], remainingDemand[col]);
    assignments[row][col] = assignment;
    
    remainingSupply[row] -= assignment;
    remainingDemand[col] -= assignment;

    const step: Step = {
      stepNumber,
      description: `Asignación en celda (${row + 1}, ${col + 1})`,
      selectedCell: {
        row,
        col,
        cost: balanced.costs[row][col],
        assignment,
      },
      assignment,
      remainingSupply: [...remainingSupply],
      remainingDemand: [...remainingDemand],
      explanation: `Se asigna ${assignment} unidades desde el origen ${row + 1} al destino ${col + 1} ` +
                   `(costo unitario: ${balanced.costs[row][col]}). ` +
                   `Oferta restante: ${remainingSupply[row]}, Demanda restante: ${remainingDemand[col]}.`,
    };

    steps.push(step);

    // Mover a la siguiente celda (esquina noroeste disponible)
    if (remainingSupply[row] === 0) {
      row++;
    } else if (remainingDemand[col] === 0) {
      col++;
    }
  }

  // Calcular costo total
  let totalCost = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      totalCost += assignments[i][j] * balanced.costs[i][j];
    }
  }

  // Contar variables básicas (celdas con asignación > 0)
  const basicVariables = assignments.flat().filter(val => val > 0).length;
  const isDegenerate = basicVariables < m + n - 1;

  return {
    method: 'northwest',
    assignments,
    totalCost,
    steps,
    basicVariables,
    isDegenerate,
  };
}

