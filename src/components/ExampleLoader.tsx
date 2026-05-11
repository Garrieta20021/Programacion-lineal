/**
 * Componente para cargar ejemplos predefinidos
 */

import React from 'react';
import { Example, TransportationProblem } from '../types';
import { examples } from '../data/examples';

interface ExampleLoaderProps {
  onLoadExample: (problem: TransportationProblem) => void;
}

export const ExampleLoader: React.FC<ExampleLoaderProps> = ({ onLoadExample }) => {
  const handleLoadExample = (example: Example) => {
    const problem: TransportationProblem = {
      costs: example.costs,
      supply: example.supply,
      demand: example.demand,
      balanced: false,
    };
    onLoadExample(problem);
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-md mb-4">
      <h2 className="text-xl font-bold mb-4">Cargar Ejemplo (Algoritmo de Transporte)</h2>
      <div className="flex flex-col gap-2">
        {examples.map((example, index) => (
          <button
            key={index}
            onClick={() => handleLoadExample(example)}
            className="px-4 py-2 bg-indigo-500 text-white rounded hover:bg-indigo-600 text-left"
          >
            <div className="font-semibold">{example.name}</div>
            <div className="text-sm opacity-90">{example.description}</div>
          </button>
        ))}
      </div>
    </div>
  );
};

