/**
 * Panel de historial de problemas
 */

import React, { useState, useEffect } from 'react';
import { HistoryEntry, getHistory, removeFromHistory, clearHistory, updateHistoryEntry } from '../../utils/historyManager';
import { useToast } from './Toast';

interface HistoryPanelProps {
  onLoadEntry: (entry: HistoryEntry) => void;
  onClose: () => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({ onLoadEntry, onClose }) => {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [filter, setFilter] = useState<'all' | HistoryEntry['type']>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const toast = useToast();

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = () => {
    const allHistory = getHistory();
    setHistory(allHistory);
  };

  const filteredHistory = history.filter(entry => {
    const matchesFilter = filter === 'all' || entry.type === filter;
    const matchesSearch = !searchTerm || 
      entry.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  const handleDelete = (id: string) => {
    removeFromHistory(id);
    loadHistory();
    toast.showToast('Entrada eliminada del historial', 'success');
  };

  const handleClear = () => {
    if (confirm('¿Estás seguro de eliminar todo el historial?')) {
      clearHistory();
      loadHistory();
      toast.showToast('Historial limpiado', 'success');
    }
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTypeIcon = (type: HistoryEntry['type']) => {
    const icons = {
      transport: '🚚',
      'linear-programming': '📊',
      simplex: '⚙️',
    };
    return icons[type];
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <span>📚</span> Historial de Problemas
            </h2>
            <button
              onClick={onClose}
              className="text-white hover:bg-white/20 rounded-lg p-2 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Filtros y búsqueda */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex gap-3 mb-3">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                filter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => setFilter('transport')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                filter === 'transport'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              🚚 Transporte
            </button>
            <button
              onClick={() => setFilter('linear-programming')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                filter === 'linear-programming'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              📊 Gráfico
            </button>
            <button
              onClick={() => setFilter('simplex')}
              className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                filter === 'simplex'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              ⚙️ Simplex
            </button>
          </div>
          <input
            type="text"
            placeholder="Buscar por nombre o etiquetas..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-4 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:bg-gray-700 dark:text-white"
          />
        </div>

        {/* Lista de historial */}
        <div className="flex-1 overflow-y-auto p-4">
          {filteredHistory.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📭</div>
              <p className="text-gray-500 dark:text-gray-400">
                No hay entradas en el historial
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredHistory.map((entry) => (
                <div
                  key={entry.id}
                  className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4 border-2 border-gray-200 dark:border-gray-600 hover:border-blue-400 transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-2xl">{getTypeIcon(entry.type)}</span>
                        <div>
                          <h3 className="font-semibold text-gray-800 dark:text-white">
                            {entry.name || `Problema ${entry.type}`}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {formatDate(entry.timestamp)}
                          </p>
                        </div>
                      </div>
                      {entry.tags && entry.tags.length > 0 && (
                        <div className="flex gap-2 flex-wrap mt-2">
                          {entry.tags.map((tag, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded text-xs"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          onLoadEntry(entry);
                          onClose();
                        }}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors"
                      >
                        Cargar
                      </button>
                      <button
                        onClick={() => handleDelete(entry.id)}
                        className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <span className="text-sm text-gray-600 dark:text-gray-400">
            {filteredHistory.length} entrada(s)
          </span>
          <button
            onClick={handleClear}
            className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold transition-colors"
          >
            Limpiar Todo
          </button>
        </div>
      </div>
    </div>
  );
};

