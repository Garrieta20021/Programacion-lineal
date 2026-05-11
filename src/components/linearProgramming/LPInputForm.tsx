/**
 * Componente para entrada de datos de Programación Lineal
 */

import React, { useState } from 'react';
import { LinearProgrammingProblem, Constraint, ObjectiveFunction, ConstraintOperator } from '../../types/linearProgramming';

interface LPInputFormProps {
  problem: LinearProgrammingProblem;
  onProblemChange: (problem: LinearProgrammingProblem) => void;
  onLoadExample: (problem: LinearProgrammingProblem) => void;
  onReset?: () => void;
}

export const LPInputForm: React.FC<LPInputFormProps> = ({
  problem,
  onProblemChange,
  onLoadExample,
  onReset,
}) => {
  const [newConstraint, setNewConstraint] = useState({
    a: '',
    b: '',
    operator: '<=' as ConstraintOperator,
    rhs: '',
    label: '',
  });

  const handleObjectiveTypeChange = (type: 'maximize' | 'minimize') => {
    onProblemChange({
      ...problem,
      objective: { ...problem.objective, type },
    });
  };

  const handleObjectiveCoefficientChange = (index: number, value: string) => {
    const newCoefficients: [number, number] = [...problem.objective.coefficients];
    newCoefficients[index] = parseFloat(value) || 0;
    onProblemChange({
      ...problem,
      objective: { ...problem.objective, coefficients: newCoefficients },
    });
  };

  const handleAddConstraint = () => {
    const a = parseFloat(newConstraint.a) || 0;
    const b = parseFloat(newConstraint.b) || 0;
    const rhs = parseFloat(newConstraint.rhs) || 0;

    if (problem.constraints.length >= 6) {
      alert('Máximo 6 restricciones permitidas');
      return;
    }

    const constraint: Constraint = {
      id: `R${problem.constraints.length + 1}`,
      coefficients: [a, b],
      operator: newConstraint.operator,
      rhs,
      label: newConstraint.label || `Restricción ${problem.constraints.length + 1}`,
    };

    onProblemChange({
      ...problem,
      constraints: [...problem.constraints, constraint],
    });

    // Reset form
    setNewConstraint({
      a: '',
      b: '',
      operator: '<=',
      rhs: '',
      label: '',
    });
  };

  const handleRemoveConstraint = (id: string) => {
    onProblemChange({
      ...problem,
      constraints: problem.constraints.filter(c => c.id !== id),
    });
  };

  const handleConstraintChange = (id: string, field: keyof Constraint, value: any) => {
    onProblemChange({
      ...problem,
      constraints: problem.constraints.map(c =>
        c.id === id ? { ...c, [field]: value } : c
      ),
    });
  };

  const handleNonNegativityChange = (enabled: boolean) => {
    onProblemChange({
      ...problem,
      nonNegativity: enabled,
    });
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-md h-full overflow-y-auto">
      <h2 className="text-xl font-bold mb-4">Entrada del Modelo</h2>

      {/* Función Objetivo mejorada */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-4 rounded-xl border-2 border-blue-200">
        <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
          <span className="text-2xl">🎯</span>
          Función Objetivo
        </h3>
        <div className="flex gap-2 mb-3">
          <button
            onClick={() => handleObjectiveTypeChange('maximize')}
            className={`flex-1 px-4 py-2.5 rounded-lg font-semibold transition-all ${
              problem.objective.type === 'maximize'
                ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white shadow-lg scale-105'
                : 'bg-white text-gray-700 hover:bg-gray-100 border-2 border-gray-300'
            }`}
          >
            ⬆️ Maximizar
          </button>
          <button
            onClick={() => handleObjectiveTypeChange('minimize')}
            className={`flex-1 px-4 py-2.5 rounded-lg font-semibold transition-all ${
              problem.objective.type === 'minimize'
                ? 'bg-gradient-to-r from-red-600 to-pink-600 text-white shadow-lg scale-105'
                : 'bg-white text-gray-700 hover:bg-gray-100 border-2 border-gray-300'
            }`}
          >
            ⬇️ Minimizar
          </button>
        </div>
        <div className="bg-white p-4 rounded-lg border-2 border-blue-300">
          <div className="flex items-center gap-2 flex-wrap justify-center">
            <span className="text-2xl font-bold text-blue-700">Z</span>
            <span className="text-xl">=</span>
            <input
              type="number"
              step="0.1"
              value={problem.objective.coefficients[0]}
              onChange={(e) => handleObjectiveCoefficientChange(0, e.target.value)}
              className="w-24 px-3 py-2 border-2 border-blue-300 rounded-lg text-center font-semibold focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
            <span className="text-xl font-semibold">x₁</span>
            <span className="text-xl">+</span>
            <input
              type="number"
              step="0.1"
              value={problem.objective.coefficients[1]}
              onChange={(e) => handleObjectiveCoefficientChange(1, e.target.value)}
              className="w-24 px-3 py-2 border-2 border-blue-300 rounded-lg text-center font-semibold focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />
            <span className="text-xl font-semibold">x₂</span>
          </div>
        </div>
      </div>

      {/* Restricciones mejoradas */}
      <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-4 rounded-xl border-2 border-purple-200">
        <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
          <span className="text-2xl">📐</span>
          Restricciones
          <span className="ml-auto px-3 py-1 bg-white rounded-full text-sm font-semibold text-purple-700 border-2 border-purple-300">
            {problem.constraints.length}/6
          </span>
        </h3>
        
        {/* Lista de restricciones existentes */}
        <div className="space-y-3 mb-4">
          {problem.constraints.map((constraint, index) => (
            <div key={constraint.id} className="bg-white p-4 rounded-lg border-2 border-purple-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <input
                  type="number"
                  step="0.1"
                  value={constraint.coefficients[0]}
                  onChange={(e) =>
                    handleConstraintChange(constraint.id, 'coefficients', [
                      parseFloat(e.target.value) || 0,
                      constraint.coefficients[1],
                    ])
                  }
                  className="w-20 px-2 py-1.5 border-2 border-purple-300 rounded-lg text-center font-semibold focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
                />
                <span className="text-lg font-semibold">x₁</span>
                <span className="text-lg">+</span>
                <input
                  type="number"
                  step="0.1"
                  value={constraint.coefficients[1]}
                  onChange={(e) =>
                    handleConstraintChange(constraint.id, 'coefficients', [
                      constraint.coefficients[0],
                      parseFloat(e.target.value) || 0,
                    ])
                  }
                  className="w-20 px-2 py-1.5 border-2 border-purple-300 rounded-lg text-center font-semibold focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
                />
                <span className="text-lg font-semibold">x₂</span>
                <select
                  value={constraint.operator}
                  onChange={(e) =>
                    handleConstraintChange(constraint.id, 'operator', e.target.value as ConstraintOperator)
                  }
                  className="px-3 py-1.5 border-2 border-purple-300 rounded-lg font-semibold focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
                >
                  <option value="<=">≤</option>
                  <option value=">=">≥</option>
                  <option value="=">=</option>
                </select>
                <input
                  type="number"
                  step="0.1"
                  value={constraint.rhs}
                  onChange={(e) =>
                    handleConstraintChange(constraint.id, 'rhs', parseFloat(e.target.value) || 0)
                  }
                  className="w-20 px-2 py-1.5 border-2 border-purple-300 rounded-lg text-center font-semibold focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
                />
                <button
                  onClick={() => handleRemoveConstraint(constraint.id)}
                  className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-sm font-semibold hover:bg-red-600 transition-colors shadow-sm"
                >
                  🗑️
                </button>
              </div>
              <input
                type="text"
                value={constraint.label}
                onChange={(e) => handleConstraintChange(constraint.id, 'label', e.target.value)}
                placeholder="Etiqueta (opcional)"
                className="w-full px-3 py-2 border-2 border-purple-200 rounded-lg text-sm focus:border-purple-400 focus:ring-2 focus:ring-purple-200"
              />
            </div>
          ))}
        </div>

        {/* Formulario para nueva restricción */}
        {problem.constraints.length < 6 && (
          <div className="p-3 bg-blue-50 rounded border border-blue-200">
            <h4 className="text-sm font-semibold mb-2">Agregar Restricción</h4>
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="number"
                  step="0.1"
                  placeholder="a"
                  value={newConstraint.a}
                  onChange={(e) => setNewConstraint({ ...newConstraint, a: e.target.value })}
                  className="w-16 px-2 py-1 border rounded text-sm"
                />
                <span>x₁ +</span>
                <input
                  type="number"
                  step="0.1"
                  placeholder="b"
                  value={newConstraint.b}
                  onChange={(e) => setNewConstraint({ ...newConstraint, b: e.target.value })}
                  className="w-16 px-2 py-1 border rounded text-sm"
                />
                <span>x₂</span>
                <select
                  value={newConstraint.operator}
                  onChange={(e) =>
                    setNewConstraint({ ...newConstraint, operator: e.target.value as ConstraintOperator })
                  }
                  className="px-2 py-1 border rounded text-sm"
                >
                  <option value="<=">≤</option>
                  <option value=">=">≥</option>
                  <option value="=">=</option>
                </select>
                <input
                  type="number"
                  step="0.1"
                  placeholder="c"
                  value={newConstraint.rhs}
                  onChange={(e) => setNewConstraint({ ...newConstraint, rhs: e.target.value })}
                  className="w-16 px-2 py-1 border rounded text-sm"
                />
              </div>
              <input
                type="text"
                value={newConstraint.label}
                onChange={(e) => setNewConstraint({ ...newConstraint, label: e.target.value })}
                placeholder="Etiqueta (opcional)"
                className="w-full px-2 py-1 border rounded text-sm"
              />
              <button
                onClick={handleAddConstraint}
                className="w-full px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
              >
                Agregar Restricción
              </button>
            </div>
          </div>
        )}
      </div>

      {/* No Negatividad */}
      <div className="mb-4">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={problem.nonNegativity}
            onChange={(e) => handleNonNegativityChange(e.target.checked)}
            className="w-4 h-4"
          />
          <span className="font-semibold">Restricciones de No Negatividad</span>
        </label>
        {problem.nonNegativity && (
          <p className="text-sm text-gray-600 mt-1">x₁ ≥ 0, x₂ ≥ 0</p>
        )}
      </div>

      {/* Botón de reinicio */}
      <div className="mt-4">
        <button
          onClick={() => {
            if (onReset) {
              onReset();
            } else {
              onProblemChange({
                objective: {
                  type: 'maximize',
                  coefficients: [3, 5],
                },
                constraints: [
                  {
                    id: '1',
                    coefficients: [1, 1],
                    operator: '<=',
                    rhs: 10,
                    label: 'Restricción 1',
                  },
                ],
                nonNegativity: true,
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
        <div className="space-y-1 text-sm">
          {problem.constraints.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-green-600 text-lg">✓</span>
              <p className="text-green-600">{problem.constraints.length} restricción(es) definida(s)</p>
            </div>
          )}
          {problem.constraints.length === 0 && (
            <div className="flex items-center gap-2">
              <span className="text-yellow-600 text-lg">⚠</span>
              <p className="text-yellow-600">Agregue al menos una restricción</p>
            </div>
          )}
          {problem.objective.coefficients.every(c => c === 0) && (
            <div className="flex items-center gap-2">
              <span className="text-yellow-600 text-lg">⚠</span>
              <p className="text-yellow-600">La función objetivo tiene coeficientes cero</p>
            </div>
          )}
          {!problem.objective.coefficients.every(c => c === 0) && (
            <div className="flex items-center gap-2">
              <span className="text-green-600 text-lg">✓</span>
              <p className="text-green-600">Función objetivo válida</p>
            </div>
          )}
          {problem.nonNegativity && (
            <div className="flex items-center gap-2">
              <span className="text-green-600 text-lg">✓</span>
              <p className="text-green-600">Restricciones de no negatividad activas</p>
            </div>
          )}
          {problem.constraints.some(c => c.coefficients.every(coeff => coeff === 0)) && (
            <div className="flex items-center gap-2">
              <span className="text-red-600 text-lg">✗</span>
              <p className="text-red-600">Algunas restricciones tienen coeficientes cero</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

