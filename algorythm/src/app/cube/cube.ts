import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  BoxGeometry,
  Group,
  MOUSE,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  MOVES,
  Move,
  beginMove,
  createCubies,
  finishMove,
  fovFor,
  invert,
  isSolved,
  swipeToMove,
} from './cube-model';
import { ETAPY, Wynik, ktoryEtap, policz, uruchom } from './robot';

// Kolory naklejek: czerwony, pomarańczowy, biały, żółty, zielony, niebieski.
const COLORS = [0xc41e3a, 0xff5800, 0xffffff, 0xffd500, 0x009b48, 0x0046ad];
const TURN_MS = 180; // ile milisekund trwa jeden ruch
const SWIPE_PX = 12; // o ile pikseli trzeba przeciągnąć, żeby ruszyć warstwę

@Component({
  selector: 'app-cube',
  templateUrl: './cube.html',
  styleUrl: './cube.css',
})
export class Cube {
  protected readonly names = Object.keys(MOVES); // litery na przyciskach: R, L, U...
  protected readonly history = signal<Move[]>([]); // wykonane ruchy, potrzebne do „Cofnij”
  protected readonly solved = signal(true); // czy kostka jest ułożona

  // Panel LBL
  protected readonly etapy = ETAPY;
  protected readonly lblOtwarte = signal(false);
  protected readonly wyniki = signal(ETAPY.map(() => 4)); // ile z 4 klocków etapu jest dobrze
  protected readonly nastepny = computed(() => ktoryEtap(this.wyniki())); // numer etapu do zrobienia
  protected readonly wynik = signal<Wynik | undefined>(undefined); // co zrobił ostatnio algorytm

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly destroyRef = inject(DestroyRef);
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(40, 1, 0.1, 100);
  private readonly queue: Move[] = []; // ruchy, które czekają na swoją kolej
  private cubies: Mesh[] = []; // lista 26 klocków
  // Ruch, który właśnie się animuje. Puste, gdy kostka stoi.
  private active?: { move: Move; pivot: Group; start: number };
  private controls!: OrbitControls;

  constructor() {
    // Uruchamiane tylko w przeglądarce, więc bezpieczne dla SSR.
    afterNextRender(() => this.init());
  }

  /**
   * Wykonuje ruch, np. play('R'), a play('R', true) to R'.
   * Uwaga: ruch tylko trafia do kolejki. Klocki zmienią miejsce dopiero po animacji.
   */
  protected play(name: string, prime = false): void {
    this.push(prime ? invert(MOVES[name]) : MOVES[name]);
  }

  /** Miesza kostkę: 20 losowych ruchów, nigdy dwa razy z rzędu ta sama ściana. */
  protected scramble(): void {
    let previous = '';
    for (let i = 0; i < 20; i++) {
      const options = this.names.filter((n) => n !== previous);
      previous = options[Math.floor(Math.random() * options.length)];
      this.play(previous, Math.random() < 0.5);
    }
  }

  /** Cofa ostatni ruch, czyli robi go w drugą stronę. */
  protected undo(): void {
    const last = this.history().at(-1);
    if (!last) return;
    this.history.update((h) => h.slice(0, -1));
    this.queue.push(invert(last));
  }

  /** Uruchamia Twój algorytm z moj-lbl.ts: jeden etap albo wszystkie po kolei. */
  protected lbl(wszystkie: boolean): void {
    if (this.busy()) return; // kostka jeszcze się rusza
    const wynik = uruchom(this.cubies, wszystkie);
    this.wynik.set(wynik);
    wynik.ruchy.forEach((ruch) => this.push(ruch)); // teraz pokazujemy te ruchy na ekranie
  }

  /** Zapisuje ruch w historii i dodaje go do kolejki. */
  private push(move: Move): void {
    this.history.update((h) => [...h, move]);
    this.queue.push(move);
  }

