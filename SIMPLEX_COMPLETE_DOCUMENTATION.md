# 📘 MÓDULO COMPLETO DEL MÉTODO SIMPLEX - DOCUMENTACIÓN

## 🎯 Descripción General

Este módulo proporciona una implementación completa, robusta y funcional del método Simplex para resolver problemas de Programación Lineal (PL). El módulo está diseñado para manejar todos los casos especiales y garantizar resultados precisos.

## 📁 Archivos del Módulo

1. **`simplexComplete.ts`** - Módulo principal con todas las funciones del Simplex
2. **`simplexEvaluation.ts`** - Funciones de evaluación y validación
3. **`simplex.ts`** - Wrapper para compatibilidad con código existente

## 🔧 Funciones Principales

### 1. `convertToStandardForm(problem: GeneralLPProblem): StandardForm`

Convierte un problema de PL a forma estándar:
- Todas las restricciones se convierten a igualdades (=)
- Se agregan variables de holgura para restricciones <=
- Se agregan variables de exceso y artificiales para restricciones >=
- Se agregan variables artificiales para restricciones =

**Ejemplo:**
```typescript
const problem: GeneralLPProblem = {
  objective: {
    type: 'maximize',
    coefficients: [3, 5],
  },
  constraints: [
    {
      id: 'R1',
      coefficients: [1, 1],
      operator: '<=',
      rhs: 10,
    },
    {
      id: 'R2',
      coefficients: [2, 1],
      operator: '>=',
      rhs: 5,
    },
  ],
  variableTypes: ['non-negative', 'non-negative'],
};

const standardForm = convertToStandardForm(problem);
// Resultado: 2 variables originales (x1, x2)
//            + 1 variable de holgura (s1) para R1
//            + 1 variable de exceso (e1) y 1 artificial (a1) para R2
```

### 2. `buildInitialTableau(standardForm: StandardForm, phase1Objective?: number[]): SimplexTable`

Construye la tabla inicial del Simplex:
- Identifica variables básicas iniciales
- Construye la matriz de coeficientes
- Calcula la fila Z inicial
- Ajusta costos reducidos para variables básicas

### 3. `selectEnteringVariable(table, objectiveType, varNames, useBland?): string | null`

Selecciona la variable entrante:
- **Regla estándar**: Variable con mayor costo reducido positivo (max) o menor negativo (min)
- **Regla de Bland**: Variable no básica con menor índice (anti-ciclado)

### 4. `selectLeavingVariable(table, enteringVarName, varNames, useBland?): string | null`

Selecciona la variable saliente usando la regla del cociente mínimo:
- Calcula ratios para cada fila
- Selecciona la fila con menor ratio positivo
- Con Bland: selecciona la variable básica con menor índice en caso de empate

### 5. `pivot(table, enteringVarName, leavingVarName, varNames): SimplexTable`

Realiza la operación de pivote:
- Normaliza la fila pivote
- Aplica eliminación gaussiana
- Actualiza la fila Z
- Actualiza variables básicas y no básicas

### 6. `isOptimal(table, objectiveType): boolean`

Verifica si la solución es óptima:
- Maximización: todos los costos reducidos <= 0
- Minimización: todos los costos reducidos >= 0

### 7. `isUnbounded(table, enteringVarName, varNames): boolean`

Verifica si el problema es no acotado:
- Si todos los coeficientes en la columna entrante son <= 0

### 8. `solveSimplex(problem, useTwoPhase?): SimplexSolution`

Función principal que resuelve el problema completo:
- Convierte a forma estándar
- Aplica método de dos fases si es necesario
- Realiza iteraciones hasta encontrar solución óptima
- Detecta casos especiales (degeneración, múltiples soluciones, no acotado)

## 🔄 Método de Dos Fases

El módulo implementa correctamente el método de dos fases:

### Fase 1: Minimizar suma de variables artificiales
- Objetivo: Minimizar W = suma de todas las variables artificiales
- Si W* > 0: Problema infactible
- Si W* = 0: Continuar a Fase 2

### Fase 2: Optimizar función objetivo original
- Elimina variables artificiales
- Usa la tabla final de Fase 1 como punto de partida
- Optimiza la función objetivo original

## 🛡️ Características de Robustez

### 1. Precisión Numérica
- Tolerancia epsilon: 1e-10
- Redondeo a 12 decimales para evitar errores de punto flotante
- Comparaciones numéricas con tolerancia

### 2. Detección de Degeneración
- Identifica cuando algún RHS es cero
- Activa automáticamente la regla de Bland

### 3. Prevención de Ciclos
- Detecta estados repetidos
- Activa regla de Bland automáticamente
- Límite de 1000 iteraciones

### 4. Validación de Entrada
- Verifica dimensiones de matrices
- Valida que todas las restricciones tengan el mismo número de coeficientes
- Detecta valores NaN o infinitos

## 📊 Ejemplo de Uso Completo

