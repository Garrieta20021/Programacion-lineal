/**
 * Método MODI (Modified Distribution Method) y Stepping Stone
 * para optimizar soluciones de problemas de transporte
 */

import { TransportationProblem, Solution, Step, Cell } from '../types';
import { balanceProblem } from '../utils/balance';

interface MODIStep extends Step {
  ui?: number[];
  vj?: number[];
  reducedCosts?: number[][];
  enteringCell?: Cell;
  cycle?: Array<{ row: number; col: number }>;
  theta?: number;
}

/**
 * Calcula los multiplicadores ui y vj usando las variables básicas
 */
function calculateMultipliers(
  costs: number[][],
  assignments: number[][],
  m: number,
  n: number
): { ui: number[]; vj: number[] } {
  const ui = new Array(m).fill(NaN);
  const vj = new Array(n).fill(NaN);
  
  // Establecer u1 = 0 (arbitrario)
  ui[0] = 0;
  
  // Resolver sistema: ui + vj = cij para celdas básicas
  let changed = true;
  while (changed) {
    changed = false;
    
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        if (assignments[i][j] > 0) {
          // Celda básica
          if (!isNaN(ui[i]) && isNaN(vj[j])) {
            vj[j] = costs[i][j] - ui[i];
            changed = true;
          } else if (isNaN(ui[i]) && !isNaN(vj[j])) {
            ui[i] = costs[i][j] - vj[j];
            changed = true;
          }
        }
      }
    }
  }
  
  return { ui, vj };
}

/**
 * Calcula los costos reducidos para todas las celdas no básicas
 */
function calculateReducedCosts(
  costs: number[][],
  ui: number[],
  vj: number[],
  assignments: number[][],
  m: number,
  n: number
): { reducedCosts: number[][]; enteringCell: Cell | null } {
  const reducedCosts: number[][] = [];
  let minReducedCost = Infinity;
  let enteringCell: Cell | null = null;
  
  for (let i = 0; i < m; i++) {
    const row: number[] = [];
    for (let j = 0; j < n; j++) {
      if (assignments[i][j] === 0) {
        // Celda no básica
        const reducedCost = costs[i][j] - ui[i] - vj[j];
        row.push(reducedCost);
        
        // Para minimización, buscamos el costo reducido más negativo
        if (reducedCost < minReducedCost) {
          minReducedCost = reducedCost;
          enteringCell = { row: i, col: j, cost: costs[i][j] };
        }
      } else {
        // Celda básica (costo reducido = 0)
        row.push(0);
      }
    }
    reducedCosts.push(row);
  }
  
  return { reducedCosts, enteringCell };
}

/**
 * Encuentra el ciclo de Stepping Stone para una celda entrante
 */
function findCycle(
  assignments: number[][],
  enteringRow: number,
  enteringCol: number,
  m: number,
  n: number
): Array<{ row: number; col: number }> | null {
  // El ciclo debe alternar entre celdas básicas (con asignación > 0)
  // y la celda entrante
  
  const cycle: Array<{ row: number; col: number }> = [
    { row: enteringRow, col: enteringCol }
  ];
  
  // Usar DFS para encontrar el ciclo
  const visited = new Set<string>();
  visited.add(`${enteringRow},${enteringCol}`);
  
  function dfs(row: number, col: number, isBasic: boolean): boolean {
    if (row === enteringRow && col === enteringCol && cycle.length > 1) {
      return true; // Ciclo completo
    }
    
    if (isBasic) {
      // Buscar celdas básicas en la misma fila o columna
      for (let j = 0; j < n; j++) {
        if (j !== col && assignments[row][j] > 0) {
          const key = `${row},${j}`;
          if (!visited.has(key)) {
            visited.add(key);
            cycle.push({ row, col: j });
            if (dfs(row, j, false)) return true;
            cycle.pop();
            visited.delete(key);
          }
        }
      }
      for (let i = 0; i < m; i++) {
        if (i !== row && assignments[i][col] > 0) {
          const key = `${i},${col}`;
          if (!visited.has(key)) {
            visited.add(key);
            cycle.push({ row: i, col });
            if (dfs(i, col, false)) return true;
            cycle.pop();
            visited.delete(key);
          }
        }
      }
    } else {
      // Buscar celdas no básicas en la misma fila o columna
      for (let j = 0; j < n; j++) {
        if (j !== col) {
          const key = `${row},${j}`;
          if (!visited.has(key)) {
            visited.add(key);
            cycle.push({ row, col: j });
            if (dfs(row, j, assignments[row][j] > 0)) return true;
            cycle.pop();
            visited.delete(key);
          }
        }
      }
      for (let i = 0; i < m; i++) {
        if (i !== row) {
          const key = `${i},${col}`;
          if (!visited.has(key)) {
            visited.add(key);
            cycle.push({ row: i, col });
            if (dfs(i, col, assignments[i][col] > 0)) return true;
            cycle.pop();
            visited.delete(key);
          }
        }
      }
    }
    
    return false;
  }
  
  // Buscar celdas básicas adyacentes a la celda entrante
  for (let j = 0; j < n; j++) {
    if (j !== enteringCol && assignments[enteringRow][j] > 0) {
      const key = `${enteringRow},${j}`;
      visited.add(key);
      cycle.push({ row: enteringRow, col: j });
      if (dfs(enteringRow, j, true)) {
        return cycle;
      }
      cycle.pop();
      visited.delete(key);
    }
  }
  
  for (let i = 0; i < m; i++) {
    if (i !== enteringRow && assignments[i][enteringCol] > 0) {
      const key = `${i},${enteringCol}`;
      visited.add(key);
      cycle.push({ row: i, col: enteringCol });
      if (dfs(i, enteringCol, true)) {
        return cycle;
      }
      cycle.pop();
      visited.delete(key);
    }
  }
  
  return null;
}

