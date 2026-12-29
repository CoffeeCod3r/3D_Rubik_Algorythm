import { Type, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Learn } from './learn';
import { Lbl } from './lbl';
import { Notes } from './notes';

const windows: [string, Type<unknown>][] = [
  ['Notes', Notes],
  ['Lbl', Lbl],
  ['Learn', Learn],
];

for (const [name, component] of windows) {
  describe(name, () => {
    it('otwiera i zamyka okno', async () => {
      await TestBed.configureTestingModule({
        imports: [component],
        providers: [provideZonelessChangeDetection()],
      }).compileComponents();
      const fixture = TestBed.createComponent(component);
      await fixture.whenStable();
      const host: HTMLElement = fixture.nativeElement;
      const dialog = host.querySelector('dialog')!;

      expect(dialog.open).toBeFalse();
      host.querySelector<HTMLButtonElement>('.open')!.click();
      expect(dialog.open).toBeTrue();
      dialog.querySelector('h2')!.click();
      expect(dialog.open).toBeTrue();
      dialog.querySelector('button')!.click();
      expect(dialog.open).toBeFalse();

      host.querySelector<HTMLButtonElement>('.open')!.click();
      dialog.click(); // kliknięcie w tło
      expect(dialog.open).toBeFalse();
    });
  });
}
