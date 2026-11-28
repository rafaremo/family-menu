export interface Progress {
  total: number
  done: number
}

/**
 * Avance de una lista después de palomear (`delta = 1`) o despalomar (`delta = -1`) un artículo.
 * Se ajusta por diferencia a partir del estado completo de la lista (no de lo que se ve en pantalla,
 * que con "Ocultar comprados" no incluye lo ya palomeado). `total` nunca cambia y `done` queda en `[0, total]`.
 */
export function nextProgress(state: Progress, delta: number): Progress {
  let total = Math.max(0, Math.trunc(state.total) || 0)
  let done = Math.trunc(state.done) || 0
  return { total, done: Math.min(total, Math.max(0, done + (Math.trunc(delta) || 0))) }
}
