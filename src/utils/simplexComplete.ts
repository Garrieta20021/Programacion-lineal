/**
 * ===========================================================
 * MÓDULO COMPLETO DEL MÉTODO SIMPLEX - RECONSTRUCCIÓN TOTAL
 * ===========================================================
 * 
 * Implementación robusta y completa del método Simplex que maneja:
 * - Maximización y minimización
 * - Restricciones <=, >=, =
 * - Variables artificiales (método de dos fases)
 * - Degeneración y regla de Bland (anti-ciclado)
 * - Detección de casos especiales (no acotado, múltiples soluciones, infactible)
 * - Precisión numérica con tolerancias
 * - Problemas grandes (10x10 o más)
 * - Conversión de problemas de transporte a LP
 * 
 * @version 3.0 - Reconstrucción completa
 */

import {
  GeneralLPProblem,
  StandardForm,
  SimplexTable,
  SimplexSolution,
  StandardConstraint,
  ObjectiveType,
  ConstraintOperator,
} from '../types/simplex';
import { TransportationProblem } from '../types';
import { calculateAdaptiveEpsilon, detectNumericalIssues, needsScaling } from './numericalStability';

// ===========================================================
// CONSTANTES Y CONFIGURACIÓN
// ===========================================================

const EPSILON = 1e-10; // Tolerancia base para comparaciones numéricas
const MAX_ITERATIONS = 1000; // Límite de iteraciones para evitar ciclos infinitos
const PRECISION = 12; // Precisión decimal para redondeo
const SMALL_NUMBER_THRESHOLD = 1e-8; // Umbral para detectar pivotes muy pequeños

// ===========================================================
// UTILIDADES NUMÉRICAS
// ===========================================================

/**
 * Redondea un número a una precisión razonable para evitar errores de punto flotante
 */
function roundToPrecision(num: number, precision: number = PRECISION): number {
  if (Math.abs(num) < EPSILON) return 0;
  const factor = Math.pow(10, precision);
  return Math.round(num * factor) / factor;
}

/**
 * Compara dos números con tolerancia
 * MEJORA: Usa tolerancia adaptativa si se proporcionan valores de contexto
 */
function isEqual(a: number, b: number, contextValues?: number[]): boolean {
  const tolerance = contextValues 
    ? calculateAdaptiveEpsilon(contextValues)
    : EPSILON;
  return Math.abs(a - b) < tolerance;
}

/**
 * Verifica si un número es positivo (considerando tolerancia)
 */
function isPositive(num: number): boolean {
  return num > EPSILON;
}

/**
 * Verifica si un número es negativo (considerando tolerancia)
 */
function isNegative(num: number): boolean {
  return num < -EPSILON;
}

/**
 * Verifica si un número es cero (considerando tolerancia)
 */
function isZero(num: number): boolean {
  return Math.abs(num) < EPSILON;
}

/**
 * Verifica si un número es no negativo
 */
function isNonNegative(num: number): boolean {
  return num >= -EPSILON;
}

// ===========================================================
// CONVERSIÓN A FORMA ESTÁNDAR
// ===========================================================

/**
 * Convierte un problema de PL a forma estándar
 * 
 * Forma estándar:
 * - Todas las restricciones son igualdades (=)
 * - Todas las variables son no negativas (>= 0)
 * - Función objetivo en forma canónica
 * 
 * @param problem - Problema de PL en forma general
 * @returns Problema en forma estándar con variables de holgura, exceso y artificiales
 */
export function convertToStandardForm(problem: GeneralLPProblem): StandardForm {
  const n = problem.objective.coefficients.length;
  const m = problem.constraints.length;
  
  // Validar entrada
  if (n === 0) {
    throw new Error('El problema debe tener al menos una variable');
  }
  
  if (m === 0) {
    throw new Error('El problema debe tener al menos una restricción');
  }
  
  // Verificar que todas las restricciones tengan el mismo número de coeficientes
  for (const constraint of problem.constraints) {
    if (constraint.coefficients.length !== n) {
      throw new Error(
        `Restricción ${constraint.id || 'sin ID'} tiene ${constraint.coefficients.length} ` +
        `coeficientes, pero se esperaban ${n}`
      );
    }
  }
  
  // Contar variables adicionales necesarias
  let slackCount = 0;
  let surplusCount = 0;
  let artificialCount = 0;
  
  problem.constraints.forEach(constraint => {
    if (constraint.operator === '<=') {
      slackCount++;
    } else if (constraint.operator === '>=') {
      surplusCount++;
      artificialCount++; // Necesitamos artificial para >=
    } else if (constraint.operator === '=') {
      artificialCount++; // Necesitamos artificial para =
    }
  });
  
  const totalVars = n + slackCount + surplusCount + artificialCount;
  
  // Construir restricciones en forma estándar
  const standardConstraints: StandardConstraint[] = [];
  let slackIdx = 0;
  let surplusIdx = 0;
  let artificialIdx = 0;
  
  problem.constraints.forEach((constraint, idx) => {
    const newCoefficients = new Array(totalVars).fill(0);
    
    // Copiar coeficientes originales
    for (let i = 0; i < n; i++) {
      newCoefficients[i] = roundToPrecision(constraint.coefficients[i]);
    }
    
    if (constraint.operator === '<=') {
      // Agregar variable de holgura: x + s = b
      const slackPos = n + slackIdx;
      newCoefficients[slackPos] = 1;
      slackIdx++;
    } else if (constraint.operator === '>=') {
      // Agregar variable de exceso y artificial: x - e + a = b
      const surplusPos = n + slackCount + surplusIdx;
      const artificialPos = n + slackCount + surplusCount + artificialIdx;
      newCoefficients[surplusPos] = -1; // Exceso (negativo)
      newCoefficients[artificialPos] = 1; // Artificial (positivo)
      surplusIdx++;
      artificialIdx++;
    } else if (constraint.operator === '=') {
      // Agregar solo variable artificial: x + a = b
      const artificialPos = n + slackCount + surplusCount + artificialIdx;
      newCoefficients[artificialPos] = 1;
      artificialIdx++;
    }
    
    standardConstraints.push({
      id: constraint.id || `R${idx + 1}`,
      coefficients: newCoefficients.map(c => roundToPrecision(c)),
      rhs: roundToPrecision(constraint.rhs),
      operator: '=',
      label: constraint.label,
    });
  });
  
  // Construir función objetivo en forma estándar
  const objectiveCoefficients = new Array(totalVars).fill(0);
  
  // Copiar coeficientes originales
  for (let i = 0; i < n; i++) {
    objectiveCoefficients[i] = roundToPrecision(problem.objective.coefficients[i]);
  }
  
  // Variables de holgura y exceso tienen coeficiente 0
  // Variables artificiales se manejan en Fase 1 (no aquí)
  
  return {
    objective: {
      type: problem.objective.type,
      coefficients: objectiveCoefficients.map(c => roundToPrecision(c)),
      constant: roundToPrecision(problem.objective.constant || 0),
    },
    constraints: standardConstraints,
    slackVariables: slackCount,
    surplusVariables: surplusCount,
    artificialVariables: artificialCount,
    originalVariableCount: n,
    totalVariableCount: totalVars,
  };
}

