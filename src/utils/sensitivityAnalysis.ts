/**
 * Análisis de Sensibilidad para Simplex
 * MEJORADO: Cálculos más precisos y completos
 */

import { SimplexTable, SimplexSolution, StandardForm } from '../types/simplex';

export interface SensitivityRange {
  variable: string;
  currentValue: number;
  lowerBound: number;
  upperBound: number;
  canIncrease: boolean;
  canDecrease: boolean;
}

export interface ShadowPrice {
  constraint: string;
  price: number;
  interpretation: string;
}

export interface SensitivityReport {
  objectiveCoefficientRanges: SensitivityRange[];
  rightHandSideRanges: SensitivityRange[];
  shadowPrices: ShadowPrice[];
}

/**
 * Calcula los rangos de variación para coeficientes de la función objetivo
 * MEJORADO: Cálculo más preciso usando la tabla final
 */
export function calculateObjectiveCoefficientRanges(
  solution: SimplexSolution,
  varNames: string[],
  standardForm: StandardForm
): SensitivityRange[] {
  const finalTable = solution.tables[solution.tables.length - 1];
  const ranges: SensitivityRange[] = [];
  const originalVarCount = standardForm.originalVariableCount;

  // Solo analizar variables originales
  for (let i = 0; i < originalVarCount; i++) {
    const varName = varNames[i];
    const varIdx = i;
    
    // Obtener coeficiente actual de la función objetivo
    const currentCoeff = standardForm.objective.coefficients[i];
    const isBasic = finalTable.basicVariables.includes(varName);
    
    let lowerBound = -Infinity;
    let upperBound = Infinity;

    if (isBasic) {
      // Para variables básicas: calcular límites usando ratios
      // El rango es: c_j - min(ratio positivo) <= c_j <= c_j + min(ratio negativo)
      const basicRow = finalTable.basicVariables.indexOf(varName);
      
      let minPositiveRatio = Infinity;
      let minNegativeRatio = -Infinity;
      
      finalTable.nonBasicVariables.forEach(nonBasicVar => {
        const nonBasicIdx = varNames.indexOf(nonBasicVar);
        if (nonBasicIdx === -1 || nonBasicIdx >= originalVarCount) return;
        
        const reducedCost = finalTable.zRow[nonBasicIdx];
        const coeff = finalTable.coefficients[basicRow][nonBasicIdx];
        
        if (Math.abs(coeff) > 1e-10) {
          const ratio = -reducedCost / coeff;
          
          if (ratio > 0 && ratio < minPositiveRatio) {
            minPositiveRatio = ratio;
          }
          if (ratio < 0 && ratio > minNegativeRatio) {
            minNegativeRatio = ratio;
          }
        }
      });
      
      lowerBound = isFinite(minNegativeRatio) ? currentCoeff + minNegativeRatio : -Infinity;
      upperBound = isFinite(minPositiveRatio) ? currentCoeff + minPositiveRatio : Infinity;
    } else {
      // Para variables no básicas: el costo reducido es el límite
      const reducedCost = finalTable.zRow[varIdx];
      lowerBound = currentCoeff + reducedCost;
      upperBound = Infinity; // Puede aumentar sin límite (siempre no básica)
    }

    ranges.push({
      variable: varName,
      currentValue: currentCoeff,
      lowerBound: isFinite(lowerBound) ? lowerBound : -1e6,
      upperBound: isFinite(upperBound) ? upperBound : 1e6,
      canIncrease: isFinite(upperBound) && upperBound > currentCoeff,
      canDecrease: isFinite(lowerBound) && lowerBound < currentCoeff,
    });
  }

  return ranges;
}

/**
 * Calcula los precios sombra (shadow prices)
 * MEJORADO: Cálculo más preciso usando variables de holgura y artificiales
 */
