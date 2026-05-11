/**
 * Hook para manejar atajos de teclado
 */

import { useEffect } from 'react';

interface Shortcut {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  action: () => void;
  description: string;
}

export function useKeyboardShortcuts(shortcuts: Shortcut[]) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      shortcuts.forEach((shortcut) => {
        const ctrlMatch = shortcut.ctrl ? event.ctrlKey || event.metaKey : !event.ctrlKey && !event.metaKey;
        const shiftMatch = shortcut.shift ? event.shiftKey : !event.shiftKey;
        const altMatch = shortcut.alt ? event.altKey : !event.altKey;
        const keyMatch = event.key.toLowerCase() === shortcut.key.toLowerCase();

        if (ctrlMatch && shiftMatch && altMatch && keyMatch) {
          event.preventDefault();
          shortcut.action();
        }
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);
}

/**
 * Hook para mostrar ayuda de atajos
 */
export function useShortcutsHelp() {
  const shortcuts = [
    { key: 'S', ctrl: true, description: 'Guardar problema' },
    { key: 'R', ctrl: true, description: 'Resolver problema' },
    { key: 'Z', ctrl: true, description: 'Deshacer' },
    { key: 'Y', ctrl: true, description: 'Rehacer' },
    { key: '/', ctrl: true, description: 'Mostrar ayuda' },
    { key: 'Escape', description: 'Cerrar modales' },
  ];

  return shortcuts;
}