/**
 * Genera nombres de variables
 */
export function generateVariableNames(
  originalCount: number,
  slackCount: number,
  surplusCount: number,
  artificialCount: number
): string[] {
  const names: string[] = [];
  
  // Variables originales: x1, x2, ..., xn
  for (let i = 0; i < originalCount; i++) {
    names.push(`x${i + 1}`);
  }
  
  // Variables de holgura: s1, s2, ..., sm
  for (let i = 0; i < slackCount; i++) {
    names.push(`s${i + 1}`);
  }
  
  // Variables de exceso: e1, e2, ..., ek
  for (let i = 0; i < surplusCount; i++) {
    names.push(`e${i + 1}`);
  }
  
  // Variables artificiales: a1, a2, ..., al
  for (let i = 0; i < artificialCount; i++) {
    names.push(`a${i + 1}`);
  }
  
  return names;
}

// ===========================================================
// CONSTRUCCIÓN DE TABLA INICIAL
// ===========================================================

/**
 * Construye la tabla inicial del Simplex
 * 
 * @param standardForm - Problema en forma estándar
 * @param phase1Objective - Si es Fase 1, los coeficientes de la FO de Fase 1
 * @returns Tabla inicial del Simplex
 */
export function buildInitialTableau(
  standardForm: StandardForm,
  phase1Objective?: number[]
): SimplexTable {
  const m = standardForm.constraints.length;
  const n = standardForm.totalVariableCount;
  const varNames = generateVariableNames(
    standardForm.originalVariableCount,
    standardForm.slackVariables,
    standardForm.surplusVariables,
    standardForm.artificialVariables
  );
  
  // Construir matriz de coeficientes
  const coefficients: number[][] = [];
  const rhs: number[] = [];
  
  standardForm.constraints.forEach(constraint => {
    coefficients.push(constraint.coefficients.map(c => roundToPrecision(c)));
    rhs.push(roundToPrecision(constraint.rhs));
  });
  
  // Identificar variables básicas iniciales
  // Buscar columnas que formen una base canónica (matriz identidad)
  const basicVars: string[] = [];
  const basicIndices: number[] = [];
  const usedRows = new Set<number>();
  
  // Primero buscar artificiales (prioridad para Fase 1)
  const artificialStartIdx = 
    standardForm.originalVariableCount +
    standardForm.slackVariables +
    standardForm.surplusVariables;
  
  // Buscar artificiales
  for (let col = artificialStartIdx; col < n; col++) {
    for (let row = 0; row < m; row++) {
      if (usedRows.has(row)) continue;
      
      // Verificar si esta columna forma una base canónica
      if (isEqual(coefficients[row][col], 1)) {
        let isCanonical = true;
        for (let otherRow = 0; otherRow < m; otherRow++) {
          if (otherRow !== row && !isZero(coefficients[otherRow][col])) {
            isCanonical = false;
            break;
          }
        }
        
        if (isCanonical) {
          basicVars.push(varNames[col]);
          basicIndices.push(col);
          usedRows.add(row);
          break;
        }
      }
    }
  }
  
  // Luego buscar holguras
  const slackStartIdx = standardForm.originalVariableCount;
  const slackEndIdx = slackStartIdx + standardForm.slackVariables;
  
  for (let col = slackStartIdx; col < slackEndIdx; col++) {
    for (let row = 0; row < m; row++) {
      if (usedRows.has(row)) continue;
      
      if (isEqual(coefficients[row][col], 1)) {
        let isCanonical = true;
        for (let otherRow = 0; otherRow < m; otherRow++) {
          if (otherRow !== row && !isZero(coefficients[otherRow][col])) {
            isCanonical = false;
            break;
          }
        }
        
        if (isCanonical) {
          basicVars.push(varNames[col]);
          basicIndices.push(col);
          usedRows.add(row);
          break;
        }
      }
    }
  }
  
  // Si aún faltan variables básicas, buscar en cualquier columna
  if (basicVars.length < m) {
    for (let row = 0; row < m; row++) {
      if (usedRows.has(row)) continue;
      
      for (let col = 0; col < n; col++) {
        if (basicIndices.includes(col)) continue;
        
        if (isEqual(coefficients[row][col], 1)) {
          let isCanonical = true;
          for (let otherRow = 0; otherRow < m; otherRow++) {
            if (otherRow !== row && !isZero(coefficients[otherRow][col])) {
              isCanonical = false;
              break;
            }
          }
          
          if (isCanonical) {
            basicVars.push(varNames[col]);
            basicIndices.push(col);
            usedRows.add(row);
            break;
          }
        }
      }
    }
  }
  
  // Si aún faltan, usar las primeras columnas disponibles (caso degenerado)
  if (basicVars.length < m) {
    for (let row = 0; row < m; row++) {
      if (usedRows.has(row)) {
        // Ya tiene variable básica
        continue;
      }
      
      // Buscar cualquier columna con coeficiente no cero
      for (let col = 0; col < n; col++) {
        if (basicIndices.includes(col)) continue;
        
        if (!isZero(coefficients[row][col])) {
          // Normalizar esta fila para hacer el coeficiente 1
          const pivot = coefficients[row][col];
          for (let j = 0; j < n; j++) {
            coefficients[row][j] = roundToPrecision(coefficients[row][j] / pivot);
          }
          rhs[row] = roundToPrecision(rhs[row] / pivot);
          
          // Eliminar de otras filas
          for (let otherRow = 0; otherRow < m; otherRow++) {
            if (otherRow !== row) {
              const factor = coefficients[otherRow][col];
              for (let j = 0; j < n; j++) {
                coefficients[otherRow][j] = roundToPrecision(
                  coefficients[otherRow][j] - factor * coefficients[row][j]
                );
              }
              rhs[otherRow] = roundToPrecision(rhs[otherRow] - factor * rhs[row]);
            }
          }
          
          basicVars.push(varNames[col]);
          basicIndices.push(col);
          usedRows.add(row);
          break;
        }
      }
    }
  }
  
  // Construir fila Z inicial
  const zRow = phase1Objective 
    ? [...phase1Objective].map(c => roundToPrecision(c))
    : [...standardForm.objective.coefficients].map(c => roundToPrecision(c));
  
  // Ajustar fila Z para que los costos reducidos de variables básicas sean 0
  basicIndices.forEach((basicIdx, rowIdx) => {
    const basicCoeff = zRow[basicIdx];
    if (!isZero(basicCoeff)) {
      for (let col = 0; col < n; col++) {
        zRow[col] = roundToPrecision(zRow[col] - basicCoeff * coefficients[rowIdx][col]);
      }
    }
  });
  
  // Calcular valor inicial de Z
  let zValue = standardForm.objective.constant || 0;
  basicIndices.forEach((basicIdx, rowIdx) => {
    const coeff = phase1Objective 
      ? phase1Objective[basicIdx]
      : standardForm.objective.coefficients[basicIdx];
    zValue += coeff * rhs[rowIdx];
  });
  zValue = roundToPrecision(zValue);
  
  // Calcular variables no básicas y costos reducidos
  const nonBasicVars: string[] = [];
  const reducedCosts: number[] = [];
  
  for (let i = 0; i < n; i++) {
    if (!basicIndices.includes(i)) {
      nonBasicVars.push(varNames[i]);
      reducedCosts.push(roundToPrecision(zRow[i]));
    }
  }
  
  // Verificar degeneración (algún RHS es cero)
  const isDegenerate = rhs.some(val => isZero(val));
  
  return {
    iteration: 0,
    basicVariables: basicVars,
    nonBasicVariables: nonBasicVars,
    coefficients: coefficients.map(row => row.map(c => roundToPrecision(c))),
    rhs: rhs.map(r => roundToPrecision(r)),
    zRow: zRow.map(z => roundToPrecision(z)),
    zValue: roundToPrecision(zValue),
    reducedCosts: reducedCosts.map(rc => roundToPrecision(rc)),
    isOptimal: false,
    isUnbounded: false,
    isDegenerate,
    explanation: phase1Objective 
      ? 'Fase 1: Tabla inicial. Minimizando suma de variables artificiales.'
      : 'Tabla inicial del método Simplex. Variables básicas identificadas.',
  };
}

