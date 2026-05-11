/**
 * Utilidades para resolver problemas de Programación Lineal con método gráfico
 */

import {
  Point,
  Vertex,
  Line,
  Constraint,
  ObjectiveFunction,
  Solution,
  ConstraintOperator,
} from '../types/linearProgramming';

/**
 * Convierte una restricción a una línea para graficar
 */
export function constraintToLine(constraint: Constraint): Line {
  const [a, b] = constraint.coefficients;
  return {
    a,
    b,
    c: constraint.rhs,
    operator: constraint.operator,
    label: constraint.label || `R${constraint.id}`,
  };
}

/**
 * Encuentra la intersección entre dos líneas
 * Resuelve: a1*x + b1*y = c1 y a2*x + b2*y = c2
 */
export function findIntersection(line1: Line, line2: Line): Point | null {
  const { a: a1, b: b1, c: c1 } = line1;
  const { a: a2, b: b2, c: c2 } = line2;

  const determinant = a1 * b2 - a2 * b1;

  if (Math.abs(determinant) < 1e-10) {
    // Líneas paralelas
    return null;
  }

  const x = (c1 * b2 - c2 * b1) / determinant;
  const y = (a1 * c2 - a2 * c1) / determinant;

  return { x, y };
}

/**
 * Encuentra la intersección de una línea con los ejes
 */
export function findAxisIntersections(line: Line): { xAxis?: Point; yAxis?: Point } {
  const { a, b, c } = line;
  const result: { xAxis?: Point; yAxis?: Point } = {};

  // Intersección con eje X (y = 0)
  if (Math.abs(b) > 1e-10) {
    const x = c / a;
    if (x >= 0) {
      result.xAxis = { x, y: 0 };
    }
  }

  // Intersección con eje Y (x = 0)
  if (Math.abs(a) > 1e-10) {
    const y = c / b;
    if (y >= 0) {
      result.yAxis = { x: 0, y };
    }
  }

  return result;
}

/**
 * Verifica si un punto satisface una restricción
 */
export function satisfiesConstraint(point: Point, constraint: Constraint): boolean {
  const { x, y } = point;
  const [a, b] = constraint.coefficients;
  const lhs = a * x + b * y;
  const rhs = constraint.rhs;

  switch (constraint.operator) {
    case '<=':
      return lhs <= rhs + 1e-10; // Tolerancia numérica
    case '>=':
      return lhs >= rhs - 1e-10;
    case '=':
      return Math.abs(lhs - rhs) < 1e-10;
    default:
      return false;
  }
}

/**
 * Verifica si un punto satisface todas las restricciones
 */
export function isFeasible(
  point: Point,
  constraints: Constraint[],
  nonNegativity: boolean = true
): boolean {
  // Verificar no negatividad
  if (nonNegativity && (point.x < -1e-10 || point.y < -1e-10)) {
    return false;
  }

  // Verificar todas las restricciones
  return constraints.every(constraint => satisfiesConstraint(point, constraint));
}

/**
 * Encuentra todos los vértices de la región factible
 */
export function findVertices(
  constraints: Constraint[],
  nonNegativity: boolean = true
): Vertex[] {
  const vertices: Vertex[] = [];
  const lines = constraints.map(constraintToLine);

  // Agregar ejes si hay no negatividad
  if (nonNegativity) {
    lines.push({ a: 1, b: 0, c: 0, operator: '>=', label: 'x1 >= 0' });
    lines.push({ a: 0, b: 1, c: 0, operator: '>=', label: 'x2 >= 0' });
  }

  // Encontrar todas las intersecciones entre pares de líneas
  const intersections = new Map<string, Point>();

  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const intersection = findIntersection(lines[i], lines[j]);
      if (intersection) {
        const key = `${intersection.x.toFixed(6)},${intersection.y.toFixed(6)}`;
        if (!intersections.has(key)) {
          intersections.set(key, intersection);
        }
      }
    }
  }

  // Encontrar intersecciones con ejes
  lines.forEach(line => {
    const axisIntersections = findAxisIntersections(line);
    if (axisIntersections.xAxis) {
      const key = `${axisIntersections.xAxis.x.toFixed(6)},${axisIntersections.xAxis.y.toFixed(6)}`;
      intersections.set(key, axisIntersections.xAxis);
    }
    if (axisIntersections.yAxis) {
      const key = `${axisIntersections.yAxis.x.toFixed(6)},${axisIntersections.yAxis.y.toFixed(6)}`;
      intersections.set(key, axisIntersections.yAxis);
    }
  });

  // Filtrar solo puntos factibles
  const constraintList = nonNegativity
    ? constraints
    : constraints;

  intersections.forEach((point, key) => {
    const feasible = isFeasible(point, constraints, nonNegativity);
    const activeConstraints: string[] = [];

    // Identificar qué restricciones están activas en este punto
    constraints.forEach(constraint => {
      if (satisfiesConstraint(point, constraint)) {
        const [a, b] = constraint.coefficients;
        const lhs = a * point.x + b * point.y;
        const rhs = constraint.rhs;
        // Si está muy cerca del límite, está activa
        if (Math.abs(lhs - rhs) < 1e-6) {
          activeConstraints.push(constraint.id);
        }
      }
    });

    vertices.push({
      ...point,
      isFeasible: feasible,
      constraints: activeConstraints,
    });
  });

  // Filtrar solo vértices factibles y eliminar duplicados
  const uniqueVertices = new Map<string, Vertex>();
  vertices
    .filter(v => v.isFeasible)
    .forEach(vertex => {
      const key = `${vertex.x.toFixed(6)},${vertex.y.toFixed(6)}`;
      if (!uniqueVertices.has(key)) {
        uniqueVertices.set(key, vertex);
      }
    });

  return Array.from(uniqueVertices.values());
}

