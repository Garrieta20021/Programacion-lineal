/**
 * Componente para mostrar indicadores de validación
 */

import React from 'react';

export type ValidationStatus = 'valid' | 'warning' | 'error' | 'pending';

interface ValidationIndicatorProps {
  status: ValidationStatus;
  message?: string;
  className?: string;
}

export const ValidationIndicator: React.FC<ValidationIndicatorProps> = ({
  status,
  message,
  className = '',
}) => {
  const getIcon = () => {
    switch (status) {
      case 'valid':
        return '✓';
      case 'warning':
        return '⚠';
      case 'error':
        return '✗';
      case 'pending':
        return '⟳';
      default:
        return '';
    }
  };

  const getColorClasses = () => {
    switch (status) {
      case 'valid':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'warning':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'error':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'pending':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  if (!message && status === 'pending') {
    return null;
  }

  return (
    <div
      className={`flex items-center gap-2 px-2 py-1 rounded border text-sm ${getColorClasses()} ${className}`}
    >
      <span className="font-bold">{getIcon()}</span>
      {message && <span>{message}</span>}
    </div>
  );
};