// ===========================================================
// SELECCIÓN DE VARIABLES
// ===========================================================

/**
 * Selecciona la variable entrante usando regla estándar o Bland
 * 
 * @param table - Tabla Simplex actual
 * @param objectiveType - Tipo de objetivo (maximize o minimize)
 * @param varNames - Nombres de variables
 * @param useBland - Si usar regla de Bland (anti-ciclado)
 * @returns Nombre de la variable entrante o null si es óptima
 */
export function selectEnteringVariable(
  table: SimplexTable,
  objectiveType: ObjectiveType,
  varNames: string[],
  useBland: boolean = false
): string | null {
  if (useBland) {
    // Regla de Bland: seleccionar la variable no básica con menor índice
    // que tenga costo reducido positivo (max) o negativo (min)
    for (let i = 0; i < varNames.length; i++) {
      const varName = varNames[i];
      if (table.basicVariables.includes(varName)) continue;
      
      const idx = varNames.indexOf(varName);
      const reducedCost = table.zRow[idx];
      
      if (objectiveType === 'maximize' && isPositive(reducedCost)) {
        return varName;
      } else if (objectiveType === 'minimize' && isNegative(reducedCost)) {
        return varName;
      }
    }
    return null; // Óptima
  } else {
    // Regla estándar: seleccionar la variable con mayor costo reducido positivo (max)
    // o menor costo reducido negativo (min)
    let bestVar: string | null = null;
    let bestValue = objectiveType === 'maximize' ? -Infinity : Infinity;
    
    table.nonBasicVariables.forEach(varName => {
      const idx = varNames.indexOf(varName);
      if (idx === -1) return;
      
      const reducedCost = table.zRow[idx];
      
      if (objectiveType === 'maximize' && isPositive(reducedCost)) {
        if (reducedCost > bestValue) {
          bestValue = reducedCost;
          bestVar = varName;
        }
      } else if (objectiveType === 'minimize' && isNegative(reducedCost)) {
        if (reducedCost < bestValue) {
          bestValue = reducedCost;
          bestVar = varName;
        }
      }
    });
    
    return bestVar;
  }
}

/**
 * Selecciona la variable saliente usando la regla del cociente mínimo
 * MEJORADO: Pivoteo parcial para estabilidad numérica
 * 
 * @param table - Tabla Simplex actual
 * @param enteringVarName - Nombre de la variable entrante
 * @param varNames - Nombres de variables
 * @param useBland - Si usar regla de Bland (anti-ciclado)
 * @param usePartialPivoting - Si usar pivoteo parcial (mejor estabilidad)
 * @returns Nombre de la variable saliente o null si no acotado
 */
