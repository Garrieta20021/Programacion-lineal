/**
 * Componente principal de la aplicación
 */

import React, { useState } from 'react';
import { TransportationProblem, Solution, Step } from './types';
import { InputForm } from './components/InputForm';
import { TransportTable } from './components/TransportTable';
import { SolutionControls } from './components/SolutionControls';
import { ExampleLoader } from './components/ExampleLoader';
import { LinearProgrammingView } from './components/linearProgramming/LinearProgrammingView';
import { SimplexView } from './components/simplex/SimplexView';
import { useToast } from './components/common/Toast';
import { autoSaveProblem, loadProblem, saveProblem } from './utils/storage';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { HistoryEntry } from './utils/historyManager';

const initialProblem: TransportationProblem = {
  costs: [[0, 0], [0, 0]],
  supply: [0, 0],
  demand: [0, 0],
  balanced: false,
};

type ViewMode = 'dashboard' | 'transport' | 'linear-programming' | 'simplex';

function AppContent() {
  const [viewMode, setViewMode] = useState<ViewMode>('transport');
  const [problem, setProblem] = useState<TransportationProblem>(() => {
    // Intentar cargar problema guardado
    const saved = loadProblem('transport');
    return saved || initialProblem;
  });
  const [solution, setSolution] = useState<Solution | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [examMode, setExamMode] = useState(false);
  const [clickableCells, setClickableCells] = useState<Array<{ row: number; col: number }>>([]);

  const currentStep = solution?.steps[currentStepIndex];
  const highlightCell = currentStep
    ? { row: currentStep.selectedCell.row, col: currentStep.selectedCell.col }
    : undefined;

  // Auto-guardar problema
  React.useEffect(() => {
    if (viewMode === 'transport') {
      autoSaveProblem('transport', problem);
    }
  }, [problem, viewMode]);

  // Calcular celdas clickables en modo examen
  React.useEffect(() => {
    if (examMode && solution && currentStepIndex < solution.steps.length - 1) {
      const m = problem.costs.length;
      const n = problem.costs[0].length;
      const cells: Array<{ row: number; col: number }> = [];
      
      let remainingSupply = [...problem.supply];
      let remainingDemand = [...problem.demand];
      
      for (let i = 0; i <= currentStepIndex; i++) {
        const step = solution.steps[i];
        remainingSupply[step.selectedCell.row] -= step.assignment;
        remainingDemand[step.selectedCell.col] -= step.assignment;
      }
      
      for (let i = 0; i < m; i++) {
        for (let j = 0; j < n; j++) {
          if (remainingSupply[i] > 0 && remainingDemand[j] > 0) {
            cells.push({ row: i, col: j });
          }
        }
      }
      
      setClickableCells(cells);
    } else {
      setClickableCells([]);
    }
  }, [examMode, solution, currentStepIndex, problem]);

  const examCellClickHandlerRef = React.useRef<((row: number, col: number) => void) | null>(null);

  const toast = useToast();

  // Atajos de teclado
  useKeyboardShortcuts([
    {
      key: 's',
      ctrl: true,
      action: () => {
        toast.showToast('Problema guardado automáticamente', 'success');
      },
      description: 'Guardar',
    },
    {
      key: 'r',
      ctrl: true,
      action: () => {
        toast.showToast('Presiona el botón "Resolver" para resolver el problema', 'info');
      },
      description: 'Resolver',
    },
    {
      key: '/',
      ctrl: true,
      action: () => {
        toast.showToast('Atajos: Ctrl+S (Guardar), Ctrl+R (Resolver), Esc (Cerrar)', 'info');
      },
      description: 'Ayuda',
    },
  ]);

  const handleLoadHistoryEntry = (entry: HistoryEntry) => {
    // Cargar problema desde historial
    setProblem(entry.problem);
    if (entry.solution) {
      setSolution(entry.solution);
    }
    setViewMode(entry.type === 'linear-programming' ? 'linear-programming' : 
                entry.type === 'simplex' ? 'simplex' : 'transport');
    toast.showToast('Problema cargado desde historial', 'success');
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Navegación simple */}
      <nav className="bg-white shadow-md p-4">
        <div className="max-w-7xl mx-auto flex gap-4">
          <button
            onClick={() => setViewMode('transport')}
            className={`px-4 py-2 rounded ${
              viewMode === 'transport' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Transporte
          </button>
          <button
            onClick={() => setViewMode('linear-programming')}
            className={`px-4 py-2 rounded ${
              viewMode === 'linear-programming' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Método Gráfico
          </button>
          <button
            onClick={() => setViewMode('simplex')}
            className={`px-4 py-2 rounded ${
              viewMode === 'simplex' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Simplex
          </button>
        </div>
      </nav>

      {/* Contenido principal */}
      <div className="p-4">
        {viewMode === 'transport' ? (
        <div className="p-4">
          <div className="max-w-7xl mx-auto">
            <header className="mb-6">
              <h2 className="text-3xl font-bold text-gray-800 mb-2">
                Solucionador de Problemas de Transporte
              </h2>
              <p className="text-gray-600">
                Resuelve problemas de transporte usando Esquina Noroeste, Costo Mínimo y Vogel
              </p>
            </header>

            <div className="mb-4">
              <ExampleLoader onLoadExample={setProblem} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1">
                <InputForm
                  problem={problem}
                  onProblemChange={setProblem}
                  onLoadExample={setProblem}
                  onReset={() => {
                    setProblem(initialProblem);
                    setSolution(null);
                    setCurrentStepIndex(0);
                  }}
                />
              </div>

              <div className="lg:col-span-1">
                <TransportTable
                  problem={problem}
                  solution={solution || undefined}
                  currentStep={currentStep}
                  highlightCell={highlightCell}
                  examMode={examMode}
                  onCellClick={(row, col) => {
                    if (examCellClickHandlerRef.current) {
                      examCellClickHandlerRef.current(row, col);
                    }
                  }}
                  clickableCells={clickableCells}
                />
              </div>

              <div className="lg:col-span-1">
                <SolutionControls
                  problem={problem}
                  onSolutionChange={(sol) => {
                    setSolution(sol);
                    setCurrentStepIndex(0);
                  }}
                  onStepChange={setCurrentStepIndex}
                  currentStepIndex={currentStepIndex}
                  examMode={examMode}
                  onExamModeChange={setExamMode}
                  clickableCells={clickableCells}
                  examCellClickHandler={examCellClickHandlerRef}
                />
              </div>
            </div>
          </div>
        </div>
        ) : viewMode === 'linear-programming' ? (
          <LinearProgrammingView />
        ) : viewMode === 'simplex' ? (
          <SimplexView />
        ) : null}
      </div>
    </div>
  );
}

function App() {
  return <AppContent />;
}

export default App;
