/**
 * ===========================================================
 * DETECCIÓN Y MANEJO DE ESTABILIDAD NUMÉRICA
 * ===========================================================
 * 
 * Este módulo proporciona funciones para detectar y manejar
 * problemas de estabilidad numérica en cálculos.
 */

import { SimplexTable } from '../types/simplex';

// ===========================================================
// CONSTANTES
// ===========================================================

const STABILITY_EPSILON = 1e-10;
const LARGE_NUMBER_THRESHOLD = 1e10;
const SMALL_NUMBER_THRESHOLD = 1e-10;
const CONDITION_NUMBER_THRESHOLD = 1e12;

// ===========================================================
// DETECCIÓN DE PROBLEMAS NUMÉRICOS
// ===========================================================

export interface NumericalIssue {
  type: 'large-value' | 'small-value' | 'ill-conditioned' | 'precision-loss' | 'overflow-risk';
  severity: 'warning' | 'error';
  location: string;
  value?: number;
  message: string;
  recommendation: string;
}

export interface StabilityReport {
  isStable: boolean;
  issues: NumericalIssue[];
  conditionNumber?: number;
  maxValue: number;
  minValue: number;
  recommendations: string[];
}

/**
 * Detecta problemas numéricos en una tabla Simplex
 */
export function detectNumericalIssues(table: SimplexTable): StabilityReport {
  const issues: NumericalIssue[] = [];
  const recommendations: string[] = [];

  // 1. Encontrar valores extremos
  let maxValue = -Infinity;
  let minValue = Infinity;

  // Revisar coeficientes
  table.coefficients.forEach((row, rowIdx) => {
    row.forEach((val, colIdx) => {
      const absVal = Math.abs(val);
      if (absVal > maxValue) maxValue = absVal;
      if (absVal < minValue && absVal > 0) minValue = absVal;

      if (absVal > LARGE_NUMBER_THRESHOLD) {
        issues.push({
          type: 'large-value',
          severity: 'warning',
          location: `Coeficiente [${rowIdx}][${colIdx}]`,
          value: val,
          message: `Valor muy grande detectado: ${val.toExponential(2)}`,
          recommendation: 'Considerar escalado de la matriz',
        });
      }

      if (absVal > 0 && absVal < SMALL_NUMBER_THRESHOLD) {
        issues.push({
          type: 'small-value',
          severity: 'warning',
          location: `Coeficiente [${rowIdx}][${colIdx}]`,
          value: val,
          message: `Valor muy pequeño detectado: ${val.toExponential(2)}`,
          recommendation: 'Verificar si debería ser cero',
        });
      }
    });
  });

  // Revisar RHS
  table.rhs.forEach((val, idx) => {
    const absVal = Math.abs(val);
    if (absVal > LARGE_NUMBER_THRESHOLD) {
      issues.push({
        type: 'large-value',
        severity: 'warning',
        location: `RHS[${idx}]`,
        value: val,
        message: `RHS muy grande: ${val.toExponential(2)}`,
        recommendation: 'Considerar escalado',
      });
    }
  });

  // 2. Calcular número de condición (simplificado)
  const conditionNumber = estimateConditionNumber(table.coefficients);
  if (conditionNumber > CONDITION_NUMBER_THRESHOLD) {
    issues.push({
      type: 'ill-conditioned',
      severity: 'error',
      location: 'Matriz de coeficientes',
      message: `Matriz mal condicionada. Número de condición estimado: ${conditionNumber.toExponential(2)}`,
      recommendation: 'Aplicar escalado o pivoteo parcial mejorado',
    });
    recommendations.push('Usar pivoteo parcial para mejorar estabilidad');
  }

  // 3. Detectar pérdida de precisión en costos reducidos
  table.reducedCosts.forEach((rc, idx) => {
    if (Math.abs(rc) < STABILITY_EPSILON && rc !== 0) {
      issues.push({
        type: 'precision-loss',
        severity: 'warning',
        location: `Costo reducido [${idx}]`,
        value: rc,
        message: `Costo reducido muy cercano a cero: ${rc.toExponential(2)}`,
        recommendation: 'Verificar si debería ser exactamente cero',
      });
    }
  });

  // 4. Verificar riesgo de desbordamiento
  const maxProduct = maxValue * maxValue;
  if (maxProduct > Number.MAX_SAFE_INTEGER / 1000) {
    issues.push({
      type: 'overflow-risk',
      severity: 'error',
      location: 'Operaciones de pivote',
      message: 'Riesgo de desbordamiento en operaciones de pivote',
      recommendation: 'Aplicar escalado inmediatamente',
    });
    recommendations.push('Escalar matriz antes de continuar');
  }

  // 5. Verificar valores NaN o Infinity
  table.coefficients.forEach((row, rowIdx) => {
    row.forEach((val, colIdx) => {
      if (!isFinite(val)) {
        issues.push({
          type: 'large-value',
          severity: 'error',
          location: `Coeficiente [${rowIdx}][${colIdx}]`,
          value: val,
          message: `Valor no finito detectado: ${val}`,
          recommendation: 'Revisar cálculos anteriores',
        });
      }
    });
  });

  const isStable = issues.filter(i => i.severity === 'error').length === 0;

  if (!isStable) {
    recommendations.push('Considerar aumentar precisión numérica');
    recommendations.push('Revisar entrada del problema');
  }

  return {
    isStable,
    issues,
    conditionNumber,
    maxValue,
    minValue,
    recommendations,
  };
}