export function selectLeavingVariable(
  table: SimplexTable,
  enteringVarName: string,
  varNames: string[],
  useBland: boolean = false,
  usePartialPivoting: boolean = false
): string | null {
  const enteringIdx = varNames.indexOf(enteringVarName);
  if (enteringIdx === -1) return null;
  
  let minRatio = Infinity;
  let leavingRow = -1;
  const candidates: number[] = []; // Para regla de Bland
  let bestPivotValue = 0; // Para pivoteo parcial
  
  for (let row = 0; row < table.coefficients.length; row++) {
    const coeff = table.coefficients[row][enteringIdx];
    
    if (isPositive(coeff)) {
      const ratio = table.rhs[row] / coeff;
      
      if (isNonNegative(ratio)) {
        // MEJORA: Pivoteo parcial - preferir pivotes con mayor valor absoluto
        if (usePartialPivoting) {
          const pivotValue = Math.abs(coeff);
          // Si el ratio es igual (dentro de tolerancia), preferir mayor pivote
          if (Math.abs(ratio - minRatio) < EPSILON) {
            if (pivotValue > bestPivotValue) {
              minRatio = ratio;
              leavingRow = row;
              bestPivotValue = pivotValue;
            }
          } else if (ratio < minRatio - EPSILON) {
            minRatio = ratio;
            leavingRow = row;
            bestPivotValue = pivotValue;
          }
        } else {
          // Comportamiento estándar
          if (ratio < minRatio + EPSILON) {
            if (useBland) {
              // Guardar todos los candidatos con el mismo ratio mínimo
              if (ratio < minRatio - EPSILON) {
                minRatio = ratio;
                candidates.length = 0;
              }
              candidates.push(row);
            } else {
              if (ratio < minRatio - EPSILON) {
                minRatio = ratio;
                leavingRow = row;
              }
            }
          }
        }
      }
    }
  }
  
  if (useBland && candidates.length > 0 && !usePartialPivoting) {
    // Regla de Bland: seleccionar la variable básica con menor índice
    let bestVarIdx = Infinity;
    for (const row of candidates) {
      const basicVar = table.basicVariables[row];
      const varIdx = varNames.indexOf(basicVar);
      if (varIdx < bestVarIdx) {
        bestVarIdx = varIdx;
        leavingRow = row;
      }
    }
  }
  
  if (leavingRow === -1) {
    return null; // No acotado
  }
  
  return table.basicVariables[leavingRow];
}

// ===========================================================
// OPERACIÓN PIVOTE
// ===========================================================

/**
 * Realiza la operación de pivote
 * 
 * @param table - Tabla Simplex actual
 * @param enteringVarName - Nombre de la variable entrante
 * @param leavingVarName - Nombre de la variable saliente
 * @param varNames - Nombres de variables
 * @returns Nueva tabla después del pivote
 */
export function pivot(
  table: SimplexTable,
  enteringVarName: string,
  leavingVarName: string,
  varNames: string[]
): SimplexTable {
  const enteringIdx = varNames.indexOf(enteringVarName);
  const leavingRow = table.basicVariables.indexOf(leavingVarName);
  
  if (enteringIdx === -1 || leavingRow === -1) {
    throw new Error('Variable entrante o saliente no encontrada');
  }
  
  // Crear copias de los datos
  const newCoefficients = table.coefficients.map(row => [...row]);
  const newRhs = [...table.rhs];
  const newZRow = [...table.zRow];
  
  // MEJORA: Pivoteo parcial - seleccionar mejor pivote si es necesario
  // (Para estabilidad numérica, podríamos buscar el pivote con mayor valor absoluto)
  const pivotElement = newCoefficients[leavingRow][enteringIdx];
  
  if (isZero(pivotElement)) {
    throw new Error('Elemento pivote es cero');
  }
  
  // MEJORA: Verificar estabilidad del pivote
  if (Math.abs(pivotElement) < SMALL_NUMBER_THRESHOLD) {
    // Pivote muy pequeño puede causar problemas numéricos
    // En una implementación avanzada, buscaríamos un pivote mejor
  }
  
  // Normalizar fila pivote
  for (let col = 0; col < newCoefficients[leavingRow].length; col++) {
    newCoefficients[leavingRow][col] = roundToPrecision(
      newCoefficients[leavingRow][col] / pivotElement
    );
  }
  newRhs[leavingRow] = roundToPrecision(newRhs[leavingRow] / pivotElement);
  
  // Eliminación gaussiana en otras filas
  for (let row = 0; row < newCoefficients.length; row++) {
    if (row !== leavingRow) {
      const factor = newCoefficients[row][enteringIdx];
      for (let col = 0; col < newCoefficients[row].length; col++) {
        newCoefficients[row][col] = roundToPrecision(
          newCoefficients[row][col] - factor * newCoefficients[leavingRow][col]
        );
      }
      newRhs[row] = roundToPrecision(newRhs[row] - factor * newRhs[leavingRow]);
    }
  }
  
  // Actualizar fila Z
  const zFactor = newZRow[enteringIdx];
  for (let col = 0; col < newZRow.length; col++) {
    newZRow[col] = roundToPrecision(newZRow[col] - zFactor * newCoefficients[leavingRow][col]);
  }
  const zConstant = roundToPrecision(table.zValue - zFactor * newRhs[leavingRow]);
  
  // Actualizar variables básicas
  const newBasicVars = [...table.basicVariables];
  newBasicVars[leavingRow] = enteringVarName;
  
  const newNonBasicVars = table.nonBasicVariables.filter(v => v !== enteringVarName);
  newNonBasicVars.push(leavingVarName);
  
  // Recalcular costos reducidos
  const newReducedCosts: number[] = [];
  newNonBasicVars.forEach(varName => {
    const idx = varNames.indexOf(varName);
    newReducedCosts.push(roundToPrecision(newZRow[idx]));
  });
  
  // Verificar degeneración
  const isDegenerate = newRhs.some(val => isZero(val));
  
  return {
    iteration: table.iteration + 1,
    basicVariables: newBasicVars,
    nonBasicVariables: newNonBasicVars,
    coefficients: newCoefficients.map(row => row.map(c => roundToPrecision(c))),
    rhs: newRhs.map(r => roundToPrecision(r)),
    zRow: newZRow.map(z => roundToPrecision(z)),
    zValue: roundToPrecision(zConstant),
    reducedCosts: newReducedCosts.map(rc => roundToPrecision(rc)),
    enteringVariable: enteringVarName,
    leavingVariable: leavingVarName,
    pivotElement: { row: leavingRow, col: enteringIdx },
    isOptimal: false,
    isUnbounded: false,
    isDegenerate,
    explanation: `Iteración ${table.iteration + 1}: Variable entrante: ${enteringVarName}, Variable saliente: ${leavingVarName}.`,
  };
}

// ===========================================================
// DETECCIÓN DE CASOS ESPECIALES
// ===========================================================

/**
 * Verifica si la solución es óptima
 * 
 * @param table - Tabla Simplex
 * @param objectiveType - Tipo de objetivo
 * @returns true si es óptima
 */
export function isOptimal(
  table: SimplexTable,
  objectiveType: ObjectiveType
): boolean {
  if (objectiveType === 'maximize') {
    // Para maximización: todos los costos reducidos deben ser <= 0
    return table.reducedCosts.every(rc => isNonNegative(-rc));
  } else {
    // Para minimización: todos los costos reducidos deben ser >= 0
    return table.reducedCosts.every(rc => isNonNegative(rc));
  }
}

