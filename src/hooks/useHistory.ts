import { useReducer } from 'react'

type History<T> = { past: T[]; value: T; future: T[]; group?: string; time?: number }
type Action<T> =
  | { type: 'edit'; update: (value: T) => T; group?: string; time: number }
  | { type: 'clear'; value: T }
  | { type: 'undo' | 'redo' }

export function useHistory<T>(initial: T) {
  const [state, dispatch] = useReducer(
    (current: History<T>, action: Action<T>): History<T> => {
      const { past, value, future } = current
      switch (action.type) {
        case 'clear':
          return { past: [], value: action.value, future: [] }
        case 'undo':
          return past.length
            ? { past: past.slice(0, -1), value: past.at(-1)!, future: [value, ...future] }
            : current
        case 'redo':
          return future.length
            ? { past: [...past, value], value: future[0]!, future: future.slice(1) }
            : current
        case 'edit': {
          const next = action.update(value)
          if (next === value) return current
          const grouped =
            action.group && action.group === current.group && action.time - (current.time ?? 0) < 500
          return {
            past: grouped ? past : [...past.slice(-29), value],
            value: next,
            future: [],
            group: action.group,
            time: action.time,
          }
        }
      }
    },
    { past: [], value: initial, future: [] },
  )
  return {
    value: state.value,
    canUndo: !!state.past.length,
    canRedo: !!state.future.length,
    undo: () => dispatch({ type: 'undo' }),
    redo: () => dispatch({ type: 'redo' }),
    clear: (value: T = initial) => dispatch({ type: 'clear', value }),
    edit: (update: (value: T) => T, group?: string) =>
      dispatch({ type: 'edit', update, group, time: performance.now() }),
  }
}
