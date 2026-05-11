/**
 * Utilidades de memoización para optimizar funciones costosas
 */

/**
 * Crea una función memoizada con cache basado en argumentos
 * 
 * @param fn - Función a memoizar
 * @param keyGenerator - Función opcional para generar claves de cache
 * @returns Función memoizada
 */
export function memoize<T extends (...args: any[]) => any>(
  fn: T,
  keyGenerator?: (...args: Parameters<T>) => string
): T {
  const cache = new Map<string, ReturnType<T>>();

  return ((...args: Parameters<T>): ReturnType<T> => {
    // Generar clave de cache
    const key = keyGenerator
      ? keyGenerator(...args)
      : JSON.stringify(args);

    // Verificar cache
    if (cache.has(key)) {
      return cache.get(key)!;
    }

    // Ejecutar función y guardar en cache
    const result = fn(...args);
    cache.set(key, result);
    return result;
  }) as T;
}

/**
 * Memoiza una función con límite de tamaño de cache (LRU)
 */
export function memoizeLRU<T extends (...args: any[]) => any>(
  fn: T,
  maxSize: number = 100,
  keyGenerator?: (...args: Parameters<T>) => string
): T {
  const cache = new Map<string, ReturnType<T>>();
  const accessOrder: string[] = [];

  return ((...args: Parameters<T>): ReturnType<T> => {
    const key = keyGenerator
      ? keyGenerator(...args)
      : JSON.stringify(args);

    // Verificar cache
    if (cache.has(key)) {
      // Mover al final (más reciente)
      const index = accessOrder.indexOf(key);
      if (index > -1) {
        accessOrder.splice(index, 1);
      }
      accessOrder.push(key);
      return cache.get(key)!;
    }

    // Ejecutar función
    const result = fn(...args);

    // Si el cache está lleno, eliminar el menos reciente
    if (cache.size >= maxSize && accessOrder.length > 0) {
      const oldestKey = accessOrder.shift()!;
      cache.delete(oldestKey);
    }

    // Agregar al cache
    cache.set(key, result);
    accessOrder.push(key);

    return result;
  }) as T;
}

/**
 * Limpia el cache de una función memoizada
 */
export function clearMemoizationCache<T extends (...args: any[]) => any>(
  memoizedFn: T & { __cache?: Map<string, any> }
): void {
  if (memoizedFn.__cache) {
    memoizedFn.__cache.clear();
  }
}

