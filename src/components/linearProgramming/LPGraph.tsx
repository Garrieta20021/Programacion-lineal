/**
 * Componente para graficar la región factible y solución de PL
 */

import React, { useRef, useEffect, useState } from 'react';
import {
  LinearProgrammingProblem,
  Solution,
  Line,
  Vertex,
  Point,
} from '../../types/linearProgramming';
import {
  constraintToLine,
  generateLinePoints,
  calculateViewRange,
} from '../../utils/linearProgramming';

interface LPGraphProps {
  problem: LinearProgrammingProblem;
  solution?: Solution;
  showVertices?: boolean;
  showFeasibleRegion?: boolean;
  width?: number;
  height?: number;
  canvasRef?: React.RefObject<HTMLCanvasElement>;
}

export const LPGraph: React.FC<LPGraphProps> = ({
  problem,
  solution,
  showVertices = true,
  showFeasibleRegion = true,
  width = 600,
  height = 600,
  canvasRef: externalCanvasRef,
}) => {
  const internalCanvasRef = useRef<HTMLCanvasElement>(null);
  const canvasRef = externalCanvasRef || internalCanvasRef;
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const padding = 60;
  const graphWidth = width - 2 * padding;
  const graphHeight = height - 2 * padding;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Limpiar canvas
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Calcular rango de visualización
    const vertices = solution?.allVertices || [];
    const viewRange = calculateViewRange(problem.constraints, vertices);
    const { xRange, yRange } = viewRange;

    const baseXRange = xRange[1] - xRange[0];
    const baseYRange = yRange[1] - yRange[0];
    const baseXScale = graphWidth / baseXRange;
    const baseYScale = graphHeight / baseYRange;
    
    // Aplicar zoom y pan
    const scaledXRange: [number, number] = [
      xRange[0] - (panX / baseXScale) + (baseXRange * (1 - 1 / zoom)) / 2,
      xRange[1] - (panX / baseXScale) - (baseXRange * (1 - 1 / zoom)) / 2,
    ];
    const scaledYRange: [number, number] = [
      yRange[0] + (panY / baseYScale) - (baseYRange * (1 - 1 / zoom)) / 2,
      yRange[1] + (panY / baseYScale) + (baseYRange * (1 - 1 / zoom)) / 2,
    ];
    
    const xScale = graphWidth / (scaledXRange[1] - scaledXRange[0]);
    const yScale = graphHeight / (scaledYRange[1] - scaledYRange[0]);

    // Función para convertir coordenadas del problema a coordenadas del canvas
    const toCanvasX = (x: number) => padding + (x - scaledXRange[0]) * xScale;
    const toCanvasY = (y: number) => height - padding - (y - scaledYRange[0]) * yScale;

    // Dibujar ejes
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.moveTo(padding, height - padding);
    ctx.lineTo(padding, padding);
    ctx.stroke();

    // Etiquetas de ejes
    ctx.fillStyle = '#333';
    ctx.font = '14px Arial';
    ctx.fillText('x₁', width - padding + 10, height - padding + 5);
    ctx.fillText('x₂', padding - 20, padding - 10);

    // Dibujar grid
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    const gridSteps = 5;
    for (let i = 0; i <= gridSteps; i++) {
      const x = padding + (i * graphWidth) / gridSteps;
      const y = padding + (i * graphHeight) / gridSteps;
      ctx.beginPath();
      ctx.moveTo(x, padding);
      ctx.lineTo(x, height - padding);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
    }

    // Dibujar región factible
    if (showFeasibleRegion) {
      // Si hay solución, usar los vértices calculados
      if (solution && vertices.length > 0) {
        const feasibleVertices = vertices.filter(v => v.isFeasible);
        if (feasibleVertices.length >= 3) {
          // Ordenar vértices en sentido horario
          const center = {
            x: feasibleVertices.reduce((sum, v) => sum + v.x, 0) / feasibleVertices.length,
            y: feasibleVertices.reduce((sum, v) => sum + v.y, 0) / feasibleVertices.length,
          };

          const sorted = [...feasibleVertices].sort((a, b) => {
            const angleA = Math.atan2(a.y - center.y, a.x - center.x);
            const angleB = Math.atan2(b.y - center.y, b.x - center.x);
            return angleA - angleB;
          });

          ctx.fillStyle = 'rgba(100, 200, 255, 0.3)';
          ctx.beginPath();
          ctx.moveTo(toCanvasX(sorted[0].x), toCanvasY(sorted[0].y));
          for (let i = 1; i < sorted.length; i++) {
            ctx.lineTo(toCanvasX(sorted[i].x), toCanvasY(sorted[i].y));
          }
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(100, 200, 255, 0.8)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      } else {
        // Si no hay solución aún, dibujar región factible aproximada basada en restricciones
        // Esto es útil para visualizar antes de resolver
        ctx.fillStyle = 'rgba(100, 200, 255, 0.2)';
        ctx.beginPath();
        
        // Empezar desde el origen si hay no negatividad
        if (problem.nonNegativity) {
          ctx.moveTo(toCanvasX(0), toCanvasY(0));
        } else {
          ctx.moveTo(toCanvasX(xRange[0]), toCanvasY(yRange[0]));
        }
        
        // Para cada restricción, encontrar puntos de intersección con los ejes
        problem.constraints.forEach((constraint) => {
          const [a, b] = constraint.coefficients;
          const c = constraint.rhs;
          
          if (Math.abs(b) > 1e-10) {
            // Intersección con eje X (y = 0)
            const xIntercept = c / a;
            if (xIntercept >= xRange[0] && xIntercept <= xRange[1] && xIntercept >= 0) {
              ctx.lineTo(toCanvasX(xIntercept), toCanvasY(0));
            }
          }
          
          if (Math.abs(a) > 1e-10) {
            // Intersección con eje Y (x = 0)
            const yIntercept = c / b;
            if (yIntercept >= yRange[0] && yIntercept <= yRange[1] && yIntercept >= 0) {
              ctx.lineTo(toCanvasX(0), toCanvasY(yIntercept));
            }
          }
        });
        
        // Cerrar el polígono
        if (problem.nonNegativity) {
          ctx.lineTo(toCanvasX(0), toCanvasY(0));
        }
        ctx.closePath();
        ctx.fill();
      }
    }

    // Dibujar líneas de restricciones (después de la región factible para que se vean encima)
    const colors = ['#e74c3c', '#3498db', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c'];
    problem.constraints.forEach((constraint, index) => {
      const line = constraintToLine(constraint);
      const points = generateLinePoints(line, xRange, yRange);

      if (points.length > 1) {
        ctx.strokeStyle = colors[index % colors.length];
        ctx.lineWidth = 2.5;
        ctx.setLineDash(line.operator === '=' ? [] : [5, 5]);
        ctx.beginPath();
        ctx.moveTo(toCanvasX(points[0].x), toCanvasY(points[0].y));
        for (let i = 1; i < points.length; i++) {
          ctx.lineTo(toCanvasX(points[i].x), toCanvasY(points[i].y));
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Etiqueta de la restricción
        if (points.length > 0) {
          const midPoint = points[Math.floor(points.length / 2)];
          ctx.fillStyle = colors[index % colors.length];
          ctx.font = 'bold 12px Arial';
          ctx.fillText(
            constraint.label || `R${index + 1}`,
            toCanvasX(midPoint.x) + 8,
            toCanvasY(midPoint.y) - 8
          );
        }
      }
    });

    // Dibujar ejes de no negatividad
    if (problem.nonNegativity) {
      ctx.strokeStyle = '#95a5a6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(toCanvasX(0), toCanvasY(0));
      ctx.lineTo(toCanvasX(xRange[1]), toCanvasY(0));
      ctx.moveTo(toCanvasX(0), toCanvasY(0));
      ctx.lineTo(toCanvasX(0), toCanvasY(yRange[1]));
      ctx.stroke();
    }

    // Dibujar vértices
    if (showVertices && vertices.length > 0) {
      vertices.forEach(vertex => {
        if (vertex.isFeasible) {
          const x = toCanvasX(vertex.x);
          const y = toCanvasY(vertex.y);

          // Círculo para vértice
          ctx.fillStyle = vertex.isOptimal ? '#e74c3c' : '#2ecc71';
          ctx.beginPath();
          ctx.arc(x, y, 6, 0, 2 * Math.PI);
          ctx.fill();

          // Borde
          ctx.strokeStyle = '#333';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Etiqueta con coordenadas
          ctx.fillStyle = '#333';
          ctx.font = '11px Arial';
          ctx.fillText(
            `(${vertex.x.toFixed(1)}, ${vertex.y.toFixed(1)})`,
            x + 8,
            y - 8
          );

          // Valor de Z si está disponible
          if (vertex.zValue !== undefined) {
            ctx.fillStyle = '#666';
            ctx.font = '10px Arial';
            ctx.fillText(
              `Z=${vertex.zValue.toFixed(1)}`,
              x + 8,
              y + 4
            );
          }
        }
      });
    }

    // Dibujar línea de nivel de la función objetivo (si hay solución óptima)
    if (solution?.optimalVertex) {
      const [c1, c2] = problem.objective.coefficients;
      const zOptimal = solution.optimalValue!;

      // Encontrar dos puntos en la línea de nivel
      const points: Point[] = [];
      if (Math.abs(c2) > 1e-10) {
        for (let x = xRange[0]; x <= xRange[1]; x += 0.5) {
          const y = (zOptimal - c1 * x) / c2;
          if (y >= yRange[0] && y <= yRange[1]) {
            points.push({ x, y });
          }
        }
      } else if (Math.abs(c1) > 1e-10) {
        const x = zOptimal / c1;
        if (x >= xRange[0] && x <= xRange[1]) {
          for (let y = yRange[0]; y <= yRange[1]; y += 0.5) {
            points.push({ x, y });
          }
        }
      }

      if (points.length > 1) {
        ctx.strokeStyle = '#e74c3c';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 5]);
        ctx.beginPath();
        ctx.moveTo(toCanvasX(points[0].x), toCanvasY(points[0].y));
        for (let i = 1; i < points.length; i++) {
          ctx.lineTo(toCanvasX(points[i].x), toCanvasY(points[i].y));
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Etiqueta de la línea de nivel
        if (points.length > 0) {
          const midPoint = points[Math.floor(points.length / 2)];
          ctx.fillStyle = '#e74c3c';
          ctx.font = 'bold 12px Arial';
          ctx.fillText(
            `Z = ${zOptimal.toFixed(2)}`,
            toCanvasX(midPoint.x) + 10,
            toCanvasY(midPoint.y) - 10
          );
        }
      }
    }

    // Etiquetas de valores en ejes
    ctx.fillStyle = '#666';
    ctx.font = '10px Arial';
    for (let i = 0; i <= 5; i++) {
      const x = xRange[0] + (i * (xRange[1] - xRange[0])) / 5;
      const y = yRange[0] + (i * (yRange[1] - yRange[0])) / 5;
      ctx.fillText(x.toFixed(1), toCanvasX(x) - 10, height - padding + 20);
      ctx.fillText(y.toFixed(1), padding - 30, toCanvasY(y) + 5);
    }
  }, [problem, solution, showVertices, showFeasibleRegion, width, height, zoom, panX, panY]);

  // Manejo de zoom con rueda del mouse
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    const newZoom = Math.max(0.5, Math.min(5, zoom * delta));
    setZoom(newZoom);
  };

  // Manejo de pan (arrastrar)
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isDragging) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      setPanX(panX + dx);
      setPanY(panY - dy); // Invertir Y porque el canvas tiene Y invertido
      setDragStart({ x: e.clientX, y: e.clientY });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleResetView = () => {
    setZoom(1);
    setPanX(0);
    setPanY(0);
  };

  const handleZoomIn = () => {
    setZoom(Math.min(5, zoom * 1.2));
  };

  const handleZoomOut = () => {
    setZoom(Math.max(0.5, zoom / 1.2));
  };

  // Exportar gráfico como imagen
  const handleExportImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const link = document.createElement('a');
    link.download = 'grafico_pl.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="p-6">
      {/* Header mejorado */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <span className="text-3xl">📊</span>
              Gráfica Interactiva
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Visualiza la región factible y la solución óptima
            </p>
          </div>
        </div>
        
        {/* Controles mejorados */}
        <div className="flex flex-wrap items-center gap-3 mb-4 p-3 bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl border border-gray-200">
          <div className="flex items-center gap-2">
            <button
              onClick={handleZoomOut}
              className="px-4 py-2 bg-white hover:bg-gray-100 rounded-lg shadow-sm transition-all font-semibold text-gray-700"
              title="Alejar"
            >
              🔍−
            </button>
            <button
              onClick={handleResetView}
              className="px-4 py-2 bg-white hover:bg-gray-100 rounded-lg shadow-sm transition-all font-semibold text-gray-700"
              title="Restablecer vista"
            >
              🏠
            </button>
            <button
              onClick={handleZoomIn}
              className="px-4 py-2 bg-white hover:bg-gray-100 rounded-lg shadow-sm transition-all font-semibold text-gray-700"
              title="Acercar"
            >
              🔍+
            </button>
          </div>
          
          <div className="flex-1"></div>
          
          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 bg-white rounded-lg shadow-sm text-sm font-medium text-gray-700">
              Zoom: <span className="text-blue-600 font-bold">{(zoom * 100).toFixed(0)}%</span>
            </span>
            {(panX !== 0 || panY !== 0) && (
              <span className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium">
                📍 Desplazado
              </span>
            )}
          </div>
          
          <button
            onClick={handleExportImage}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg shadow-md hover:shadow-lg transition-all font-semibold flex items-center gap-2"
            title="Exportar como imagen"
          >
            <span>📥</span> Exportar
          </button>
        </div>
      </div>

      {/* Canvas mejorado */}
      <div className="flex justify-center bg-gradient-to-br from-gray-50 to-blue-50 rounded-xl p-4 border-2 border-gray-200 shadow-inner">
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className="border-2 border-gray-300 rounded-lg shadow-lg cursor-move bg-white"
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />
      </div>

      {/* Instrucciones mejoradas */}
      <div className="mt-4 p-4 bg-blue-50 rounded-xl border border-blue-200">
        <div className="flex items-start gap-3">
          <span className="text-2xl">💡</span>
          <div className="flex-1">
            <p className="text-sm font-semibold text-blue-900 mb-1">Controles Interactivos</p>
            <ul className="text-xs text-blue-700 space-y-1 list-disc list-inside">
              <li>Usa la <strong>rueda del mouse</strong> para hacer zoom</li>
              <li><strong>Arrastra</strong> el gráfico para mover la vista</li>
              <li>Haz clic en los <strong>botones de zoom</strong> para ajustar la vista</li>
            </ul>
          </div>
        </div>
      </div>
      {/* Información del gráfico */}
      <div className="mt-4 p-3 bg-gray-50 rounded">
        {solution ? (
          <>
            <p className="text-sm">
              <strong>Estado:</strong>{' '}
              {solution.case === 'optimal' && '✓ Solución Óptima Encontrada'}
              {solution.case === 'infeasible' && '⚠ Sin Solución Factible'}
              {solution.case === 'unbounded' && '⚠ Problema No Acotado'}
              {solution.case === 'multiple' && 'ℹ Múltiples Soluciones Óptimas'}
            </p>
            {solution.optimalVertex && (
              <p className="text-sm mt-1">
                <strong>Punto Óptimo:</strong> ({solution.optimalVertex.x.toFixed(2)},{' '}
                {solution.optimalVertex.y.toFixed(2)})
              </p>
            )}
            {solution.optimalValue !== undefined && (
              <p className="text-sm mt-1">
                <strong>Valor Óptimo:</strong> Z = {solution.optimalValue.toFixed(2)}
              </p>
            )}
            {solution.allVertices && (
              <p className="text-sm mt-1 text-gray-600">
                <strong>Vértices encontrados:</strong> {solution.allVertices.filter(v => v.isFeasible).length}
              </p>
            )}
          </>
        ) : (
          <p className="text-sm text-gray-600">
            Presiona "Resolver y Graficar mi Ejercicio" para ver la solución
          </p>
        )}
      </div>
    </div>
  );
};

