/**
 * Ejemplos pre-cargados de Programación Lineal
 */

import { LPExample } from '../types/linearProgramming';

/**
 * Ejemplos pre-cargados para Método Gráfico (solo 2 variables)
 * Estos ejemplos son específicos para el método gráfico
 */
export const lpExamples: LPExample[] = [
  {
    name: 'Reddy Mikks (Maximización)',
    description: 'Problema clásico de maximización de ganancia en producción de pinturas',
    problem: {
      objective: {
        type: 'maximize',
        coefficients: [5, 4], // Z = 5x1 + 4x2
      },
      constraints: [
        {
          id: '1',
          coefficients: [6, 4],
          operator: '<=',
          rhs: 24,
          label: 'Materia prima M1',
        },
        {
          id: '2',
          coefficients: [1, 2],
          operator: '<=',
          rhs: 6,
          label: 'Materia prima M2',
        },
        {
          id: '3',
          coefficients: [-1, 1],
          operator: '<=',
          rhs: 1,
          label: 'Demanda',
        },
        {
          id: '4',
          coefficients: [0, 1],
          operator: '<=',
          rhs: 2,
          label: 'Límite x2',
        },
      ],
      nonNegativity: true,
    },
    expectedSolution: {
      optimalValue: 21,
      optimalPoint: { x: 3, y: 1.5 },
    },
  },
  {
    name: 'Granjas Modelo (Minimización)',
    description: 'Problema de minimización de costos en alimentación de ganado',
    problem: {
      objective: {
        type: 'minimize',
        coefficients: [0.3, 0.9], // Z = 0.3x1 + 0.9x2
      },
      constraints: [
        {
          id: '1',
          coefficients: [1, 1],
          operator: '>=',
          rhs: 800,
          label: 'Requerimiento mínimo',
        },
        {
          id: '2',
          coefficients: [0.21, -0.3],
          operator: '<=',
          rhs: 0,
          label: 'Balance nutricional',
        },
        {
          id: '3',
          coefficients: [0.03, -0.01],
          operator: '>=',
          rhs: 0,
          label: 'Balance adicional',
        },
      ],
      nonNegativity: true,
    },
  },
  {
    name: 'Soluciones Múltiples',
    description: 'Problema con múltiples soluciones óptimas (FO paralela a restricción)',
    problem: {
      objective: {
        type: 'maximize',
        coefficients: [2, 1], // Z = 2x1 + x2
      },
      constraints: [
        {
          id: '1',
          coefficients: [1, 1],
          operator: '<=',
          rhs: 10,
          label: 'Restricción 1',
        },
        {
          id: '2',
          coefficients: [2, 1],
          operator: '<=',
          rhs: 16,
          label: 'Restricción 2 (paralela a FO)',
        },
        {
          id: '3',
          coefficients: [1, 0],
          operator: '<=',
          rhs: 6,
          label: 'Límite x1',
        },
      ],
      nonNegativity: true,
    },
  },
  {
    name: 'Ejemplo Simple 2x2',
    description: 'Problema básico de maximización con 2 variables y 2 restricciones',
    problem: {
      objective: {
        type: 'maximize',
        coefficients: [3, 2],
      },
      constraints: [
        {
          id: '1',
          coefficients: [2, 1],
          operator: '<=',
          rhs: 100,
          label: 'Restricción 1',
        },
        {
          id: '2',
          coefficients: [1, 1],
          operator: '<=',
          rhs: 80,
          label: 'Restricción 2',
        },
      ],
      nonNegativity: true,
    },
  },
];

