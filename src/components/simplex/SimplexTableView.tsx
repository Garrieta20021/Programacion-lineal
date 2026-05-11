/**
 * Componente para visualizar tablas Simplex
 */

import React, { useState } from 'react';
import { SimplexTable, SimplexSolution } from '../../types/simplex';
import { generateVariableNames } from '../../utils/simplexComplete';

interface SimplexTableViewProps {
  solution?: SimplexSolution;
  currentIteration?: number;
  onIterationChange?: (iteration: number) => void;
}

export const SimplexTableView: React.FC<SimplexTableViewProps> = ({
  solution,
  currentIteration = 0,
  onIterationChange,
}) => {
  const [showAllIterations, setShowAllIterations] = useState(false);
  const [showReducedCosts, setShowReducedCosts] = useState(true);
  const [showRatios, setShowRatios] = useState(true);

  if (!solution || solution.tables.length === 0) {
    return (
      <div className="bg-white p-4 rounded-lg shadow-md">
        <h2 className="text-xl font-bold mb-4">Tabla Simplex</h2>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-gray-600 text-center">
            📊 Resuelve el problema para ver las tablas Simplex aquí.
          </p>
          <p className="text-sm text-gray-500 text-center mt-2">
            Las tablas mostrarán todas las iteraciones del método Simplex paso a paso.
          </p>
        </div>
      </div>
    );
  }

  const varNames = generateVariableNames(
    solution.standardForm.originalVariableCount,
    solution.standardForm.slackVariables,
    solution.standardForm.surplusVariables,
    solution.standardForm.artificialVariables
  );

  const displayIteration = showAllIterations ? currentIteration : solution.tables.length - 1;
  const table = solution.tables[displayIteration];
  const prevTable = displayIteration > 0 ? solution.tables[displayIteration - 1] : null;

  const allVarNames = varNames;

  // Calcular ratios si hay variable entrante
  const enteringVarIdx = table.enteringVariable ? allVarNames.indexOf(table.enteringVariable) : -1;
  const ratios = enteringVarIdx >= 0 
    ? table.coefficients.map((row, rowIdx) => {
        const coeff = row[enteringVarIdx];
        if (coeff > 1e-10) {
          return table.rhs[rowIdx] / coeff;
        }
        return null;
      })
    : null;

  // Obtener columna de variable entrante para resaltado
  const enteringColIdx = table.enteringVariable ? allVarNames.indexOf(table.enteringVariable) : -1;
  const leavingRowIdx = table.leavingVariable ? table.basicVariables.indexOf(table.leavingVariable) : -1;

  // Función para formatear números de forma más clara
  const formatNumber = (num: number): string => {
    if (Math.abs(num) < 1e-10) return '0';
    if (Math.abs(num - Math.round(num)) < 1e-6) {
      return Math.round(num).toString();
    }
    return num.toFixed(4);
  };

  // Función para determinar el color de fondo según el tipo de variable
  const getVarBgColor = (varName: string): string => {
    if (table.basicVariables.includes(varName)) {
      return 'bg-green-100';
    }
    if (varName.startsWith('a')) {
      return 'bg-purple-100';
    }
    if (varName.startsWith('s')) {
      return 'bg-blue-50';
    }
    if (varName.startsWith('e')) {
      return 'bg-orange-50';
    }
    return '';
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-md">
      {/* Encabezado con controles */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-3">
        <div>
          <h2 className="text-xl font-bold">Tabla Simplex</h2>
          <p className="text-sm text-gray-600 mt-1">
            Iteración {displayIteration + 1} de {solution.tables.length}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showAllIterations}
              onChange={(e) => {
                setShowAllIterations(e.target.checked);
                if (e.target.checked && onIterationChange) {
                  onIterationChange(0);
                }
              }}
              className="w-4 h-4 text-blue-600 rounded"
            />
            <span className="text-sm">Navegar iteraciones</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showReducedCosts}
              onChange={(e) => setShowReducedCosts(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded"
            />
            <span className="text-sm">Costos reducidos</span>
          </label>
          {enteringVarIdx >= 0 && (
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showRatios}
                onChange={(e) => setShowRatios(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded"
              />
              <span className="text-sm">Cocientes</span>
            </label>
          )}
        </div>
      </div>

      {/* Navegación de iteraciones */}
      {showAllIterations && solution.tables.length > 1 && (
        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={() => onIterationChange?.(Math.max(0, displayIteration - 1))}
              disabled={displayIteration === 0}
              className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-sm"
            >
              ← Anterior
            </button>
            <input
              type="range"
              min="0"
              max={solution.tables.length - 1}
              value={displayIteration}
              onChange={(e) => onIterationChange?.(parseInt(e.target.value))}
              className="flex-1 min-w-[200px]"
            />
            <button
              onClick={() => onIterationChange?.(Math.min(solution.tables.length - 1, displayIteration + 1))}
              disabled={displayIteration === solution.tables.length - 1}
              className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-sm"
            >
              Siguiente →
            </button>
            <span className="text-sm font-semibold min-w-[80px] text-center">
              {displayIteration + 1} / {solution.tables.length}
            </span>
          </div>
        </div>
      )}

      {/* Tabla Simplex */}
      <div className="overflow-x-auto mb-4 rounded-xl shadow-lg border-2 border-gray-300 dark:border-gray-600">
        <table className="min-w-full border-collapse text-xs sm:text-sm bg-white dark:bg-gray-800">
          <thead>
            <tr className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
              <th className="border border-gray-300 dark:border-gray-600 p-2 font-semibold sticky left-0 bg-gradient-to-r from-blue-600 to-indigo-600 z-10 text-white">Base</th>
              {allVarNames.map((name, idx) => {
                const isEntering = enteringColIdx === idx;
                const isBasic = table.basicVariables.includes(name);
                const isLeaving = isBasic && leavingRowIdx === table.basicVariables.indexOf(name);
                return (
                  <th
                    key={idx}
                    className={`border border-gray-300 dark:border-gray-600 p-2 font-semibold text-white ${getVarBgColor(name)} ${
                      isEntering ? 'ring-2 ring-yellow-400 ring-inset bg-blue-500' : ''
                    } ${isLeaving ? 'ring-2 ring-red-400 ring-inset bg-red-500' : ''}`}
                    title={
                      isEntering ? 'Variable entrante' :
                      isLeaving ? 'Variable saliente' :
                      isBasic ? 'Variable básica' :
                      name.startsWith('a') ? 'Variable artificial' :
                      name.startsWith('s') ? 'Variable de holgura' :
                      name.startsWith('e') ? 'Variable de exceso' : ''
                    }
                  >
                    <div className="flex flex-col items-center">
                      <span>{name}</span>
                      {showReducedCosts && !isBasic && (
                        <span className="text-xs text-blue-600 font-normal">
                          ({formatNumber(table.zRow[idx])})
                        </span>
                      )}
                    </div>
                  </th>
                );
              })}
              <th className="border border-gray-300 dark:border-gray-600 p-2 bg-blue-500 dark:bg-blue-700 font-semibold text-white">RHS</th>
              {showRatios && ratios && <th className="border border-gray-300 dark:border-gray-600 p-2 bg-yellow-400 dark:bg-yellow-600 font-semibold text-gray-900">Cociente</th>}
            </tr>
          </thead>
          <tbody>
            {table.coefficients.map((row, rowIdx) => {
              const isPivotRow = leavingRowIdx === rowIdx;
              const ratio = ratios ? ratios[rowIdx] : null;
              return (
                <tr 
                  key={rowIdx} 
                  className={`
                    transition-all duration-200
                    ${rowIdx % 2 === 0 ? 'bg-gray-50 dark:bg-gray-800' : 'bg-white dark:bg-gray-900'}
                    ${isPivotRow ? 'bg-yellow-100 dark:bg-yellow-900 ring-2 ring-yellow-400' : ''}
                    hover:bg-blue-50 dark:hover:bg-blue-900/20
                  `}
                >
                  <td className={`border border-gray-300 dark:border-gray-600 p-2 font-semibold bg-gray-50 dark:bg-gray-800 sticky left-0 z-10 ${
                    isPivotRow ? 'bg-yellow-200 dark:bg-yellow-800' : ''
                  }`}>
                    {table.basicVariables[rowIdx]}
                  </td>
                  {row.map((coeff, colIdx) => {
                    const isPivot = table.pivotElement?.row === rowIdx && table.pivotElement?.col === colIdx;
                    const isEnteringCol = enteringColIdx === colIdx;
                    return (
                      <td
                        key={colIdx}
                        className={`border border-gray-300 p-2 text-center ${
                          isPivot 
                            ? 'bg-yellow-300 font-bold ring-2 ring-yellow-500' 
                            : isEnteringCol 
                            ? 'bg-blue-50' 
                            : isPivotRow 
                            ? 'bg-yellow-50' 
                            : ''
                        }`}
                        title={
                          isPivot ? 'Elemento pivote' :
                          isEnteringCol ? 'Columna de variable entrante' :
                          isPivotRow ? 'Fila de variable saliente' : ''
                        }
                      >
                        {formatNumber(coeff)}
                      </td>
                    );
                  })}
                  <td className={`border border-gray-300 p-2 text-center font-semibold ${
                    isPivotRow ? 'bg-yellow-100' : ''
                  }`}>
                    {formatNumber(table.rhs[rowIdx])}
                  </td>
                  {showRatios && ratios && (
                    <td className="border border-gray-300 p-2 text-center bg-yellow-50">
                      {ratio !== null ? (
                        <span className={isPivotRow ? 'font-bold text-blue-600' : ''}>
                          {formatNumber(ratio)}
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
            <tr className="bg-blue-50 border-t-2 border-blue-300">
              <td className="border border-gray-300 p-2 font-bold bg-blue-100 sticky left-0 z-10">Z</td>
              {table.zRow.map((coeff, colIdx) => {
                const isEnteringCol = enteringColIdx === colIdx;
                const isNonBasic = !table.basicVariables.includes(allVarNames[colIdx]);
                const isOptimalIndicator = table.isOptimal && isNonBasic && 
                  (solution.standardForm.objective.type === 'maximize' ? coeff <= 1e-10 : coeff >= -1e-10);
                return (
                  <td
                    key={colIdx}
                    className={`border border-gray-300 p-2 text-center font-semibold ${
                      isEnteringCol ? 'bg-blue-100' : ''
                    } ${isOptimalIndicator ? 'text-green-600' : ''}`}
                  >
                    {formatNumber(coeff)}
                  </td>
                );
              })}
              <td className="border border-gray-300 p-2 text-center font-bold bg-blue-200 text-lg">
                {formatNumber(table.zValue)}
              </td>
              {showRatios && ratios && <td className="border border-gray-300 p-2"></td>}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Leyenda y información de la iteración */}
      <div className="space-y-3">
        {/* Leyenda */}
        <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
          <h4 className="font-semibold mb-2 text-sm">Leyenda:</h4>
          <div className="flex flex-wrap gap-4 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-100 border border-gray-300"></div>
              <span>Variable básica</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-50 border border-gray-300"></div>
              <span>Variable de holgura</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-purple-100 border border-gray-300"></div>
              <span>Variable artificial</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-yellow-300 border-2 border-yellow-500"></div>
              <span>Elemento pivote</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 ring-2 ring-blue-500 border border-gray-300"></div>
              <span>Variable entrante</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 ring-2 ring-red-500 border border-gray-300"></div>
              <span>Variable saliente</span>
            </div>
          </div>
        </div>

        {/* Estado e información de la iteración */}
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <p className="font-semibold mb-1">Estado de la iteración:</p>
              <div className="flex items-center gap-2">
                {table.isOptimal && (
                  <span className="px-2 py-1 bg-green-100 text-green-800 rounded font-semibold">
                    ✓ Óptima
                  </span>
                )}
                {table.isUnbounded && (
                  <span className="px-2 py-1 bg-red-100 text-red-800 rounded font-semibold">
                    ⚠ No acotada
                  </span>
                )}
                {table.isDegenerate && !table.isOptimal && (
                  <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded font-semibold">
                    ⚠ Degenerada
                  </span>
                )}
                {!table.isOptimal && !table.isUnbounded && (
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded font-semibold">
                    En proceso
                  </span>
                )}
              </div>
            </div>
            <div>
              {table.enteringVariable && (
                <p className="mb-1">
                  <strong>Variable entrante:</strong>{' '}
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded font-semibold">
                    {table.enteringVariable}
                  </span>
                </p>
              )}
              {table.leavingVariable && (
                <p>
                  <strong>Variable saliente:</strong>{' '}
                  <span className="px-2 py-1 bg-red-100 text-red-800 rounded font-semibold">
                    {table.leavingVariable}
                  </span>
                </p>
              )}
            </div>
          </div>
          {table.explanation && (
            <p className="text-sm mt-3 text-gray-700 p-2 bg-white rounded border-l-4 border-blue-400">
              {table.explanation}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

