import { Component } from '@angular/core';
import { Cube } from './cube/cube';
import { Learn } from './notes/learn';
import { Lbl } from './notes/lbl';
import { Notes } from './notes/notes';

@Component({
  selector: 'app-root',
  imports: [Cube, Notes, Lbl, Learn],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
