/**
 * Tipos para el problema de transporte
 */

export interface TransportationProblem {
  costs: number[][];
  supply: number[];
  demand: number[];
  balanced: boolean;
  artificialRow?: number;
  artificialCol?: number;
}

export interface Cell {
  row: number;
  col: number;
  cost: number;
  assignment?: number;
}

export interface Step {
  stepNumber: number;
  description: string;
  selectedCell?: Cell;
  assignment: number;
  remainingSupply: number[];
  remainingDemand: number[];
  explanation: string;
  penalty?: number;
  rowPenalties?: number[];
  colPenalties?: number[];
  // Campos adicionales para MODI
  ui?: number[];
  vj?: number[];
  reducedCosts?: number[][];
  enteringCell?: Cell;
  cycle?: Array<{ row: number; col: number }>;
  theta?: number;
}

export interface Solution {
  method: 'northwest' | 'least-cost' | 'vogel';
  assignments: number[][];
  totalCost: number;
  steps: Step[];
  basicVariables: number;
  isDegenerate: boolean;
}

export interface Example {
  name: string;
  description: string;
  costs: number[][];
  supply: number[];
  demand: number[];
  expectedResults?: {
    northwest?: { cost: number };
    leastCost?: { cost: number };
    vogel?: { cost: number };
  };
}

