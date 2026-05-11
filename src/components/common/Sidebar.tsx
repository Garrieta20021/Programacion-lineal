/**
 * Sidebar de navegación lateral colapsable
 */

import React, { useState } from 'react';
import { HistoryPanel } from './HistoryPanel';
import { ThemeToggle } from './ThemeToggle';
import { HistoryEntry } from '../../utils/historyManager';

type ViewMode = 'transport' | 'linear-programming' | 'simplex' | 'dashboard';

interface SidebarProps {
  currentView: ViewMode;
  onViewChange: (view: ViewMode) => void;
  onLoadHistoryEntry?: (entry: HistoryEntry) => void;
}

interface NavItem {
  id: ViewMode;
  label: string;
  icon: string;
  description: string;
}

const navItems: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: '🏠',
    description: 'Página principal',
  },
  {
    id: 'transport',
    label: 'Transporte',
    icon: '🚚',
    description: 'Problemas de transporte',
  },
  {
    id: 'linear-programming',
    label: 'Método Gráfico',
    icon: '📊',
    description: 'PL con método gráfico',
  },
  {
    id: 'simplex',
    label: 'Simplex',
    icon: '⚙️',
    description: 'Método Simplex',
  },
];

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onViewChange, onLoadHistoryEntry }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  return (
    <>
      {/* Overlay para móvil */}
      {!isCollapsed && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsCollapsed(true)}
        />
      )}
      
      <div
        className={`bg-gradient-to-b from-blue-900 via-indigo-900 to-purple-900 text-white transition-all duration-300 shadow-2xl ${
          isCollapsed ? 'w-20' : 'w-64'
        } fixed left-0 top-0 h-screen z-50 max-lg:transform max-lg:transition-transform ${
          isCollapsed ? 'max-lg:-translate-x-full' : 'max-lg:translate-x-0'
        }`}
      >
      {/* Header */}
      <div className="p-4 border-b border-white/20">
        <div className="flex items-center justify-between">
          {!isCollapsed && (
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-blue-200 to-purple-200 bg-clip-text text-transparent">
                Optimización
              </h1>
              <p className="text-xs text-blue-200 mt-1">Solver Pro</p>
            </div>
          )}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            title={isCollapsed ? 'Expandir' : 'Colapsar'}
          >
            <span className="text-2xl">{isCollapsed ? '→' : '←'}</span>
          </button>
        </div>
      </div>

      {/* Navigation Items */}
      <nav className="p-4 space-y-2">
        {navItems.map((item) => {
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-200 ${
                isActive
                  ? 'bg-white text-blue-900 shadow-lg scale-105'
                  : 'hover:bg-white/10 text-white/90 hover:text-white'
              }`}
              title={isCollapsed ? item.label : ''}
            >
              <span className="text-2xl flex-shrink-0">{item.icon}</span>
              {!isCollapsed && (
                <div className="flex-1 text-left">
                  <div className="font-semibold">{item.label}</div>
                  <div className="text-xs opacity-75">{item.description}</div>
                </div>
              )}
              {isActive && !isCollapsed && (
                <span className="text-blue-600">●</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Toggle de tema */}
      <div className="absolute bottom-24 left-0 right-0 p-4">
        <div className="w-full">
          {isCollapsed ? (
            <div className="flex justify-center">
              <ThemeToggle />
            </div>
          ) : (
            <div className="bg-white/10 rounded-xl p-2">
              <div className="text-xs text-blue-200 mb-2 px-2">Tema</div>
              <ThemeToggle />
            </div>
          )}
        </div>
      </div>

      {/* Botón de historial */}
      <div className="absolute bottom-16 left-0 right-0 p-4">
        <button
          onClick={() => setShowHistory(true)}
          className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-white/10 text-white/90 hover:text-white transition-all"
          title={isCollapsed ? 'Historial' : ''}
        >
          <span className="text-2xl flex-shrink-0">📚</span>
          {!isCollapsed && (
            <span className="font-semibold">Historial</span>
          )}
        </button>
      </div>

      {/* Footer */}
      {!isCollapsed && (
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/20">
          <div className="text-xs text-blue-200 text-center">
            <div>Versión 2.0</div>
            <div className="mt-1">© 2024 Optimización</div>
          </div>
        </div>
      )}

      {/* Panel de historial */}
      {showHistory && (
        <HistoryPanel
          onLoadEntry={(entry) => {
            if (onLoadHistoryEntry) {
              onLoadHistoryEntry(entry);
            }
            setShowHistory(false);
          }}
          onClose={() => setShowHistory(false)}
        />
      )}
      </div>
    </>
  );
};

