/**
 * Conversión de Problemas de Transporte a Programación Lineal
 * 
 * Convierte un problema de transporte en un problema de PL estándar
 * que puede resolverse con el método Simplex.
 */

import { TransportationProblem } from '../types';
import { GeneralLPProblem } from '../types/simplex';
import { convertTransportToLP as convertFromComplete } from './simplexComplete';

/**
 * Convierte un problema de transporte a un problema de PL
 * 
 * @deprecated Usa convertTransportToLP de simplexComplete.ts directamente
 * Esta función se mantiene solo para compatibilidad
 * 
 * @param problem - Problema de transporte
 * @returns Problema de PL equivalente
 */
export function convertTransportToLP(problem: TransportationProblem): GeneralLPProblem {
  return convertFromComplete(problem);
}

/**
 * Convierte la solución de PL de vuelta a formato de transporte
 * 
 * @param lpSolution - Solución del problema de PL
 * @param m - Número de orígenes
 * @param n - Número de destinos
 * @returns Matriz de asignaciones de transporte
 */
export function convertLPToTransport(
  lpSolution: { [variable: string]: number },
  m: number,
  n: number
): number[][] {
  const assignments: number[][] = [];
  
  for (let i = 0; i < m; i++) {
    const row: number[] = [];
    for (let j = 0; j < n; j++) {
      const varName = `x${i + 1}${j + 1}`;
      const value = lpSolution[varName] || 0;
      row.push(Math.max(0, value)); // Asegurar no negatividad
    }
    assignments.push(row);
  }
  
  return assignments;
}

/**
 * Valida que un problema de transporte esté correctamente formulado
 * 
 * @param problem - Problema de transporte
 * @returns true si es válido, false en caso contrario
 */
export function validateTransportProblem(problem: TransportationProblem): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  
  // Validar dimensiones
  if (problem.costs.length === 0) {
    errors.push('No hay orígenes definidos');
  }
  
  if (problem.costs[0]?.length === 0) {
    errors.push('No hay destinos definidos');
  }
  
  const m = problem.costs.length;
  const n = problem.costs[0]?.length || 0;
  
  // Validar que todas las filas tengan la misma longitud
  for (let i = 0; i < m; i++) {
    if (problem.costs[i].length !== n) {
      errors.push(`Fila ${i + 1} tiene ${problem.costs[i].length} columnas, se esperaban ${n}`);
    }
  }
  
  // Validar oferta
  if (problem.supply.length !== m) {
    errors.push(`Número de ofertas (${problem.supply.length}) no coincide con número de orígenes (${m})`);
  }
  
  for (let i = 0; i < problem.supply.length; i++) {
    if (problem.supply[i] < 0) {
      errors.push(`Oferta del origen ${i + 1} es negativa: ${problem.supply[i]}`);
    }
  }
  
  // Validar demanda
  if (problem.demand.length !== n) {
    errors.push(`Número de demandas (${problem.demand.length}) no coincide con número de destinos (${n})`);
  }
  
  for (let j = 0; j < problem.demand.length; j++) {
    if (problem.demand[j] < 0) {
      errors.push(`Demanda del destino ${j + 1} es negativa: ${problem.demand[j]}`);
    }
  }
  
  // Validar costos
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (isNaN(problem.costs[i][j])) {
        errors.push(`Costo en celda (${i + 1}, ${j + 1}) no es un número válido`);
      }
      if (problem.costs[i][j] < 0) {
        errors.push(`Costo negativo en celda (${i + 1}, ${j + 1}): ${problem.costs[i][j]}`);
      }
    }
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}

