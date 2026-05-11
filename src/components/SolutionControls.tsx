/**
 * Componente para controles de solución y visualización paso a paso
 */

import React, { useState, useEffect } from 'react';
import { TransportationProblem, Solution } from '../types';
import { computeNorthwest } from '../algorithms/northwest';
import { computeLeastCost } from '../algorithms/leastCost';
import { computeVogel } from '../algorithms/vogel';
import { useToast } from './common/Toast';
import { generatePDFReport } from '../utils/pdfGenerator';
import { verifyTransportSolution } from '../utils/solutionVerification';
import { Tooltip } from './common/Tooltip';
import { saveToHistory } from '../utils/historyManager';

interface SolutionControlsProps {
  problem: TransportationProblem;
  onSolutionChange: (solution: Solution | null) => void;
  onStepChange: (stepIndex: number) => void;
  currentStepIndex: number;
  examMode: boolean;
  onExamModeChange: (enabled: boolean) => void;
  onExamCellClick?: (row: number, col: number) => void;
  clickableCells?: Array<{ row: number; col: number }>;
  examCellClickHandler?: (row: number, col: number) => void;
}

export const SolutionControls: React.FC<SolutionControlsProps> = ({
  problem,
  onSolutionChange,
  onStepChange,
  currentStepIndex,
  examMode,
  onExamModeChange,
  onExamCellClick,
  clickableCells,
  examCellClickHandler,
}) => {
  const [solutions, setSolutions] = useState<{
    northwest?: Solution;
    leastCost?: Solution;
    vogel?: Solution;
  }>({});
  const [autoPlay, setAutoPlay] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<'northwest' | 'least-cost' | 'vogel' | null>(null);
  const [examFeedback, setExamFeedback] = useState<{ correct: boolean; message: string } | null>(null);
  const [examUserSelection, setExamUserSelection] = useState<{ row: number; col: number } | null>(null);
  const [loadingMethods, setLoadingMethods] = useState<Set<string>>(new Set());
  const [calculatingProgress, setCalculatingProgress] = useState<string>('');
  const toast = useToast();

  const currentSolution = selectedMethod ? solutions[selectedMethod] : null;
  const currentStep = currentSolution?.steps[currentStepIndex];

  useEffect(() => {
    if (autoPlay && currentSolution && currentStepIndex < currentSolution.steps.length - 1) {
      const timer = setTimeout(() => {
        onStepChange(currentStepIndex + 1);
      }, 2000);
      return () => clearTimeout(timer);
    } else if (autoPlay && currentStepIndex >= (currentSolution?.steps.length || 0) - 1) {
      setAutoPlay(false);
    }
  }, [autoPlay, currentStepIndex, currentSolution]);

  const handleMethodSelect = async (method: 'northwest' | 'least-cost' | 'vogel') => {
    // Validaciones mejoradas antes de resolver
    const totalSupply = problem.supply.reduce((sum, val) => sum + val, 0);
    const totalDemand = problem.demand.reduce((sum, val) => sum + val, 0);

    if (totalSupply === 0 && totalDemand === 0) {
      toast.showToast('La oferta y demanda totales no pueden ser cero', 'error');
      return;
    }

    if (problem.costs.some(row => row.some(cost => isNaN(cost) || !isFinite(cost)))) {
      toast.showToast('Hay valores inválidos en la matriz de costos', 'error');
      return;
    }

    // Verificar que el problema esté balanceado o balancearlo automáticamente
    const supplySum = problem.supply.reduce((a, b) => a + b, 0);
    const demandSum = problem.demand.reduce((a, b) => a + b, 0);
    if (Math.abs(supplySum - demandSum) > 0.01) {
      toast.showToast('El problema no está balanceado. Se balanceará automáticamente.', 'info');
    }

    // Si ya existe la solución, solo cambiar la selección
    if (solutions[method]) {
      setSelectedMethod(method);
      onSolutionChange(solutions[method]);
      onStepChange(0);
      return;
    }

    // Mostrar indicador de carga
    setLoadingMethods(prev => new Set(prev).add(method));
    const methodNames: { [key: string]: string } = {
      'northwest': 'Esquina Noroeste',
      'least-cost': 'Costo Mínimo',
      'vogel': 'Vogel'
    };
    setCalculatingProgress(`Calculando ${methodNames[method]}...`);

    try {
      let solution: Solution;
      
      // Usar setTimeout para permitir que la UI se actualice
      await new Promise(resolve => setTimeout(resolve, 10));
      
      setCalculatingProgress(`Aplicando método ${methodNames[method]}...`);
      switch (method) {
        case 'northwest':
          solution = computeNorthwest(problem);
          break;
        case 'least-cost':
          solution = computeLeastCost(problem);
          break;
        case 'vogel':
          solution = computeVogel(problem);
          break;
      }
      
      // Verificar solución automáticamente
      setCalculatingProgress('Verificando solución...');
      const verification = verifyTransportSolution(problem, solution);
      
      if (!verification.isValid) {
        toast.showToast(
          `⚠ Advertencia: Se detectaron ${verification.errors.length} error(es) en la solución`,
          'warning'
        );
        console.warn('Errores de verificación:', verification.errors);
      } else if (verification.warnings.length > 0) {
        toast.showToast(
          `ℹ ${verification.warnings.length} advertencia(s) en la solución`,
          'info'
        );
      } else {
        toast.showToast(
          `✓ Solución calculada correctamente. Costo total: ${solution.totalCost.toFixed(2)}`,
          'success'
        );
      }
      
      setSolutions(prev => ({ ...prev, [method]: solution }));
      setSelectedMethod(method);
      onSolutionChange(solution);
      onStepChange(0);
      
      // Guardar en historial
      saveToHistory({
        type: 'transport',
        problem,
        solution,
        name: `Transporte ${methodNames[method]} - ${new Date().toLocaleDateString()}`,
      });
    } catch (error) {
      toast.showToast(
        `Error al resolver con ${methodNames[method]}: ${error instanceof Error ? error.message : 'Error desconocido'}`,
        'error'
      );
      console.error('Error calculando solución:', error);
    } finally {
      setLoadingMethods(prev => {
        const newSet = new Set(prev);
        newSet.delete(method);
        return newSet;
      });
      setCalculatingProgress('');
    }
  };

  const handlePrevious = () => {
    if (currentStepIndex > 0) {
      onStepChange(currentStepIndex - 1);
    }
  };

  const handleNext = () => {
    if (currentSolution && currentStepIndex < currentSolution.steps.length - 1) {
      if (examMode && examUserSelection === null) {
        setExamFeedback({
          correct: false,
          message: 'Por favor selecciona una celda antes de continuar',
        });
        return;
      }
      setExamFeedback(null);
      setExamUserSelection(null);
      onStepChange(currentStepIndex + 1);
    }
  };

  const handleExamCellClickInternal = React.useCallback((row: number, col: number) => {
    if (!currentSolution || !examMode) return;

    const nextStep = currentSolution.steps[currentStepIndex + 1];
    if (!nextStep) {
      setExamFeedback({
        correct: false,
        message: 'No hay más pasos disponibles',
      });
      return;
    }

    const correctCell = nextStep.selectedCell;
    const isCorrect = correctCell.row === row && correctCell.col === col;

    setExamUserSelection({ row, col });

    if (isCorrect) {
      setExamFeedback({
        correct: true,
        message: `¡Correcto! Se selecciona la celda (${row + 1}, ${col + 1}) porque ${nextStep.explanation}`,
      });
    } else {
      setExamFeedback({
        correct: false,
        message: `Incorrecto. La celda correcta es (${correctCell.row + 1}, ${correctCell.col + 1}). ${nextStep.explanation}`,
      });
    }

    if (onExamCellClick) {
      onExamCellClick(row, col);
    }
  }, [currentSolution, currentStepIndex, examMode, onExamCellClick]);

  // Exponer la función al componente padre
  React.useEffect(() => {
    if (examCellClickHandler && typeof examCellClickHandler === 'object' && 'current' in examCellClickHandler) {
      (examCellClickHandler as React.MutableRefObject<((row: number, col: number) => void) | null>).current = handleExamCellClickInternal;
    }
  }, [handleExamCellClickInternal, examCellClickHandler]);

  const handleAutoPlay = () => {
    setAutoPlay(!autoPlay);
  };

  const handleExportCSV = () => {
    if (!currentSolution) return;

    const csv = [
      ['Método', selectedMethod],
      ['Costo Total', currentSolution.totalCost],
      ['Variables Básicas', currentSolution.basicVariables],
      ['Degenerada', currentSolution.isDegenerate ? 'Sí' : 'No'],
      [],
      ['Asignaciones'],
      ['', ...Array.from({ length: problem.demand.length }, (_, i) => `D${i + 1}`)],
      ...currentSolution.assignments.map((row, i) => [
        `O${i + 1}`,
        ...row.map(val => val.toString()),
      ]),
    ]
      .map(row => row.join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `solucion_${selectedMethod}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyToClipboard = () => {
    if (!currentSolution) return;

    const text = JSON.stringify(
      {
        method: selectedMethod,
        assignments: currentSolution.assignments,
        totalCost: currentSolution.totalCost,
      },
      null,
      2
    );

    navigator.clipboard.writeText(text);
    toast.showToast('Solución copiada al portapapeles', 'success');
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-md h-full overflow-y-auto">
      <h2 className="text-xl font-bold mb-4">Controles de Solución</h2>

      {/* Modo examen */}
      <div className="mb-4">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={examMode}
            onChange={(e) => onExamModeChange(e.target.checked)}
            className="w-4 h-4"
          />
          <span className="font-semibold">Modo Examen</span>
        </label>
        {examMode && (
          <p className="text-sm text-gray-600 mt-1">
            Debes seleccionar la siguiente celda correcta en cada paso.
          </p>
        )}
      </div>

      {/* Indicador de progreso */}
      {calculatingProgress && (
        <div className="mb-4 p-3 bg-blue-50 border-2 border-blue-300 rounded-lg">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-sm font-medium text-blue-800">{calculatingProgress}</span>
          </div>
        </div>
      )}

      {/* Botones de métodos mejorados */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-4 rounded-xl border-2 border-blue-200">
        <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
          <span className="text-2xl">🔧</span>
          Métodos de Solución Inicial
        </h3>
        <div className="space-y-2">
          <Tooltip content="Comienza en la esquina superior izquierda y asigna el máximo posible, moviéndose hacia la derecha y abajo. Método simple pero no siempre óptimo.">
            <button
              onClick={() => handleMethodSelect('northwest')}
              disabled={loadingMethods.has('northwest')}
              className={`w-full px-4 py-3 rounded-xl font-semibold transition-all transform relative ${
                selectedMethod === 'northwest'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg scale-105'
                  : loadingMethods.has('northwest')
                  ? 'bg-gray-200 text-gray-500 cursor-wait'
                  : 'bg-white text-blue-800 border-2 border-blue-300 hover:border-blue-500 hover:scale-105'
              }`}
            >
              {loadingMethods.has('northwest') ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  Calculando...
                </span>
              ) : (
                <>
                  {solutions.northwest && <span className="absolute top-1 right-1 text-xs">✓</span>}
                  🚚 Esquina Noroeste
                </>
              )}
            </button>
          </Tooltip>
          <Tooltip content="En cada iteración, selecciona la celda con el costo unitario más bajo entre las disponibles y asigna el máximo posible. Generalmente mejor que Esquina Noroeste.">
            <button
              onClick={() => handleMethodSelect('least-cost')}
              disabled={loadingMethods.has('least-cost')}
              className={`w-full px-4 py-3 rounded-xl font-semibold transition-all transform relative ${
                selectedMethod === 'least-cost'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg scale-105'
                  : loadingMethods.has('least-cost')
                  ? 'bg-gray-200 text-gray-500 cursor-wait'
                  : 'bg-white text-blue-800 border-2 border-blue-300 hover:border-blue-500 hover:scale-105'
              }`}
            >
              {loadingMethods.has('least-cost') ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  Calculando...
                </span>
              ) : (
                <>
                  {solutions.leastCost && <span className="absolute top-1 right-1 text-xs">✓</span>}
                  💰 Costo Mínimo
                </>
              )}
            </button>
          </Tooltip>
          <Tooltip content="Calcula penalizaciones (diferencia entre 1er y 2do costo mínimo) por fila/columna. Selecciona la fila/columna con mayor penalización y asigna en la celda de costo mínimo. Suele dar la mejor solución inicial.">
            <button
              onClick={() => handleMethodSelect('vogel')}
              disabled={loadingMethods.has('vogel')}
              className={`w-full px-4 py-3 rounded-xl font-semibold transition-all transform relative ${
                selectedMethod === 'vogel'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg scale-105'
                  : loadingMethods.has('vogel')
                  ? 'bg-gray-200 text-gray-500 cursor-wait'
                  : 'bg-white text-blue-800 border-2 border-blue-300 hover:border-blue-500 hover:scale-105'
              }`}
            >
              {loadingMethods.has('vogel') ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  Calculando...
                </span>
              ) : (
                <>
                  {solutions.vogel && <span className="absolute top-1 right-1 text-xs">✓</span>}
                  📊 Vogel
                </>
              )}
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Controles paso a paso */}
      {currentSolution && (
        <>
          <div className="mb-4">
            <h3 className="font-semibold mb-2">Navegación Paso a Paso</h3>
            <div className="flex gap-2 mb-2">
              <button
                onClick={handlePrevious}
                disabled={currentStepIndex === 0}
                className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300 disabled:opacity-50"
              >
                ← Anterior
              </button>
              <button
                onClick={handleNext}
                disabled={currentStepIndex >= currentSolution.steps.length - 1}
                className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300 disabled:opacity-50"
              >
                Siguiente →
              </button>
              {!examMode && (
                <button
                  onClick={handleAutoPlay}
                  className={`px-4 py-2 rounded ${
                    autoPlay ? 'bg-red-500 text-white' : 'bg-green-500 text-white'
                  }`}
                >
                  {autoPlay ? '⏸ Pausar' : '▶ Auto-play'}
                </button>
              )}
            </div>
            <p className="text-sm text-gray-600">
              Paso {currentStepIndex + 1} de {currentSolution.steps.length}
            </p>
          </div>

          {/* Modo examen: feedback */}
          {examMode && examFeedback && (
            <div className={`mb-4 p-3 rounded border ${
              examFeedback.correct
                ? 'bg-green-50 border-green-200'
                : 'bg-red-50 border-red-200'
            }`}>
              <p className={`text-sm font-semibold ${
                examFeedback.correct ? 'text-green-800' : 'text-red-800'
              }`}>
                {examFeedback.correct ? '✓ Correcto' : '✗ Incorrecto'}
              </p>
              <p className="text-sm text-gray-700 mt-1">{examFeedback.message}</p>
            </div>
          )}

          {/* Explicación del paso actual */}
          {currentStep && !examMode && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
              <h4 className="font-semibold mb-2">{currentStep.description}</h4>
              <p className="text-sm text-gray-700">{currentStep.explanation}</p>
              {currentStep.penalty !== undefined && (
                <p className="text-sm text-gray-600 mt-2">
                  Penalización: {currentStep.penalty}
                </p>
              )}
            </div>
          )}

          {/* Instrucciones modo examen */}
          {examMode && currentSolution && currentStepIndex < currentSolution.steps.length - 1 && (
            <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
              <p className="text-sm text-yellow-800">
                <strong>Modo Examen:</strong> Selecciona la celda que crees que se debe elegir en el siguiente paso.
                Haz clic en una celda de la tabla y luego presiona "Siguiente" para verificar.
              </p>
            </div>
          )}

          {/* Resumen final */}
          {currentStepIndex === currentSolution.steps.length - 1 && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded">
              <h4 className="font-semibold mb-2">Solución Final</h4>
              <div className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-300 rounded-lg shadow-sm">
                <h4 className="font-bold text-green-800 mb-3 flex items-center gap-2">
                  <span className="text-xl">✓</span>
                  Solución Calculada
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-semibold text-green-700">Costo Total:</span>
                    <span className="text-lg font-bold text-green-800">{currentSolution.totalCost.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-semibold text-green-700">Variables Básicas:</span>
                    <span className="text-sm text-green-800">
                      {currentSolution.basicVariables} / {problem.costs.length + problem.costs[0].length - 1}
                      {currentSolution.basicVariables === problem.costs.length + problem.costs[0].length - 1 && (
                        <span className="ml-2 text-green-600">✓</span>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-semibold text-green-700">Pasos:</span>
                    <span className="text-sm text-green-800">{currentSolution.steps.length} pasos</span>
                  </div>
                  {currentSolution.isDegenerate && (
                    <div className="mt-2 p-2 bg-yellow-100 border border-yellow-300 rounded">
                      <p className="text-xs text-yellow-800 font-semibold">
                        ⚠️ Solución degenerada (menos variables básicas de las requeridas)
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Exportar */}
          <div className="mb-4">
            <h3 className="font-semibold mb-2">Exportar</h3>
            <div className="flex gap-2">
              <button
                onClick={handleExportCSV}
                className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
              >
                Exportar CSV
              </button>
              <button
                onClick={handleCopyToClipboard}
                className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600"
              >
                Copiar JSON
              </button>
            </div>
          </div>
        </>
      )}

      {/* Comparación de métodos */}
      {Object.keys(solutions).length > 1 && (
        <div className="mt-4">
          <h3 className="font-semibold mb-2">Comparación de Métodos</h3>
          <table className="min-w-full border-collapse border border-gray-300">
            <thead>
              <tr>
                <th className="border border-gray-300 p-2 bg-gray-100">Método</th>
                <th className="border border-gray-300 p-2 bg-gray-100">Costo Total</th>
              </tr>
            </thead>
            <tbody>
              {solutions.northwest && (
                <tr>
                  <td className="border border-gray-300 p-2">Esquina Noroeste</td>
                  <td className="border border-gray-300 p-2">{solutions.northwest.totalCost}</td>
                </tr>
              )}
              {solutions.leastCost && (
                <tr>
                  <td className="border border-gray-300 p-2">Costo Mínimo</td>
                  <td className="border border-gray-300 p-2">{solutions.leastCost.totalCost}</td>
                </tr>
              )}
              {solutions.vogel && (
                <tr>
                  <td className="border border-gray-300 p-2">Vogel</td>
                  <td className="border border-gray-300 p-2">{solutions.vogel.totalCost}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

