/**
 * Método de Dos Fases para Simplex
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
  selectEnteringVariable,
  selectLeavingVariable,
  pivot,
  isOptimal,
  isUnbounded,
} from './simplexComplete';

/**
 * Resuelve Fase 1: Minimizar la suma de variables artificiales
 */
function solvePhase1(
  standardForm: StandardForm,
  varNames: string[]
): { tables: SimplexTable[]; phase1Solution: SimplexSolution | undefined } {
  // ERROR CORREGIDO: No debemos llamar convertToStandardForm de nuevo
  // porque las restricciones ya están en forma estándar.
  // En su lugar, construimos directamente la tabla inicial con la FO de Fase 1.
  
  const m = standardForm.constraints.length;
  const n = standardForm.totalVariableCount;
  const artificialStartIdx =
    standardForm.originalVariableCount +
    standardForm.slackVariables +
    standardForm.surplusVariables;

  // Construir matriz de coeficientes (ya está en forma estándar)
  const coefficients: number[][] = [];
  standardForm.constraints.forEach(constraint => {
    coefficients.push([...constraint.coefficients]);
  });

  // Construir RHS
  const rhs = standardForm.constraints.map(c => c.rhs);

  // Identificar variables básicas iniciales (artificiales y holguras)
  const basicVars: string[] = [];
  const basicIndices: number[] = [];
  
  let slackIdx = standardForm.originalVariableCount;
  let surplusIdx = slackIdx + standardForm.slackVariables;
  let artificialIdx = surplusIdx + standardForm.surplusVariables;

  standardForm.constraints.forEach((constraint, rowIdx) => {
    let found = false;
    
    // Buscar artificial primero (prioridad)
    for (let i = artificialIdx; i < n && !found; i++) {
      if (constraint.coefficients[i] === 1) {
        // Verificar que es básica (otros 0 en esa columna)
        let isBasic = true;
        for (let otherRow = 0; otherRow < m; otherRow++) {
          if (otherRow !== rowIdx && coefficients[otherRow][i] !== 0) {
            isBasic = false;
            break;
          }
        }
        if (isBasic) {
          basicVars.push(varNames[i]);
          basicIndices.push(i);
          found = true;
        }
      }
    }
    
    // Si no hay artificial, buscar holgura
    if (!found) {
      for (let i = slackIdx; i < surplusIdx && !found; i++) {
        if (constraint.coefficients[i] === 1) {
          let isBasic = true;
          for (let otherRow = 0; otherRow < m; otherRow++) {
            if (otherRow !== rowIdx && coefficients[otherRow][i] !== 0) {
              isBasic = false;
              break;
            }
          }
          if (isBasic) {
            basicVars.push(varNames[i]);
            basicIndices.push(i);
            found = true;
          }
        }
      }
    }
  });

  // Construir función objetivo de Fase 1: minimizar suma de artificiales
  // Coeficientes: 0 para todas excepto 1 para artificiales
  const phase1ZRow = new Array(n).fill(0);
  for (let i = 0; i < standardForm.artificialVariables; i++) {
    phase1ZRow[artificialStartIdx + i] = 1;
  }

  // Ajustar fila Z para que los costos reducidos de variables básicas sean 0
  // Esto es CRÍTICO: debemos restar las filas correspondientes a las artificiales básicas
  basicIndices.forEach((basicIdx, rowIdx) => {
    if (basicIdx >= artificialStartIdx) {
      // Es una artificial básica, su coeficiente en Z debe ser 1
      // Restamos la fila correspondiente para hacer el costo reducido 0
      const basicCoeff = phase1ZRow[basicIdx];
      if (Math.abs(basicCoeff) > 1e-10) {
        for (let col = 0; col < n; col++) {
          phase1ZRow[col] -= basicCoeff * coefficients[rowIdx][col];
        }
      }
    }
  });

  // Calcular valor inicial de Z (suma de artificiales básicas)
  let zValue = 0;
  basicIndices.forEach((basicIdx, rowIdx) => {
    if (basicIdx >= artificialStartIdx) {
      zValue += rhs[rowIdx]; // Coeficiente es 1 para artificiales
    }
  });

  // Calcular variables no básicas y costos reducidos
  const nonBasicVars: string[] = [];
  const reducedCosts: number[] = [];
  for (let i = 0; i < n; i++) {
    if (!basicIndices.includes(i)) {
      nonBasicVars.push(varNames[i]);
      reducedCosts.push(phase1ZRow[i]);
    }
  }

  // Crear tabla inicial de Fase 1
  let currentTable: SimplexTable = {
    iteration: 0,
    basicVariables: basicVars,
    nonBasicVariables: nonBasicVars,
    coefficients,
    rhs,
    zRow: phase1ZRow,
    zValue,
    reducedCosts,
    isOptimal: false,
    isUnbounded: false,
    isDegenerate: false,
    explanation: 'Fase 1: Tabla inicial. Minimizando suma de variables artificiales.',
  };

  const tables: SimplexTable[] = [currentTable];

  const maxIterations = 100;
  let iteration = 0;

  while (!currentTable.isOptimal && !currentTable.isUnbounded && iteration < maxIterations) {
    // Seleccionar variable entrante
    const enteringVar = selectEnteringVariable(currentTable, 'minimize', varNames, false);
    if (!enteringVar) {
      currentTable = { ...currentTable, isOptimal: true };
      break;
    }
    
    // Verificar si es no acotado
    if (isUnbounded(currentTable, enteringVar, varNames)) {
      currentTable = { ...currentTable, isUnbounded: true };
      break;
    }
    
    // Seleccionar variable saliente
    const leavingVar = selectLeavingVariable(currentTable, enteringVar, varNames, false);
    if (!leavingVar) {
      currentTable = { ...currentTable, isUnbounded: true };
      break;
    }
    
    // Realizar pivote
    currentTable = pivot(currentTable, enteringVar, leavingVar, varNames);
    currentTable.isOptimal = isOptimal(currentTable, 'minimize');
    
    tables.push(currentTable);
    iteration++;

    if (currentTable.isOptimal) break;
    if (currentTable.isUnbounded) break;
  }

  // Verificar si Fase 1 encontró solución factible
  // CORRECCIÓN: El problema es factible si Z* = 0 (suma de artificiales = 0)
  // Si Z* > 0, significa que hay artificiales con valor positivo, por lo tanto es infactible
  const phase1OptimalValue = currentTable.zValue || 0;
  const isFeasible = Math.abs(phase1OptimalValue) < 1e-10;

  if (!isFeasible) {
    return {
      tables,
      phase1Solution: {
        method: 'two-phase',
        tables,
        optimalSolution: {},
        optimalValue: phase1OptimalValue,
        case: 'infeasible',
        explanation: ['Fase 1: No se encontró solución factible. El problema es infactible.'],
        standardForm: standardForm, // Usar el standardForm original
      },
    };
  }

  // Crear solución de Fase 1
  // NOTA: Usamos el standardForm original, no phase1StandardForm (que no existe ahora)
  const phase1Solution: SimplexSolution = {
    method: 'two-phase',
    tables,
    optimalSolution: {},
    optimalValue: phase1OptimalValue,
    case: 'optimal',
    explanation: ['Fase 1 completada. Solución factible encontrada.'],
    standardForm: standardForm, // Usar el standardForm original
  };

  return { tables, phase1Solution };
}

