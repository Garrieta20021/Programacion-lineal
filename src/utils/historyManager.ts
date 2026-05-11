/**
 * Gestor de historial de problemas resueltos
 */

export interface HistoryEntry {
  id: string;
  type: 'transport' | 'linear-programming' | 'simplex';
  problem: any;
  solution?: any;
  timestamp: number;
  name?: string;
  tags?: string[];
}

const HISTORY_KEY = 'optimization_history';
const MAX_HISTORY_SIZE = 50;

/**
 * Guarda una entrada en el historial
 */
export function saveToHistory(entry: Omit<HistoryEntry, 'id' | 'timestamp'>): void {
  const history = getHistory();
  const newEntry: HistoryEntry = {
    ...entry,
    id: `entry_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: Date.now(),
  };

  history.unshift(newEntry);
  
  // Mantener solo los últimos MAX_HISTORY_SIZE
  const trimmedHistory = history.slice(0, MAX_HISTORY_SIZE);
  
  localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmedHistory));
}

/**
 * Obtiene todo el historial
 */
export function getHistory(): HistoryEntry[] {
  try {
    const stored = localStorage.getItem(HISTORY_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Error loading history:', error);
    return [];
  }
}

/**
 * Obtiene el historial filtrado por tipo
 */
export function getHistoryByType(type: HistoryEntry['type']): HistoryEntry[] {
  return getHistory().filter(entry => entry.type === type);
}

/**
 * Elimina una entrada del historial
 */
export function removeFromHistory(id: string): void {
  const history = getHistory().filter(entry => entry.id !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

/**
 * Limpia todo el historial
 */
export function clearHistory(): void {
  localStorage.removeItem(HISTORY_KEY);
}

/**
 * Actualiza una entrada del historial
 */
export function updateHistoryEntry(id: string, updates: Partial<HistoryEntry>): void {
  const history = getHistory();
  const index = history.findIndex(entry => entry.id === id);
  
  if (index !== -1) {
    history[index] = { ...history[index], ...updates };
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  }
}

