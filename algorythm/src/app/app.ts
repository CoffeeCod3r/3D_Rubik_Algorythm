import { Component } from '@angular/core';
import { Cube } from './cube/cube';
import { Lbl } from './notes/lbl';
import { Notes } from './notes/notes';

@Component({
  selector: 'app-root',
  imports: [Cube, Notes, Lbl],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