/**
 * Resuelve Fase 2: Optimizar función objetivo original
 */
function solvePhase2(
  problem: GeneralLPProblem,
  phase1Table: SimplexTable,
  standardForm: StandardForm,
  varNames: string[]
): SimplexTable[] {
  // Eliminar columnas de variables artificiales de la tabla final de Fase 1
  const artificialStartIdx =
    standardForm.originalVariableCount +
    standardForm.slackVariables +
    standardForm.surplusVariables;

  // Crear nueva tabla sin artificiales
  const phase2Coefficients = phase1Table.coefficients.map(row =>
    row.slice(0, artificialStartIdx)
  );

  // Actualizar fila Z con la función objetivo original
  const phase2ZRow = new Array(artificialStartIdx).fill(0);
  for (let i = 0; i < standardForm.originalVariableCount; i++) {
    phase2ZRow[i] = problem.objective.coefficients[i];
  }

  // Ajustar fila Z para variables básicas
  phase1Table.basicVariables.forEach((basicVar, rowIdx) => {
    const varIdx = varNames.indexOf(basicVar);
    if (varIdx < artificialStartIdx && varIdx >= 0) {
      const coeff = phase2ZRow[varIdx];
      if (Math.abs(coeff) > 1e-10) {
        for (let col = 0; col < phase2ZRow.length; col++) {
          phase2ZRow[col] -= coeff * phase2Coefficients[rowIdx][col];
        }
      }
    }
  });

  // Calcular Z inicial
  let zValue = problem.objective.constant || 0;
  phase1Table.basicVariables.forEach((basicVar, rowIdx) => {
    const varIdx = varNames.indexOf(basicVar);
    if (varIdx < artificialStartIdx && varIdx >= 0) {
      const coeff = problem.objective.coefficients[varIdx] || 0;
      zValue += coeff * phase1Table.rhs[rowIdx];
    }
  });

  const phase2VarNames = varNames.slice(0, artificialStartIdx);

  const phase2Table: SimplexTable = {
    iteration: 0,
    basicVariables: phase1Table.basicVariables.filter(v =>
      varNames.indexOf(v) < artificialStartIdx
    ),
    nonBasicVariables: phase1Table.nonBasicVariables.filter(v =>
      varNames.indexOf(v) < artificialStartIdx
    ),
    coefficients: phase2Coefficients,
    rhs: [...phase1Table.rhs],
    zRow: phase2ZRow,
    zValue,
    reducedCosts: [],
    isOptimal: false,
    isUnbounded: false,
    isDegenerate: false,
    explanation: 'Fase 2: Iniciando optimización de función objetivo original.',
  };

  // Recalcular costos reducidos
  phase2Table.nonBasicVariables.forEach(varName => {
    const idx = phase2VarNames.indexOf(varName);
    phase2Table.reducedCosts.push(phase2ZRow[idx]);
  });

  const tables: SimplexTable[] = [phase2Table];
  let currentTable = phase2Table;
  const maxIterations = 100;
  let iteration = 0;

  while (!currentTable.isOptimal && !currentTable.isUnbounded && iteration < maxIterations) {
    // Seleccionar variable entrante
    const enteringVar = selectEnteringVariable(currentTable, problem.objective.type, phase2VarNames, false);
    if (!enteringVar) {
      currentTable = { ...currentTable, isOptimal: true };
      break;
    }
    
    // Verificar si es no acotado
    if (isUnbounded(currentTable, enteringVar, phase2VarNames)) {
      currentTable = { ...currentTable, isUnbounded: true };
      break;
    }
    
    // Seleccionar variable saliente
    const leavingVar = selectLeavingVariable(currentTable, enteringVar, phase2VarNames, false);
    if (!leavingVar) {
      currentTable = { ...currentTable, isUnbounded: true };
      break;
    }
    
    // Realizar pivote
    currentTable = pivot(currentTable, enteringVar, leavingVar, phase2VarNames);
    currentTable.isOptimal = isOptimal(currentTable, problem.objective.type);
    
    tables.push(currentTable);
    iteration++;

    if (currentTable.isOptimal) break;
    if (currentTable.isUnbounded) break;
  }

  return tables;
}

