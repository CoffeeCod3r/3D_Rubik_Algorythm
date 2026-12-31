import { BoxGeometry, Mesh, MeshBasicMaterial, Scene } from 'three';
import { createCubies, isSolved } from './cube-model';
import { ETAPY, Etap, Robot, ktoryEtap, policz, uruchom } from './robot';
import { koloryKlocka } from './solver';

describe('robot', () => {
  let klocki: Mesh[];

  const po = (...ruchy: string[]) => {
    const robot = new Robot(klocki);
    ruchy.forEach((r) => robot.ruch(r));
    return robot.klocki;
  };
  // Udaje gotowe etapy: podmienia Twoje funkcje na podane.
  const etapy = (...zrob: Etap['zrob'][]) =>
    ETAPY.map((etap, i) => ({ ...etap, zrob: zrob[i] ?? (() => {}) }));

  beforeEach(() => {
    const material = new MeshBasicMaterial();
    klocki = createCubies(new BoxGeometry(), Array(6).fill(material), material);
    new Scene().add(...klocki);
  });

  it('robi ruchy na kopii, a nie na prawdziwej kostce', () => {
    expect(isSolved(po('R'))).toBeFalse();
    expect(isSolved(klocki)).toBeTrue();
  });

  it("rozumie R' i R2, a nieznany ruch zgłasza jako błąd", () => {
    expect(isSolved(po('R', "R'"))).toBeTrue();
    expect(isSolved(po('R2', 'R', 'R'))).toBeTrue();
    expect(() => po('X')).toThrowError();
    expect(() => po('R3')).toThrowError();
  });

  it('każdy etap pilnuje dokładnie 4 klocków', () => {
    for (const etap of ETAPY) {
      expect(klocki.filter((k) => etap.dotyczy(koloryKlocka(k))).length).toBe(4);
    }
  });

  it('rozpoznaje, który etap jest następny', () => {
    expect(policz(klocki)).toEqual([4, 4, 4, 4, 4, 4, 4]);
    expect(ktoryEtap(policz(klocki))).toBe(7);
    expect(ktoryEtap(policz(po('U')))).toBe(0);
    // D rusza tylko żółtą warstwę: żółty krzyż zostaje, krawędzie są w złych miejscach.
    expect(policz(po('D'))).toEqual([4, 4, 4, 4, 0, 0, 0]);
  });

  it('mówi, że etap jest pusty', () => {
    const wynik = uruchom(po('F'), true, etapy());
    expect(wynik.ruchy.length).toBe(0);
    expect(wynik.komunikat).toContain('Etap 1 (Biały krzyż): brak ruchów');
  });

  it('po udanym etapie przechodzi do następnego nieukończonego', () => {
    const lista = etapy((r) => r.ruch("U'"), undefined!, undefined!, undefined!, (r) => r.ruch("D'"));
    const pomieszana = po('U', 'D');
    expect(uruchom(pomieszana, false, lista).nazwy).toEqual(["U'"]);
    const wynik = uruchom(pomieszana, true, lista);
    expect(wynik.nazwy).toEqual(["U'", "D'"]);
    expect(wynik.komunikat).toBe('Wszystkie etapy gotowe!');
  });

  it('zatrzymuje się na etapie, który się nie udał', () => {
    const wynik = uruchom(po('F'), true, etapy((r) => r.ruch('R')));
    expect(wynik.nazwy).toEqual(['R']);
    expect(wynik.komunikat).toContain('nie jest gotowy');
  });

  it('przerywa pętlę bez końca i nie pokazuje jej ruchów', () => {
    const wynik = uruchom(po('F'), true, etapy((r) => { while (true) r.ruch('R'); }));
    expect(wynik.ruchy.length).toBe(0);
    expect(wynik.komunikat).toContain('pętla');
  });
});
