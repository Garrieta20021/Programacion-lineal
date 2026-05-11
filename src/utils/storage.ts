/**
 * Utilidades para persistencia con localStorage
 */

const STORAGE_KEYS = {
  TRANSPORT_PROBLEM: 'transport_problem',
  LP_GRAPH_PROBLEM: 'lp_graph_problem',
  SIMPLEX_PROBLEM: 'simplex_problem',
  HISTORY: 'solved_problems_history',
  SETTINGS: 'app_settings',
} as const;

export interface SavedProblem {
  id: string;
  name: string;
  type: 'transport' | 'lp-graph' | 'simplex';
  data: any;
  timestamp: number;
  solution?: any;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  autoSave: boolean;
  showTutorial: boolean;
}

/**
 * Guarda un problema en localStorage
 */
export function saveProblem(
  type: 'transport' | 'lp-graph' | 'simplex',
  data: any,
  name?: string,
  solution?: any
): string {
  const id = Math.random().toString(36).substr(2, 9);
  const problem: SavedProblem = {
    id,
    name: name || `Problema ${type} ${new Date().toLocaleString()}`,
    type,
    data,
    timestamp: Date.now(),
    solution,
  };

  // Guardar problema actual
  localStorage.setItem(`${type}_problem`, JSON.stringify(problem.data));
  if (solution) {
    localStorage.setItem(`${type}_solution`, JSON.stringify(solution));
  }

  // Agregar al historial
  const history = getHistory();
  history.unshift(problem);
  // Mantener solo los últimos 50
  const limitedHistory = history.slice(0, 50);
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(limitedHistory));

  return id;
}

/**
 * Carga un problema guardado
 */
export function loadProblem(type: 'transport' | 'lp-graph' | 'simplex'): any | null {
  const data = localStorage.getItem(`${type}_problem`);
  return data ? JSON.parse(data) : null;
}

/**
 * Carga la solución guardada
 */
export function loadSolution(type: 'transport' | 'lp-graph' | 'simplex'): any | null {
  const data = localStorage.getItem(`${type}_solution`);
  return data ? JSON.parse(data) : null;
}

/**
 * Obtiene el historial de problemas
 */
export function getHistory(): SavedProblem[] {
  const data = localStorage.getItem(STORAGE_KEYS.HISTORY);
  return data ? JSON.parse(data) : [];
}

/**
 * Elimina un problema del historial
 */
export function deleteFromHistory(id: string): void {
  const history = getHistory();
  const filtered = history.filter(p => p.id !== id);
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(filtered));
}

/**
 * Guarda configuración de la app
 */
export function saveSettings(settings: Partial<AppSettings>): void {
  const current = getSettings();
  const updated = { ...current, ...settings };
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated));
}

/**
 * Obtiene configuración de la app
 */
export function getSettings(): AppSettings {
  const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
  if (data) {
    return JSON.parse(data);
  }
  return {
    theme: 'light',
    autoSave: true,
    showTutorial: true,
  };
}

/**
 * Auto-guarda un problema si está habilitado
 */
export function autoSaveProblem(
  type: 'transport' | 'lp-graph' | 'simplex',
  data: any
): void {
  const settings = getSettings();
  if (settings.autoSave) {
    localStorage.setItem(`${type}_problem`, JSON.stringify(data));
  }
}

