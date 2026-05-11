/**
 * Componente para entrada de datos de PL General
 */

import React, { useState } from 'react';
import { GeneralLPProblem, GeneralConstraint, ConstraintOperator } from '../../types/simplex';

interface SimplexInputFormProps {
  problem: GeneralLPProblem;
  onProblemChange: (problem: GeneralLPProblem) => void;
  onLoadExample: (problem: GeneralLPProblem) => void;
  onReset?: () => void;
}

export const SimplexInputForm: React.FC<SimplexInputFormProps> = ({
  problem,
  onProblemChange,
  onLoadExample,
  onReset,
}) => {
  const numVars = problem.objective.coefficients.length;
  const [newConstraint, setNewConstraint] = useState({
    coefficients: new Array(numVars).fill(''),
    operator: '<=' as ConstraintOperator,
    rhs: '',
    label: '',
  });

  const handleAddVariable = () => {
    const newCoefficients = [...problem.objective.coefficients, 0];
    const newConstraints = problem.constraints.map(c => ({
      ...c,
      coefficients: [...c.coefficients, 0],
    }));
    
    onProblemChange({
      ...problem,
      objective: { ...problem.objective, coefficients: newCoefficients },
      constraints: newConstraints,
      variableTypes: [...problem.variableTypes, 'non-negative'],
      variableNames: problem.variableNames
        ? [...problem.variableNames, `x${newCoefficients.length}`]
        : undefined,
    });
  };

  const handleRemoveVariable = (index: number) => {
    if (numVars <= 1) {
      alert('Debe haber al menos una variable');
      return;
    }

    const newCoefficients = problem.objective.coefficients.filter((_, i) => i !== index);
    const newConstraints = problem.constraints.map(c => ({
      ...c,
      coefficients: c.coefficients.filter((_, i) => i !== index),
    }));
    const newVariableTypes = problem.variableTypes.filter((_, i) => i !== index);
    const newVariableNames = problem.variableNames?.filter((_, i) => i !== index);

    onProblemChange({
      ...problem,
      objective: { ...problem.objective, coefficients: newCoefficients },
      constraints: newConstraints,
      variableTypes: newVariableTypes,
      variableNames: newVariableNames,
    });
  };

  const handleObjectiveTypeChange = (type: 'maximize' | 'minimize') => {
    onProblemChange({
      ...problem,
      objective: { ...problem.objective, type },
    });
  };

  const handleObjectiveCoefficientChange = (index: number, value: string) => {
    const newCoefficients = [...problem.objective.coefficients];
    newCoefficients[index] = parseFloat(value) || 0;
    onProblemChange({
      ...problem,
      objective: { ...problem.objective, coefficients: newCoefficients },
    });
  };

  const handleAddConstraint = () => {
    const coefficients = newConstraint.coefficients.map(v => parseFloat(v) || 0);
    const rhs = parseFloat(newConstraint.rhs) || 0;

    if (coefficients.every(c => c === 0)) {
      alert('La restricción debe tener al menos un coeficiente no cero');
      return;
    }

    const constraint: GeneralConstraint = {
      id: `R${problem.constraints.length + 1}`,
      coefficients,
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
      coefficients: new Array(numVars).fill(''),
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

  const handleConstraintChange = (id: string, field: keyof GeneralConstraint, value: any) => {
    onProblemChange({
      ...problem,
      constraints: problem.constraints.map(c =>
        c.id === id ? { ...c, [field]: value } : c
      ),
    });
  };

  const varNames = problem.variableNames || 
    Array.from({ length: numVars }, (_, i) => `x${i + 1}`);

  return (
    <div className="bg-white p-4 rounded-lg shadow-md h-full overflow-y-auto">
      <div className="sticky top-0 bg-white z-10 pb-2 border-b border-gray-200 mb-4">
        <h2 className="text-xl font-bold mb-1">Entrada del Modelo</h2>
        <p className="text-xs text-gray-500">Define tu problema de programación lineal</p>
      </div>

      {/* Función Objetivo */}
      <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
        <h3 className="font-semibold mb-3 text-blue-800 flex items-center gap-2">
          <span>🎯</span> Función Objetivo
        </h3>
        <div className="flex gap-2 mb-3">
          <button
            onClick={() => handleObjectiveTypeChange('maximize')}
            className={`px-4 py-2 rounded font-semibold transition-all ${
              problem.objective.type === 'maximize'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
            title="Maximizar el valor de la función objetivo"
          >
            Maximizar
          </button>
          <button
            onClick={() => handleObjectiveTypeChange('minimize')}
            className={`px-4 py-2 rounded font-semibold transition-all ${
              problem.objective.type === 'minimize'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
            title="Minimizar el valor de la función objetivo"
          >
            Minimizar
          </button>
        </div>
        <div className="flex items-center gap-2 flex-wrap bg-white p-3 rounded border border-blue-200">
          <span className="font-bold text-lg text-blue-700">Z =</span>
          {problem.objective.coefficients.map((coeff, index) => (
            <React.Fragment key={index}>
              <input
                type="number"
                step="0.1"
                value={coeff}
                onChange={(e) => handleObjectiveCoefficientChange(index, e.target.value)}
                className="w-20 px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="0"
                title={`Coeficiente de ${varNames[index]}`}
              />
              <span className="font-semibold text-gray-700">{varNames[index]}</span>
              {index < numVars - 1 && <span className="text-gray-500">+</span>}
            </React.Fragment>
          ))}
          {problem.objective.constant !== undefined && (
            <>
              <span className="text-gray-500">+</span>
              <input
                type="number"
                step="0.1"
                value={problem.objective.constant}
                onChange={(e) =>
                  onProblemChange({
                    ...problem,
                    objective: {
                      ...problem.objective,
                      constant: parseFloat(e.target.value) || 0,
                    },
                  })
                }
                className="w-20 px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="0"
                title="Término constante de la función objetivo"
              />
            </>
          )}
        </div>
        <div className="mt-3 flex gap-2">
          <button
            onClick={handleAddVariable}
            className="px-3 py-1.5 bg-green-500 text-white rounded text-sm hover:bg-green-600 font-semibold transition-colors shadow-sm"
            title="Agregar una nueva variable al problema"
          >
            + Agregar Variable
          </button>
          {numVars > 1 && (
            <button
              onClick={() => handleRemoveVariable(numVars - 1)}
              className="px-3 py-1.5 bg-red-500 text-white rounded text-sm hover:bg-red-600 font-semibold transition-colors shadow-sm"
              title="Eliminar la última variable"
            >
              - Eliminar Variable
            </button>
          )}
        </div>
      </div>

      {/* Restricciones */}
      <div className="mb-4 p-3 bg-green-50 rounded-lg border border-green-200">
        <h3 className="font-semibold mb-3 text-green-800 flex items-center gap-2">
          <span>📋</span> Restricciones 
          <span className="px-2 py-0.5 bg-green-200 rounded-full text-xs font-normal">
            {problem.constraints.length}
          </span>
        </h3>
        
        {/* Lista de restricciones existentes */}
        {problem.constraints.length > 0 && (
          <div className="space-y-2 mb-3">
            {problem.constraints.map((constraint) => (
              <div key={constraint.id} className="p-3 bg-white rounded border border-green-200 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center gap-2 flex-wrap mb-2">
                  {constraint.coefficients.map((coeff, idx) => (
                    <React.Fragment key={idx}>
                      <input
                        type="number"
                        step="0.1"
                        value={coeff}
                        onChange={(e) =>
                          handleConstraintChange(constraint.id, 'coefficients', 
                            constraint.coefficients.map((c, i) => 
                              i === idx ? parseFloat(e.target.value) || 0 : c
                            )
                          )
                        }
                        className="w-16 px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        title={`Coeficiente de ${varNames[idx]}`}
                      />
                      <span className="text-sm font-semibold text-gray-700">{varNames[idx]}</span>
                      {idx < constraint.coefficients.length - 1 && <span className="text-sm text-gray-500">+</span>}
                    </React.Fragment>
                  ))}
                  <select
                    value={constraint.operator}
                    onChange={(e) =>
                      handleConstraintChange(constraint.id, 'operator', e.target.value as ConstraintOperator)
                    }
                    className="px-2 py-1 border border-gray-300 rounded text-sm font-semibold focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    title="Operador de la restricción"
                  >
                    <option value="<=">≤ (menor o igual)</option>
                    <option value=">=">≥ (mayor o igual)</option>
                    <option value="=">= (igual)</option>
                  </select>
                  <input
                    type="number"
                    step="0.1"
                    value={constraint.rhs}
                    onChange={(e) =>
                      handleConstraintChange(constraint.id, 'rhs', parseFloat(e.target.value) || 0)
                    }
                    className="w-20 px-2 py-1 border border-gray-300 rounded text-sm font-semibold focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    title="Lado derecho de la restricción"
                  />
                  <button
                    onClick={() => handleRemoveConstraint(constraint.id)}
                    className="px-2 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600 font-bold transition-colors shadow-sm"
                    title="Eliminar esta restricción"
                  >
                    ×
                  </button>
                </div>
                <input
                  type="text"
                  value={constraint.label || ''}
                  onChange={(e) => handleConstraintChange(constraint.id, 'label', e.target.value)}
                  placeholder="Etiqueta (opcional)"
                  className="w-full px-2 py-1 border border-gray-300 rounded text-xs text-gray-600 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
              </div>
            ))}
          </div>
        )}

        {/* Formulario para nueva restricción */}
        <div className="p-3 bg-white rounded border-2 border-dashed border-green-300">
          <h4 className="text-sm font-semibold mb-2 text-green-700">➕ Agregar Nueva Restricción</h4>
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap bg-gray-50 p-2 rounded">
              {newConstraint.coefficients.map((coeff, idx) => (
                <React.Fragment key={idx}>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="0"
                    value={coeff}
                    onChange={(e) => {
                      const newCoeffs = [...newConstraint.coefficients];
                      newCoeffs[idx] = e.target.value;
                      setNewConstraint({ ...newConstraint, coefficients: newCoeffs });
                    }}
                    className="w-16 px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    title={`Coeficiente de ${varNames[idx]}`}
                  />
                  <span className="text-sm font-semibold text-gray-700">{varNames[idx]}</span>
                  {idx < numVars - 1 && <span className="text-sm text-gray-500">+</span>}
                </React.Fragment>
              ))}
              <select
                value={newConstraint.operator}
                onChange={(e) =>
                  setNewConstraint({ ...newConstraint, operator: e.target.value as ConstraintOperator })
                }
                className="px-2 py-1 border border-gray-300 rounded text-sm font-semibold focus:ring-2 focus:ring-green-500 focus:border-green-500"
                title="Operador de la restricción"
              >
                <option value="<=">≤</option>
                <option value=">=">≥</option>
                <option value="=">=</option>
              </select>
              <input
                type="number"
                step="0.1"
                placeholder="0"
                value={newConstraint.rhs}
                onChange={(e) => setNewConstraint({ ...newConstraint, rhs: e.target.value })}
                className="w-20 px-2 py-1 border border-gray-300 rounded text-sm font-semibold focus:ring-2 focus:ring-green-500 focus:border-green-500"
                title="Lado derecho de la restricción"
              />
            </div>
            <input
              type="text"
              value={newConstraint.label}
              onChange={(e) => setNewConstraint({ ...newConstraint, label: e.target.value })}
              placeholder="Etiqueta (opcional, ej: 'Recurso M1', 'Requerimiento mínimo')"
              className="w-full px-2 py-1 border border-gray-300 rounded text-xs text-gray-600 focus:ring-2 focus:ring-green-500 focus:border-green-500"
            />
            <button
              onClick={handleAddConstraint}
              className="w-full px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 font-semibold transition-colors shadow-sm"
            >
              ➕ Agregar Restricción
            </button>
          </div>
        </div>
      </div>

      {/* Variables */}
      <div className="mb-4 p-3 bg-purple-50 rounded-lg border border-purple-200">
        <h3 className="font-semibold mb-3 text-purple-800 flex items-center gap-2">
          <span>📊</span> Tipo de Variables
        </h3>
        <div className="space-y-2 bg-white p-2 rounded border border-purple-200">
          {varNames.map((name, index) => (
            <label key={index} className="flex items-center gap-3 p-2 hover:bg-purple-50 rounded transition-colors cursor-pointer">
              <span className="w-12 text-sm font-semibold text-gray-700">{name}:</span>
              <select
                value={problem.variableTypes[index] || 'non-negative'}
                onChange={(e) => {
                  const newTypes = [...problem.variableTypes];
                  newTypes[index] = e.target.value as 'non-negative' | 'free';
                  onProblemChange({ ...problem, variableTypes: newTypes });
                }}
                className="px-3 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                title={problem.variableTypes[index] === 'non-negative' ? 'Variable no negativa (≥ 0)' : 'Variable libre (puede ser negativa)'}
              >
                <option value="non-negative">≥ 0 (No negativa)</option>
                <option value="free">Libre (puede ser negativa)</option>
              </select>
            </label>
          ))}
        </div>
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
                variableTypes: ['non-negative', 'non-negative'],
                variableNames: ['x1', 'x2'],
              });
            }
          }}
          className="w-full px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 font-semibold transition-colors shadow-sm"
          title="Reiniciar el modelo a valores por defecto"
        >
          🔄 Borrar Todo / Reiniciar
        </button>
      </div>

      {/* Validación en tiempo real */}
      <div className="mt-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
        <h3 className="font-semibold mb-3 text-yellow-800 flex items-center gap-2">
          <span>✅</span> Validación del Modelo
        </h3>
        <div className="space-y-2 text-sm bg-white p-2 rounded border border-yellow-200">
          {problem.objective.coefficients.length > 0 && (
            <div className="flex items-center gap-2 p-1 rounded bg-green-50">
              <span className="text-green-600 text-lg">✓</span>
              <p className="text-green-700 font-medium">{problem.objective.coefficients.length} variable(s) definida(s)</p>
            </div>
          )}
          {problem.objective.coefficients.length === 0 && (
            <div className="flex items-center gap-2 p-1 rounded bg-red-50">
              <span className="text-red-600 text-lg">✗</span>
              <p className="text-red-700 font-medium">Debe haber al menos una variable</p>
            </div>
          )}
          {problem.constraints.length > 0 && (
            <div className="flex items-center gap-2 p-1 rounded bg-green-50">
              <span className="text-green-600 text-lg">✓</span>
              <p className="text-green-700 font-medium">{problem.constraints.length} restricción(es) definida(s)</p>
            </div>
          )}
          {problem.constraints.length === 0 && (
            <div className="flex items-center gap-2 p-1 rounded bg-yellow-50">
              <span className="text-yellow-600 text-lg">⚠</span>
              <p className="text-yellow-700 font-medium">Agregue al menos una restricción</p>
            </div>
          )}
          {problem.objective.coefficients.every(c => c === 0) && problem.objective.coefficients.length > 0 && (
            <div className="flex items-center gap-2 p-1 rounded bg-yellow-50">
              <span className="text-yellow-600 text-lg">⚠</span>
              <p className="text-yellow-700 font-medium">La función objetivo tiene coeficientes cero</p>
            </div>
          )}
          {!problem.objective.coefficients.every(c => c === 0) && problem.objective.coefficients.length > 0 && (
            <div className="flex items-center gap-2 p-1 rounded bg-green-50">
              <span className="text-green-600 text-lg">✓</span>
              <p className="text-green-700 font-medium">Función objetivo válida</p>
            </div>
          )}
          {problem.constraints.some(c => c.coefficients.every(coeff => coeff === 0)) && (
            <div className="flex items-center gap-2 p-1 rounded bg-red-50">
              <span className="text-red-600 text-lg">✗</span>
              <p className="text-red-700 font-medium">Al menos una restricción tiene todos los coeficientes en cero</p>
            </div>
          )}
          {problem.constraints.some(c => c.rhs < 0 && c.operator === '>=') && (
            <div className="flex items-center gap-2 p-1 rounded bg-yellow-50">
              <span className="text-yellow-600 text-lg">⚠</span>
              <p className="text-yellow-700 font-medium">Algunas restricciones ≥ tienen RHS negativo</p>
            </div>
          )}
          {problem.constraints.length > 0 && problem.constraints.some(c => c.coefficients.length !== problem.objective.coefficients.length) && (
            <div className="flex items-center gap-2 p-1 rounded bg-red-50">
              <span className="text-red-600 text-lg">✗</span>
              <p className="text-red-700 font-medium">Algunas restricciones tienen número incorrecto de coeficientes</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

