// Ten plik uruchamia Twoje etapy z moj-lbl.ts i sprawdza, czy się udały.
// Nie musisz go zmieniać.

import { Mesh, Quaternion, Scene, Vector3 } from 'three';
import { MOVES, Move, NORMALS, beginMove, finishMove, invert } from './cube-model';
import {
  bialeRogi,
  bialyKrzyz,
  srodkoweKrawedzie,
  zolteKrawedzie,
  zolteRogiMiejsce,
  zolteRogiObrot,
  zoltyKrzyz,
} from './moj-lbl';
import { BIALY, ZOLTY, kierunek, koloryKlocka } from './solver';

// Jeśli etap zrobi więcej ruchów, to prawie na pewno pętla, która się nie kończy.
const LIMIT = 200;

/** Robi ruchy na niewidzialnej kopii kostki i zapamiętuje je, żeby potem je pokazać. */
export class Robot {
  readonly klocki: Mesh[];
  readonly nazwy: string[] = []; // np. ["R", "U'"], do wypisania na ekranie
  readonly ruchy: Move[] = []; // to samo, ale dla animacji
  private readonly scena = new Scene();

  constructor(klocki: Mesh[]) {
    this.klocki = klocki.map((klocek) => klocek.clone());
    this.scena.add(...this.klocki);
  }

  /** Robi ruch od razu, np. ruch("R"), ruch("R'") albo ruch("R2"). */
  ruch(nazwa: string): void {
    const move = MOVES[nazwa[0]];
    const koncowka = nazwa.slice(1);
    if (!move || !['', "'", '2'].includes(koncowka)) throw new Error('Nie znam ruchu: ' + nazwa);
    if (this.nazwy.length >= LIMIT) {
      throw new Error(`Ponad ${LIMIT} ruchów. Pewnie pętla nigdy się nie kończy.`);
    }

    this.nazwy.push(nazwa);
    const jeden = koncowka === "'" ? invert(move) : move;
    for (let i = 0; i < (koncowka === '2' ? 2 : 1); i++) {
      finishMove(this.scena, beginMove(this.scena, this.klocki, jeden), jeden);
      this.ruchy.push(jeden);
    }
  }
}

export interface Etap {
  nazwa: string;
  zrob: (robot: Robot) => void; // Twoja funkcja
  dotyczy: (kolory: number[]) => boolean; // których klocków pilnuje ten etap (zawsze 4)
  dobry: (klocek: Mesh) => boolean; // kiedy taki klocek jest gotowy
}

const krawedz = (kolory: number[]) => kolory.length === 2;
const rog = (kolory: number[]) => kolory.length === 3;

// Klocek, który nie jest obrócony względem startu, stoi też na swoim miejscu.
const BEZ_OBROTU = new Quaternion();
const naMiejscuIObrocony = (klocek: Mesh) => klocek.quaternion.angleTo(BEZ_OBROTU) < 0.01;

// Miejsce klocka w ułożonej kostce to suma kierunków jego kolorów.
const naMiejscu = (klocek: Mesh) =>
  koloryKlocka(klocek)
    .reduce((suma, kolor) => suma.add(NORMALS[kolor]), new Vector3())
    .equals(klocek.position);

export const ETAPY: Etap[] = [
  {
    nazwa: 'Biały krzyż',
    zrob: bialyKrzyz,
    dotyczy: (k) => krawedz(k) && k.includes(BIALY),
    dobry: naMiejscuIObrocony,
  },
  {
    nazwa: 'Białe rogi',
    zrob: bialeRogi,
    dotyczy: (k) => rog(k) && k.includes(BIALY),
    dobry: naMiejscuIObrocony,
  },
  {
    nazwa: 'Środkowe krawędzie',
    zrob: srodkoweKrawedzie,
    dotyczy: (k) => krawedz(k) && !k.includes(BIALY) && !k.includes(ZOLTY),
    dobry: naMiejscuIObrocony,
  },
  {
    nazwa: 'Żółty krzyż',
    zrob: zoltyKrzyz,
    dotyczy: (k) => krawedz(k) && k.includes(ZOLTY),
    dobry: (klocek) => kierunek(klocek, ZOLTY).equals(NORMALS[ZOLTY]),
  },
  {
    nazwa: 'Żółte krawędzie',
    zrob: zolteKrawedzie,
    dotyczy: (k) => krawedz(k) && k.includes(ZOLTY),
    dobry: naMiejscuIObrocony,
  },
  {
    nazwa: 'Żółte rogi: miejsce',
    zrob: zolteRogiMiejsce,
    dotyczy: (k) => rog(k) && k.includes(ZOLTY),
    dobry: naMiejscu,
  },
  {
    nazwa: 'Żółte rogi: obrót',
    zrob: zolteRogiObrot,
    dotyczy: (k) => rog(k) && k.includes(ZOLTY),
    dobry: naMiejscuIObrocony,
  },
];

/** Dla każdego etapu liczy, ile z jego 4 klocków jest już dobrze. */
export function policz(klocki: Mesh[]): number[] {
  return ETAPY.map(
    (etap) => klocki.filter((k) => etap.dotyczy(koloryKlocka(k)) && etap.dobry(k)).length,
  );
}

/** Numer pierwszego nieukończonego etapu (od 0). Równy 7, gdy wszystko jest gotowe. */
export function ktoryEtap(wyniki: number[]): number {
  const numer = wyniki.findIndex((ile) => ile < 4);
  return numer === -1 ? wyniki.length : numer;
}

export interface Wynik {
  ruchy: Move[];
  nazwy: string[];
  komunikat: string;
}

/** Uruchamia następny etap albo (wszystkie = true) kolejne etapy, aż któryś się nie uda. */
export function uruchom(klocki: Mesh[], wszystkie: boolean, etapy = ETAPY): Wynik {
  const ruchy: Move[] = [];
  const nazwy: string[] = [];
  const koniec = (komunikat: string): Wynik => ({ ruchy, nazwy, komunikat });

  const srodki = klocki.filter((k) => koloryKlocka(k).length === 1);
  if (!srodki.every(naMiejscu)) {
    return koniec('Środki ścian są przesunięte. Cofnij ruch środkowej warstwy.');
  }

  let numer = ktoryEtap(policz(klocki));
  if (numer === etapy.length) return koniec('Kostka jest już ułożona. Najpierw ją pomieszaj.');

  while (numer < etapy.length) {
    const opis = `Etap ${numer + 1} (${etapy[numer].nazwa})`;
    const robot = new Robot(klocki);
    try {
      etapy[numer].zrob(robot);
    } catch (blad) {
      return koniec(`${opis}: błąd. ${blad instanceof Error ? blad.message : blad}`);
    }
    if (!robot.ruchy.length) {
      return koniec(`${opis}: brak ruchów. Dopisz ten etap w pliku moj-lbl.ts.`);
    }

    ruchy.push(...robot.ruchy);
    nazwy.push(...robot.nazwy);
    klocki = robot.klocki;

    const nastepny = ktoryEtap(policz(klocki));
    if (nastepny <= numer) return koniec(`${opis}: ruchy zrobione, ale etap nie jest gotowy.`);
    if (!wszystkie) return koniec(`${opis}: gotowe!`);
    numer = nastepny;
  }
  return koniec('Wszystkie etapy gotowe!');
}
