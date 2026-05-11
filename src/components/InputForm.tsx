/**
 * Componente para entrada de datos del problema de transporte
 */

import React from 'react';
import { TransportationProblem } from '../types';
import { isBalanced, balanceProblem } from '../utils/balance';
import { Tooltip } from './common/Tooltip';
import { ValidationIndicator } from './common/ValidationIndicator';
import { RippleButton } from './common/RippleButton';

interface InputFormProps {
  problem: TransportationProblem;
  onProblemChange: (problem: TransportationProblem) => void;
  onLoadExample: (example: TransportationProblem) => void;
  onReset?: () => void;
}

export const InputForm: React.FC<InputFormProps> = ({
  problem,
  onProblemChange,
  onLoadExample,
  onReset,
}) => {
  const m = problem.costs.length;
  const n = problem.costs[0].length;

  const handleAddRow = () => {
    const newRow = new Array(n).fill(0);
    const newCosts = [...problem.costs, newRow];
    const newSupply = [...problem.supply, 0];
    onProblemChange({
      ...problem,
      costs: newCosts,
      supply: newSupply,
    });
  };

  const handleRemoveRow = () => {
    if (m <= 1) return;
    const newCosts = problem.costs.slice(0, -1);
    const newSupply = problem.supply.slice(0, -1);
    onProblemChange({
      ...problem,
      costs: newCosts,
      supply: newSupply,
    });
  };

  const handleAddCol = () => {
    const newCosts = problem.costs.map(row => [...row, 0]);
    const newDemand = [...problem.demand, 0];
    onProblemChange({
      ...problem,
      costs: newCosts,
      demand: newDemand,
    });
  };

  const handleRemoveCol = () => {
    if (n <= 1) return;
    const newCosts = problem.costs.map(row => row.slice(0, -1));
    const newDemand = problem.demand.slice(0, -1);
    onProblemChange({
      ...problem,
      costs: newCosts,
      demand: newDemand,
    });
  };

  const handleCostChange = (row: number, col: number, value: string) => {
    const numValue = parseFloat(value) || 0;
    const newCosts = problem.costs.map((r, i) =>
      i === row ? r.map((c, j) => (j === col ? numValue : c)) : r
    );
    onProblemChange({ ...problem, costs: newCosts });
  };

  const handleSupplyChange = (index: number, value: string) => {
    const numValue = parseFloat(value) || 0;
    const newSupply = problem.supply.map((s, i) => (i === index ? numValue : s));
    onProblemChange({ ...problem, supply: newSupply });
  };

  const handleDemandChange = (index: number, value: string) => {
    const numValue = parseFloat(value) || 0;
    const newDemand = problem.demand.map((d, i) => (i === index ? numValue : d));
    onProblemChange({ ...problem, demand: newDemand });
  };

  const handleBalance = () => {
    const balanced = balanceProblem(problem);
    onProblemChange(balanced);
  };

  const totalSupply = problem.supply.reduce((sum, val) => sum + val, 0);
  const totalDemand = problem.demand.reduce((sum, val) => sum + val, 0);
  const needsBalance = !isBalanced(problem);

  return (
    <div className="bg-white p-4 rounded-lg shadow-md h-full overflow-y-auto">
      <h2 className="text-xl font-bold mb-4">Entrada de Datos</h2>

      {/* Controles de dimensiones */}
      <div className="mb-4 flex gap-2">
        <button
          onClick={handleAddRow}
          className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          + Fila
        </button>
        <button
          onClick={handleRemoveRow}
          disabled={m <= 1}
          className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-50"
        >
          - Fila
        </button>
        <button
          onClick={handleAddCol}
          className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          + Columna
        </button>
        <button
          onClick={handleRemoveCol}
          disabled={n <= 1}
          className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-50"
        >
          - Columna
        </button>
      </div>

      {/* Matriz de costos */}
      <div className="mb-4">
        <h3 className="font-semibold mb-2">Matriz de Costos</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse border border-gray-300">
            <thead>
              <tr>
                <th className="border border-gray-300 p-2 bg-gray-100"></th>
                {Array.from({ length: n }).map((_, j) => (
                  <th key={j} className="border border-gray-300 p-2 bg-gray-100">
                    Destino {j + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {problem.costs.map((row, i) => (
                <tr key={i}>
                  <td className="border border-gray-300 p-2 bg-gray-100 font-semibold">
                    Origen {i + 1}
                  </td>
                  {row.map((cost, j) => (
                    <td key={j} className="border border-gray-300 p-1">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={cost}
                        onChange={(e) => handleCostChange(i, j, e.target.value)}
                        className="w-20 px-2 py-1 border rounded text-center"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Oferta */}
      <div className="mb-4">
        <h3 className="font-semibold mb-2">Oferta (Supply)</h3>
        <div className="flex gap-2 flex-wrap">
          {problem.supply.map((val, i) => (
            <div key={i} className="flex items-center gap-1">
              <label className="text-sm">O{i + 1}:</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={val}
                onChange={(e) => handleSupplyChange(i, e.target.value)}
                className="w-20 px-2 py-1 border rounded"
              />
            </div>
          ))}
        </div>
        <p className="text-sm text-gray-600 mt-1">Total: {totalSupply}</p>
      </div>

      {/* Demanda */}
      <div className="mb-4">
        <h3 className="font-semibold mb-2">Demanda (Demand)</h3>
        <div className="flex gap-2 flex-wrap">
          {problem.demand.map((val, i) => (
            <div key={i} className="flex items-center gap-1">
              <label className="text-sm">D{i + 1}:</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={val}
                onChange={(e) => handleDemandChange(i, e.target.value)}
                className="w-20 px-2 py-1 border rounded"
              />
            </div>
          ))}
        </div>
        <p className="text-sm text-gray-600 mt-1">Total: {totalDemand}</p>
      </div>

      {/* Balanceo */}
      {needsBalance && (
        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
          <p className="text-sm text-yellow-800 mb-2">
            El problema no está balanceado (Oferta: {totalSupply}, Demanda: {totalDemand})
          </p>
          <Tooltip content="Agrega una fila o columna artificial con costos cero para igualar la oferta y demanda. Esto permite resolver el problema usando los métodos estándar.">
            <button
              onClick={handleBalance}
              className="px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600"
            >
              Balancear Automáticamente
            </button>
          </Tooltip>
        </div>
      )}

      {problem.artificialRow !== undefined && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
          <p className="text-sm text-blue-800">
            Se agregó una fila artificial (fila {problem.artificialRow + 1}) con costos cero.
          </p>
        </div>
      )}

      {problem.artificialCol !== undefined && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
          <p className="text-sm text-blue-800">
            Se agregó una columna artificial (columna {problem.artificialCol + 1}) con costos cero.
          </p>
        </div>
      )}

      {/* Botón de reinicio */}
      <div className="mt-4">
        <button
          onClick={() => {
            if (onReset) {
              onReset();
            } else {
              onProblemChange({
                costs: [[0, 0], [0, 0]],
                supply: [0, 0],
                demand: [0, 0],
                balanced: false,
              });
            }
          }}
          className="w-full px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 font-semibold"
        >
          🔄 Borrar Todo / Reiniciar
        </button>
      </div>

      {/* Validación en tiempo real */}
      <div className="mt-4">
        <h3 className="font-semibold mb-2">Validación del Problema</h3>
        <div className="space-y-2">
          {m > 0 && n > 0 && (
            <ValidationIndicator
              status="valid"
              message={`Dimensiones: ${m} orígenes × ${n} destinos`}
            />
          )}
          {problem.costs.some(row => row.some(cost => cost < 0)) && (
            <ValidationIndicator
              status="warning"
              message="Algunos costos son negativos"
            />
          )}
          {!problem.costs.some(row => row.some(cost => cost < 0)) && 
           problem.costs.some(row => row.some(cost => cost > 0)) && (
            <ValidationIndicator
              status="valid"
              message="Costos válidos"
            />
          )}
          {problem.supply.some(s => s < 0) && (
            <ValidationIndicator
              status="error"
              message="La oferta no puede ser negativa"
            />
          )}
          {!problem.supply.some(s => s < 0) && problem.supply.some(s => s > 0) && (
            <ValidationIndicator
              status="valid"
              message="Oferta válida"
            />
          )}
          {problem.demand.some(d => d < 0) && (
            <ValidationIndicator
              status="error"
              message="La demanda no puede ser negativa"
            />
          )}
          {!problem.demand.some(d => d < 0) && problem.demand.some(d => d > 0) && (
            <ValidationIndicator
              status="valid"
              message="Demanda válida"
            />
          )}
          {isBalanced(problem) && (
            <ValidationIndicator
              status="valid"
              message="Problema balanceado"
            />
          )}
          {!isBalanced(problem) && problem.supply.reduce((a, b) => a + b, 0) > 0 && 
           problem.demand.reduce((a, b) => a + b, 0) > 0 && (
            <ValidationIndicator
              status="warning"
              message="Problema desbalanceado - Usa 'Balancear Automáticamente'"
            />
          )}
        </div>
      </div>
    </div>
  );
};