```typescript
import { solveSimplex, convertTransportToLP } from './utils/simplexComplete';
import { TransportationProblem } from './types';

// Ejemplo 1: Problema de PL estándar
const lpProblem: GeneralLPProblem = {
  objective: {
    type: 'maximize',
    coefficients: [3, 5],
  },
  constraints: [
    {
      id: 'R1',
      coefficients: [1, 1],
      operator: '<=',
      rhs: 10,
    },
    {
      id: 'R2',
      coefficients: [2, 1],
      operator: '<=',
      rhs: 15,
    },
  ],
  variableTypes: ['non-negative', 'non-negative'],
};

const solution = solveSimplex(lpProblem, false);
console.log('Valor óptimo:', solution.optimalValue);
console.log('Variables óptimas:', solution.optimalSolution);
console.log('Caso:', solution.case); // 'optimal', 'unbounded', 'infeasible', etc.

// Ejemplo 2: Problema de transporte convertido a LP
const transportProblem: TransportationProblem = {
  costs: [
    [2, 3, 1],
    [4, 2, 5],
  ],
  supply: [10, 15],
  demand: [8, 12, 5],
  balanced: false,
};

const lpFromTransport = convertTransportToLP(transportProblem);
const transportSolution = solveSimplex(lpFromTransport, true); // Usar dos fases
```

## 🔍 Tabla Simplex Generada

El módulo genera tablas Simplex completas en cada iteración:

```typescript
interface SimplexTable {
  iteration: number;              // Número de iteración
  basicVariables: string[];       // Variables básicas actuales
  nonBasicVariables: string[];    // Variables no básicas
  coefficients: number[][];      // Matriz de coeficientes
  rhs: number[];                  // Lado derecho (valores de variables básicas)
  zRow: number[];                 // Fila Z (costos reducidos)
  zValue: number;                  // Valor actual de Z
  reducedCosts: number[];          // Costos reducidos (para variables no básicas)
  enteringVariable?: string;       // Variable entrante
  leavingVariable?: string;        // Variable saliente
  pivotElement?: { row, col };    // Elemento pivote
  isOptimal: boolean;              // ¿Es óptima?
  isUnbounded: boolean;            // ¿Es no acotada?
  isDegenerate: boolean;           // ¿Es degenerada?
  explanation: string;             // Explicación del paso
}
```

## 🚀 Integración con Problemas de Transporte

El módulo incluye funciones para convertir problemas de transporte a LP:

```typescript
import { solveTransportWithSimplex } from './utils/simplexEvaluation';

const transportProblem: TransportationProblem = {
  costs: [[2, 3], [4, 2]],
  supply: [10, 15],
  demand: [8, 12],
  balanced: false,
};

const result = solveTransportWithSimplex(transportProblem);
console.log('Costo total:', result.solution.totalCost);
console.log('Asignaciones:', result.solution.assignments);
```

## ✅ Validación y Verificación

El módulo incluye funciones de validación:

```typescript
import { validateTransportProblem, verifySolutionConsistency } from './utils/simplexEvaluation';

// Validar problema
const validation = validateTransportProblem(transportProblem);
if (!validation.isValid) {
  console.error('Errores:', validation.errors);
}

// Verificar consistencia con otros métodos
const isConsistent = verifySolutionConsistency(
  simplexSolution,
  vogelSolution,
  1e-6
);
```

## 🎯 Casos Especiales Manejados

1. **Degeneración**: Detectada automáticamente, activa regla de Bland
2. **Múltiples Soluciones**: Detectadas cuando alguna variable no básica tiene costo reducido = 0
3. **No Acotado**: Detectado cuando no hay variable saliente
4. **Infactible**: Detectado en Fase 1 cuando W* > 0
5. **Ciclos**: Detectados y resueltos con regla de Bland

## 📈 Rendimiento

- Soporta problemas grandes (10x10 o más)
- Optimizado para precisión numérica
- Límite de 1000 iteraciones para evitar ciclos infinitos
- Detección temprana de casos especiales

## 🔧 Configuración

Constantes configurables en `simplexComplete.ts`:

```typescript
const EPSILON = 1e-10;        // Tolerancia numérica
const MAX_ITERATIONS = 1000;  // Límite de iteraciones
const PRECISION = 12;         // Precisión decimal
```

## 📝 Notas Importantes

1. **Precisión**: Todos los cálculos usan redondeo a 12 decimales para evitar errores de punto flotante
2. **Dos Fases**: Se activa automáticamente cuando hay restricciones >= o =
3. **Bland**: Se activa automáticamente cuando se detecta degeneración o ciclos
4. **Validación**: Siempre valida la entrada antes de procesar
5. **Consistencia**: El resultado de Simplex debe coincidir con Vogel para problemas de transporte

## 🐛 Solución de Problemas

### Problema: "El problema es infactible" cuando debería tener solución
- Verificar que las restricciones estén correctamente definidas
- Verificar que los signos de las restricciones sean correctos
- Revisar los logs de Fase 1 para ver el valor de W*

### Problema: "Problema no acotado" incorrecto
- Verificar que todas las restricciones estén correctamente definidas
- Verificar que no haya errores en los coeficientes

### Problema: Resultados inconsistentes con otros métodos
- Verificar que el problema esté balanceado
- Verificar que la conversión de transporte a LP sea correcta
- Usar `verifySolutionConsistency()` para comparar

## 📚 Referencias

- Método Simplex estándar
- Método de Dos Fases
- Regla de Bland (anti-ciclado)
- Teoría de Programación Lineal

---

**Versión**: 3.0  
**Fecha**: 2024  
**Autor**: Sistema de Optimización

