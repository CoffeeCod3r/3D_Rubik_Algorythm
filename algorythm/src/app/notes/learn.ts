import { Component } from '@angular/core';

@Component({
  selector: 'app-learn',
  templateUrl: './learn.html',
  styleUrl: './notes.css',
})
export class Learn {
  protected readonly videos = [
    {
      id: '_gAP0kV5ABk',
      title: 'Javascript dla początkujących w 30 minut',
      author: 'Coding Chef',
      note: 'po polsku, zacznij od tego',
    },
    {
      id: 'ybRZcGigGuQ',
      title: 'Kurs JavaScript - Tablice',
      author: 'Kanał o Wszystkim',
      note: 'po polsku, czyli lista ruchów',
    },
    {
      id: 'I9NrPpb4u2k',
      title: 'Instrukcje warunkowe w JavaScript',
      author: 'Oliwier Markiewicz',
      note: 'po polsku, czyli „jeśli… to…”',
    },
    {
      id: 'KDQO0pofBiE',
      title: 'Jak ułożyć kostkę Rubika 3x3',
      author: 'TM Toys',
      note: 'po polsku, do przypomnienia etapów',
    },
    {
      id: '9PGfL4t-uqE',
      title: "Coding Challenge #142: Rubik's Cube",
      author: 'The Coding Train',
      note: 'po angielsku i w innym języku programowania; obejrzyj dla pomysłu, na koniec',
    },
  ];

  protected readonly listCode = `const ruchy = ['R', 'U', 'L'];`;

  protected readonly ifCode = `if (klocekJestNaMiejscu) {
  // nic nie rób
} else {
  // wykonaj ruchy
}`;

  protected readonly loopCode = `for (const ruch of ruchy) {
  this.play(ruch);
}`;

  protected readonly exercise1 = `protected mojAlgorytm(): void {
  const ruchy = ['R', 'U', 'L'];
  for (const ruch of ruchy) {
    this.play(ruch);
  }
}`;

  protected readonly exercise1Button = `<button type="button" (click)="mojAlgorytm()">Mój algorytm</button>`;

  protected readonly exercise2 = `this.play('R');
this.play('U');
this.play('R', true); // true = w drugą stronę, czyli R'
this.play('U', true); // U'`;

  protected readonly exercise3 = `for (let i = 0; i < 6; i++) {
  // tu wklej 4 ruchy z ćwiczenia 2
}`;
}
