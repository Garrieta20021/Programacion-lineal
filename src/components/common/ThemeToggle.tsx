/**
 * Toggle mejorado para cambiar entre temas
 */

import React from 'react';
import { useTheme } from './ThemeProvider';

export const ThemeToggle: React.FC = () => {
  const { theme, toggleTheme, setTheme } = useTheme();
  const [showMenu, setShowMenu] = React.useState(false);

  return (
    <div className="relative">
      <button
        onClick={toggleTheme}
        className="w-full px-4 py-2 bg-white/20 dark:bg-gray-700/50 rounded-lg hover:bg-white/30 dark:hover:bg-gray-600 transition-all flex items-center justify-center gap-2 font-semibold text-white dark:text-white"
        title={`Cambiar a modo ${theme === 'light' ? 'oscuro' : 'claro'}`}
        onMouseEnter={() => setShowMenu(true)}
        onMouseLeave={() => setShowMenu(false)}
      >
        <span className="text-xl">
          {theme === 'light' ? '🌙' : '☀️'}
        </span>
        <span className="text-sm">
          {theme === 'light' ? 'Oscuro' : 'Claro'}
        </span>
      </button>
      
      {/* Menú desplegable para más opciones */}
      {showMenu && (
        <div 
          className="absolute right-0 mt-2 bg-white dark:bg-gray-800 rounded-lg shadow-xl border-2 border-gray-200 dark:border-gray-700 p-2 min-w-[200px] z-50"
          onMouseEnter={() => setShowMenu(true)}
          onMouseLeave={() => setShowMenu(false)}
        >
          <button
            onClick={() => {
              setTheme('light');
              setShowMenu(false);
            }}
            className={`w-full text-left px-3 py-2 rounded-lg mb-1 transition-colors ${
              theme === 'light' 
                ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200' 
                : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200'
            }`}
          >
            ☀️ Modo Claro
          </button>
          <button
            onClick={() => {
              setTheme('dark');
              setShowMenu(false);
            }}
            className={`w-full text-left px-3 py-2 rounded-lg mb-1 transition-colors ${
              theme === 'dark' 
                ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200' 
                : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200'
            }`}
          >
            🌙 Modo Oscuro
          </button>
          <button
            onClick={() => {
              setTheme('high-contrast');
              setShowMenu(false);
            }}
            className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
              theme === 'high-contrast' 
                ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200' 
                : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200'
            }`}
          >
            🔆 Alto Contraste
          </button>
        </div>
      )}
    </div>
  );
};