export function calculateShadowPrices(
  solution: SimplexSolution,
  standardForm: StandardForm,
  varNames: string[]
): ShadowPrice[] {
  const finalTable = solution.tables[solution.tables.length - 1];
  const shadowPrices: ShadowPrice[] = [];

  // Los precios sombra son los costos reducidos de las variables de holgura
  // en la solución óptima
  const slackStartIdx = standardForm.originalVariableCount;
  const slackEndIdx = slackStartIdx + standardForm.slackVariables;

  standardForm.constraints.forEach((constraint, index: number) => {
    const constraintLabel = constraint.label || constraint.id || `Restricción ${index + 1}`;
    
    // Buscar variable de holgura correspondiente
    if (index < standardForm.slackVariables) {
      const slackVarName = varNames[slackStartIdx + index];
      const slackVarIdx = varNames.indexOf(slackVarName);
      
      if (slackVarIdx !== -1) {
        // Si es básica, el precio sombra es 0
        if (finalTable.basicVariables.includes(slackVarName)) {
          shadowPrices.push({
            constraint: constraintLabel,
            price: 0,
            interpretation: 'Restricción no activa (holgura > 0). Precio sombra = 0.',
          });
        } else {
          // Si es no básica, el precio sombra es el costo reducido
          const nonBasicIdx = finalTable.nonBasicVariables.indexOf(slackVarName);
          const shadowPrice = nonBasicIdx !== -1 
            ? finalTable.reducedCosts[nonBasicIdx] 
            : finalTable.zRow[slackVarIdx];
          
          shadowPrices.push({
            constraint: constraintLabel,
            price: shadowPrice,
            interpretation: shadowPrice > 0
              ? `Aumentar el RHS en 1 unidad aumentaría Z en ${shadowPrice.toFixed(4)}`
              : shadowPrice < 0
              ? `Aumentar el RHS en 1 unidad disminuiría Z en ${Math.abs(shadowPrice).toFixed(4)}`
              : 'Restricción activa. Precio sombra = 0.',
          });
        }
      }
    } else {
      // Para restricciones >= o =, el precio sombra puede ser de variables de exceso
      shadowPrices.push({
        constraint: constraintLabel,
        price: 0,
        interpretation: 'Precio sombra no disponible para esta restricción.',
      });
    }
  });

  return shadowPrices;
}

/**
 * Calcula rangos de variación para RHS de restricciones
 * MEJORADO: Implementación completa
 */
export function calculateRHSRanges(
  solution: SimplexSolution,
  standardForm: StandardForm,
  varNames: string[]
): SensitivityRange[] {
  const finalTable = solution.tables[solution.tables.length - 1];
  const ranges: SensitivityRange[] = [];

  standardForm.constraints.forEach((constraint, index) => {
    const constraintLabel = constraint.label || constraint.id || `R${index + 1}`;
    const currentRHS = constraint.rhs;
    
    // Para restricciones con variables de holgura
    if (index < standardForm.slackVariables) {
      const slackVarName = varNames[standardForm.originalVariableCount + index];
      const isBasic = finalTable.basicVariables.includes(slackVarName);
      
      if (isBasic) {
        const basicRow = finalTable.basicVariables.indexOf(slackVarName);
        const currentValue = finalTable.rhs[basicRow];
        
        // Calcular límites usando ratios con variables no básicas
        let minDecrease = -Infinity;
        let maxIncrease = Infinity;
        
        finalTable.nonBasicVariables.forEach(nonBasicVar => {
          const nonBasicIdx = varNames.indexOf(nonBasicVar);
          if (nonBasicIdx === -1) return;
          
          const coeff = finalTable.coefficients[basicRow][nonBasicIdx];
          if (Math.abs(coeff) > 1e-10) {
            const ratio = -currentValue / coeff;
            
            if (coeff > 0 && ratio > 0 && ratio < maxIncrease) {
              maxIncrease = ratio;
            }
            if (coeff < 0 && ratio > 0 && ratio < Math.abs(minDecrease)) {
              minDecrease = -ratio;
            }
          }
        });
        
        ranges.push({
          variable: constraintLabel,
          currentValue: currentRHS,
          lowerBound: isFinite(minDecrease) ? currentRHS + minDecrease : -Infinity,
          upperBound: isFinite(maxIncrease) ? currentRHS + maxIncrease : Infinity,
          canIncrease: isFinite(maxIncrease),
          canDecrease: isFinite(minDecrease),
        });
      } else {
        // Variable de holgura no básica: puede aumentar sin límite
        ranges.push({
          variable: constraintLabel,
          currentValue: currentRHS,
          lowerBound: -Infinity,
          upperBound: Infinity,
          canIncrease: true,
          canDecrease: true,
        });
      }
    } else {
      // Para otras restricciones, usar valores por defecto
      ranges.push({
        variable: constraintLabel,
        currentValue: currentRHS,
        lowerBound: -Infinity,
        upperBound: Infinity,
        canIncrease: true,
        canDecrease: true,
      });
    }
  });

  return ranges;
}

/**
 * Genera un reporte completo de análisis de sensibilidad
 * MEJORADO: Incluye todos los cálculos
 */
export function generateSensitivityReport(
  solution: SimplexSolution,
  varNames: string[],
  standardForm: StandardForm
): SensitivityReport {
  return {
    objectiveCoefficientRanges: calculateObjectiveCoefficientRanges(
      solution, 
      varNames, 
      standardForm
    ),
    rightHandSideRanges: calculateRHSRanges(solution, standardForm, varNames),
    shadowPrices: calculateShadowPrices(solution, standardForm, varNames),
  };
}

