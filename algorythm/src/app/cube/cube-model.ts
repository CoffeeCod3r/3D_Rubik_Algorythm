import {
  BoxGeometry,
  Group,
  Material,
  MathUtils,
  Matrix4,
  Mesh,
  Object3D,
  PerspectiveCamera,
  Vector2,
  Vector3,
} from 'three';

export type Axis = 'x' | 'y' | 'z';
export interface Move {
  axis: Axis;
  layer: number;
  dir: 1 | -1;
}

const AXES: Axis[] = ['x', 'y', 'z'];

export const MOVES: Record<string, Move> = {
  R: { axis: 'x', layer: 1, dir: -1 },
  L: { axis: 'x', layer: -1, dir: 1 },
  U: { axis: 'y', layer: 1, dir: -1 },
  D: { axis: 'y', layer: -1, dir: 1 },
  F: { axis: 'z', layer: 1, dir: -1 },
  B: { axis: 'z', layer: -1, dir: 1 },
};

/** Kolejność ścian zgodna z grupami BoxGeometry: +x, -x, +y, -y, +z, -z. */
const NORMALS = [
  new Vector3(1, 0, 0),
  new Vector3(-1, 0, 0),
  new Vector3(0, 1, 0),
  new Vector3(0, -1, 0),
  new Vector3(0, 0, 1),
  new Vector3(0, 0, -1),
];

export function invert(move: Move): Move {
  return { ...move, dir: move.dir === 1 ? -1 : 1 };
}

export function createCubies(
  geometry: BoxGeometry,
  stickers: Material[],
  inner: Material,
): Mesh[] {
  const cubies: Mesh[] = [];
  for (const x of [-1, 0, 1])
    for (const y of [-1, 0, 1])
      for (const z of [-1, 0, 1]) {
        if (!x && !y && !z) continue;
        const home = new Vector3(x, y, z);
        const faces = NORMALS.map((n) => n.dot(home) === 1);
        const mesh = new Mesh(
          geometry,
          faces.map((visible, i) => (visible ? stickers[i] : inner)),
        );
        mesh.position.copy(home);
        mesh.userData['faces'] = faces;
        cubies.push(mesh);
      }
  return cubies;
}

/** Przenosi obracaną warstwę do tymczasowej grupy. */
export function beginMove(root: Object3D, cubies: Mesh[], move: Move): Group {
  const pivot = new Group();
  root.add(pivot);
  cubies
    .filter((c) => Math.round(c.position[move.axis]) === move.layer)
    .forEach((c) => pivot.attach(c));
  return pivot;
}

/** Kończy ruch i wyrównuje kostki do siatki, aby błędy się nie kumulowały. */
export function finishMove(root: Object3D, pivot: Group, move: Move): void {
  pivot.rotation[move.axis] = (move.dir * Math.PI) / 2;
  for (const cubie of [...pivot.children]) {
    root.attach(cubie);
    cubie.position.round();
    cubie.scale.setScalar(1);
    const matrix = new Matrix4().makeRotationFromQuaternion(cubie.quaternion);
    matrix.elements.forEach((v, i) => (matrix.elements[i] = Math.round(v)));
    cubie.quaternion.setFromRotationMatrix(matrix);
  }
  root.remove(pivot);
}

/** Ułożona = każda ściana ma jeden kolor (niezależnie od orientacji całości). */
export function isSolved(cubies: Mesh[]): boolean {
  const colorOfFace = new Map<string, number>();
  for (const cubie of cubies) {
    for (let i = 0; i < 6; i++) {
      if (!cubie.userData['faces'][i]) continue;
      const n = NORMALS[i].clone().applyQuaternion(cubie.quaternion);
      const face = AXES.map((a) => Math.round(n[a]) + 0).join();
      const color = colorOfFace.get(face);
      if (color === undefined) colorOfFace.set(face, i);
      else if (color !== i) return false;
    }
  }
  return true;
}

/** Zamienia gest (w pikselach) na ruch; oś obrotu = normalna ściany × kierunek gestu. */
export function swipeToMove(
  swipe: Vector2,
  position: Vector3,
  normal: Vector3,
  camera: PerspectiveCamera,
  width: number,
  height: number,
): Move {
  const toScreen = (v: Vector3) => {
    const p = v.clone().project(camera);
    return new Vector2(p.x * width, -p.y * height);
  };
  const origin = toScreen(position);
  let best = -1;
  let direction = new Vector3();

  for (const axis of AXES) {
    if (normal[axis] !== 0) continue;
    const step = new Vector3();
    step[axis] = 1;
    const score = toScreen(position.clone().add(step)).sub(origin).normalize().dot(swipe);
    if (Math.abs(score) > best) {
      best = Math.abs(score);
      direction = step.multiplyScalar(score < 0 ? -1 : 1);
    }
  }

  const cross = normal.clone().cross(direction);
  const axis = AXES.find((a) => Math.round(cross[a]) !== 0)!;
  return { axis, layer: Math.round(position[axis]), dir: cross[axis] > 0 ? 1 : -1 };
}

/** Pionowy kąt kamery, przy którym kostka mieści się także na wąskim ekranie. */
export function fovFor(aspect: number): number {
  const base = Math.tan(MathUtils.degToRad(20));
  return MathUtils.radToDeg(2 * Math.atan(base / Math.min(aspect, 1)));
}
