import { PI } from '../atelier.js'
import { heading, strideLength } from '../midnight/rig.js'
import { floor } from './watch.js'

export const figureScale = 1.52,
  pace = 0.568,
  radius = 1.974
export const surfaceHeight = floor + 0.014
export function speed(w) {
  return (
    1 +
    0.141 * w[1] +
    0.066 * w[2] -
    0.053 * w[3] +
    0.392 * w[4] -
    0.365 * w[5] +
    0.242 * w[6] -
    0.315 * w[7] -
    0.352 * w[8] -
    0.16 * w[9] +
    0.068 * w[10] +
    0.12 * w[11]
  )
}
export function onDial(actor, t, travel, walk) {
  const phi = travel * pace - 0.33
  const yaw = PI / 2 + phi
  const point = actor.p.position.set(radius * Math.sin(phi), surfaceHeight, radius * Math.cos(phi))
  actor.p.rotation.y = yaw - heading
  const cycles = ((travel + 1000) * pace * radius) / (strideLength * figureScale)
  actor.pose(t, walk, false, cycles, 0, radius / figureScale)
  return { point, phi, yaw, cycles }
}
