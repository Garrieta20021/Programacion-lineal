# 📘 Documentación del Módulo Simplex Completo

## 🎯 Resumen

Se ha reconstruido completamente el módulo del método Simplex desde cero, creando una implementación robusta y completa que maneja todos los casos especiales y problemas que tenía la versión anterior.

## 📁 Archivos Creados/Modificados

### Nuevos Archivos

1. **`src/utils/simplexCore.ts`** - Módulo principal del Simplex
   - Implementación completa y robusta
   - Maneja todos los casos especiales
   - Precisión numérica mejorada
   - Regla de Bland implementada
   - Detección de ciclos

2. **`src/utils/transportToLP.ts`** - Conversión de transporte a PL
   - Convierte problemas de transporte a problemas de PL
   - Validación de problemas de transporte
   - Conversión de soluciones LP a formato de transporte

### Archivos Modificados

1. **`src/utils/simplex.ts`** - Wrapper de compatibilidad
   - Mantiene compatibilidad con código existente
   - Redirige llamadas al nuevo módulo core
   - Funciones marcadas como deprecated para migración futura

2. **`src/utils/twoPhaseSimplex.ts`** - Ya corregido previamente
   - Usa el nuevo módulo core
   - Manejo correcto de Fase 1 y Fase 2

## 🔧 Funciones Principales del Módulo Core

### `convertToStandardForm(problem: GeneralLPProblem): StandardForm`
Convierte un problema de PL a forma estándar:
- Todas las restricciones son igualdades (=)
- Todas las variables son no negativas
- Agrega variables de holgura, exceso y artificiales según corresponda

### `buildInitialTableau(standardForm: StandardForm, phase1Objective?: number[]): SimplexTable`
Construye la tabla inicial del Simplex:
- Identifica variables básicas iniciales
- Calcula costos reducidos iniciales (Cj - Zj)
- Calcula valor inicial de Z
- Detecta degeneración inicial

### `selectEnteringVariable(table, objectiveType, varNames, useBland): string | null`
Selecciona la variable entrante:
- Criterio estándar: mayor mejora potencial
- Regla de Bland: variable con menor índice (para evitar ciclos)
- Para maximizar: busca costo reducido negativo
- Para minimizar: busca costo reducido positivo

### `selectLeavingVariable(table, enteringVarName, varNames, useBland): string | null`
Selecciona la variable saliente:
- Regla del cociente mínimo
- Regla de Bland en caso de empate
- Retorna null si el problema es no acotado

### `pivot(table, enteringVarName, leavingVarName, varNames): SimplexTable`
Realiza la operación de pivote:
- Normaliza fila pivote
- Eliminación gaussiana
- Actualiza fila Z
- Actualiza variables básicas/no básicas
- Redondea valores para evitar errores de precisión

### `isOptimal(table, objectiveType): boolean`
Verifica si la solución es óptima:
- Para maximizar: todos los costos reducidos <= 0
- Para minimizar: todos los costos reducidos >= 0

### `isUnbounded(table, enteringVarName, varNames): boolean`
Verifica si el problema es no acotado:
- Todos los coeficientes en columna entrante <= 0

### `solveSimplex(problem, useTwoPhase): SimplexSolution`
Función principal que resuelve el problema:
- Convierte a forma estándar
- Construye tabla inicial
- Itera hasta encontrar solución óptima
- Detecta ciclos y activa regla de Bland
- Maneja degeneración automáticamente
- Soporta método de dos fases

## ✨ Características Implementadas

### ✅ Casos Especiales Manejados

1. **Degeneración**
   - Detectada automáticamente (RHS = 0)
   - Regla de Bland activada automáticamente
   - Evita ciclos infinitos

2. **No Acotamiento**
   - Detectado cuando no hay variable saliente
   - Detectado cuando todos los coeficientes son <= 0

3. **Múltiples Soluciones**
   - Detectadas cuando hay costos reducidos = 0 en variables no básicas

4. **Infactibilidad**
   - Detectada en Fase 1 del método de dos fases
   - W* > 0 indica problema infactible

5. **Ciclos**
   - Detección mediante estados visitados
   - Activación automática de regla de Bland

### ✅ Precisión Numérica

- Tolerancia EPSILON = 1e-10 para comparaciones
- Redondeo a 8 decimales para evitar errores de punto flotante
- Funciones auxiliares: `isZero()`, `isPositive()`, `isNegative()`, `isEqual()`

### ✅ Método de Dos Fases

- Fase 1: Minimiza suma de variables artificiales
- Verifica factibilidad (W* = 0)
- Fase 2: Optimiza función objetivo original
- Elimina artificiales antes de Fase 2

### ✅ Regla de Bland

- Implementada completamente
- Se activa automáticamente en degeneración
- Se activa cuando se detectan ciclos
- Selecciona variable con menor índice en caso de empate

## 🔄 Integración con Problemas de Transporte

### Conversión Transporte → PL

El archivo `transportToLP.ts` proporciona:

```typescript
convertTransportToLP(problem: TransportationProblem): GeneralLPProblem
```

Convierte un problema de transporte a un problema de PL:
- Variables: x_ij = cantidad transportada del origen i al destino j
- Función objetivo: Minimizar suma de costos
- Restricciones de oferta: suma_j x_ij <= s_i
- Restricciones de demanda: suma_i x_ij >= d_j

