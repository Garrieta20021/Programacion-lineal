/**
 * Ejemplos pre-cargados para Método Simplex
 * Estos ejemplos requieren Simplex (más de 2 variables o problemas complejos)
 */

import { SimplexExample } from '../types/simplex';

export const simplexExamples: SimplexExample[] = [
  {
    name: 'Problema de Producción (3 variables)',
    description: 'Maximizar ganancia con 3 productos y múltiples restricciones',
    category: 'production',
    problem: {
      objective: {
        type: 'maximize',
        coefficients: [5, 4, 6], // Ganancia por unidad de cada producto
      },
      constraints: [
        {
          id: '1',
          coefficients: [6, 4, 3],
          operator: '<=',
          rhs: 24,
          label: 'Recurso M1',
        },
        {
          id: '2',
          coefficients: [1, 2, 2],
          operator: '<=',
          rhs: 6,
          label: 'Recurso M2',
        },
        {
          id: '3',
          coefficients: [2, 1, 1],
          operator: '<=',
          rhs: 8,
          label: 'Recurso M3',
        },
      ],
      variableTypes: ['non-negative', 'non-negative', 'non-negative'],
      variableNames: ['x1', 'x2', 'x3'],
    },
  },
  {
    name: 'Problema de la Dieta (3 alimentos)',
    description: 'Minimizar costo de dieta con 3 alimentos y requerimientos nutricionales',
    category: 'diet',
    problem: {
      objective: {
        type: 'minimize',
        coefficients: [0.3, 0.9, 0.5], // Costo por unidad de alimento
      },
      constraints: [
        {
          id: '1',
          coefficients: [1, 1, 1],
          operator: '>=',
          rhs: 800,
          label: 'Requerimiento mínimo de unidades',
        },
        {
          id: '2',
          coefficients: [0.21, -0.3, 0.15],
          operator: '<=',
          rhs: 0,
          label: 'Balance nutricional 1',
        },
        {
          id: '3',
          coefficients: [0.03, -0.01, 0.05],
          operator: '>=',
          rhs: 0,
          label: 'Balance nutricional 2',
        },
        {
          id: '4',
          coefficients: [0.5, 0.3, 0.2],
          operator: '<=',
          rhs: 200,
          label: 'Límite de ingrediente A',
        },
      ],
      variableTypes: ['non-negative', 'non-negative', 'non-negative'],
      variableNames: ['x1', 'x2', 'x3'],
    },
  },
  {
    name: 'Problema de Asignación',
    description: 'Asignar tareas a trabajadores minimizando costo total',
    category: 'assignment',
    problem: {
      objective: {
        type: 'minimize',
        coefficients: [10, 15, 12, 8, 9, 11, 13, 7, 14, 10, 6, 9],
      },
      constraints: [
        {
          id: '1',
          coefficients: [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          operator: '=',
          rhs: 1,
          label: 'Trabajador 1 debe tener 1 tarea',
        },
        {
          id: '2',
          coefficients: [0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0],
          operator: '=',
          rhs: 1,
          label: 'Trabajador 2 debe tener 1 tarea',
        },
        {
          id: '3',
          coefficients: [0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0],
          operator: '=',
          rhs: 1,
          label: 'Trabajador 3 debe tener 1 tarea',
        },
        {
          id: '4',
          coefficients: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
          operator: '=',
          rhs: 1,
          label: 'Trabajador 4 debe tener 1 tarea',
        },
        {
          id: '5',
          coefficients: [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0],
          operator: '=',
          rhs: 1,
          label: 'Tarea 1 debe ser asignada',
        },
        {
          id: '6',
          coefficients: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
          operator: '=',
          rhs: 1,
          label: 'Tarea 2 debe ser asignada',
        },
        {
          id: '7',
          coefficients: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
          operator: '=',
          rhs: 1,
          label: 'Tarea 3 debe ser asignada',
        },
      ],
      variableTypes: Array(12).fill('non-negative'),
      variableNames: Array.from({ length: 12 }, (_, i) => `x${i + 1}`),
    },
  },
  {
    name: 'Forma Estándar (3 variables)',
    description: 'Ejemplo básico en forma estándar con 3 variables',
    category: 'standard',
    problem: {
      objective: {
        type: 'maximize',
        coefficients: [3, 2, 4],
      },
      constraints: [
        {
          id: '1',
          coefficients: [2, 1, 1],
          operator: '<=',
          rhs: 100,
          label: 'Restricción 1',
        },
        {
          id: '2',
          coefficients: [1, 1, 2],
          operator: '<=',
          rhs: 80,
          label: 'Restricción 2',
        },
        {
          id: '3',
          coefficients: [1, 0, 1],
          operator: '<=',
          rhs: 40,
          label: 'Restricción 3',
        },
      ],
      variableTypes: ['non-negative', 'non-negative', 'non-negative'],
      variableNames: ['x1', 'x2', 'x3'],
    },
  },
  {
    name: 'Forma Canónica (Variables Artificiales)',
    description: 'Ejemplo con restricciones de igualdad que requiere variables artificiales',
    category: 'canonical',
    problem: {
      objective: {
        type: 'minimize',
        coefficients: [4, 3, 2],
      },
      constraints: [
        {
          id: '1',
          coefficients: [2, 1, 1],
          operator: '=',
          rhs: 10,
          label: 'Restricción de igualdad',
        },
        {
          id: '2',
          coefficients: [1, 2, 1],
          operator: '>=',
          rhs: 8,
          label: 'Restricción mayor o igual',
        },
        {
          id: '3',
          coefficients: [1, 1, 2],
          operator: '<=',
          rhs: 12,
          label: 'Restricción menor o igual',
        },
      ],
      variableTypes: ['non-negative', 'non-negative', 'non-negative'],
      variableNames: ['x1', 'x2', 'x3'],
    },
  },
];

