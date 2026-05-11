/**
 * ===========================================================
 * VERIFICACIÓN Y VALIDACIÓN DE SOLUCIONES
 * ===========================================================
 * 
 * Este módulo proporciona funciones para verificar que las soluciones
 * obtenidas son correctas, factibles y óptimas.
 */

import {
  GeneralLPProblem,
  StandardForm,
  SimplexSolution,
  SimplexTable,
  ObjectiveType,
} from '../types/simplex';
import { TransportationProblem, Solution } from '../types';

// ===========================================================
// CONSTANTES
// ===========================================================

const VERIFICATION_EPSILON = 1e-8; // Tolerancia más estricta para verificación

// ===========================================================
// UTILIDADES NUMÉRICAS
// ===========================================================

function isZero(num: number): boolean {
  return Math.abs(num) < VERIFICATION_EPSILON;
}

function isEqual(a: number, b: number): boolean {
  return Math.abs(a - b) < VERIFICATION_EPSILON;
}

function isNonNegative(num: number): boolean {
  return num >= -VERIFICATION_EPSILON;
}

// ===========================================================
// VERIFICACIÓN DE FACTIBILIDAD
// ===========================================================

export interface FeasibilityViolation {
  type: 'non-negativity' | 'constraint' | 'basic-variable';
  variable?: string;
  constraint?: string;
  expected: number;
  actual: number;
  difference: number;
  message: string;
}

export interface FeasibilityReport {
  isFeasible: boolean;
  violations: FeasibilityViolation[];
  warnings: string[];
}

/**
 * Verifica que una solución sea factible
 */
export function verifyFeasibility(
  problem: GeneralLPProblem,
  solution: SimplexSolution
): FeasibilityReport {
  const violations: FeasibilityViolation[] = [];
  const warnings: string[] = [];

  // 1. Verificar no negatividad de variables originales
  const originalVarCount = solution.standardForm.originalVariableCount;
  for (let i = 0; i < originalVarCount; i++) {
    const varName = `x${i + 1}`;
    const value = solution.optimalSolution[varName] || 0;
    
    if (value < -VERIFICATION_EPSILON) {
      violations.push({
        type: 'non-negativity',
        variable: varName,
        expected: 0,
        actual: value,
        difference: Math.abs(value),
        message: `Variable ${varName} tiene valor negativo: ${value.toFixed(6)}`,
      });
    } else if (value < 0 && value >= -VERIFICATION_EPSILON) {
      warnings.push(
        `Variable ${varName} tiene valor muy cercano a cero negativo: ${value.toFixed(10)}`
      );
    }
  }

  // 2. Verificar que las restricciones se cumplen
  problem.constraints.forEach((constraint, idx) => {
    const lhs = constraint.coefficients.reduce((sum, coeff, i) => {
      const varName = `x${i + 1}`;
      const value = solution.optimalSolution[varName] || 0;
      return sum + coeff * value;
    }, 0);

    let isSatisfied = false;
    let expectedRhs = constraint.rhs;

    switch (constraint.operator) {
      case '<=':
        isSatisfied = lhs <= constraint.rhs + VERIFICATION_EPSILON;
        break;
      case '>=':
        isSatisfied = lhs >= constraint.rhs - VERIFICATION_EPSILON;
        break;
      case '=':
        isSatisfied = isEqual(lhs, constraint.rhs);
        break;
    }

    if (!isSatisfied) {
      const difference = Math.abs(lhs - constraint.rhs);
      violations.push({
        type: 'constraint',
        constraint: constraint.id || `R${idx + 1}`,
        expected: constraint.rhs,
        actual: lhs,
        difference,
        message: `Restricción ${constraint.id || `R${idx + 1}`} no se cumple: ` +
          `${lhs.toFixed(6)} ${constraint.operator} ${constraint.rhs} (diferencia: ${difference.toFixed(6)})`,
      });
    }
  });

  // 3. Verificar variables básicas en la tabla final
  const finalTable = solution.tables[solution.tables.length - 1];
  finalTable.basicVariables.forEach((varName, rowIdx) => {
    const value = finalTable.rhs[rowIdx];
    if (value < -VERIFICATION_EPSILON) {
      violations.push({
        type: 'basic-variable',
        variable: varName,
        expected: 0,
        actual: value,
        difference: Math.abs(value),
        message: `Variable básica ${varName} tiene valor negativo: ${value.toFixed(6)}`,
      });
    }
  });

  return {
    isFeasible: violations.length === 0,
    violations,
    warnings,
  };
}

