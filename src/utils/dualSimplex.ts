/**
 * Método Simplex Dual
 */

import {
  GeneralLPProblem,
  StandardForm,
  SimplexTable,
  SimplexSolution,
} from '../types/simplex';
import {
  convertToStandardForm,
  generateVariableNames,
  buildInitialTableau,
} from './simplexComplete';

/**
 * Encuentra la variable saliente en Simplex Dual (fila con RHS más negativo)
 */
function findDualLeavingVariable(table: SimplexTable): number | null {
  let minRhs = Infinity;
  let leavingRow = -1;

  for (let row = 0; row < table.rhs.length; row++) {
    if (table.rhs[row] < minRhs && table.rhs[row] < -1e-10) {
      minRhs = table.rhs[row];
      leavingRow = row;
    }
  }

  return leavingRow === -1 ? null : leavingRow;
}

/**
 * Encuentra la variable entrante en Simplex Dual
 */
function findDualEnteringVariable(
  table: SimplexTable,
  leavingRow: number,
  objectiveType: 'maximize' | 'minimize',
  varNames: string[]
): string | null {
  const leavingRowCoeffs = table.coefficients[leavingRow];
  let bestRatio = Infinity;
  let enteringVar: string | null = null;

  table.nonBasicVariables.forEach(varName => {
    const varIdx = varNames.indexOf(varName);
    const coeff = leavingRowCoeffs[varIdx];

    if (coeff < -1e-10) {
      // Solo considerar coeficientes negativos
      const zCoeff = table.zRow[varIdx];
      const ratio = Math.abs(zCoeff / coeff);

      if (ratio < bestRatio) {
        bestRatio = ratio;
        enteringVar = varName;
      }
    }
  });

  return enteringVar;
}

/**
 * Realiza una iteración del Simplex Dual
 */
function performDualSimplexIteration(
  currentTable: SimplexTable,
  objectiveType: 'maximize' | 'minimize',
  varNames: string[]
): SimplexTable {
  const leavingRow = findDualLeavingVariable(currentTable);

  if (leavingRow === null) {
    // Todos los RHS son no negativos - solución factible
    return {
      ...currentTable,
      isOptimal: true,
      explanation: 'Todos los RHS son no negativos. Solución óptima alcanzada.',
    };
  }

  const enteringVar = findDualEnteringVariable(
    currentTable,
    leavingRow,
    objectiveType,
    varNames
  );

  if (!enteringVar) {
    return {
      ...currentTable,
      isUnbounded: true,
      explanation: 'No se puede encontrar variable entrante. Problema no acotado.',
    };
  }

  const enteringIdx = varNames.indexOf(enteringVar);
  const leavingVar = currentTable.basicVariables[leavingRow];

  // Pivote (mismo proceso que Simplex normal)
  const newCoefficients = currentTable.coefficients.map(row => [...row]);
  const newRhs = [...currentTable.rhs];
  const newZRow = [...currentTable.zRow];

  const pivotElement = newCoefficients[leavingRow][enteringIdx];

  // Normalizar fila pivote
  for (let col = 0; col < newCoefficients[leavingRow].length; col++) {
    newCoefficients[leavingRow][col] /= pivotElement;
  }
  newRhs[leavingRow] /= pivotElement;

  // Eliminación gaussiana
  for (let row = 0; row < newCoefficients.length; row++) {
    if (row !== leavingRow) {
      const factor = newCoefficients[row][enteringIdx];
      for (let col = 0; col < newCoefficients[row].length; col++) {
        newCoefficients[row][col] -= factor * newCoefficients[leavingRow][col];
      }
      newRhs[row] -= factor * newRhs[leavingRow];
    }
  }

  // Actualizar fila Z
  const zFactor = newZRow[enteringIdx];
  for (let col = 0; col < newZRow.length; col++) {
    newZRow[col] -= zFactor * newCoefficients[leavingRow][col];
  }
  const zConstant = (currentTable.zValue || 0) - zFactor * newRhs[leavingRow];

  // Actualizar variables básicas
  const newBasicVars = [...currentTable.basicVariables];
  newBasicVars[leavingRow] = enteringVar;

  const newNonBasicVars = currentTable.nonBasicVariables.filter(v => v !== enteringVar);
  newNonBasicVars.push(leavingVar);

  // Recalcular costos reducidos
  const newReducedCosts: number[] = [];
  newNonBasicVars.forEach(varName => {
    const idx = varNames.indexOf(varName);
    newReducedCosts.push(newZRow[idx]);
  });

  const isDegenerate = newRhs.some(val => Math.abs(val) < 1e-10);

  return {
    iteration: currentTable.iteration + 1,
    basicVariables: newBasicVars,
    nonBasicVariables: newNonBasicVars,
    coefficients: newCoefficients,
    rhs: newRhs,
    zRow: newZRow,
    zValue: zConstant,
    reducedCosts: newReducedCosts,
    enteringVariable: enteringVar,
    leavingVariable: leavingVar,
    pivotElement: { row: leavingRow, col: enteringIdx },
    isOptimal: false,
    isUnbounded: false,
    isDegenerate,
    explanation: `Iteración ${currentTable.iteration + 1}: Variable saliente: ${leavingVar}, Variable entrante: ${enteringVar}.`,
  };
}

