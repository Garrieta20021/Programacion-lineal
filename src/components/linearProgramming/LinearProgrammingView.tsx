/**
 * Vista principal de Programación Lineal - Método Gráfico
 */

import React, { useState } from 'react';
import { LinearProgrammingProblem, Solution } from '../../types/linearProgramming';
import { solveLinearProgramming } from '../../utils/linearProgramming';
import { LPInputForm } from './LPInputForm';
import { LPGraph } from './LPGraph';
import { LPSolutionPanel } from './LPSolutionPanel';
import { lpExamples } from '../../data/lpExamples';
import { useToast } from '../common/Toast';
import { autoSaveProblem, loadProblem } from '../../utils/storage';
import { saveToHistory } from '../../utils/historyManager';

const initialProblem: LinearProgrammingProblem = {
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
};

export const LinearProgrammingView: React.FC = () => {
  const [problem, setProblem] = useState<LinearProgrammingProblem>(() => {
    const saved = loadProblem('lp-graph');
    return saved || initialProblem;
  });
  const [solution, setSolution] = useState<Solution | undefined>();
  const [showVertices, setShowVertices] = useState(true);
  const [showFeasibleRegion, setShowFeasibleRegion] = useState(true);
  const graphCanvasRef = React.useRef<HTMLCanvasElement>(null);
  const toast = useToast();

  // Auto-guardar
  React.useEffect(() => {
    autoSaveProblem('lp-graph', problem);
  }, [problem]);

  const handleSolve = () => {
    // Validaciones
    if (problem.constraints.length === 0) {
      toast.showToast('Debe agregar al menos una restricción', 'error');
      return;
    }

    if (problem.objective.coefficients.every(c => c === 0)) {
      toast.showToast('La función objetivo tiene todos los coeficientes en cero', 'warning');
    }

    // Verificar que todas las restricciones tengan coeficientes válidos
    const invalidConstraints = problem.constraints.filter(c => 
      c.coefficients.every(coeff => coeff === 0)
    );
    
    if (invalidConstraints.length > 0) {
      toast.showToast(
        `${invalidConstraints.length} restricción(es) tiene(n) todos los coeficientes en cero`,
        'warning'
      );
    }

    try {
      const result = solveLinearProgramming(
        problem.objective,
        problem.constraints,
        problem.nonNegativity
      );
      setSolution(result);
      // Guardar en historial
      saveToHistory({
        type: 'linear-programming',
        problem,
        solution: result,
        name: `PL Gráfico - ${new Date().toLocaleDateString()}`,
      });
      toast.showToast('Problema resuelto correctamente', 'success');
    } catch (error) {
      toast.showToast(
        `Error al resolver: ${error instanceof Error ? error.message : 'Error desconocido'}`,
        'error'
      );
    }
  };

  const handleLoadExample = (exampleProblem: LinearProgrammingProblem) => {
    setProblem(exampleProblem);
    setSolution(undefined);
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-7xl mx-auto">
        <header className="mb-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Método Gráfico de Programación Lineal
          </h1>
          <p className="text-gray-600">
            Visualiza y resuelve problemas de PL con dos variables
          </p>
        </header>

        {/* Barra de acciones principal */}
        <div className="mb-6 bg-white rounded-2xl shadow-xl p-6 border border-gray-200">
          <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
            <div className="flex-1">
              <h2 className="text-xl font-bold text-gray-800 mb-2">🎯 Acciones Rápidas</h2>
              <p className="text-sm text-gray-600">
                Resuelve tu problema o explora ejemplos predefinidos
              </p>
            </div>
            <div className="flex gap-3 flex-wrap">
              <button
                onClick={handleSolve}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 font-semibold shadow-lg hover:shadow-xl transition-all transform hover:scale-105 flex items-center gap-2"
              >
                <span className="text-xl">✨</span>
                Resolver y Graficar
              </button>
              <div className="flex gap-2 items-center bg-gray-100 rounded-xl p-2">
                <label className="flex items-center gap-2 cursor-pointer px-3 py-1 hover:bg-gray-200 rounded-lg transition-colors">
                  <input
                    type="checkbox"
                    checked={showVertices}
                    onChange={(e) => setShowVertices(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded"
                  />
                  <span className="text-sm font-medium">Vértices</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer px-3 py-1 hover:bg-gray-200 rounded-lg transition-colors">
                  <input
                    type="checkbox"
                    checked={showFeasibleRegion}
                    onChange={(e) => setShowFeasibleRegion(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded"
                  />
                  <span className="text-sm font-medium">Región Factible</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-4 bg-white p-5 rounded-lg shadow-md border border-gray-200">
          <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
            <span>📚</span> Cargar Ejemplos
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {lpExamples.map((example, index) => (
              <button
                key={index}
                onClick={() => handleLoadExample(example.problem)}
                className="p-4 bg-indigo-50 border-2 border-indigo-200 rounded-xl hover:border-indigo-400 hover:shadow-md transition-all text-left"
              >
                <div className="font-semibold text-indigo-900 mb-1">
                  {example.name}
                </div>
                <div className="text-sm text-gray-600 line-clamp-2">
                  {example.description}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-1">
            <LPInputForm
              problem={problem}
              onProblemChange={setProblem}
              onLoadExample={handleLoadExample}
              onReset={() => {
                setProblem(initialProblem);
                setSolution(undefined);
              }}
            />
          </div>

          <div className="lg:col-span-1">
            <LPGraph
              problem={problem}
              solution={solution}
              showVertices={showVertices}
              showFeasibleRegion={showFeasibleRegion}
              canvasRef={graphCanvasRef}
            />
          </div>

          <div className="lg:col-span-1">
            <LPSolutionPanel
              problem={problem}
              solution={solution}
              graphCanvas={graphCanvasRef.current || undefined}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