  /** Przygotowuje scenę 3D: klocki, kamerę, sterowanie i pętlę rysowania. */
  private init(): void {
    const el = this.canvas().nativeElement;
    const renderer = new WebGLRenderer({ canvas: el, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

    const geometry = new BoxGeometry(0.95, 0.95, 0.95);
    const stickers = COLORS.map((color) => new MeshBasicMaterial({ color }));
    const inner = new MeshBasicMaterial({ color: 0x0a0a0a });
    this.cubies = createCubies(geometry, stickers, inner);
    this.scene.add(...this.cubies);

    this.camera.position.set(5, 5, 7);
    // Musi być przed OrbitControls: gest na kostce wyłącza obrót widoku.
    this.bindDrag(el);
    this.controls = new OrbitControls(this.camera, el);
    this.controls.enablePan = false;
    // Prawy przycisk obraca całą kostkę, także gdy kursor jest nad nią.
    this.controls.mouseButtons.RIGHT = MOUSE.ROTATE;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 18;

    const resize = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = el;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      this.camera.aspect = width / height;
      this.camera.fov = fovFor(this.camera.aspect);
      this.camera.updateProjectionMatrix();
      renderer.render(this.scene, this.camera);
    });
    resize.observe(el);

    // Ten kawałek działa w kółko, zwykle około 60 razy na sekundę.
    renderer.setAnimationLoop((time) => {
      this.animate(time);
      this.controls.update();
      renderer.render(this.scene, this.camera);
    });

    this.destroyRef.onDestroy(() => {
      renderer.setAnimationLoop(null);
      resize.disconnect();
      this.controls.dispose();
      geometry.dispose();
      [...stickers, inner].forEach((m) => m.dispose());
      renderer.dispose();
    });
  }

  /** Przesuwa animację o jedną klatkę, a gdy ruch się skończy, bierze następny z kolejki. */
  private animate(time: number): void {
    if (!this.active) {
      const move = this.queue.shift();
      if (!move) return;
      this.active = { move, pivot: beginMove(this.scene, this.cubies, move), start: time };
    }
    const { move, pivot, start } = this.active;
    const t = (time - start) / TURN_MS;
    if (t < 1) {
      pivot.rotation[move.axis] = move.dir * (Math.PI / 2) * (1 - (1 - t) ** 3);
      return;
    }
    finishMove(this.scene, pivot, move);
    this.active = undefined;
    this.solved.set(isSolved(this.cubies));
    this.wyniki.set(policz(this.cubies));
  }

  /** Obsługuje przeciąganie palcem lub myszą po kostce. */
  private bindDrag(el: HTMLCanvasElement): void {
    const ray = new Raycaster();
    let pointer: number | undefined;
    let drag: { x: number; y: number; position: Vector3; normal: Vector3 } | undefined;

    el.addEventListener('pointerdown', (e) => {
      if (pointer !== undefined || !e.isPrimary || e.button !== 0) return;
      const rect = el.getBoundingClientRect();
      ray.setFromCamera(
        new Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          1 - ((e.clientY - rect.top) / rect.height) * 2,
        ),
        this.camera,
      );
      const hit = ray.intersectObjects(this.cubies)[0];
      if (!hit?.face) return; // tło: widok obraca OrbitControls

      pointer = e.pointerId;
      this.controls.enabled = false;
      el.setPointerCapture(e.pointerId);
      if (this.busy()) return;
      drag = {
        x: e.clientX,
        y: e.clientY,
        position: hit.object.position.clone(),
        normal: hit.face.normal.clone().transformDirection(hit.object.matrixWorld).round(),
      };
    });

    el.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== pointer) return;
      const swipe = new Vector2(e.clientX - drag.x, e.clientY - drag.y);
      if (swipe.length() < SWIPE_PX) return;
      const { position, normal } = drag;
      drag = undefined; // jeden gest = jeden ruch
      if (this.busy()) return; // w międzyczasie ruszył obrót z przycisku
      this.push(
        swipeToMove(swipe, position, normal, this.camera, el.clientWidth, el.clientHeight),
      );
    });

    const end = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      pointer = drag = undefined;
      this.controls.enabled = true;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  /** Czy kostka jeszcze się rusza albo ma coś w kolejce? */
  private busy(): boolean {
    return !!this.active || this.queue.length > 0;
  }
}