/**
 * Evalúa la función objetivo en un punto
 */
export function evaluateObjective(point: Point, objective: ObjectiveFunction): number {
  const [c1, c2] = objective.coefficients;
  const value = c1 * point.x + c2 * point.y;
  return objective.constant !== undefined ? value + objective.constant : value;
}

/**
 * Resuelve el problema de Programación Lineal
 */
export function solveLinearProgramming(
  objective: ObjectiveFunction,
  constraints: Constraint[],
  nonNegativity: boolean = true
): Solution {
  const explanation: string[] = [];
  explanation.push('Paso 1: Identificando todas las restricciones y convirtiéndolas a ecuaciones.');

  // Encontrar todos los vértices
  const allVertices = findVertices(constraints, nonNegativity);
  explanation.push(`Paso 2: Se encontraron ${allVertices.length} vértices candidatos.`);

  if (allVertices.length === 0) {
    explanation.push('Paso 3: No se encontraron puntos factibles. El problema no tiene solución.');
    return {
      allVertices: [],
      feasibleRegion: [],
      case: 'infeasible',
      explanation,
    };
  }

  // Evaluar función objetivo en todos los vértices
  explanation.push('Paso 3: Evaluando la función objetivo en cada vértice factible.');
  allVertices.forEach(vertex => {
    vertex.zValue = evaluateObjective(vertex, objective);
  });

  // Encontrar el óptimo
  let optimalVertex: Vertex | undefined;
  let optimalValue: number;

  if (objective.type === 'maximize') {
    optimalValue = Math.max(...allVertices.map(v => v.zValue!));
    optimalVertex = allVertices.find(v => v.zValue === optimalValue);
  } else {
    optimalValue = Math.min(...allVertices.map(v => v.zValue!));
    optimalVertex = allVertices.find(v => v.zValue === optimalValue);
  }

  if (optimalVertex) {
    optimalVertex.isOptimal = true;
  }

  explanation.push(
    `Paso 4: ${objective.type === 'maximize' ? 'Maximizando' : 'Minimizando'} Z. ` +
    `Valor óptimo encontrado: ${optimalValue.toFixed(2)} en el punto (${optimalVertex!.x.toFixed(2)}, ${optimalVertex!.y.toFixed(2)}).`
  );

  // Verificar si hay múltiples soluciones (FO paralela a una restricción activa)
  const optimalVertices = allVertices.filter(v => v.zValue === optimalValue);
  let multipleSolutionSegment: { start: Point; end: Point } | undefined;

  if (optimalVertices.length > 1) {
    // Verificar si los vértices óptimos están en la misma línea
    const [v1, v2] = optimalVertices;
    const [c1, c2] = objective.coefficients;
    
    // Si la FO es paralela a una restricción, puede haber infinitas soluciones
    explanation.push('Paso 5: Se detectaron múltiples vértices con el mismo valor óptimo.');
    multipleSolutionSegment = {
      start: v1,
      end: v2,
    };
  }

  // Verificar si el problema es no acotado
  // (simplificado: si hay vértices muy lejanos, podría ser no acotado)
  const maxDistance = Math.max(
    ...allVertices.map(v => Math.sqrt(v.x * v.x + v.y * v.y))
  );
  
  if (maxDistance > 1000) {
    explanation.push('Advertencia: El problema podría ser no acotado (vértices muy lejanos).');
  }

  return {
    optimalVertex,
    optimalValue,
    allVertices,
    feasibleRegion: allVertices.map(v => ({ x: v.x, y: v.y })),
    case: optimalVertices.length > 1 ? 'multiple' : 'optimal',
    multipleSolutionSegment,
    explanation,
  };
}

/**
 * Genera puntos para graficar una línea
 */
export function generateLinePoints(
  line: Line,
  xRange: [number, number],
  yRange: [number, number]
): Point[] {
  const { a, b, c } = line;
  const points: Point[] = [];

  if (Math.abs(b) > 1e-10) {
    // y = (c - a*x) / b
    for (let x = xRange[0]; x <= xRange[1]; x += 0.1) {
      const y = (c - a * x) / b;
      if (y >= yRange[0] && y <= yRange[1]) {
        points.push({ x, y });
      }
    }
  } else if (Math.abs(a) > 1e-10) {
    // x = c / a (línea vertical)
    const x = c / a;
    if (x >= xRange[0] && x <= xRange[1]) {
      for (let y = yRange[0]; y <= yRange[1]; y += 0.1) {
        points.push({ x, y });
      }
    }
  }

  return points;
}

/**
 * Calcula el rango de visualización basado en las restricciones
 */
export function calculateViewRange(
  constraints: Constraint[],
  vertices: Vertex[]
): { xRange: [number, number]; yRange: [number, number] } {
  if (vertices.length === 0) {
    return { xRange: [0, 10], yRange: [0, 10] };
  }

  const xValues = vertices.map(v => v.x);
  const yValues = vertices.map(v => v.y);

  const xMin = Math.min(...xValues, 0);
  const xMax = Math.max(...xValues, 10);
  const yMin = Math.min(...yValues, 0);
  const yMax = Math.max(...yValues, 10);

  // Agregar margen del 20%
  const xMargin = (xMax - xMin) * 0.2;
  const yMargin = (yMax - yMin) * 0.2;

  return {
    xRange: [Math.max(0, xMin - xMargin), xMax + xMargin],
    yRange: [Math.max(0, yMin - yMargin), yMax + yMargin],
  };
}