/**
 * Encuentra el ciclo usando un método más simple y robusto
 */
function findCycleSimple(
  assignments: number[][],
  enteringRow: number,
  enteringCol: number,
  m: number,
  n: number
): Array<{ row: number; col: number }> | null {
  // Método alternativo: buscar celdas básicas que formen un rectángulo
  const cycle: Array<{ row: number; col: number }> = [
    { row: enteringRow, col: enteringCol }
  ];
  
  // Buscar una celda básica en la misma fila
  let foundRowBasic = false;
  for (let j = 0; j < n; j++) {
    if (j !== enteringCol && assignments[enteringRow][j] > 0) {
      cycle.push({ row: enteringRow, col: j });
      foundRowBasic = true;
      
      // Buscar celda básica en la misma columna de la celda encontrada
      for (let i = 0; i < m; i++) {
        if (i !== enteringRow && assignments[i][j] > 0) {
          cycle.push({ row: i, col: j });
          
          // Buscar celda básica en la fila i, columna enteringCol
          if (assignments[i][enteringCol] > 0) {
            cycle.push({ row: i, col: enteringCol });
            return cycle; // Ciclo completo
          }
        }
      }
      
      if (foundRowBasic) break;
    }
  }
  
  // Si no se encontró en la fila, buscar en la columna
  for (let i = 0; i < m; i++) {
    if (i !== enteringRow && assignments[i][enteringCol] > 0) {
      cycle.push({ row: i, col: enteringCol });
      
      // Buscar celda básica en la misma fila
      for (let j = 0; j < n; j++) {
        if (j !== enteringCol && assignments[i][j] > 0) {
          cycle.push({ row: i, col: j });
          
          // Buscar celda básica en la fila enteringRow, columna j
          if (assignments[enteringRow][j] > 0) {
            cycle.push({ row: enteringRow, col: j });
            return cycle; // Ciclo completo
          }
        }
      }
    }
  }
  
  return null;
}

/**
 * Realiza el pivoteo usando el ciclo de Stepping Stone
 */
function performPivot(
  assignments: number[][],
  cycle: Array<{ row: number; col: number }>,
  m: number,
  n: number
): { newAssignments: number[][]; theta: number } {
  const newAssignments = assignments.map(row => [...row]);
  
  // Determinar theta (mínimo valor en celdas con signo negativo)
  let theta = Infinity;
  for (let idx = 1; idx < cycle.length; idx += 2) {
    const { row, col } = cycle[idx];
    if (newAssignments[row][col] < theta) {
      theta = newAssignments[row][col];
    }
  }
  
  // Aplicar el ciclo: alternar signos
  for (let idx = 0; idx < cycle.length; idx++) {
    const { row, col } = cycle[idx];
    if (idx % 2 === 0) {
      // Signo positivo
      newAssignments[row][col] += theta;
    } else {
      // Signo negativo
      newAssignments[row][col] -= theta;
    }
  }
  
  return { newAssignments, theta };
}