/**
 * Estima el número de condición de una matriz (simplificado)
 */
function estimateConditionNumber(matrix: number[][]): number {
  if (matrix.length === 0 || matrix[0].length === 0) return 1;

  // Método simplificado: usar norma de Frobenius
  let maxNorm = 0;
  let minNorm = Infinity;

  // Calcular norma de cada fila
  matrix.forEach(row => {
    const rowNorm = Math.sqrt(
      row.reduce((sum, val) => sum + val * val, 0)
    );
    if (rowNorm > maxNorm) maxNorm = rowNorm;
    if (rowNorm > 0 && rowNorm < minNorm) minNorm = rowNorm;
  });

  if (minNorm === 0 || !isFinite(minNorm)) {
    return Infinity;
  }

  return maxNorm / minNorm;
}

/**
 * Calcula tolerancia adaptativa basada en los valores del problema
 */
export function calculateAdaptiveEpsilon(values: number[]): number {
  if (values.length === 0) return STABILITY_EPSILON;

  const absValues = values.map(Math.abs).filter(v => v > 0);
  if (absValues.length === 0) return STABILITY_EPSILON;

  const maxValue = Math.max(...absValues);
  const minValue = Math.min(...absValues);

  // Tolerancia relativa: 1e-8 del valor máximo, pero al menos 1e-10
  const relativeEpsilon = Math.max(
    STABILITY_EPSILON,
    maxValue * 1e-8
  );

  // Si hay valores muy pequeños, usar tolerancia absoluta
  if (minValue < STABILITY_EPSILON) {
    return STABILITY_EPSILON;
  }

  return relativeEpsilon;
}

/**
 * Escala una matriz para mejorar estabilidad numérica
 */
export function scaleMatrix(matrix: number[][]): {
  scaled: number[][];
  rowScales: number[];
  colScales: number[];
} {
  const m = matrix.length;
  const n = matrix[0].length;

  // Escalar por filas (hacer que la norma de cada fila sea 1)
  const rowScales: number[] = [];
  const scaled: number[][] = matrix.map((row, i) => {
    const rowNorm = Math.sqrt(
      row.reduce((sum, val) => sum + val * val, 0)
    );
    
    if (rowNorm > 0) {
      rowScales.push(rowNorm);
      return row.map(val => val / rowNorm);
    } else {
      rowScales.push(1);
      return [...row];
    }
  });

  // Escalar por columnas
  const colScales: number[] = [];
  for (let j = 0; j < n; j++) {
    const colNorm = Math.sqrt(
      scaled.reduce((sum, row) => sum + row[j] * row[j], 0)
    );
    
    if (colNorm > 0) {
      colScales.push(colNorm);
      for (let i = 0; i < m; i++) {
        scaled[i][j] /= colNorm;
      }
    } else {
      colScales.push(1);
    }
  }

  return { scaled, rowScales, colScales };
}

/**
 * Verifica si se necesita escalado
 */
export function needsScaling(table: SimplexTable): boolean {
  const report = detectNumericalIssues(table);
  
  return (
    report.conditionNumber !== undefined &&
    report.conditionNumber > CONDITION_NUMBER_THRESHOLD
  ) || report.maxValue > LARGE_NUMBER_THRESHOLD;
}





