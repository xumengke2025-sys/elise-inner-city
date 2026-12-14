import { memory } from './memory.js'
import { sky } from './sky.js'
import { garden } from './garden.js'
import { tide } from './tide.js'

export function theatre(root, town) {
  const effects = [garden(root, town), tide(root, town), sky(root, town), memory(root, town)]
  return {
    step(t, w, V) {
      for (const fn of effects) fn(t, w, V)
    },
  }
}
