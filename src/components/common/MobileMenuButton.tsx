/**
 * Botón de menú móvil
 */

import React from 'react';

interface MobileMenuButtonProps {
  onClick: () => void;
  isOpen: boolean;
}

export const MobileMenuButton: React.FC<MobileMenuButtonProps> = ({ onClick, isOpen }) => {
  return (
    <button
      onClick={onClick}
      className="lg:hidden fixed top-4 left-4 z-50 p-3 bg-blue-600 text-white rounded-lg shadow-lg hover:bg-blue-700 transition-colors"
      aria-label="Toggle menu"
    >
      <span className="text-2xl">{isOpen ? '✕' : '☰'}</span>
    </button>
  );
};

