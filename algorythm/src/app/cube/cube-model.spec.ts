import { BoxGeometry, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene, Vector2, Vector3 } from 'three';
import { MOVES, Move, beginMove, createCubies, finishMove, invert, isSolved, swipeToMove } from './cube-model';

describe('cube model', () => {
  let scene: Scene;
  let cubies: Mesh[];
  const turn = (m: Move) => finishMove(scene, beginMove(scene, cubies, m), m);

  beforeEach(() => {
    scene = new Scene();
    const material = new MeshBasicMaterial();
    cubies = createCubies(new BoxGeometry(), Array(6).fill(material), material);
    scene.add(...cubies);
  });

  it('ma 26 kostek i startuje ułożona', () => {
    expect(cubies.length).toBe(26);
    expect(isSolved(cubies)).toBeTrue();
  });

  for (const [name, move] of Object.entries(MOVES)) {
    it(`${name}: cztery obroty wracają do początku`, () => {
      for (let i = 1; i <= 4; i++) {
        turn(move);
        expect(isSolved(cubies)).toBe(i === 4);
      }
    });
  }

  it("(R U R' U') ma rząd 6", () => {
    for (let i = 1; i <= 6; i++) {
      [MOVES['R'], MOVES['U'], invert(MOVES['R']), invert(MOVES['U'])].forEach(turn);
      expect(isSolved(cubies)).toBe(i === 6);
    }
  });

  it('R przenosi przód na górę', () => {
    const cubie = cubies.find((c) => c.position.equals(new Vector3(1, 0, 1)))!;
    turn(MOVES['R']);
    expect(cubie.position.equals(new Vector3(1, 1, 0))).toBeTrue();
  });

  it('długa sekwencja i jej odwrotność układa kostkę', () => {
    const all = Object.values(MOVES);
    const sequence = Array.from({ length: 200 }, (_, i) => all[(i * i + 3 * i) % 5]);
    sequence.forEach(turn);
    expect(isSolved(cubies)).toBeFalse();
    sequence.reverse().map(invert).forEach(turn);
    expect(isSolved(cubies)).toBeTrue();
  });

  it('obrót całej kostki nadal liczy się jako ułożona', () => {
    for (const layer of [-1, 0, 1]) turn({ axis: 'y', layer, dir: 1 });
    expect(isSolved(cubies)).toBeTrue();
  });

  it('gest w górę po prawej kolumnie przodu to R, a w prawo po górnym rzędzie to U odwrotne', () => {
    const camera = new PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 10);
    camera.updateMatrixWorld();
    const front = new Vector3(0, 0, 1);
    const position = new Vector3(1, 1, 1);
    const swipe = (x: number, y: number) =>
      swipeToMove(new Vector2(x, y), position, front, camera, 400, 400);
    expect(swipe(0, -20)).toEqual(MOVES['R']);
    expect(swipe(20, 0)).toEqual(invert(MOVES['U']));
  });
});
