/**
 * Componente para mostrar la solución y explicaciones paso a paso
 */

import React, { useState } from 'react';
import { LinearProgrammingProblem, Solution, Vertex } from '../../types/linearProgramming';
import { generatePDFReport, captureCanvasAsImage } from '../../utils/pdfGenerator';

interface LPSolutionPanelProps {
  problem: LinearProgrammingProblem;
  solution?: Solution;
  onStepChange?: (stepIndex: number) => void;
  currentStepIndex?: number;
  graphCanvas?: HTMLCanvasElement;
}

export const LPSolutionPanel: React.FC<LPSolutionPanelProps> = ({
  problem,
  solution,
  onStepChange,
  currentStepIndex = 0,
  graphCanvas,
}) => {
  const [showVerticesTable, setShowVerticesTable] = useState(false);
  const [showExplanation, setShowExplanation] = useState(true);

  if (!solution) {
    return (
      <div className="bg-white p-4 rounded-lg shadow-md h-full">
        <h2 className="text-xl font-bold mb-4">Solución</h2>
        <p className="text-gray-600">Resuelve el problema para ver la solución aquí.</p>
      </div>
    );
  }

  const handleExportReport = () => {
    const report = {
      tipo: problem.objective.type === 'maximize' ? 'Maximización' : 'Minimización',
      funcionObjetivo: `Z = ${problem.objective.coefficients[0]}x₁ + ${problem.objective.coefficients[1]}x₂`,
      restricciones: problem.constraints.map(c => {
        const [a, b] = c.coefficients;
        return `${a}x₁ + ${b}x₂ ${c.operator} ${c.rhs} (${c.label})`;
      }),
      noNegatividad: problem.nonNegativity ? 'x₁ ≥ 0, x₂ ≥ 0' : 'No aplica',
      caso: solution.case,
      puntoOptimo: solution.optimalVertex
        ? `(${solution.optimalVertex.x.toFixed(2)}, ${solution.optimalVertex.y.toFixed(2)})`
        : 'N/A',
      valorOptimo: solution.optimalValue !== undefined ? solution.optimalValue.toFixed(2) : 'N/A',
      vertices: solution.allVertices.map(v => ({
        punto: `(${v.x.toFixed(2)}, ${v.y.toFixed(2)})`,
        factible: v.isFeasible,
        z: v.zValue?.toFixed(2),
        optimo: v.isOptimal,
      })),
      explicacion: solution.explanation,
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'reporte_pl.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-md h-full overflow-y-auto">
      <h2 className="text-xl font-bold mb-4">Solución y Explicación</h2>

      {/* Caso especial */}
      {solution.case === 'infeasible' && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded">
          <h3 className="font-semibold text-red-800 mb-2">⚠️ Sin Solución Factible</h3>
          <p className="text-sm text-red-700">
            No existe ningún punto que satisfaga todas las restricciones simultáneamente.
            La región factible está vacía.
          </p>
        </div>
      )}

      {solution.case === 'unbounded' && (
        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
          <h3 className="font-semibold text-yellow-800 mb-2">⚠️ Problema No Acotado</h3>
          <p className="text-sm text-yellow-700">
            La función objetivo puede mejorar indefinidamente sin alcanzar un valor máximo/mínimo.
          </p>
        </div>
      )}

      {solution.case === 'multiple' && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
          <h3 className="font-semibold text-blue-800 mb-2">ℹ️ Múltiples Soluciones Óptimas</h3>
          <p className="text-sm text-blue-700">
            La función objetivo es paralela a una restricción activa. Existen infinitas soluciones
            óptimas a lo largo del segmento entre los vértices óptimos.
          </p>
          {solution.multipleSolutionSegment && (
            <p className="text-sm text-blue-600 mt-2">
              Segmento óptimo: desde ({solution.multipleSolutionSegment.start.x.toFixed(2)},{' '}
              {solution.multipleSolutionSegment.start.y.toFixed(2)}) hasta (
              {solution.multipleSolutionSegment.end.x.toFixed(2)},{' '}
              {solution.multipleSolutionSegment.end.y.toFixed(2)})
            </p>
          )}
        </div>
      )}

      {/* Solución óptima */}
      {solution.optimalVertex && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded">
          <h3 className="font-semibold text-green-800 mb-2">✓ Solución Óptima</h3>
          <div className="space-y-1 text-sm">
            <p>
              <strong>Punto Óptimo:</strong> ({solution.optimalVertex.x.toFixed(2)},{' '}
              {solution.optimalVertex.y.toFixed(2)})
            </p>
            <p>
              <strong>Valor Óptimo:</strong> Z = {solution.optimalValue?.toFixed(2)}
            </p>
            <p>
              <strong>Tipo:</strong>{' '}
              {problem.objective.type === 'maximize' ? 'Maximización' : 'Minimización'}
            </p>
          </div>
        </div>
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

      {/* Tabla de vértices */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold">Evaluación de Vértices</h3>
          <button
            onClick={() => setShowVerticesTable(!showVerticesTable)}
            className="text-sm text-gray-600 hover:text-gray-800"
          >
            {showVerticesTable ? 'Ocultar' : 'Mostrar'} Tabla
          </button>
        </div>
        {showVerticesTable && (
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse border border-gray-300 text-sm">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-300 p-2">Vértice</th>
                  <th className="border border-gray-300 p-2">x₁</th>
                  <th className="border border-gray-300 p-2">x₂</th>
                  <th className="border border-gray-300 p-2">Z</th>
                  <th className="border border-gray-300 p-2">Factible</th>
                  <th className="border border-gray-300 p-2">Óptimo</th>
                </tr>
              </thead>
              <tbody>
                {solution.allVertices.map((vertex, index) => (
                  <tr
                    key={index}
                    className={vertex.isOptimal ? 'bg-yellow-100' : ''}
                  >
                    <td className="border border-gray-300 p-2">V{index + 1}</td>
                    <td className="border border-gray-300 p-2">{vertex.x.toFixed(2)}</td>
                    <td className="border border-gray-300 p-2">{vertex.y.toFixed(2)}</td>
                    <td className="border border-gray-300 p-2">
                      {vertex.zValue !== undefined ? vertex.zValue.toFixed(2) : '-'}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {vertex.isFeasible ? '✓' : '✗'}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {vertex.isOptimal ? '★' : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Información didáctica */}
      <div className="mb-4 p-3 bg-purple-50 border border-purple-200 rounded">
        <h3 className="font-semibold text-purple-800 mb-2">💡 Conceptos Clave</h3>
        <ul className="text-sm text-purple-700 space-y-1 list-disc list-inside">
          <li>
            <strong>Región Factible:</strong> Conjunto de puntos que satisfacen todas las
            restricciones.
          </li>
          <li>
            <strong>Vértices (FEV):</strong> Puntos extremos de la región factible donde se
            encuentran las soluciones óptimas.
          </li>
          <li>
            <strong>Teorema Fundamental:</strong> Si existe una solución óptima, al menos una
            está en un vértice.
          </li>
          <li>
            <strong>Línea de Nivel:</strong> Recta donde la función objetivo tiene un valor
            constante. Se desplaza para encontrar el óptimo.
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
            const graphImage = graphCanvas ? graphCanvas.toDataURL('image/png') : undefined;
            await generatePDFReport({
              title: 'Reporte PL - Método Gráfico',
              problem,
              solution,
              graphImage,
              type: 'lp-graph',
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

