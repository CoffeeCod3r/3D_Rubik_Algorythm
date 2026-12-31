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

// Ten plik zna zasady kostki: z czego się składa i jak się obraca.
// Nie rysuje niczego na ekranie. Tym zajmuje się cube.ts.

// Osie: x = lewo/prawo, y = dół/góra, z = tył/przód.
export type Axis = 'x' | 'y' | 'z';
/** Opis jednego ruchu. */
export interface Move {
  axis: Axis; // wokół której osi obracamy
  layer: number; // która warstwa: -1, 0 (środkowa) albo 1
  dir: 1 | -1; // w którą stronę
}

const AXES: Axis[] = ['x', 'y', 'z'];

/** Tłumaczy literę ruchu na oś, warstwę i kierunek. R = prawa ściana, czyli x = 1. */
export const MOVES: Record<string, Move> = {
  R: { axis: 'x', layer: 1, dir: -1 },
  L: { axis: 'x', layer: -1, dir: 1 },
  U: { axis: 'y', layer: 1, dir: -1 },
  D: { axis: 'y', layer: -1, dir: 1 },
  F: { axis: 'z', layer: 1, dir: -1 },
  B: { axis: 'z', layer: -1, dir: 1 },
};

/**
 * Kierunek, w który patrzy każda ściana. Numer na liście to numer koloru.
 * Tej kolejności wymaga BoxGeometry z Three.js, więc nie wolno jej zmieniać.
 */
export const NORMALS = [
  new Vector3(1, 0, 0), // 0: czerwony, w prawo
  new Vector3(-1, 0, 0), // 1: pomarańczowy, w lewo
  new Vector3(0, 1, 0), // 2: biały, w górę
  new Vector3(0, -1, 0), // 3: żółty, w dół
  new Vector3(0, 0, 1), // 4: zielony, do przodu
  new Vector3(0, 0, -1), // 5: niebieski, do tyłu
];

/** Odwraca ruch: z R robi R', a z R' robi R. */
export function invert(move: Move): Move {
  return { ...move, dir: move.dir === 1 ? -1 : 1 };
}

/** Tworzy listę 26 klocków ułożonej kostki. */
export function createCubies(
  geometry: BoxGeometry,
  stickers: Material[],
  inner: Material,
): Mesh[] {
  const cubies: Mesh[] = [];
  // Trzy pętle, jedna w drugiej, przechodzą przez wszystkie miejsca 3 x 3 x 3.
  for (const x of [-1, 0, 1])
    for (const y of [-1, 0, 1])
      for (const z of [-1, 0, 1]) {
        if (!x && !y && !z) continue; // środek kostki, nie widać go, więc pomijamy
        const home = new Vector3(x, y, z);
        // 6 odpowiedzi tak/nie: czy klocek ma naklejkę w tym kolorze?
        const faces = NORMALS.map((n) => n.dot(home) === 1);
        const mesh = new Mesh(
          geometry,
          faces.map((visible, i) => (visible ? stickers[i] : inner)),
        );
        mesh.position.copy(home);
        mesh.userData['faces'] = faces; // zapamiętujemy kolory, używa ich solver.ts
        cubies.push(mesh);
      }
  return cubies;
}

/** Przenosi obracaną warstwę do tymczasowej grupy. */
export function beginMove(root: Object3D, cubies: Mesh[], move: Move): Group {
  const pivot = new Group();
  root.add(pivot);
  // Wybieramy tylko klocki z obracanej warstwy i wkładamy je do grupy.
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
    cubie.position.round(); // miejsce znów równe -1, 0 albo 1
    cubie.scale.setScalar(1);
    // To samo dla obrotu: wyrównujemy go dokładnie do pełnych 90 stopni.
    const matrix = new Matrix4().makeRotationFromQuaternion(cubie.quaternion);
    matrix.elements.forEach((v, i) => (matrix.elements[i] = Math.round(v)));
    cubie.quaternion.setFromRotationMatrix(matrix);
  }
  root.remove(pivot);
}

/** Ułożona = każda ściana ma jeden kolor (niezależnie od orientacji całości). */
export function isSolved(cubies: Mesh[]): boolean {
  // Zapamiętujemy, jaki kolor widzieliśmy na każdej ścianie.
  const colorOfFace = new Map<string, number>();
  for (const cubie of cubies) {
    for (let i = 0; i < 6; i++) {
      if (!cubie.userData['faces'][i]) continue;
      const n = NORMALS[i].clone().applyQuaternion(cubie.quaternion);
      const face = AXES.map((a) => Math.round(n[a]) + 0).join();
      const color = colorOfFace.get(face);
      if (color === undefined) colorOfFace.set(face, i); // pierwsza naklejka na tej ścianie
      else if (color !== i) return false; // inny kolor niż wcześniej = nieułożona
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
