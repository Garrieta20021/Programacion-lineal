/**
 * Panel de solución y explicaciones para Simplex
 */

import React, { useState } from 'react';
import { SimplexSolution, GeneralLPProblem } from '../../types/simplex';
import { generateSensitivityReport } from '../../utils/sensitivityAnalysis';
import { generateVariableNames } from '../../utils/simplexComplete';
import { generatePDFReport } from '../../utils/pdfGenerator';
import { verifySolution } from '../../utils/solutionVerification';

interface SimplexSolutionPanelProps {
  problem: GeneralLPProblem;
  solution?: SimplexSolution;
}

export const SimplexSolutionPanel: React.FC<SimplexSolutionPanelProps> = ({
  problem,
  solution,
}) => {
  const [showExplanation, setShowExplanation] = useState(true);
  const [showStandardForm, setShowStandardForm] = useState(false);
  const [showSensitivity, setShowSensitivity] = useState(false);

  if (!solution) {
    return (
      <div className="bg-white p-4 rounded-lg shadow-md h-full">
        <div className="sticky top-0 bg-white z-10 pb-2 border-b border-gray-200 mb-4">
          <h2 className="text-xl font-bold mb-1">Solución y Explicación</h2>
          <p className="text-xs text-gray-500">Resultados del método Simplex</p>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
          <div className="text-4xl mb-2">📊</div>
          <p className="text-gray-600 font-medium">Resuelve el problema para ver la solución aquí.</p>
          <p className="text-sm text-gray-500 mt-2">
            La solución incluirá el valor óptimo, variables óptimas y explicaciones paso a paso.
          </p>
        </div>
      </div>
    );
  }

  // Calcular análisis de sensibilidad (después de verificar que solution existe)
  const varNames = generateVariableNames(
    solution.standardForm.originalVariableCount,
    solution.standardForm.slackVariables,
    solution.standardForm.surplusVariables,
    solution.standardForm.artificialVariables
  );
  
  const sensitivityReport = solution.case === 'optimal' 
    ? generateSensitivityReport(solution, varNames, solution.standardForm)
    : null;
  
  // MEJORA: Verificar solución
  const verification = solution.case === 'optimal'
    ? verifySolution(problem, solution)
    : null;

  const handleExportReport = () => {
    const report = {
      problema: {
        tipo: problem.objective.type === 'maximize' ? 'Maximización' : 'Minimización',
        funcionObjetivo: `Z = ${problem.objective.coefficients
          .map((c, i) => `${c}x${i + 1}`)
          .join(' + ')}`,
        restricciones: problem.constraints.map(c => {
          const expr = c.coefficients
            .map((a, i) => `${a}x${i + 1}`)
            .join(' + ');
          return `${expr} ${c.operator} ${c.rhs}`;
        }),
      },
      formaEstandar: {
        variablesOriginales: solution.standardForm.originalVariableCount,
        variablesHolgura: solution.standardForm.slackVariables,
        variablesExceso: solution.standardForm.surplusVariables,
        variablesArtificiales: solution.standardForm.artificialVariables,
      },
      iteraciones: solution.tables.length,
      solucionOptima: solution.optimalSolution,
      valorOptimo: solution.optimalValue,
      caso: solution.case,
      explicacion: solution.explanation,
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'reporte_simplex.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const originalVarNames = Array.from(
    { length: solution.standardForm.originalVariableCount },
    (_, i) => `x${i + 1}`
  );

  return (
    <div className="bg-white p-4 rounded-lg shadow-md h-full overflow-y-auto">
      <h2 className="text-xl font-bold mb-4">Solución y Explicación</h2>

      {/* Caso especial */}
      {solution.case === 'unbounded' && (
        <div className="mb-4 p-4 bg-red-50 border-2 border-red-300 rounded-lg shadow-sm">
          <h3 className="font-bold text-red-800 mb-2 text-lg flex items-center gap-2">
            <span>⚠️</span> Problema No Acotado
          </h3>
          <p className="text-sm text-red-700 leading-relaxed">
            La función objetivo puede mejorar indefinidamente. No existe solución óptima finita.
          </p>
          <div className="mt-3 p-2 bg-red-100 rounded border border-red-200">
            <p className="text-xs text-red-800 font-semibold">💡 Sugerencia:</p>
            <p className="text-xs text-red-700 mt-1">
              Verifica que todas las restricciones estén correctamente definidas y que el problema tenga sentido en el contexto real.
            </p>
          </div>
        </div>
      )}

      {solution.case === 'degenerate' && (
        <div className="mb-4 p-4 bg-yellow-50 border-2 border-yellow-300 rounded-lg shadow-sm">
          <h3 className="font-bold text-yellow-800 mb-2 text-lg flex items-center gap-2">
            <span>⚠️</span> Solución Degenerada
          </h3>
          <p className="text-sm text-yellow-700 leading-relaxed">
            Al menos una variable básica tiene valor cero. Puede causar ciclado.
          </p>
          <div className="mt-3 p-2 bg-yellow-100 rounded border border-yellow-200">
            <p className="text-xs text-yellow-800 font-semibold">💡 Nota:</p>
            <p className="text-xs text-yellow-700 mt-1">
              El algoritmo usa la regla de Bland automáticamente para evitar ciclado en casos degenerados.
            </p>
          </div>
        </div>
      )}

      {/* Verificación de solución */}
      {verification && (
        <div className={`mb-4 p-4 rounded-lg shadow-sm border-2 ${
          verification.isCorrect 
            ? 'bg-green-50 border-green-300' 
            : 'bg-yellow-50 border-yellow-300'
        }`}>
          <h3 className={`font-bold mb-2 text-lg flex items-center gap-2 ${
            verification.isCorrect ? 'text-green-800' : 'text-yellow-800'
          }`}>
            <span>{verification.isCorrect ? '✓' : '⚠'}</span> 
            Verificación de Solución
          </h3>
          <p className={`text-sm mb-2 ${
            verification.isCorrect ? 'text-green-700' : 'text-yellow-700'
          }`}>
            {verification.summary}
          </p>
          {verification.feasibility.violations.length > 0 && (
            <div className="mt-2">
              <p className="text-xs font-semibold text-red-700">Violaciones de factibilidad:</p>
              <ul className="text-xs text-red-600 list-disc list-inside">
                {verification.feasibility.violations.slice(0, 3).map((v, i) => (
                  <li key={i}>{v.message}</li>
                ))}
              </ul>
            </div>
          )}
          {verification.optimality.violations.length > 0 && (
            <div className="mt-2">
              <p className="text-xs font-semibold text-red-700">Violaciones de optimalidad:</p>
              <ul className="text-xs text-red-600 list-disc list-inside">
                {verification.optimality.violations.slice(0, 3).map((v, i) => (
                  <li key={i}>{v.message}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Solución óptima */}
      {solution.case === 'optimal' && (
        <div className="mb-4 p-4 bg-green-50 border-2 border-green-300 rounded-lg shadow-sm">
          <h3 className="font-bold text-green-800 mb-3 text-lg flex items-center gap-2">
            <span>✓</span> Solución Óptima Encontrada
          </h3>
          <div className="space-y-3 text-sm bg-white p-3 rounded border border-green-200">
            <div className="flex items-center justify-between p-2 bg-green-100 rounded">
              <span className="font-semibold text-green-800">Valor Óptimo:</span>
              <span className="text-lg font-bold text-green-700">Z = {solution.optimalValue.toFixed(4)}</span>
            </div>
            <div>
              <p className="font-semibold text-gray-700 mb-2">Variables Óptimas:</p>
              <div className="grid grid-cols-2 gap-2">
                {originalVarNames.map(name => (
                  <div key={name} className="flex items-center justify-between p-2 bg-gray-50 rounded border border-gray-200">
                    <span className="font-semibold text-gray-700">{name}:</span>
                    <span className="font-mono text-blue-700 font-semibold">
                      {solution.optimalSolution[name]?.toFixed(4) || '0.0000'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Forma estándar */}
      {showStandardForm && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-blue-800">Forma Estándar</h3>
            <button
              onClick={() => setShowStandardForm(false)}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              Ocultar
            </button>
          </div>
          <div className="text-sm text-blue-700 space-y-1">
            <p>
              Variables originales: {solution.standardForm.originalVariableCount}
            </p>
            <p>Variables de holgura: {solution.standardForm.slackVariables}</p>
            <p>Variables de exceso: {solution.standardForm.surplusVariables}</p>
            <p>Variables artificiales: {solution.standardForm.artificialVariables}</p>
            <p>Total de variables: {solution.standardForm.totalVariableCount}</p>
          </div>
        </div>
      )}

      {!showStandardForm && (
        <button
          onClick={() => setShowStandardForm(true)}
          className="mb-4 text-sm text-blue-600 hover:text-blue-800"
        >
          Mostrar Forma Estándar
        </button>
      )}

      {/* Explicación paso a paso */}
      {showExplanation && solution.explanation.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold">Explicación Paso a Paso</h3>
            <button
              onClick={() => setShowExplanation(false)}
              className="text-sm text-gray-600 hover:text-gray-800"
            >
              Ocultar
            </button>
          </div>
          <div className="space-y-2">
            {solution.explanation.map((step, index) => (
              <div key={index} className="p-2 bg-blue-50 rounded border-l-4 border-blue-400">
                <p className="text-sm text-gray-700">{step}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {!showExplanation && (
        <button
          onClick={() => setShowExplanation(true)}
          className="mb-4 text-sm text-blue-600 hover:text-blue-800"
        >
          Mostrar Explicación
        </button>
      )}

      {/* Resumen de iteraciones */}
      <div className="mb-4 p-4 bg-purple-50 border-2 border-purple-300 rounded-lg shadow-sm">
        <h3 className="font-bold text-purple-800 mb-3 text-lg flex items-center gap-2">
          <span>📊</span> Resumen del Proceso
        </h3>
        <div className="text-sm text-purple-700 space-y-2 bg-white p-3 rounded border border-purple-200">
          <div className="flex items-center justify-between p-2 bg-purple-50 rounded">
            <span className="font-semibold">Iteraciones realizadas:</span>
            <span className="font-bold text-purple-800">{solution.tables.length}</span>
          </div>
          <div className="flex items-center justify-between p-2 bg-purple-50 rounded">
            <span className="font-semibold">Método utilizado:</span>
            <span className="font-bold text-purple-800">
              {solution.method === 'simplex' && 'Simplex Normal'}
              {solution.method === 'dual-simplex' && 'Simplex Dual'}
              {solution.method === 'two-phase' && 'Método de Dos Fases'}
            </span>
          </div>
          <div className="flex items-center justify-between p-2 bg-purple-50 rounded">
            <span className="font-semibold">Estado final:</span>
            <span className={`font-bold px-2 py-1 rounded ${
              solution.case === 'optimal' ? 'bg-green-100 text-green-800' :
              solution.case === 'unbounded' ? 'bg-red-100 text-red-800' :
              solution.case === 'infeasible' ? 'bg-red-100 text-red-800' :
              solution.case === 'multiple' ? 'bg-blue-100 text-blue-800' :
              'bg-yellow-100 text-yellow-800'
            }`}>
              {solution.case === 'optimal' && 'Óptima'}
              {solution.case === 'unbounded' && 'No acotada'}
              {solution.case === 'infeasible' && 'Infactible'}
              {solution.case === 'multiple' && 'Múltiple'}
              {solution.case === 'degenerate' && 'Degenerada'}
            </span>
          </div>
        </div>
      </div>

      {/* Análisis de Sensibilidad */}
      {sensitivityReport && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-orange-800">📈 Análisis de Sensibilidad</h3>
            <button
              onClick={() => setShowSensitivity(!showSensitivity)}
              className="text-sm text-orange-600 hover:text-orange-800"
            >
              {showSensitivity ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>
          {showSensitivity && (
            <div className="p-3 bg-orange-50 border border-orange-200 rounded space-y-4">
              {/* Precios Sombra */}
              {sensitivityReport.shadowPrices.length > 0 && (
                <div>
                  <h4 className="font-semibold text-orange-700 mb-2">Precios Sombra</h4>
                  <div className="space-y-1 text-sm">
                    {sensitivityReport.shadowPrices.map((sp, idx) => (
                      <div key={idx} className="p-2 bg-white rounded">
                        <p><strong>{sp.constraint}:</strong> {sp.price.toFixed(4)}</p>
                        <p className="text-xs text-gray-600">{sp.interpretation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Rangos de Coeficientes */}
              {sensitivityReport.objectiveCoefficientRanges.length > 0 && (
                <div>
                  <h4 className="font-semibold text-orange-700 mb-2">Rangos de Coeficientes de FO</h4>
                  <div className="space-y-1 text-sm">
                    {sensitivityReport.objectiveCoefficientRanges.slice(0, solution.standardForm.originalVariableCount).map((range, idx) => (
                      <div key={idx} className="p-2 bg-white rounded">
                        <p>
                          <strong>{range.variable}:</strong> [{range.lowerBound.toFixed(2)}, {range.upperBound.toFixed(2)}]
                        </p>
                        <p className="text-xs text-gray-600">
                          Valor actual: {range.currentValue.toFixed(2)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Conceptos clave */}
      <div className="mb-4 p-3 bg-indigo-50 border border-indigo-200 rounded">
        <h3 className="font-semibold text-indigo-800 mb-2">💡 Conceptos Clave del Simplex</h3>
        <ul className="text-sm text-indigo-700 space-y-1 list-disc list-inside">
          <li>
            <strong>Forma Estándar:</strong> Todas las restricciones son igualdades con variables
            no negativas.
          </li>
          <li>
            <strong>Variables Básicas:</strong> Variables con coeficiente 1 en una fila y 0 en las
            demás.
          </li>
          <li>
            <strong>Variable Entrante:</strong> Variable no básica con mayor costo reducido
            (maximización) o menor (minimización).
          </li>
          <li>
            <strong>Variable Saliente:</strong> Variable básica con menor cociente positivo (regla
            del cociente mínimo).
          </li>
          <li>
            <strong>Pivote:</strong> Elemento en la intersección de la fila saliente y columna
            entrante.
          </li>
        </ul>
      </div>

      {/* Exportar reporte */}
      <div className="mt-4 space-y-2">
        <button
          onClick={handleExportReport}
          className="w-full px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
        >
          Exportar Reporte (JSON)
        </button>
        <button
          onClick={async () => {
            if (!solution) return;
            await generatePDFReport({
              title: 'Reporte Simplex',
              problem,
              solution,
              tables: solution.tables,
              type: 'simplex',
            });
          }}
          className="w-full px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
        >
          📄 Exportar PDF
        </button>
      </div>
    </div>
  );
};