/**
 * Verifica si el problema es no acotado
 * 
 * @param table - Tabla Simplex
 * @param enteringVarName - Variable entrante
 * @param varNames - Nombres de variables
 * @returns true si es no acotado
 */
export function isUnbounded(
  table: SimplexTable,
  enteringVarName: string,
  varNames: string[]
): boolean {
  const enteringIdx = varNames.indexOf(enteringVarName);
  if (enteringIdx === -1) return false;
  
  // Si todos los coeficientes en la columna entrante son <= 0, es no acotado
  return table.coefficients.every(row => isNonNegative(-row[enteringIdx]));
}

/**
 * Verifica si hay múltiples soluciones
 * 
 * @param table - Tabla Simplex final
 * @param objectiveType - Tipo de objetivo
 * @param varNames - Nombres de variables
 * @returns true si hay múltiples soluciones
 */
export function hasMultipleSolutions(
  table: SimplexTable,
  objectiveType: ObjectiveType,
  varNames: string[]
): boolean {
  if (!isOptimal(table, objectiveType)) return false;
  
  // Hay múltiples soluciones si alguna variable no básica tiene costo reducido = 0
  return table.nonBasicVariables.some(varName => {
    const idx = varNames.indexOf(varName);
    return idx !== -1 && isZero(table.zRow[idx]);
  });
}

// ===========================================================
// MÉTODO DE DOS FASES
// ===========================================================

/**
 * Resuelve Fase 1: Minimizar suma de variables artificiales
 */
