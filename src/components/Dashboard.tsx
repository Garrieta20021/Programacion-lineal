/**
 * Dashboard principal con resumen de herramientas
 */

import React, { useState, useEffect } from 'react';
import { useToast } from './common/Toast';
import { ThemeToggle } from './common/ThemeToggle';
import { loadProblem } from '../utils/storage';

interface DashboardProps {
  onNavigate: (view: 'transport' | 'linear-programming' | 'simplex') => void;
}

interface StatCard {
  title: string;
  value: string | number;
  icon: string;
  color: string;
  onClick?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const [stats, setStats] = useState({
    transportProblems: 0,
    lpProblems: 0,
    simplexProblems: 0,
    totalSolved: 0,
  });
  const toast = useToast();

  useEffect(() => {
    // Calcular estadísticas desde localStorage
    try {
      const transport = loadProblem('transport');
      const lpGraph = loadProblem('lp-graph');
      const simplex = loadProblem('simplex');
      
      setStats({
        transportProblems: transport ? 1 : 0,
        lpProblems: lpGraph ? 1 : 0,
        simplexProblems: simplex ? 1 : 0,
        totalSolved: (transport ? 1 : 0) + (lpGraph ? 1 : 0) + (simplex ? 1 : 0),
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  }, []);

  const statCards: StatCard[] = [
    {
      title: 'Problemas de Transporte',
      value: stats.transportProblems,
      icon: '🚚',
      color: 'from-blue-500 to-cyan-500',
      onClick: () => onNavigate('transport'),
    },
    {
      title: 'Método Gráfico',
      value: stats.lpProblems,
      icon: '📊',
      color: 'from-purple-500 to-pink-500',
      onClick: () => onNavigate('linear-programming'),
    },
    {
      title: 'Método Simplex',
      value: stats.simplexProblems,
      icon: '⚙️',
      color: 'from-green-500 to-emerald-500',
      onClick: () => onNavigate('simplex'),
    },
    {
      title: 'Total Resueltos',
      value: stats.totalSolved,
      icon: '✅',
      color: 'from-orange-500 to-red-500',
    },
  ];

  const quickActions = [
    {
      label: 'Nuevo Problema de Transporte',
      icon: '➕',
      color: 'bg-blue-600 hover:bg-blue-700',
      onClick: () => onNavigate('transport'),
    },
    {
      label: 'Nuevo Problema Gráfico',
      icon: '📈',
      color: 'bg-purple-600 hover:bg-purple-700',
      onClick: () => onNavigate('linear-programming'),
    },
    {
      label: 'Nuevo Problema Simplex',
      icon: '🔧',
      color: 'bg-green-600 hover:bg-green-700',
      onClick: () => onNavigate('simplex'),
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-center relative">
          <div className="absolute top-0 right-0">
            <ThemeToggle />
          </div>
          <div className="inline-block p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-lg mb-4 border-2 border-gray-200 dark:border-gray-700">
            <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
              🎯 Dashboard de Optimización
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-400">
              Bienvenido a tu centro de control de programación lineal
            </p>
          </div>
        </div>

        {/* Estadísticas */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((card, index) => (
            <div
              key={index}
              onClick={card.onClick}
              className={`bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 border-2 border-gray-200 dark:border-gray-700 hover:shadow-2xl transition-all transform hover:scale-105 ${
                card.onClick ? 'cursor-pointer' : ''
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center text-3xl shadow-lg`}>
                  {card.icon}
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold text-gray-800 dark:text-white">{card.value}</div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">problemas</div>
                </div>
              </div>
              <h3 className="font-semibold text-gray-700 dark:text-gray-300">{card.title}</h3>
              {card.onClick && (
                <div className="mt-3 text-xs text-blue-600 dark:text-blue-400 font-medium">
                  Clic para abrir →
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Acciones Rápidas */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 mb-8 border-2 border-gray-200 dark:border-gray-700">
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
            <span>⚡</span> Acciones Rápidas
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {quickActions.map((action, index) => (
              <button
                key={index}
                onClick={action.onClick}
                className={`${action.color} text-white rounded-xl p-6 text-left transition-all transform hover:scale-105 shadow-lg hover:shadow-xl`}
              >
                <div className="text-4xl mb-2">{action.icon}</div>
                <div className="font-semibold text-lg">{action.label}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Información Educativa */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-2xl p-6 border-2 border-blue-200">
            <div className="text-4xl mb-3">🚚</div>
            <h3 className="font-bold text-lg text-blue-900 mb-2">Problemas de Transporte</h3>
            <p className="text-sm text-blue-700">
              Resuelve problemas de distribución usando métodos como Esquina Noroeste, Costo Mínimo y Vogel.
            </p>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 border-2 border-purple-200">
            <div className="text-4xl mb-3">📊</div>
            <h3 className="font-bold text-lg text-purple-900 mb-2">Método Gráfico</h3>
            <p className="text-sm text-purple-700">
              Visualiza y resuelve problemas de PL con dos variables usando gráficos interactivos.
            </p>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 border-2 border-green-200">
            <div className="text-4xl mb-3">⚙️</div>
            <h3 className="font-bold text-lg text-green-900 mb-2">Método Simplex</h3>
            <p className="text-sm text-green-700">
              Resuelve problemas de PL complejos usando el método Simplex con soporte para múltiples variantes.
            </p>
          </div>
        </div>

        {/* Tips y Trucos */}
        <div className="mt-8 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-2xl p-6 border-2 border-yellow-300">
          <h2 className="text-xl font-bold text-orange-900 mb-3 flex items-center gap-2">
            <span>💡</span> Tips y Trucos
          </h2>
          <ul className="space-y-2 text-sm text-orange-800">
            <li className="flex items-start gap-2">
              <span>✓</span>
              <span>Usa <kbd className="px-2 py-1 bg-white rounded border">Ctrl+S</kbd> para guardar tu trabajo</span>
            </li>
            <li className="flex items-start gap-2">
              <span>✓</span>
              <span>Los problemas se guardan automáticamente mientras trabajas</span>
            </li>
            <li className="flex items-start gap-2">
              <span>✓</span>
              <span>Explora los ejemplos predefinidos para aprender más rápido</span>
            </li>
            <li className="flex items-start gap-2">
              <span>✓</span>
              <span>Usa el modo examen para practicar paso a paso</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

