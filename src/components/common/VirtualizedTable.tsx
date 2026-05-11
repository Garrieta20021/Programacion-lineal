/**
 * Componente de tabla virtualizada para manejar grandes cantidades de datos
 * Solo renderiza las filas visibles en el viewport
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';

interface VirtualizedTableProps {
  data: any[][];
  headers: string[];
  rowHeight?: number;
  maxHeight?: number;
  className?: string;
  renderCell?: (value: any, rowIndex: number, colIndex: number) => React.ReactNode;
}

export const VirtualizedTable: React.FC<VirtualizedTableProps> = ({
  data,
  headers,
  rowHeight = 40,
  maxHeight = 400,
  className = '',
  renderCell,
}) => {
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(maxHeight);
  const containerRef = useRef<HTMLDivElement>(null);

  // Calcular qué filas son visibles
  const visibleRange = useMemo(() => {
    const startIndex = Math.floor(scrollTop / rowHeight);
    const endIndex = Math.min(
      startIndex + Math.ceil(containerHeight / rowHeight) + 1,
      data.length
    );
    return { startIndex, endIndex };
  }, [scrollTop, containerHeight, rowHeight, data.length]);

  // Filas visibles
  const visibleRows = useMemo(() => {
    return data.slice(visibleRange.startIndex, visibleRange.endIndex);
  }, [data, visibleRange.startIndex, visibleRange.endIndex]);

  // Altura total de la tabla
  const totalHeight = data.length * rowHeight;

  // Padding superior para las filas no visibles arriba
  const offsetY = visibleRange.startIndex * rowHeight;

  // Ajustar altura del contenedor
  useEffect(() => {
    if (containerRef.current) {
      const resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          setContainerHeight(entry.contentRect.height);
        }
      });
      
      resizeObserver.observe(containerRef.current);
      
      return () => {
        resizeObserver.disconnect();
      };
    }
  }, []);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  };

  return (
    <div
      ref={containerRef}
      className={`overflow-auto ${className}`}
      style={{ maxHeight, height: maxHeight }}
      onScroll={handleScroll}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        <table className="w-full border-collapse">
          <thead className="sticky top-0 bg-gray-100 z-10">
            <tr>
              {headers.map((header, index) => (
                <th
                  key={index}
                  className="border border-gray-300 p-2 font-semibold text-left bg-gray-100"
                  style={{ height: rowHeight }}
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody style={{ transform: `translateY(${offsetY}px)` }}>
            {visibleRows.map((row, rowIndex) => {
              const actualRowIndex = visibleRange.startIndex + rowIndex;
              return (
                <tr key={actualRowIndex}>
                  {row.map((cell, colIndex) => (
                    <td
                      key={colIndex}
                      className="border border-gray-300 p-2"
                      style={{ height: rowHeight }}
                    >
                      {renderCell
                        ? renderCell(cell, actualRowIndex, colIndex)
                        : cell}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      
      {/* Indicador de scroll */}
      {data.length > 10 && (
        <div className="text-xs text-gray-500 mt-2 text-center">
          Mostrando {visibleRange.startIndex + 1}-{visibleRange.endIndex} de {data.length} filas
        </div>
      )}
    </div>
  );
};