function solvePhase1(
  standardForm: StandardForm,
  varNames: string[]
): { tables: SimplexTable[]; phase1Solution: SimplexSolution | undefined } {
  const m = standardForm.constraints.length;
  const n = standardForm.totalVariableCount;
  const artificialStartIdx =
    standardForm.originalVariableCount +
    standardForm.slackVariables +
    standardForm.surplusVariables;

  // Construir matriz de coeficientes (ya está en forma estándar)
  const coefficients: number[][] = [];
  standardForm.constraints.forEach(constraint => {
    coefficients.push(constraint.coefficients.map(c => roundToPrecision(c)));
  });

  // Construir RHS
  const rhs = standardForm.constraints.map(c => roundToPrecision(c.rhs));

  // Identificar variables básicas iniciales (artificiales y holguras)
  const basicVars: string[] = [];
  const basicIndices: number[] = [];
  const usedRows = new Set<number>();

  // Buscar artificiales primero
  for (let col = artificialStartIdx; col < n; col++) {
    for (let row = 0; row < m; row++) {
      if (usedRows.has(row)) continue;
      
      if (isEqual(coefficients[row][col], 1)) {
        let isCanonical = true;
        for (let otherRow = 0; otherRow < m; otherRow++) {
          if (otherRow !== row && !isZero(coefficients[otherRow][col])) {
            isCanonical = false;
            break;
          }
        }
        if (isCanonical) {
          basicVars.push(varNames[col]);
          basicIndices.push(col);
          usedRows.add(row);
          break;
        }
      }
    }
  }

  // Buscar holguras
  const slackStartIdx = standardForm.originalVariableCount;
  const slackEndIdx = slackStartIdx + standardForm.slackVariables;
  
  for (let col = slackStartIdx; col < slackEndIdx; col++) {
    for (let row = 0; row < m; row++) {
      if (usedRows.has(row)) continue;
      
      if (isEqual(coefficients[row][col], 1)) {
        let isCanonical = true;
        for (let otherRow = 0; otherRow < m; otherRow++) {
          if (otherRow !== row && !isZero(coefficients[otherRow][col])) {
            isCanonical = false;
            break;
          }
        }
        if (isCanonical) {
          basicVars.push(varNames[col]);
          basicIndices.push(col);
          usedRows.add(row);
          break;
        }
      }
    }
  }

  // Construir función objetivo de Fase 1: minimizar suma de artificiales
  const phase1ZRow = new Array(n).fill(0);
  for (let i = 0; i < standardForm.artificialVariables; i++) {
    phase1ZRow[artificialStartIdx + i] = 1;
  }

  // Ajustar fila Z para que los costos reducidos de variables básicas sean 0
  basicIndices.forEach((basicIdx, rowIdx) => {
    if (basicIdx >= artificialStartIdx) {
      const basicCoeff = phase1ZRow[basicIdx];
      if (!isZero(basicCoeff)) {
        for (let col = 0; col < n; col++) {
          phase1ZRow[col] = roundToPrecision(
            phase1ZRow[col] - basicCoeff * coefficients[rowIdx][col]
          );
        }
      }
    }
  });

  // Calcular valor inicial de Z (suma de artificiales básicas)
  let zValue = 0;
  basicIndices.forEach((basicIdx, rowIdx) => {
    if (basicIdx >= artificialStartIdx) {
      zValue += rhs[rowIdx];
    }
  });
  zValue = roundToPrecision(zValue);

  // Calcular variables no básicas y costos reducidos
  const nonBasicVars: string[] = [];
  const reducedCosts: number[] = [];
  for (let i = 0; i < n; i++) {
    if (!basicIndices.includes(i)) {
      nonBasicVars.push(varNames[i]);
      reducedCosts.push(roundToPrecision(phase1ZRow[i]));
    }
  }

  // Crear tabla inicial de Fase 1
  let currentTable: SimplexTable = {
    iteration: 0,
    basicVariables: basicVars,
    nonBasicVariables: nonBasicVars,
    coefficients: coefficients.map(row => row.map(c => roundToPrecision(c))),
    rhs: rhs.map(r => roundToPrecision(r)),
    zRow: phase1ZRow.map(z => roundToPrecision(z)),
    zValue: roundToPrecision(zValue),
    reducedCosts: reducedCosts.map(rc => roundToPrecision(rc)),
    isOptimal: false,
    isUnbounded: false,
    isDegenerate: rhs.some(val => isZero(val)),
    explanation: 'Fase 1: Tabla inicial. Minimizando suma de variables artificiales.',
  };

  const tables: SimplexTable[] = [currentTable];
  let iteration = 0;
  let useBland = currentTable.isDegenerate;
  const visitedStates = new Set<string>();

  while (!currentTable.isOptimal && !currentTable.isUnbounded && iteration < MAX_ITERATIONS) {
    // Detectar ciclos
    const stateKey = JSON.stringify({
      basic: currentTable.basicVariables.sort(),
      zRow: currentTable.zRow.map(z => roundToPrecision(z, 6)),
    });
    if (visitedStates.has(stateKey)) {
      useBland = true; // Activar Bland si detectamos ciclo
    }
    visitedStates.add(stateKey);

    const enteringVar = selectEnteringVariable(
      currentTable,
      'minimize',
      varNames,
      useBland
    );

    if (!enteringVar) {
      currentTable = { ...currentTable, isOptimal: true };
      break;
    }

    if (isUnbounded(currentTable, enteringVar, varNames)) {
      currentTable = { ...currentTable, isUnbounded: true };
      break;
    }

    const leavingVar = selectLeavingVariable(
      currentTable,
      enteringVar,
      varNames,
      useBland
    );

    if (!leavingVar) {
      currentTable = { ...currentTable, isUnbounded: true };
      break;
    }

    currentTable = pivot(currentTable, enteringVar, leavingVar, varNames);
    currentTable.isOptimal = isOptimal(currentTable, 'minimize');
    
    tables.push(currentTable);
    iteration++;

    if (currentTable.isOptimal) break;
    if (currentTable.isUnbounded) break;
  }

  // Verificar factibilidad
  const phase1OptimalValue = currentTable.zValue || 0;
  const isFeasible = isZero(phase1OptimalValue);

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
        standardForm,
      },
    };
  }

  // Crear solución de Fase 1
  const phase1Solution: SimplexSolution = {
    method: 'two-phase',
    tables,
    optimalSolution: {},
    optimalValue: phase1OptimalValue,
    case: 'optimal',
    explanation: ['Fase 1 completada. Solución factible encontrada.'],
    standardForm,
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
  const artificialStartIdx =
    standardForm.originalVariableCount +
    standardForm.slackVariables +
    standardForm.surplusVariables;

  // Crear nueva tabla sin artificiales
  const phase2Coefficients = phase1Table.coefficients.map(row =>
    row.slice(0, artificialStartIdx).map(c => roundToPrecision(c))
  );

  // Actualizar fila Z con la función objetivo original
  const phase2ZRow = new Array(artificialStartIdx).fill(0);
  for (let i = 0; i < standardForm.originalVariableCount; i++) {
    phase2ZRow[i] = roundToPrecision(problem.objective.coefficients[i]);
  }

  // Ajustar fila Z para variables básicas
  phase1Table.basicVariables.forEach((basicVar, rowIdx) => {
    const varIdx = varNames.indexOf(basicVar);
    if (varIdx < artificialStartIdx && varIdx >= 0) {
      const coeff = phase2ZRow[varIdx];
      if (!isZero(coeff)) {
        for (let col = 0; col < phase2ZRow.length; col++) {
          phase2ZRow[col] = roundToPrecision(
            phase2ZRow[col] - coeff * phase2Coefficients[rowIdx][col]
          );
        }
      }
    }
  });

  // Calcular Z inicial
  let zValue = roundToPrecision(problem.objective.constant || 0);
  phase1Table.basicVariables.forEach((basicVar, rowIdx) => {
    const varIdx = varNames.indexOf(basicVar);
    if (varIdx < artificialStartIdx && varIdx >= 0) {
      const coeff = problem.objective.coefficients[varIdx] || 0;
      zValue = roundToPrecision(zValue + coeff * phase1Table.rhs[rowIdx]);
    }
  });

  const phase2VarNames = varNames.slice(0, artificialStartIdx);

  // Filtrar variables básicas y no básicas (solo las no artificiales)
  const phase2BasicVars = phase1Table.basicVariables.filter(v =>
    varNames.indexOf(v) < artificialStartIdx
  );
  const phase2NonBasicVars = phase1Table.nonBasicVariables.filter(v =>
    varNames.indexOf(v) < artificialStartIdx
  );

  // Recalcular costos reducidos
  const phase2ReducedCosts: number[] = [];
  phase2NonBasicVars.forEach(varName => {
    const idx = phase2VarNames.indexOf(varName);
    phase2ReducedCosts.push(roundToPrecision(phase2ZRow[idx]));
  });

  const phase2Table: SimplexTable = {
    iteration: 0,
    basicVariables: phase2BasicVars,
    nonBasicVariables: phase2NonBasicVars,
    coefficients: phase2Coefficients,
    rhs: phase1Table.rhs.map(r => roundToPrecision(r)),
    zRow: phase2ZRow.map(z => roundToPrecision(z)),
    zValue: roundToPrecision(zValue),
    reducedCosts: phase2ReducedCosts.map(rc => roundToPrecision(rc)),
    isOptimal: false,
    isUnbounded: false,
    isDegenerate: phase1Table.rhs.some(val => isZero(val)),
    explanation: 'Fase 2: Iniciando optimización de función objetivo original.',
  };

  const tables: SimplexTable[] = [phase2Table];
  let currentTable = phase2Table;
  let iteration = 0;
  let useBland = currentTable.isDegenerate;
  const visitedStates = new Set<string>();

  while (!currentTable.isOptimal && !currentTable.isUnbounded && iteration < MAX_ITERATIONS) {
    // Detectar ciclos
    const stateKey = JSON.stringify({
      basic: currentTable.basicVariables.sort(),
      zRow: currentTable.zRow.map(z => roundToPrecision(z, 6)),
    });
    if (visitedStates.has(stateKey)) {
      useBland = true;
    }
    visitedStates.add(stateKey);

    const enteringVar = selectEnteringVariable(
      currentTable,
      problem.objective.type,
      phase2VarNames,
      useBland
    );

    if (!enteringVar) {
      currentTable = { ...currentTable, isOptimal: true };
      break;
    }

    if (isUnbounded(currentTable, enteringVar, phase2VarNames)) {
      currentTable = { ...currentTable, isUnbounded: true };
      break;
    }

    // MEJORA: Usar pivoteo parcial si hay problemas numéricos
    const stabilityReport = detectNumericalIssues(currentTable);
    const usePartialPivoting = !stabilityReport.isStable || 
      (stabilityReport.conditionNumber !== undefined && 
       stabilityReport.conditionNumber > 1e8);
    
    const leavingVar = selectLeavingVariable(
      currentTable,
      enteringVar,
      phase2VarNames,
      useBland,
      usePartialPivoting
    );

    if (!leavingVar) {
      currentTable = { ...currentTable, isUnbounded: true };
      break;
    }

    currentTable = pivot(currentTable, enteringVar, leavingVar, phase2VarNames);
    currentTable.isOptimal = isOptimal(currentTable, problem.objective.type);
    
    tables.push(currentTable);
    iteration++;

    if (currentTable.isOptimal) break;
    if (currentTable.isUnbounded) break;
  }

  return tables;
}