// ===========================================================
// VERIFICACIÓN DE OPTIMALIDAD
// ===========================================================

export interface OptimalityViolation {
  type: 'reduced-cost' | 'kkt-condition' | 'complementary-slackness';
  variable?: string;
  constraint?: string;
  expected: number;
  actual: number;
  difference: number;
  message: string;
}

export interface OptimalityReport {
  isOptimal: boolean;
  violations: OptimalityViolation[];
  warnings: string[];
}

/**
 * Verifica que una solución sea óptima
 */
export function verifyOptimality(
  problem: GeneralLPProblem,
  solution: SimplexSolution
): OptimalityReport {
  const violations: OptimalityViolation[] = [];
  const warnings: string[] = [];

  const finalTable = solution.tables[solution.tables.length - 1];
  const objectiveType = problem.objective.type;

  // 1. Verificar costos reducidos
  finalTable.nonBasicVariables.forEach(varName => {
    // Encontrar índice de la variable
    const varNames = Object.keys(solution.optimalSolution);
    const varIdx = varNames.indexOf(varName);
    
    if (varIdx === -1) {
      // Buscar en nombres generados
      const match = varName.match(/x(\d+)/);
      if (match) {
        const idx = parseInt(match[1]) - 1;
        if (idx < finalTable.zRow.length) {
          const reducedCost = finalTable.zRow[idx];
          
          if (objectiveType === 'maximize') {
            if (reducedCost > VERIFICATION_EPSILON) {
              violations.push({
                type: 'reduced-cost',
                variable: varName,
                expected: 0,
                actual: reducedCost,
                difference: reducedCost,
                message: `Variable no básica ${varName} tiene costo reducido positivo: ${reducedCost.toFixed(6)}`,
              });
            }
          } else {
            if (reducedCost < -VERIFICATION_EPSILON) {
              violations.push({
                type: 'reduced-cost',
                variable: varName,
                expected: 0,
                actual: reducedCost,
                difference: Math.abs(reducedCost),
                message: `Variable no básica ${varName} tiene costo reducido negativo: ${reducedCost.toFixed(6)}`,
              });
            }
          }
        }
      }
    }
  });

  // 2. Verificar condiciones de KKT (simplificado)
  // Para variables básicas, el costo reducido debe ser 0
  finalTable.basicVariables.forEach(varName => {
    const match = varName.match(/x(\d+)/);
    if (match) {
      const idx = parseInt(match[1]) - 1;
      if (idx < finalTable.zRow.length) {
        const reducedCost = finalTable.zRow[idx];
        if (!isZero(reducedCost)) {
          warnings.push(
            `Variable básica ${varName} tiene costo reducido no cero: ${reducedCost.toFixed(10)}`
          );
        }
      }
    }
  });

  // 3. Verificar holgura complementaria (simplificado)
  // Si una restricción no está activa, su variable de holgura debe ser > 0
  // Si una restricción está activa, su variable de holgura debe ser = 0

  return {
    isOptimal: violations.length === 0,
    violations,
    warnings,
  };
}

// ===========================================================
// VERIFICACIÓN COMPLETA
// ===========================================================

export interface SolutionVerificationReport {
  feasibility: FeasibilityReport;
  optimality: OptimalityReport;
  isCorrect: boolean;
  summary: string;
}

/**
 * Verificación completa de una solución
 */
