/**
 * Casos de prueba pre-cargados
 */

import { Example } from '../types';

export const examples: Example[] = [
  {
    name: 'Ejemplo 3x4 (PDF)',
    description: 'Caso de ejemplo del documento con 3 orígenes y 4 destinos',
    costs: [
      [10, 2, 20, 11],
      [12, 7, 9, 20],
      [4, 14, 16, 18],
    ],
    supply: [15, 25, 10],
    demand: [5, 15, 15, 15],
    expectedResults: {
      vogel: { cost: 475 },
    },
  },
  {
    name: 'Caso Simple 2x2',
    description: 'Caso balanceado simple con 2 orígenes y 2 destinos',
    costs: [
      [3, 1],
      [2, 4],
    ],
    supply: [10, 10],
    demand: [8, 12],
  },
  {
    name: 'Caso con Balanceo',
    description: 'Caso que requiere balanceo automático (oferta ≠ demanda)',
    costs: [
      [5, 8, 6],
      [7, 4, 9],
    ],
    supply: [20, 15],
    demand: [10, 15, 12], // Total: 37, Oferta: 35 -> necesita celda artificial
  },
];