### Validación

```typescript
validateTransportProblem(problem: TransportationProblem): { valid: boolean; errors: string[] }
```

Valida que el problema esté correctamente formulado:
- Dimensiones correctas
- Ofertas y demandas no negativas
- Costos válidos

## 📊 Ejemplo de Uso

```typescript
import { solveSimplex } from './utils/simplexCore';
import { convertTransportToLP } from './utils/transportToLP';

// Problema de transporte
const transportProblem = {
  costs: [[10, 20], [30, 40]],
  supply: [100, 150],
  demand: [80, 170],
  balanced: false,
};

// Convertir a PL
const lpProblem = convertTransportToLP(transportProblem);

// Resolver con Simplex
const solution = solveSimplex(lpProblem, true); // true = usar dos fases

console.log('Valor óptimo:', solution.optimalValue);
console.log('Solución:', solution.optimalSolution);
```

## 🐛 Errores Corregidos

### 1. Selección de Variables
- ✅ Criterio correcto para maximizar/minimizar
- ✅ Manejo correcto de empates con regla de Bland
- ✅ Verificación de coeficientes positivos

### 2. Pivoteo
- ✅ Normalización correcta de fila pivote
- ✅ Eliminación gaussiana correcta
- ✅ Actualización correcta de fila Z
- ✅ Redondeo para evitar errores de precisión

### 3. Degeneración
- ✅ Detección automática
- ✅ Activación automática de regla de Bland
- ✅ Prevención de ciclos

### 4. Forma Estándar
- ✅ Construcción correcta de variables adicionales
- ✅ Orden correcto: originales, holgura, exceso, artificiales
- ✅ Coeficientes correctos en restricciones

### 5. Tabla Inicial
- ✅ Identificación correcta de variables básicas
- ✅ Cálculo correcto de costos reducidos (Cj - Zj)
- ✅ Cálculo correcto de valor inicial de Z

### 6. Método de Dos Fases
- ✅ No se llama convertToStandardForm de nuevo en Fase 1
- ✅ Construcción directa de tabla inicial de Fase 1
- ✅ Verificación correcta de factibilidad (W* = 0)
- ✅ Eliminación correcta de artificiales en Fase 2

## 🎓 Algoritmo del Método Simplex

### Paso 1: Convertir a Forma Estándar
- Todas las restricciones son igualdades
- Todas las variables son no negativas
- Agregar variables de holgura, exceso y artificiales

### Paso 2: Construir Tabla Inicial
- Identificar variables básicas iniciales
- Calcular costos reducidos: Cj - Zj
- Calcular valor inicial de Z

### Paso 3: Verificar Optimalidad
- Si todos los costos reducidos tienen el signo correcto → ÓPTIMO
- Si no, continuar

### Paso 4: Seleccionar Variable Entrante
- Maximizar: mayor costo reducido negativo
- Minimizar: menor costo reducido positivo
- Usar regla de Bland si hay degeneración

### Paso 5: Seleccionar Variable Saliente
- Regla del cociente mínimo
- Si no hay variable saliente → NO ACOTADO

### Paso 6: Realizar Pivote
- Normalizar fila pivote
- Eliminación gaussiana
- Actualizar fila Z
- Actualizar variables básicas/no básicas

### Paso 7: Repetir
- Volver al Paso 3 hasta encontrar solución óptima

## 🔍 Detección de Casos Especiales

### Degeneración
```typescript
const isDegenerate = rhs.some(val => Math.abs(val) < EPSILON);
```

### No Acotamiento
```typescript
const isUnbounded = coefficients.every(row => row[enteringIdx] <= EPSILON);
```

### Múltiples Soluciones
```typescript
const hasMultiple = nonBasicVars.some(v => isZero(reducedCost));
```

### Ciclos
```typescript
const stateKey = basicVariables.sort().join(',');
if (visitedStates.has(stateKey)) {
  // Activar regla de Bland
}
```

## 📈 Mejoras de Rendimiento

- Límite de iteraciones: 1000 (configurable)
- Detección temprana de ciclos
- Redondeo selectivo (solo donde es necesario)
- Uso eficiente de memoria (copias solo cuando es necesario)

## 🧪 Testing Recomendado

1. **Problemas de Transporte**
   - Comparar resultados con métodos iniciales (Noroeste, Costo Mínimo, Vogel)
   - Verificar que el costo mínimo sea el mismo

2. **Problemas de PL General**
   - Maximización y minimización
   - Restricciones <=, >=, =
   - Problemas degenerados
   - Problemas no acotados
   - Problemas infactibles

3. **Problemas Grandes**
   - Matrices 10x10 o más
   - Verificar que no colapse
   - Verificar precisión numérica

## 🚀 Próximos Pasos

1. Integrar con la UI existente
2. Agregar más ejemplos de prueba
3. Optimizar para problemas muy grandes
4. Agregar visualización de tablas paso a paso

## 📝 Notas Importantes

- El módulo está diseñado para ser modular y fácil de integrar
- Mantiene compatibilidad con código existente
- Todas las funciones están documentadas
- Manejo robusto de errores y casos especiales
- Precisión numérica mejorada con tolerancias

---

**Versión:** 2.0  
**Fecha:** 2024  
**Autor:** Sistema de Optimización

