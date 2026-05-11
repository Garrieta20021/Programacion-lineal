/**
 * Tipos para Programación Lineal General (Método Simplex)
 */

export type ObjectiveType = 'maximize' | 'minimize';
export type ConstraintOperator = '<=' | '>=' | '=';
export type VariableType = 'non-negative' | 'free';

export interface GeneralObjectiveFunction {
  type: ObjectiveType;
  coefficients: number[]; // [c1, c2, ..., cn]
  constant?: number;
}

export interface GeneralConstraint {
  id: string;
  coefficients: number[]; // [a1, a2, ..., an]
  operator: ConstraintOperator;
  rhs: number; // b
  label?: string;
}

export interface GeneralLPProblem {
  objective: GeneralObjectiveFunction;
  constraints: GeneralConstraint[];
  variableTypes: VariableType[]; // Para cada variable
  variableNames?: string[]; // Nombres opcionales: [x1, x2, ..., xn]
}

// Forma estándar
export interface StandardForm {
  objective: GeneralObjectiveFunction;
  constraints: StandardConstraint[];
  slackVariables: number; // Número de variables de holgura
  surplusVariables: number; // Número de variables de exceso
  artificialVariables: number; // Número de variables artificiales
  originalVariableCount: number;
  totalVariableCount: number;
}

export interface StandardConstraint {
  id: string;
  coefficients: number[]; // Incluye variables originales + holgura + exceso + artificiales
  rhs: number;
  operator: '='; // Siempre igual en forma estándar
  label?: string;
}

// Tabla Simplex
export interface SimplexTable {
  iteration: number;
  basicVariables: string[]; // Variables básicas actuales
  nonBasicVariables: string[]; // Variables no básicas
  coefficients: number[][]; // Matriz de coeficientes
  rhs: number[]; // Lado derecho
  zRow: number[]; // Fila Z (coeficientes en función objetivo)
  zValue: number; // Valor actual de Z
  reducedCosts: number[]; // Costos reducidos (para variables no básicas)
  enteringVariable?: string; // Variable entrante
  leavingVariable?: string; // Variable saliente
  pivotElement?: { row: number; col: number }; // Elemento pivote
  isOptimal: boolean;
  isUnbounded: boolean;
  isDegenerate: boolean;
  explanation: string;
}

export interface SimplexSolution {
  method: 'simplex' | 'dual-simplex' | 'two-phase';
  tables: SimplexTable[];
  optimalSolution: { [variable: string]: number };
  optimalValue: number;
  case: 'optimal' | 'unbounded' | 'infeasible' | 'multiple' | 'degenerate';
  phase1Solution?: SimplexSolution; // Para método de dos fases
  explanation: string[];
  standardForm: StandardForm;
}

export interface SimplexExample {
  name: string;
  description: string;
  problem: GeneralLPProblem;
  category: 'diet' | 'production' | 'transport' | 'assignment' | 'standard' | 'canonical';
  expectedSolution?: {
    optimalValue: number;
    optimalVariables: { [key: string]: number };
  };
}