/**
 * Verifica si el problema requiere Simplex Dual
 */
export function requiresDualSimplex(standardForm: StandardForm, initialTable: SimplexTable): boolean {
  // Simplex Dual se usa cuando hay RHS negativos pero la fila Z es óptima
  const hasNegativeRhs = initialTable.rhs.some(rhs => rhs < -1e-10);
  const zRowOptimal = initialTable.reducedCosts.every(rc => rc >= -1e-10);

  return hasNegativeRhs && zRowOptimal;
}

/**
 * Resuelve usando Simplex Dual
 */
export function solveWithDualSimplex(problem: GeneralLPProblem): SimplexSolution {
  const explanation: string[] = [];
  explanation.push('Método Simplex Dual iniciado.');

  const standardForm = convertToStandardForm(problem);
  const varNames = generateVariableNames(
    standardForm.originalVariableCount,
    standardForm.slackVariables,
    standardForm.surplusVariables,
    standardForm.artificialVariables
  );

  let currentTable = buildInitialTableau(standardForm);
  const tables: SimplexTable[] = [currentTable];

  // Verificar si realmente necesita Dual
  if (!requiresDualSimplex(standardForm, currentTable)) {
    explanation.push('El problema no requiere Simplex Dual. Usando Simplex normal.');
  }

  const maxIterations = 100;
  let iteration = 0;

  while (!currentTable.isOptimal && !currentTable.isUnbounded && iteration < maxIterations) {
    explanation.push(`Iteración ${currentTable.iteration + 1} del Simplex Dual.`);

    currentTable = performDualSimplexIteration(
      currentTable,
      problem.objective.type,
      varNames
    );

    tables.push(currentTable);
    iteration++;

    if (currentTable.isOptimal) {
      explanation.push('Solución óptima encontrada.');
      break;
    }

    if (currentTable.isUnbounded) {
      explanation.push('El problema es no acotado.');
      break;
    }
  }

  // Extraer solución
  const optimalSolution: { [variable: string]: number } = {};
  varNames.forEach(varName => {
    const basicIdx = currentTable.basicVariables.indexOf(varName);
    if (basicIdx !== -1) {
      optimalSolution[varName] = currentTable.rhs[basicIdx];
    } else {
      optimalSolution[varName] = 0;
    }
  });

  const optimalValue = currentTable.zValue || 0;

  let caseType: 'optimal' | 'unbounded' | 'infeasible' | 'multiple' | 'degenerate' = 'optimal';
  if (currentTable.isUnbounded) {
    caseType = 'unbounded';
  } else if (currentTable.isDegenerate) {
    caseType = 'degenerate';
  }

  return {
    method: 'dual-simplex',
    tables,
    optimalSolution,
    optimalValue,
    case: caseType,
    explanation,
    standardForm,
  };
}