// ===========================================================
// MÉTODO SIMPLEX PRINCIPAL
// ===========================================================

/**
 * Resuelve un problema de PL usando el método Simplex
 * 
 * @param problem - Problema de PL
 * @param useTwoPhase - Si usar método de dos fases (para problemas con artificiales)
 * @returns Solución del problema
 */
export function solveSimplex(
  problem: GeneralLPProblem,
  useTwoPhase: boolean = false
): SimplexSolution {
  const explanation: string[] = [];
  explanation.push('Iniciando método Simplex...');
  
  // Convertir a forma estándar
  const standardForm = convertToStandardForm(problem);
  const varNames = generateVariableNames(
    standardForm.originalVariableCount,
    standardForm.slackVariables,
    standardForm.surplusVariables,
    standardForm.artificialVariables
  );
  
  explanation.push(
    `Forma estándar: ${standardForm.originalVariableCount} variables originales, ` +
    `${standardForm.slackVariables} holgura, ${standardForm.surplusVariables} exceso, ` +
    `${standardForm.artificialVariables} artificiales.`
  );
  
  // Si hay artificiales y se requiere dos fases, resolver Fase 1 primero
  if (useTwoPhase && standardForm.artificialVariables > 0) {
    explanation.push('Aplicando método de Dos Fases...');
    explanation.push('Fase 1: Minimizando suma de variables artificiales.');
    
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
    
    explanation.push('Fase 1 completada. Solución factible encontrada.');
    explanation.push('Fase 2: Optimizando función objetivo original.');
    
    const artificialStartIdx =
      standardForm.originalVariableCount +
      standardForm.slackVariables +
      standardForm.surplusVariables;
    
    const phase2Tables = solvePhase2(problem, phase1Tables[phase1Tables.length - 1], standardForm, varNames);
    const finalTable = phase2Tables[phase2Tables.length - 1];
    
    const phase2VarNames = varNames.slice(0, artificialStartIdx);
    
    // Extraer solución óptima
    const optimalSolution: { [variable: string]: number } = {};
    phase2VarNames.forEach(varName => {
      const basicIdx = finalTable.basicVariables.indexOf(varName);
      if (basicIdx !== -1) {
        optimalSolution[varName] = roundToPrecision(finalTable.rhs[basicIdx]);
      } else {
        optimalSolution[varName] = 0;
      }
    });
    
    const optimalValue = roundToPrecision(finalTable.zValue || 0);
    
    let caseType: 'optimal' | 'unbounded' | 'infeasible' | 'multiple' | 'degenerate' = 'optimal';
    if (finalTable.isUnbounded) {
      caseType = 'unbounded';
    } else if (finalTable.isDegenerate) {
      caseType = 'degenerate';
    } else if (hasMultipleSolutions(finalTable, problem.objective.type, phase2VarNames)) {
      caseType = 'multiple';
    }
    
    explanation.push(`Solución óptima encontrada. Valor: ${optimalValue.toFixed(4)}`);
    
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
  
  // Construir tabla inicial
  let currentTable = buildInitialTableau(standardForm);
  const tables: SimplexTable[] = [currentTable];
  
  explanation.push('Tabla inicial construida.');
  
  // MEJORA: Detectar problemas numéricos temprano
  const stabilityReport = detectNumericalIssues(currentTable);
  if (!stabilityReport.isStable) {
    const errorIssues = stabilityReport.issues.filter(i => i.severity === 'error');
    if (errorIssues.length > 0) {
      explanation.push(`⚠ Advertencia: Se detectaron ${errorIssues.length} problema(s) numérico(s).`);
      stabilityReport.recommendations.forEach(rec => {
        explanation.push(`💡 Recomendación: ${rec}`);
      });
    }
  }
  
  // Iteraciones del Simplex
  let iteration = 0;
  let useBland = currentTable.isDegenerate;
  const visitedStates = new Set<string>();
  
  while (!currentTable.isOptimal && !currentTable.isUnbounded && iteration < MAX_ITERATIONS) {
    // Detectar ciclos
    const stateKey = JSON.stringify({
      basic: currentTable.basicVariables.sort(),
      zRow: currentTable.zRow.map(z => roundToPrecision(z, 6)),
    });
    if (visitedStates.has(stateKey)) {
      useBland = true; // Activar Bland si detectamos ciclo
      explanation.push(`Ciclo detectado en iteración ${iteration}. Activando regla de Bland.`);
    }
    visitedStates.add(stateKey);
    
    const enteringVar = selectEnteringVariable(
      currentTable,
      problem.objective.type,
      varNames,
      useBland
    );
    
    if (!enteringVar) {
      currentTable = { ...currentTable, isOptimal: true };
      explanation.push('No hay variables entrantes. Solución óptima alcanzada.');
      break;
    }
    
    if (isUnbounded(currentTable, enteringVar, varNames)) {
      currentTable = { ...currentTable, isUnbounded: true };
      explanation.push('Problema no acotado detectado.');
      break;
    }
    
    const leavingVar = selectLeavingVariable(
      currentTable,
      enteringVar,
      varNames,
      useBland
    );
    
    if (!leavingVar) {
      currentTable = { ...currentTable, isUnbounded: true };
      explanation.push('No se puede encontrar variable saliente. Problema no acotado.');
      break;
    }
    
    currentTable = pivot(currentTable, enteringVar, leavingVar, varNames);
    currentTable.isOptimal = isOptimal(currentTable, problem.objective.type);
    
    tables.push(currentTable);
    iteration++;
    
    if (currentTable.isOptimal) {
      explanation.push(`Solución óptima encontrada en iteración ${iteration}.`);
      break;
    }
    
    if (currentTable.isUnbounded) break;
  }
  
  if (iteration >= MAX_ITERATIONS) {
    explanation.push('Advertencia: Se alcanzó el límite de iteraciones. Posible ciclo.');
  }
  
  // Extraer solución óptima
  const optimalSolution: { [variable: string]: number } = {};
  varNames.forEach(varName => {
    const basicIdx = currentTable.basicVariables.indexOf(varName);
    if (basicIdx !== -1) {
      optimalSolution[varName] = roundToPrecision(currentTable.rhs[basicIdx]);
    } else {
      optimalSolution[varName] = 0;
    }
  });
  
  const optimalValue = roundToPrecision(currentTable.zValue || 0);
  
  let caseType: 'optimal' | 'unbounded' | 'infeasible' | 'multiple' | 'degenerate' = 'optimal';
  if (currentTable.isUnbounded) {
    caseType = 'unbounded';
  } else if (currentTable.isDegenerate) {
    caseType = 'degenerate';
  } else if (hasMultipleSolutions(currentTable, problem.objective.type, varNames)) {
    caseType = 'multiple';
  }
  
  // MEJORA: Verificar estabilidad numérica de la solución final
  const finalStability = detectNumericalIssues(currentTable);
  if (!finalStability.isStable) {
    const warnings = finalStability.issues
      .filter(i => i.severity === 'warning')
      .map(i => i.message);
    if (warnings.length > 0) {
      explanation.push(`⚠ Advertencias numéricas en solución final: ${warnings.length} problema(s) detectado(s).`);
    }
  }

  return {
    method: 'simplex',
    tables,
    optimalSolution,
    optimalValue,
    case: caseType,
    explanation,
    standardForm,
  };
}

// ===========================================================
// CONVERSIÓN DE TRANSPORTE A LP
// ===========================================================

/**
 * Convierte un problema de transporte a un problema de PL
 * 
 * @param transportProblem - Problema de transporte
 * @returns Problema de PL equivalente
 */
export function convertTransportToLP(transportProblem: TransportationProblem): GeneralLPProblem {
  const { costs, supply, demand } = transportProblem;
  const m = costs.length; // Número de orígenes
  const n = costs[0].length; // Número de destinos
  
  // Variables: x_ij = cantidad transportada del origen i al destino j
  // Total de variables: m * n
  
  const coefficients: number[] = [];
  const constraints: any[] = [];
  
  // Función objetivo: minimizar costo total
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      coefficients.push(costs[i][j]);
    }
  }
  
  // Restricciones de oferta: suma por fila <= supply[i]
  for (let i = 0; i < m; i++) {
    const constraintCoeffs = new Array(m * n).fill(0);
    for (let j = 0; j < n; j++) {
      constraintCoeffs[i * n + j] = 1;
    }
    constraints.push({
      id: `supply_${i + 1}`,
      coefficients: constraintCoeffs,
      operator: '<=' as ConstraintOperator,
      rhs: supply[i],
      label: `Oferta origen ${i + 1}`,
    });
  }
  
  // Restricciones de demanda: suma por columna >= demand[j]
  for (let j = 0; j < n; j++) {
    const constraintCoeffs = new Array(m * n).fill(0);
    for (let i = 0; i < m; i++) {
      constraintCoeffs[i * n + j] = 1;
    }
    constraints.push({
      id: `demand_${j + 1}`,
      coefficients: constraintCoeffs,
      operator: '>=' as ConstraintOperator,
      rhs: demand[j],
      label: `Demanda destino ${j + 1}`,
    });
  }
  
  return {
    objective: {
      type: 'minimize',
      coefficients,
    },
    constraints,
    variableTypes: new Array(m * n).fill('non-negative'),
    variableNames: Array.from({ length: m * n }, (_, idx) => {
      const i = Math.floor(idx / n);
      const j = idx % n;
      return `x${i + 1}${j + 1}`;
    }),
  };
}

