# Solucionador de Problemas de Transporte

Aplicación web interactiva para resolver problemas de transporte usando tres métodos de solución inicial: **Esquina Noroeste**, **Costo Mínimo** y **Vogel**.

## Características

- ✅ Interfaz intuitiva con tres paneles (entrada, visualización, controles)
- ✅ Tres algoritmos implementados: Esquina Noroeste, Costo Mínimo y Vogel
- ✅ Visualización paso a paso con explicaciones
- ✅ Balanceo automático de problemas desbalanceados
- ✅ Modo examen para práctica interactiva
- ✅ Exportación a CSV y copia al portapapeles
- ✅ Casos de prueba pre-cargados
- ✅ Tests unitarios con Jest

## Requisitos

- Node.js 18+ y npm

## Instalación

1. Clona o descarga el proyecto
2. Instala las dependencias:

```bash
npm install
```

## Ejecución

### Modo desarrollo

```bash
npm run dev
```

La aplicación estará disponible en `[http://localhost:5173](https://chic-cascaron-2aa170.netlify.app/)`

### Compilar para producción

```bash
npm run build
```

### Previsualizar build de producción

```bash
npm run preview
```

## Tests

Ejecutar tests:

```bash
npm test
```

Ejecutar tests en modo watch:

```bash
npm run test:watch
```

Ejecutar tests con cobertura:

```bash
npm run test:coverage
```

## Uso

### 1. Introducir datos

- Usa los botones "+ Fila" / "- Fila" y "+ Columna" / "- Columna" para ajustar las dimensiones
- Completa la matriz de costos
- Ingresa los valores de oferta (supply) y demanda (demand)
- Si el problema no está balanceado, usa el botón "Balancear Automáticamente"

### 2. Cargar ejemplo

Haz clic en uno de los ejemplos pre-cargados para cargar datos de prueba.

### 3. Resolver

Selecciona uno de los tres métodos:
- **Esquina Noroeste**: Comienza en la esquina superior izquierda
- **Costo Mínimo**: Selecciona iterativamente la celda con menor costo
- **Vogel**: Usa penalizaciones para seleccionar la mejor celda

### 4. Navegar paso a paso

- Usa los botones "Anterior" / "Siguiente" para navegar entre pasos
- Activa "Auto-play" para ver la solución automáticamente
- Lee las explicaciones en cada paso

### 5. Exportar

- **Exportar CSV**: Descarga la solución en formato CSV
- **Copiar JSON**: Copia la solución en formato JSON al portapapeles

## Estructura del Proyecto

```
src/
├── algorithms/          # Implementación de los algoritmos
│   ├── northwest.ts
│   ├── leastCost.ts
│   └── vogel.ts
├── components/          # Componentes React
│   ├── InputForm.tsx
│   ├── TransportTable.tsx
│   ├── SolutionControls.tsx
│   └── ExampleLoader.tsx
├── data/               # Datos de ejemplo
│   └── examples.ts
├── types/              # Definiciones TypeScript
│   └── index.ts
├── utils/              # Utilidades
│   └── balance.ts
├── test/               # Configuración de tests
│   └── setup.ts
├── App.tsx             # Componente principal
├── main.tsx            # Punto de entrada
└── index.css           # Estilos Tailwind
```

## Algoritmos Implementados

### Esquina Noroeste

Comienza en la celda (0,0) y asigna el máximo posible. Se mueve hacia la derecha cuando la oferta se agota, o hacia abajo cuando la demanda se agota.

### Costo Mínimo

En cada iteración, selecciona la celda con el costo unitario más bajo entre las disponibles y asigna el máximo posible.

### Vogel

1. Calcula penalizaciones por fila y columna (diferencia entre 1er y 2do costo mínimo)
2. Selecciona la fila o columna con mayor penalización
3. Asigna en la celda con costo mínimo de esa fila/columna
4. Repite hasta completar todas las asignaciones

## Tecnologías

- **React 18**: Framework de UI
- **TypeScript**: Tipado estático
- **Tailwind CSS**: Estilos
- **Vite**: Build tool
- **Jest**: Testing framework
- **React Testing Library**: Testing de componentes

## Límites

La aplicación está optimizada para problemas con hasta 20 orígenes y 20 destinos. Problemas más grandes pueden tener un rendimiento reducido.

## Licencia

Este proyecto es de código abierto y está disponible para uso educativo.

