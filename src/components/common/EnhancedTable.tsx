/**
 * Componente de tabla mejorada con estilos modernos y animaciones
 */

import React from 'react';

interface EnhancedTableProps {
  headers: string[];
  rows: (string | number | React.ReactNode)[][];
  highlightRow?: number;
  highlightCol?: number;
  highlightCell?: { row: number; col: number };
  className?: string;
  striped?: boolean;
  hoverable?: boolean;
}

export const EnhancedTable: React.FC<EnhancedTableProps> = ({
  headers,
  rows,
  highlightRow,
  highlightCol,
  highlightCell,
  className = '',
  striped = true,
  hoverable = true,
}) => {
  return (
    <div className={`overflow-x-auto rounded-xl shadow-lg border-2 border-gray-200 ${className}`}>
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
            {headers.map((header, idx) => (
              <th
                key={idx}
                className={`px-4 py-3 text-left font-semibold ${
                  highlightCol === idx ? 'bg-indigo-700 ring-2 ring-yellow-400' : ''
                }`}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIdx) => {
            const isHighlightedRow = highlightRow === rowIdx;
            return (
              <tr
                key={rowIdx}
                className={`
                  transition-all duration-200
                  ${striped && rowIdx % 2 === 0 ? 'bg-gray-50 dark:bg-gray-800' : 'bg-white dark:bg-gray-900'}
                  ${isHighlightedRow ? 'bg-yellow-100 dark:bg-yellow-900 ring-2 ring-yellow-400' : ''}
                  ${hoverable ? 'hover:bg-blue-50 dark:hover:bg-blue-900/20 cursor-pointer' : ''}
                `}
              >
                {row.map((cell, colIdx) => {
                  const isHighlightedCell = 
                    highlightCell?.row === rowIdx && highlightCell?.col === colIdx;
                  const isHighlightedCol = highlightCol === colIdx;
                  
                  return (
                    <td
                      key={colIdx}
                      className={`
                        px-4 py-3 border-b border-gray-200 dark:border-gray-700
                        transition-all duration-200
                        ${isHighlightedCell ? 'bg-yellow-300 dark:bg-yellow-700 font-bold scale-105' : ''}
                        ${isHighlightedCol && !isHighlightedCell ? 'bg-blue-100 dark:bg-blue-900/30' : ''}
                      `}
                    >
                      {cell}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