// ===========================================================
// UTILIDADES ADICIONALES
// ===========================================================

/**
 * Determina qué método usar automáticamente
 * 
 * @param problem - Problema de PL
 * @returns Método recomendado: 'simplex', 'dual-simplex', o 'two-phase'
 */
export function determineSimplexMethod(problem: GeneralLPProblem): 'simplex' | 'dual-simplex' | 'two-phase' {
  // Verificar si hay restricciones con >= o =
  const hasGreaterEqual = problem.constraints.some(c => c.operator === '>=');
  const hasEqual = problem.constraints.some(c => c.operator === '=');

  // Si hay >= o =, probablemente necesite Dos Fases
  if (hasGreaterEqual || hasEqual) {
    return 'two-phase';
  }

  // Si todas son <=, usar Simplex normal
  // (Dual se determinará después si hay RHS negativos)
  return 'simplex';
}

/**
 * Alias para buildInitialTableau para compatibilidad
 * @deprecated Usa buildInitialTableau directamente
 */
export function createInitialTable(standardForm: StandardForm): SimplexTable {
  return buildInitialTableau(standardForm);
}

/**
 * Alias para solveSimplex para compatibilidad
 * @deprecated Usa solveSimplex directamente
 */
export function solveWithSimplex(problem: GeneralLPProblem): SimplexSolution {
  const needsTwoPhase = problem.constraints.some(
    c => c.operator === '>=' || c.operator === '='
  );
  return solveSimplex(problem, needsTwoPhase);
}

// ===========================================================
// IMPRESIÓN DE TABLA (DEBUG)
// ===========================================================

/**
 * Imprime una tabla Simplex en formato legible (para debugging)
 */
export function printTableau(table: SimplexTable, varNames: string[]): string {
  let output = '\n=== TABLA SIMPLEX ===\n';
  output += `Iteración: ${table.iteration}\n`;
  output += `Z = ${table.zValue.toFixed(4)}\n\n`;
  
  // Encabezado
  output += 'Base\t';
  varNames.forEach(name => {
    output += `${name}\t`;
  });
  output += 'RHS\n';
  
  // Filas
  for (let row = 0; row < table.coefficients.length; row++) {
    output += `${table.basicVariables[row]}\t`;
    table.coefficients[row].forEach(coeff => {
      output += `${coeff.toFixed(4)}\t`;
    });
    output += `${table.rhs[row].toFixed(4)}\n`;
  }
  
  // Fila Z
  output += 'Z\t';
  table.zRow.forEach(z => {
    output += `${z.toFixed(4)}\t`;
  });
  output += `${table.zValue.toFixed(4)}\n`;
  
  output += `\nÓptima: ${table.isOptimal}, No acotada: ${table.isUnbounded}, Degenerada: ${table.isDegenerate}\n`;
  
  return output;
}

