/**
 * Minimal 3D math for the hero lattice. Deliberately tiny: the lattice only
 * needs rotation about two axes and a pinhole perspective projection, so a
 * full matrix library (or three.js) would be dead weight.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const vec3 = (x = 0, y = 0, z = 0): Vec3 => ({ x, y, z });

export function distance3(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function length3(v: Vec3): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}

/**
 * Rotates `p` by `yaw` around the Y axis, then by `pitch` around the X axis,
 * writing into `out` (no allocation — this runs for every node every frame).
 *
 *   yaw:   x' = x cos(y) + z sin(y)      z' = -x sin(y) + z cos(y)
 *   pitch: y'' = y cos(p) - z' sin(p)    z'' = y sin(p) + z' cos(p)
 */
export function rotateYawPitch(p: Vec3, yaw: number, pitch: number, out: Vec3): Vec3 {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const x = p.x * cy + p.z * sy;
  const z1 = -p.x * sy + p.z * cy;
  const y = p.y * cp - z1 * sp;
  const z = p.y * sp + z1 * cp;
  out.x = x;
  out.y = y;
  out.z = z;
  return out;
}

/**
 * Pinhole projection with the camera on the +Z axis at `cameraDistance`,
 * looking at the origin. A point at depth d = cameraDistance - z is scaled by
 * cameraDistance / d, so points at z = 0 keep their size, nearer points grow
 * and farther points shrink. Returns the scale factor (≤ 0 means behind the camera).
 */
export function project(
  p: Vec3,
  cameraDistance: number,
  centreX: number,
  centreY: number,
  pixelsPerUnit: number,
  out: { x: number; y: number },
): number {
  const depth = cameraDistance - p.z;
  if (depth <= 0.01) return 0;
  const scale = cameraDistance / depth;
  out.x = centreX + p.x * scale * pixelsPerUnit;
  out.y = centreY - p.y * scale * pixelsPerUnit;
  return scale;
}

export const clamp = (v: number, min = 0, max = 1): number => (v < min ? min : v > max ? max : v);

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp(t), 3);

export const easeInOutSine = (t: number): number => -(Math.cos(Math.PI * clamp(t)) - 1) / 2;

/**
 * Frame-rate independent exponential smoothing: moves `current` towards
 * `target` so that the remaining distance halves every `halfLife` seconds.
 */
export function damp(current: number, target: number, halfLife: number, dt: number): number {
  return lerp(current, target, 1 - Math.pow(2, -dt / halfLife));
}
