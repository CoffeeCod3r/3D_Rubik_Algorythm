import { BoxGeometry, Mesh, MeshBasicMaterial, Scene, Vector3 } from 'three';
import { MOVES, beginMove, createCubies, finishMove } from './cube-model';
import { BIALY, CZERWONY, ZIELONY, ZOLTY, kierunek, koloryKlocka, znajdz } from './solver';

describe('solver', () => {
  let scene: Scene;
  let klocki: Mesh[];
  const ruch = (nazwa: string) =>
    finishMove(scene, beginMove(scene, klocki, MOVES[nazwa]), MOVES[nazwa]);

  beforeEach(() => {
    scene = new Scene();
    const material = new MeshBasicMaterial();
    klocki = createCubies(new BoxGeometry(), Array(6).fill(material), material);
    scene.add(...klocki);
  });

  it('znajdz odróżnia krawędź od rogu i środka', () => {
    expect(znajdz(klocki, [BIALY]).position).toEqual(new Vector3(0, 1, 0));
    expect(znajdz(klocki, [BIALY, CZERWONY]).position).toEqual(new Vector3(1, 1, 0));
    expect(znajdz(klocki, [ZIELONY, BIALY, CZERWONY]).position).toEqual(new Vector3(1, 1, 1));
  });

  it('znajdz trafia w każdy z 26 klocków, także po ruchach', () => {
    ['R', 'U', 'F', 'L', 'D', 'B'].forEach(ruch);
    for (const klocek of klocki) expect(znajdz(klocki, koloryKlocka(klocek))).toBe(klocek);
  });

  it('znajdz zgłasza błąd, gdy takiego klocka nie ma', () => {
    expect(() => znajdz(klocki, [BIALY, ZOLTY])).toThrowError();
  });

  it('po R biały z biało-czerwonego patrzy w tył, a czerwony w prawo', () => {
    const klocek = znajdz(klocki, [BIALY, CZERWONY]);
    ruch('R');
    expect(klocek.position.equals(new Vector3(1, 0, -1))).toBeTrue();
    expect(kierunek(klocek, BIALY).equals(new Vector3(0, 0, -1))).toBeTrue();
    expect(kierunek(klocek, CZERWONY).equals(new Vector3(1, 0, 0))).toBeTrue();
  });
});
