// Tu powstaje Twój algorytm układania kostki.
// Na razie uczymy program PATRZEĆ na kostkę. Układanie przyjdzie później.

import { Mesh, Vector3 } from 'three';
import { NORMALS } from './cube-model';

// Każdy kolor ma swój numer. Dzięki tym nazwom piszemy BIALY zamiast 2.
// Numer koloru to też numer ściany, na której ten kolor leży w ułożonej kostce.
export const CZERWONY = 0; // prawa ściana (R)
export const POMARANCZOWY = 1; // lewa ściana (L)
export const BIALY = 2; // górna ściana (U)
export const ZOLTY = 3; // dolna ściana (D)
export const ZIELONY = 4; // przednia ściana (F)
export const NIEBIESKI = 5; // tylna ściana (B)

/**
 * Mówi, jakie kolory ma jeden klocek.
 * Przykład: klocek biało-czerwony daje listę [0, 2].
 */
export function koloryKlocka(klocek: Mesh): number[] {
  // "faces" to 6 odpowiedzi tak/nie, po jednej na każdy kolor.
  // Dla biało-czerwonego: [true, false, true, false, false, false]
  const faces: boolean[] = klocek.userData['faces'];

  // Zaczynamy od pustej listy i dopisujemy do niej kolory, które klocek ma.
  const kolory: number[] = [];
  for (let numer = 0; numer < 6; numer++) {
    if (faces[numer]) {
      kolory.push(numer); // push = dopisz na koniec listy
    }
  }
  return kolory;
}

/**
 * Szuka klocka, który ma dokładnie podane kolory.
 * Przykład: znajdz(klocki, [BIALY, CZERWONY])
 *
 * klocki  - lista wszystkich 26 klocków
 * szukane - lista kolorów, których szukamy (kolejność nie ma znaczenia)
 */
export function znajdz(klocki: Mesh[], szukane: number[]): Mesh {
  // Bierzemy do ręki każdy klocek, jeden po drugim.
  for (const klocek of klocki) {
    const kolory = koloryKlocka(klocek);

    // Pytanie 1: czy ma tyle samo kolorów, ile szukamy?
    // Bez tego szukając biało-czerwonej krawędzi (2 kolory),
    // moglibyśmy trafić na biało-czerwono-zielony róg (3 kolory).
    const tyleSamo = kolory.length === szukane.length;

    // Pytanie 2: czy ma każdy z szukanych kolorów?
    // every = "czy dla każdego?", includes = "czy lista to zawiera?"
    const maWszystkie = szukane.every((kolor) => kolory.includes(kolor));

    // && znaczy "i". Obie odpowiedzi muszą być "tak".
    if (tyleSamo && maWszystkie) {
      return klocek; // Mamy go! return od razu kończy szukanie.
    }
  }

  // Tu dochodzimy tylko wtedy, gdy żaden klocek nie pasował,
  // na przykład dla [BIALY, ZOLTY], bo takiego klocka nie ma.
  throw new Error('Nie ma klocka o kolorach: ' + szukane);
}

/**
 * Mówi, w którą stronę patrzy teraz naklejka o danym kolorze.
 * Wynik to wektor (x, y, z), na przykład (0, 1, 0) oznacza "do góry".
 */
export function kierunek(klocek: Mesh, kolor: number): Vector3 {
  return NORMALS[kolor] // tu naklejka patrzyła na ułożonej kostce
    .clone() // robimy kopię, żeby nie zepsuć oryginału
    .applyQuaternion(klocek.quaternion) // obracamy ją tak, jak obrócił się klocek
    .round(); // zaokrąglamy, żeby wyszły równe liczby -1, 0 albo 1
}

// ZADANIE DLA CIEBIE: napisz funkcję czyUlozony(klocek).
// Ma zwrócić true, gdy każda naklejka klocka patrzy na ścianę swojego koloru.
//
// Podpowiedzi:
// 1. Kolory klocka dostaniesz z koloryKlocka(klocek).
// 2. Przejdź po nich pętlą for, tak jak w znajdz.
// 3. kierunek(klocek, kolor) mówi, gdzie naklejka patrzy teraz.
//    NORMALS[kolor] mówi, gdzie powinna patrzeć.
// 4. Dwa wektory porównuje się tak: a.equals(b), a nie a === b.
// 5. Jeśli choć jedna naklejka patrzy źle, zwróć false. Po pętli zwróć true.
