/**
 * Componente para visualizar la tabla de transporte
 */

import React from 'react';
import { TransportationProblem, Solution, Step } from '../types';

interface TransportTableProps {
  problem: TransportationProblem;
  solution?: Solution;
  currentStep?: Step;
  highlightCell?: { row: number; col: number };
  examMode?: boolean;
  onCellClick?: (row: number, col: number) => void;
  clickableCells?: Array<{ row: number; col: number }>;
}

export const TransportTable: React.FC<TransportTableProps> = ({
  problem,
  solution,
  currentStep,
  highlightCell,
  examMode = false,
  onCellClick,
  clickableCells,
}) => {
  const m = problem.costs.length;
  const n = problem.costs[0].length;

  const isClickable = (row: number, col: number) => {
    if (!examMode || !clickableCells) return false;
    return clickableCells.some(cell => cell.row === row && cell.col === col);
  };

  const getCellClass = (row: number, col: number) => {
    let classes = 'border border-gray-300 p-2 text-center';
    
    if (highlightCell && highlightCell.row === row && highlightCell.col === col) {
      classes += ' bg-yellow-300 font-bold';
    } else if (solution && solution.assignments[row][col] > 0) {
      classes += ' bg-green-100';
    }
    
    if (problem.artificialRow === row || problem.artificialCol === col) {
      classes += ' border-dashed border-blue-500';
    }

    if (isClickable(row, col)) {
      classes += ' cursor-pointer hover:bg-blue-100 transition-colors';
    }
    
    return classes;
  };

  const handleCellClick = (row: number, col: number) => {
    if (examMode && isClickable(row, col) && onCellClick) {
      onCellClick(row, col);
    }
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-md overflow-x-auto">
      <h2 className="text-xl font-bold mb-4">Tabla de Transporte</h2>
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse border border-gray-300">
          <thead>
            <tr>
              <th className="border border-gray-300 p-2 bg-gray-100"></th>
              {Array.from({ length: n }).map((_, j) => (
                <th
                  key={j}
                  className={`border border-gray-300 p-2 bg-gray-100 ${
                    problem.artificialCol === j ? 'border-dashed border-blue-500' : ''
                  }`}
                >
                  Destino {j + 1}
                  {problem.artificialCol === j && (
                    <span className="block text-xs text-blue-600">(Artificial)</span>
                  )}
                </th>
              ))}
              <th className="border border-gray-300 p-2 bg-gray-100">Oferta</th>
            </tr>
          </thead>
          <tbody>
            {problem.costs.map((row, i) => (
              <tr key={i}>
                <td
                  className={`border border-gray-300 p-2 bg-gray-100 font-semibold ${
                    problem.artificialRow === i ? 'border-dashed border-blue-500' : ''
                  }`}
                >
                  Origen {i + 1}
                  {problem.artificialRow === i && (
                    <span className="block text-xs text-blue-600">(Artificial)</span>
                  )}
                </td>
                {row.map((cost, j) => (
                  <td
                    key={j}
                    className={getCellClass(i, j)}
                    onClick={() => handleCellClick(i, j)}
                    title={examMode && isClickable(i, j) ? 'Haz clic para seleccionar esta celda' : ''}
                  >
                    <div className="text-sm text-gray-600">{cost}</div>
                    {solution && solution.assignments[i][j] > 0 && (
                      <div className="text-lg font-bold text-green-700">
                        {solution.assignments[i][j]}
                      </div>
                    )}
                    {currentStep &&
                      currentStep.selectedCell.row === i &&
                      currentStep.selectedCell.col === j && (
                        <div className="text-xs text-blue-600 mt-1">
                          ← Paso {currentStep.stepNumber}
                        </div>
                      )}
                    {examMode && isClickable(i, j) && (
                      <div className="text-xs text-blue-500 mt-1">👆 Selecciona</div>
                    )}
                  </td>
                ))}
                <td className="border border-gray-300 p-2 bg-gray-100 font-semibold">
                  {problem.supply[i]}
                </td>
              </tr>
            ))}
            <tr>
              <td className="border border-gray-300 p-2 bg-gray-100 font-semibold">Demanda</td>
              {problem.demand.map((val, j) => (
                <td key={j} className="border border-gray-300 p-2 bg-gray-100 font-semibold">
                  {val}
                </td>
              ))}
              <td className="border border-gray-300 p-2 bg-gray-100"></td>
            </tr>
          </tbody>
        </table>
      </div>

      {solution && (
        <div className="mt-4 p-3 bg-gray-50 rounded">
          <p className="font-semibold">Costo Total: {solution.totalCost}</p>
          <p className="text-sm text-gray-600">
            Variables básicas: {solution.basicVariables} (mínimo requerido: {m + n - 1})
          </p>
          {solution.isDegenerate && (
            <p className="text-sm text-yellow-600 font-semibold">
              ⚠️ Solución degenerada
            </p>
          )}
        </div>
      )}
    </div>
  );
};