/**
 * Calcula el costo total de una solución
 */
function calculateTotalCost(
  assignments: number[][],
  costs: number[][],
  m: number,
  n: number
): number {
  let totalCost = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      totalCost += assignments[i][j] * costs[i][j];
    }
  }
  return totalCost;
}

/**
 * Optimiza una solución inicial usando el método MODI/Stepping Stone
 * 
 * @param problem - Problema de transporte
 * @param initialSolution - Solución inicial (de northwest, least-cost, o vogel)
 * @returns Solución optimizada
 */
export function optimizeWithMODI(
  problem: TransportationProblem,
  initialSolution: Solution
): Solution {
  const balanced = balanceProblem(problem);
  const m = balanced.costs.length;
  const n = balanced.costs[0].length;
  
  let assignments = initialSolution.assignments.map(row => [...row]);
  const steps: MODIStep[] = [];
  let iteration = 0;
  const maxIterations = 100;
  
  // Agregar paso inicial
  steps.push({
    stepNumber: 0,
    description: 'Solución inicial',
    assignment: 0,
    remainingSupply: balanced.supply,
    remainingDemand: balanced.demand,
    explanation: `Solución inicial obtenida con método ${initialSolution.method}. Costo total: ${initialSolution.totalCost}`,
  });
  
  while (iteration < maxIterations) {
    iteration++;
    
    // Paso 1: Calcular multiplicadores ui y vj
    const { ui, vj } = calculateMultipliers(balanced.costs, assignments, m, n);
    
    // Paso 2: Calcular costos reducidos
    const { reducedCosts, enteringCell } = calculateReducedCosts(
      balanced.costs,
      ui,
      vj,
      assignments,
      m,
      n
    );
    
    // Paso 3: Verificar optimalidad
    // Para minimización, si todos los costos reducidos son >= 0, es óptimo
    const allNonNegative = reducedCosts.every(row => 
      row.every(rc => rc >= -1e-10)
    );
    
    if (allNonNegative || !enteringCell) {
      // Solución óptima
      const totalCost = calculateTotalCost(assignments, balanced.costs, m, n);
      steps.push({
        stepNumber: iteration,
        description: 'Solución óptima alcanzada',
        assignment: 0,
        remainingSupply: balanced.supply,
        remainingDemand: balanced.demand,
        ui,
        vj,
        reducedCosts,
        explanation: `Todos los costos reducidos son no negativos. Solución óptima con costo total: ${totalCost.toFixed(2)}`,
      });
      break;
    }
    
    // Paso 4: Encontrar ciclo de Stepping Stone
    const cycle = findCycleSimple(assignments, enteringCell.row, enteringCell.col, m, n);
    
    if (!cycle) {
      // No se puede encontrar ciclo (problema degenerado o error)
      break;
    }
    
    // Paso 5: Realizar pivoteo
    const { newAssignments, theta } = performPivot(assignments, cycle, m, n);
    assignments = newAssignments;
    
    const totalCost = calculateTotalCost(assignments, balanced.costs, m, n);
    
    // Agregar paso
    steps.push({
      stepNumber: iteration,
      description: `Iteración ${iteration}: Mejora de solución`,
      assignment: theta,
      remainingSupply: balanced.supply,
      remainingDemand: balanced.demand,
      ui,
      vj,
      reducedCosts,
      enteringCell,
      cycle,
      theta,
      explanation: `Celda entrante: (${enteringCell.row + 1}, ${enteringCell.col + 1}) con costo reducido ${reducedCosts[enteringCell.row][enteringCell.col].toFixed(4)}. ` +
                   `Theta = ${theta.toFixed(4)}. Nuevo costo total: ${totalCost.toFixed(2)}`,
    });
  }
  
  const totalCost = calculateTotalCost(assignments, balanced.costs, m, n);
  const basicVariables = assignments.flat().filter(val => val > 0).length;
  const isDegenerate = basicVariables < m + n - 1;
  
  return {
    method: 'modi',
    assignments,
    totalCost,
    steps: steps as Step[],
    basicVariables,
    isDegenerate,
  };
}

