/**
 * Utilidades para balancear el problema de transporte
 */

import { TransportationProblem } from '../types';
import { memoize } from './memoization';

const BALANCE_EPSILON = 1e-10; // Tolerancia para considerar balanceado

/**
 * Balancea un problema de transporte agregando una celda artificial si es necesario
 * @param problem - Problema de transporte sin balancear
 * @param tolerance - Tolerancia para considerar balanceado (default: 1e-10)
 * @returns Problema balanceado con información de la celda artificial
 */
export function balanceProblem(
  problem: TransportationProblem,
  tolerance: number = BALANCE_EPSILON
): TransportationProblem {
  const totalSupply = problem.supply.reduce((sum, val) => sum + val, 0);
  const totalDemand = problem.demand.reduce((sum, val) => sum + val, 0);
  const difference = Math.abs(totalSupply - totalDemand);

  // MEJORA: Usar tolerancia en lugar de igualdad exacta
  if (difference < tolerance) {
    return { ...problem, balanced: true };
  }

  const balancedProblem: TransportationProblem = {
    ...problem,
    balanced: false,
  };

  if (totalSupply > totalDemand) {
    // Agregar columna artificial (destino ficticio)
    const diff = totalSupply - totalDemand;
    balancedProblem.demand = [...problem.demand, diff];
    balancedProblem.artificialCol = problem.demand.length;
    
    // Agregar costos cero para la columna artificial
    balancedProblem.costs = problem.costs.map(row => [...row, 0]);
  } else {
    // Agregar fila artificial (origen ficticio)
    const diff = totalDemand - totalSupply;
    balancedProblem.supply = [...problem.supply, diff];
    balancedProblem.artificialRow = problem.supply.length;
    
    // Agregar costos cero para la fila artificial
    const numCols = problem.costs[0].length;
    balancedProblem.costs = [...problem.costs, new Array(numCols).fill(0)];
  }

  return balancedProblem;
}

/**
 * Verifica si un problema está balanceado
 * MEJORA: Usa tolerancia numérica
 * MEMOIZADO: Para evitar cálculos repetidos
 */
const _isBalanced = (
  problem: TransportationProblem,
  tolerance: number = BALANCE_EPSILON
): boolean => {
  const totalSupply = problem.supply.reduce((sum, val) => sum + val, 0);
  const totalDemand = problem.demand.reduce((sum, val) => sum + val, 0);
  return Math.abs(totalSupply - totalDemand) < tolerance;
};

export const isBalanced = memoize(_isBalanced, (problem, tolerance) => {
  // Generar clave basada en oferta, demanda y tolerancia
  return `${JSON.stringify(problem.supply)}|${JSON.stringify(problem.demand)}|${tolerance}`;
});

