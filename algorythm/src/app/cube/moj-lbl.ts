// TO JEST TWÓJ PLIK. Każda funkcja to jeden etap LBL.
// Przycisk „LBL” w aplikacji uruchamia je po kolei i pokazuje wynik na kostce.
//
// Do każdego etapu dostajesz "robota". Robot ma własną, niewidzialną kopię kostki:
//   robot.klocki      - lista klocków, zawsze po ostatnim ruchu
//   robot.ruch("R")   - robi ruch od razu (działa też "R'" i "R2")
//
// Przykład do wypróbowania: wpisz w bialyKrzyz linijkę
//   robot.ruch("F");
// i kliknij w aplikacji LBL, a potem „Następny etap”.
//
// Do patrzenia na kostkę masz znajdz i kierunek z pliku solver.ts:
//   const klocek = znajdz(robot.klocki, [BIALY, CZERWONY]);
//
// Ważne: biała ściana jest na górze (U), a żółta na dole (D).

import type { Robot } from './robot';

/** Etap 1: cztery białe krawędzie na swoich miejscach. */
export function bialyKrzyz(robot: Robot): void {
  // Tu wpisz swój kod.
}

/** Etap 2: cztery białe rogi na swoich miejscach. */
export function bialeRogi(robot: Robot): void {
  // Tu wpisz swój kod.
}

/** Etap 3: cztery krawędzie środkowej warstwy (bez białego i bez żółtego). */
export function srodkoweKrawedzie(robot: Robot): void {
  // Tu wpisz swój kod.
}

/** Etap 4: żółte krawędzie patrzą żółtym w dół. Mogą jeszcze stać w złych miejscach. */
export function zoltyKrzyz(robot: Robot): void {
  // Tu wpisz swój kod.
}

/** Etap 5: żółte krawędzie stoją na swoich miejscach. */
export function zolteKrawedzie(robot: Robot): void {
  // Tu wpisz swój kod.
}

/** Etap 6: żółte rogi stoją na swoich miejscach. Mogą być jeszcze źle obrócone. */
export function zolteRogiMiejsce(robot: Robot): void {
  // Tu wpisz swój kod.
}

/** Etap 7: żółte rogi są dobrze obrócone. Kostka ułożona! */
export function zolteRogiObrot(robot: Robot): void {
  // Tu wpisz swój kod.
}