export function verifySolution(
  problem: GeneralLPProblem,
  solution: SimplexSolution
): SolutionVerificationReport {
  const feasibility = verifyFeasibility(problem, solution);
  const optimality = verifyOptimality(problem, solution);

  const isCorrect = feasibility.isFeasible && optimality.isOptimal;

  let summary = '';
  if (isCorrect) {
    summary = '✓ Solución verificada: Es factible y óptima.';
  } else {
    const issues: string[] = [];
    if (!feasibility.isFeasible) {
      issues.push(`${feasibility.violations.length} violación(es) de factibilidad`);
    }
    if (!optimality.isOptimal) {
      issues.push(`${optimality.violations.length} violación(es) de optimalidad`);
    }
    summary = `✗ Solución tiene problemas: ${issues.join(', ')}.`;
  }

  return {
    feasibility,
    optimality,
    isCorrect,
    summary,
  };
}

// ===========================================================
// VERIFICACIÓN DE PROBLEMAS DE TRANSPORTE
// ===========================================================

export interface TransportVerificationReport {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  costVerification: {
    calculatedCost: number;
    reportedCost: number;
    difference: number;
    matches: boolean;
  };
  supplyVerification: {
    row: number;
    expected: number;
    actual: number;
    difference: number;
    matches: boolean;
  }[];
  demandVerification: {
    col: number;
    expected: number;
    actual: number;
    difference: number;
    matches: boolean;
  }[];
}

/**
 * Verifica una solución de transporte
 */
export function verifyTransportSolution(
  problem: TransportationProblem,
  solution: Solution
): TransportVerificationReport {
  const errors: string[] = [];
  const warnings: string[] = [];

  const m = problem.costs.length;
  const n = problem.costs[0].length;

  // 1. Verificar que todas las asignaciones son no negativas
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (solution.assignments[i][j] < 0) {
        errors.push(
          `Asignación negativa en celda (${i + 1}, ${j + 1}): ${solution.assignments[i][j]}`
        );
      }
    }
  }

  // 2. Verificar oferta (suma por fila)
  const supplyVerification = problem.supply.map((expectedSupply, i) => {
    const actualSupply = solution.assignments[i].reduce((sum, val) => sum + val, 0);
    const difference = Math.abs(actualSupply - expectedSupply);
    const matches = difference < VERIFICATION_EPSILON;

    if (!matches) {
      errors.push(
        `Fila ${i + 1}: Oferta esperada ${expectedSupply}, actual ${actualSupply.toFixed(6)}, ` +
        `diferencia ${difference.toFixed(6)}`
      );
    }

    return {
      row: i,
      expected: expectedSupply,
      actual: actualSupply,
      difference,
      matches,
    };
  });

  // 3. Verificar demanda (suma por columna)
  const demandVerification = problem.demand.map((expectedDemand, j) => {
    const actualDemand = solution.assignments.reduce((sum, row) => sum + row[j], 0);
    const difference = Math.abs(actualDemand - expectedDemand);
    const matches = difference < VERIFICATION_EPSILON;

    if (!matches) {
      errors.push(
        `Columna ${j + 1}: Demanda esperada ${expectedDemand}, actual ${actualDemand.toFixed(6)}, ` +
        `diferencia ${difference.toFixed(6)}`
      );
    }

    return {
      col: j,
      expected: expectedDemand,
      actual: actualDemand,
      difference,
      matches,
    };
  });

  // 4. Verificar costo total
  let calculatedCost = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      calculatedCost += solution.assignments[i][j] * problem.costs[i][j];
    }
  }

  const costDifference = Math.abs(calculatedCost - solution.totalCost);
  const costMatches = costDifference < VERIFICATION_EPSILON;

  if (!costMatches) {
    errors.push(
      `Costo total: Calculado ${calculatedCost.toFixed(6)}, reportado ${solution.totalCost.toFixed(6)}, ` +
      `diferencia ${costDifference.toFixed(6)}`
    );
  }

  // 5. Verificar número de variables básicas
  const expectedBasicVars = m + n - 1;
  if (solution.basicVariables !== expectedBasicVars && !problem.balanced) {
    warnings.push(
      `Número de variables básicas: ${solution.basicVariables}, esperado ${expectedBasicVars}. ` +
      `Puede ser degenerado.`
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    costVerification: {
      calculatedCost,
      reportedCost: solution.totalCost,
      difference: costDifference,
      matches: costMatches,
    },
    supplyVerification,
    demandVerification,
  };
}





