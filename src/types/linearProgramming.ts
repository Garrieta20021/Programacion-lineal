/**
 * Tipos para Programación Lineal - Método Gráfico
 */

export type ObjectiveType = 'maximize' | 'minimize';
export type ConstraintOperator = '<=' | '>=' | '=';

export interface ObjectiveFunction {
  type: ObjectiveType;
  coefficients: [number, number]; // [coeficiente de x1, coeficiente de x2]
  constant?: number; // Término independiente (opcional)
}

export interface Constraint {
  id: string;
  coefficients: [number, number]; // [a, b] para ax1 + bx2
  operator: ConstraintOperator;
  rhs: number; // Right-hand side value (c)
  label?: string;
}

export interface Point {
  x: number;
  y: number;
}

export interface Vertex extends Point {
  isFeasible: boolean;
  zValue?: number;
  isOptimal?: boolean;
  constraints: string[]; // IDs de restricciones que se intersectan aquí
}

export interface Line {
  a: number; // coeficiente de x1
  b: number; // coeficiente de x2
  c: number; // valor del lado derecho
  operator: ConstraintOperator;
  label: string;
  color?: string;
}

export interface LinearProgrammingProblem {
  objective: ObjectiveFunction;
  constraints: Constraint[];
  nonNegativity: boolean; // x1 >= 0, x2 >= 0
}

export interface Solution {
  optimalVertex?: Vertex;
  optimalValue?: number;
  allVertices: Vertex[];
  feasibleRegion: Point[];
  case: 'optimal' | 'unbounded' | 'infeasible' | 'multiple';
  multipleSolutionSegment?: { start: Point; end: Point };
  explanation: string[];
}

export interface Step {
  stepNumber: number;
  description: string;
  details: string;
  vertices?: Vertex[];
  lines?: Line[];
}

export interface LPExample {
  name: string;
  description: string;
  problem: LinearProgrammingProblem;
  expectedSolution?: {
    optimalValue: number;
    optimalPoint: Point;
  };
}