/**
 * Resuelve un problema usando el método de Dos Fases
 */
export function solveWithTwoPhase(problem: GeneralLPProblem): SimplexSolution {
  const explanation: string[] = [];
  explanation.push('Método de Dos Fases iniciado.');

  // Convertir a forma estándar
  const standardForm = convertToStandardForm(problem);
  const varNames = generateVariableNames(
    standardForm.originalVariableCount,
    standardForm.slackVariables,
    standardForm.surplusVariables,
    standardForm.artificialVariables
  );

  // Fase 1: Minimizar suma de artificiales
  explanation.push('Fase 1: Minimizando suma de variables artificiales para encontrar solución factible.');
  const { tables: phase1Tables, phase1Solution } = solvePhase1(standardForm, varNames);

  if (!phase1Solution || phase1Solution.case === 'infeasible') {
    return {
      method: 'two-phase',
      tables: phase1Tables,
      optimalSolution: {},
      optimalValue: 0,
      case: 'infeasible',
      phase1Solution,
      explanation,
      standardForm,
    };
  }

  // Fase 2: Optimizar función objetivo original
  explanation.push('Fase 2: Optimizando función objetivo original.');
  const phase2Tables = solvePhase2(
    problem,
    phase1Tables[phase1Tables.length - 1],
    standardForm,
    varNames
  );

  const finalTable = phase2Tables[phase2Tables.length - 1];
  const phase2VarNames = varNames.slice(
    0,
    standardForm.originalVariableCount +
      standardForm.slackVariables +
      standardForm.surplusVariables
  );

  // Extraer solución óptima
  const optimalSolution: { [variable: string]: number } = {};
  phase2VarNames.forEach(varName => {
    const basicIdx = finalTable.basicVariables.indexOf(varName);
    if (basicIdx !== -1) {
      optimalSolution[varName] = finalTable.rhs[basicIdx];
    } else {
      optimalSolution[varName] = 0;
    }
  });

  const optimalValue = finalTable.zValue || 0;

  let caseType: 'optimal' | 'unbounded' | 'infeasible' | 'multiple' | 'degenerate' = 'optimal';
  if (finalTable.isUnbounded) {
    caseType = 'unbounded';
  } else if (finalTable.isDegenerate) {
    caseType = 'degenerate';
  }

  explanation.push(`Solución óptima encontrada. Valor: ${optimalValue.toFixed(2)}`);

  return {
    method: 'two-phase',
    tables: [...phase1Tables, ...phase2Tables],
    optimalSolution,
    optimalValue,
    case: caseType,
    phase1Solution,
    explanation,
    standardForm,
  };
}

