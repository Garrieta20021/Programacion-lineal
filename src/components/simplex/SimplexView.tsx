/**
 * Vista principal de Programación Lineal - Método Simplex
 */

import React, { useState } from 'react';
import { GeneralLPProblem, SimplexSolution } from '../../types/simplex';
import { 
  solveWithSimplex,
  determineSimplexMethod,
  convertToStandardForm,
  createInitialTable,
  generateVariableNames
} from '../../utils/simplexComplete';
import { solveWithTwoPhase } from '../../utils/twoPhaseSimplex';
import { solveWithDualSimplex, requiresDualSimplex } from '../../utils/dualSimplex';
import { SimplexInputForm } from './SimplexInputForm';
import { SimplexTableView } from './SimplexTableView';
import { SimplexSolutionPanel } from './SimplexSolutionPanel';
import { simplexExamples } from '../../data/simplexExamples';
import { useToast } from '../common/Toast';
import { autoSaveProblem, loadProblem } from '../../utils/storage';
import { saveToHistory } from '../../utils/historyManager';

const initialProblem: GeneralLPProblem = {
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
};

export const SimplexView: React.FC = () => {
  const [problem, setProblem] = useState<GeneralLPProblem>(() => {
    const saved = loadProblem('simplex');
    return saved || initialProblem;
  });
  const [solution, setSolution] = useState<SimplexSolution | undefined>();
  const [currentIteration, setCurrentIteration] = useState(0);
  const toast = useToast();

  // Auto-guardar
  React.useEffect(() => {
    autoSaveProblem('simplex', problem);
  }, [problem]);

  const handleSolve = () => {
    // Validaciones
    if (problem.constraints.length === 0) {
      toast.showToast('Debe agregar al menos una restricción', 'error');
      return;
    }

    if (problem.objective.coefficients.length === 0) {
      toast.showToast('Debe haber al menos una variable', 'error');
      return;
    }

    // Verificar que todas las restricciones tengan el mismo número de coeficientes
    const numVars = problem.objective.coefficients.length;
    const invalidConstraints = problem.constraints.filter(c => 
      c.coefficients.length !== numVars
    );
    
    if (invalidConstraints.length > 0) {
      toast.showToast(
        `${invalidConstraints.length} restricción(es) tiene(n) un número incorrecto de coeficientes`,
        'error'
      );
      return;
    }

    // Verificar restricciones con todos los coeficientes en cero
    const zeroConstraints = problem.constraints.filter(c => 
      c.coefficients.every(coeff => coeff === 0)
    );
    
    if (zeroConstraints.length > 0) {
      toast.showToast(
        `${zeroConstraints.length} restricción(es) tiene(n) todos los coeficientes en cero`,
        'warning'
      );
    }

    try {
      // Determinar método automáticamente
      const method = determineSimplexMethod(problem);
      let result: SimplexSolution;

      if (method === 'two-phase') {
        result = solveWithTwoPhase(problem);
      } else {
        // Intentar Simplex normal primero
        const standardForm = convertToStandardForm(problem);
        const varNames = generateVariableNames(
          standardForm.originalVariableCount,
          standardForm.slackVariables,
          standardForm.surplusVariables,
          standardForm.artificialVariables
        );
        const initialTable = createInitialTable(standardForm);

        // Verificar si necesita Dual
        if (requiresDualSimplex(standardForm, initialTable)) {
          result = solveWithDualSimplex(problem);
        } else {
          result = solveWithSimplex(problem);
        }
      }

      setSolution(result);
      setCurrentIteration(0);
      const methodName = result.method === 'two-phase' ? 'Dos Fases' : 
                        result.method === 'dual-simplex' ? 'Simplex Dual' : 'Simplex';
      // Guardar en historial
      saveToHistory({
        type: 'simplex',
        problem,
        solution: result,
        name: `Simplex ${methodName} - ${new Date().toLocaleDateString()}`,
      });
      toast.showToast(`Resuelto con método ${methodName}`, 'success');
    } catch (error) {
      toast.showToast(
        `Error al resolver: ${error instanceof Error ? error.message : 'Error desconocido'}`,
        'error'
      );
    }
  };

  const handleLoadExample = (exampleProblem: GeneralLPProblem) => {
    setProblem(exampleProblem);
    setSolution(undefined);
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-7xl mx-auto">
        <header className="mb-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Resolución Automática de Programación Lineal
          </h1>
          <p className="text-gray-600">
            Método Simplex y métodos generales para resolver problemas de PL
          </p>
        </header>

        {/* Instrucciones para ejercicios propios */}
        <div className="mb-4 bg-gradient-to-r from-blue-50 to-indigo-50 p-5 rounded-lg border-2 border-blue-300 shadow-md">
          <h3 className="font-bold text-blue-800 mb-3 text-lg flex items-center gap-2">
            <span>📝</span> Resolver tu Propio Modelo
          </h3>
          <p className="text-sm text-blue-700 mb-3 leading-relaxed">
            Usa el panel izquierdo para ingresar tu problema de PL. Define la función objetivo, agrega variables
            (botón + Variable), define restricciones y luego presiona "Resolver este Modelo". El sistema elegirá
            automáticamente el método apropiado (Simplex, Dos Fases o Dual).
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
            <div className="bg-white p-3 rounded border border-blue-200">
              <p className="font-semibold text-blue-800 text-xs mb-1">✓ Simplex Normal</p>
              <p className="text-xs text-blue-600">
                Cuando todas las restricciones son ≤ y hay variables básicas
              </p>
            </div>
            <div className="bg-white p-3 rounded border border-blue-200">
              <p className="font-semibold text-blue-800 text-xs mb-1">🔄 Dos Fases</p>
              <p className="text-xs text-blue-600">
                Cuando hay restricciones ≥, = o faltan variables básicas
              </p>
            </div>
            <div className="bg-white p-3 rounded border border-blue-200">
              <p className="font-semibold text-blue-800 text-xs mb-1">⚡ Simplex Dual</p>
              <p className="text-xs text-blue-600">
                Cuando se cumplen las condiciones específicas
              </p>
            </div>
          </div>
        </div>

        {/* Cargar ejemplos */}
        <div className="mb-4 bg-white p-5 rounded-lg shadow-md border border-gray-200">
          <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
            <span>📚</span> Cargar Ejemplos
          </h2>
          <p className="text-xs text-gray-500 mb-3">
            Selecciona un ejemplo para cargar un problema predefinido y ver cómo funciona el método Simplex.
          </p>
          <div className="space-y-3">
            {/* Agrupar por categoría */}
            {['production', 'diet', 'assignment', 'standard', 'canonical'].map(category => {
              const categoryExamples = simplexExamples.filter(ex => ex.category === category);
              if (categoryExamples.length === 0) return null;
              
              const categoryNames: { [key: string]: string } = {
                production: '📦 Producción',
                diet: '🥗 Dieta',
                assignment: '👥 Asignación',
                standard: '📐 Forma Estándar',
                canonical: '📋 Forma Canónica',
              };

              return (
                <div key={category} className="mb-4 pb-4 border-b border-gray-200 last:border-0">
                  <h3 className="text-sm font-semibold text-gray-700 mb-2">
                    {categoryNames[category]}
                  </h3>
                  <div className="flex gap-2 flex-wrap">
                    {categoryExamples.map((example, index) => (
                      <button
                        key={index}
                        onClick={() => handleLoadExample(example.problem)}
                        className="px-4 py-2 bg-indigo-500 text-white rounded hover:bg-indigo-600 text-sm font-medium transition-colors shadow-sm hover:shadow-md"
                        title={example.description}
                      >
                        {example.name}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Controles principales */}
        <div className="mb-4 bg-gradient-to-r from-green-50 to-emerald-50 p-5 rounded-lg shadow-md border-2 border-green-300">
          <div className="flex gap-3 flex-wrap items-center">
            <button
              onClick={handleSolve}
              className="px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-bold text-lg shadow-lg hover:shadow-xl transition-all transform hover:scale-105"
            >
              ✅ Resolver este Modelo
            </button>
          </div>
        </div>

        {/* Layout de tres columnas */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Panel izquierdo: Entrada */}
          <div className="lg:col-span-1">
            <SimplexInputForm
              problem={problem}
              onProblemChange={setProblem}
              onLoadExample={handleLoadExample}
              onReset={() => {
                setProblem(initialProblem);
                setSolution(undefined);
              }}
            />
          </div>

          {/* Panel central: Tabla Simplex */}
          <div className="lg:col-span-1">
            <SimplexTableView
              solution={solution}
              currentIteration={currentIteration}
              onIterationChange={setCurrentIteration}
            />
          </div>

          {/* Panel derecho: Solución */}
          <div className="lg:col-span-1">
            <SimplexSolutionPanel problem={problem} solution={solution} />
          </div>
        </div>
      </div>
    </div>
  );
};

