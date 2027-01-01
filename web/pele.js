// Loads pele.wasm and passes the page's events to it. Parsing, drawing and all zoom arithmetic are
// in Blood; only what needs the page itself (fonts, elements, events) is here. README: "In a page".

const FAMILY = 'Helvetica, Arial, sans-serif';
const COLORS = { page: 0, light: 1, dark: 2 };
const KINDS = ['', 'empty', 'unsupported', 'syntax', 'limit'];
const LABELS = { view: 'Diagram', zoomIn: 'Zoom in', zoomOut: 'Zoom out', reset: 'Reset zoom' };

export class PeleError extends Error {
  constructor(message, status, line) {
    super(message);
    this.name = 'PeleError';
    this.kind = KINDS[status];
    this.line = line || undefined;
  }
}

// ---- The module ----

let compiling;
let compiled;
let live;

/** Fetches the module. Optional: `mount` does it too. `source` is a URL, a Response or the bytes. */
export function load(source = new URL('./pele.wasm', import.meta.url)) {
  compiling ??= (async () => {
    const from = source instanceof URL || typeof source === 'string' ? await fetch(source) : source;
    if (from instanceof Response && !from.ok) throw new Error(`pele.wasm: HTTP ${from.status}`);
    // Compiling while it downloads needs the right type from the server, and many do not send it.
    const stream = from instanceof Response && from.headers.get('content-type') === 'application/wasm';
    compiled = await (stream ? WebAssembly.compileStreaming(from) : WebAssembly.compile(from instanceof Response ? await from.arrayBuffer() : from));
  })().catch((error) => {
    compiling = undefined;
    throw error;
  });
  return compiling;
}

/** Lends `use` the exports and a copy of each array. An instance that fails is thrown away. */
function call(arrays, use) {
  if (!compiled) throw new Error('Pele is not loaded yet: await load() first.');
  if (!live) {
    live = new WebAssembly.Instance(compiled).exports;
    live.__wasm_call_ctors?.();
  }
  const e = live;
  try {
    const at = arrays.map((a) => {
      const p = e.blood_alloc(a.byteLength || 1, 16) >>> 0;
      if (!p) throw new Error('Pele ran out of memory.');
      new a.constructor(e.memory.buffer, p, a.length).set(a);
      return p;
    });
    const result = use(e, at);
    at.forEach((p, i) => e.blood_free(p, arrays[i].byteLength || 1));
    return result;
  } catch (error) {
    live = undefined;
    throw error;
  }
}

// ---- Fonts ----

// Nothing rarer: a character the font lacks sends the browser through every font on the machine.
const PLAIN = Array.from({ length: 95 }, (_, i) => 32 + i);
const STYLES = ['', 'bold ', '', 'bold '];
const fonts = new Map();
let pen;

/** The widths of the characters in `text`, as the page draws them: regular, bold, mono, bold mono. */
function measure(text, family, mono) {
  const key = `${family}\n${mono}`;
  let font = fonts.get(key);
  if (!font) {
    font = { known: new Map() };
    font.plain = table(PLAIN, font.known, family, mono);
    fonts.set(key, font);
  }
  const rare = new Set();
  for (const c of text) if (c > '~') rare.add(c.codePointAt(0));
  return rare.size ? table([...PLAIN, ...[...rare].sort((a, b) => a - b)], font.known, family, mono) : font.plain;
}

function table(chars, known, family, mono) {
  pen ??= document.createElement('canvas').getContext('2d');
  const missing = chars.filter((c) => !known.has(c));
  for (const c of missing) known.set(c, new Float64Array(4));
  const width = (c) => pen.measureText(String.fromCodePoint(c)).width / 100;
  for (let k = 0; missing.length && k < 4; k++) {
    pen.font = `${STYLES[k]}100px ${FAMILY}`; // Stays if the page's own value is not valid.
    pen.font = `${STYLES[k]}100px ${k < 2 ? family : mono}`;
    const even = k > 1 && width(105) === width(77) ? width(77) : 0;
    for (const c of missing) known.get(c)[k] = even && c < 127 ? even : width(c);
  }
  const widths = new Float64Array(chars.length * 4);
  chars.forEach((c, i) => widths.set(known.get(c), i * 4));
  return [Uint32Array.from(chars), widths];
}

// ---- Drawing ----

/**
 * Mermaid text to SVG text. Throws a PeleError.
 * Options: width, fontSize, padding, colors ('page', 'light' or 'dark'), today (a Date), family, mono.
 */
export function render(text, options = {}) {
  const { width = 0, fontSize = 16, padding = 8, colors = 'page', today = new Date(), family = FAMILY, mono = 'monospace' } = options;
  if (!(colors in COLORS)) throw new TypeError(`colors must be one of ${Object.keys(COLORS).join(', ')}`);
  const source = String(text);
  const days = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 864e5;
  const [chars, widths] = measure(source, family, mono);
  const input = [new TextEncoder().encode(source), Float64Array.of(width, fontSize, padding, COLORS[colors], days), chars, widths];
  const [status, line, out] = call(input, (e, at) => {
    const made = e.pele_render(...at.flatMap((p, i) => [p, input[i].length]));
    const state = [e.pele_status(made), e.pele_line(made)];
    const size = e.pele_size(made) >>> 0;
    const p = e.blood_alloc(size || 1, 16) >>> 0;
    if (!p) throw new Error('Pele ran out of memory.');
    e.pele_take(made, p, size);
    const answer = new TextDecoder().decode(new Uint8Array(e.memory.buffer, p, size));
    e.blood_free(p, size || 1);
    return [...state, answer];
  });
  if (status) throw new PeleError(out, status, line);
  return out;
}

// ---- The viewer ----

// The order of the fields of `View` in packages/view/view.blood.
const [NAT_W, NAT_H, , BOX_H, FIT, SCALE, X, Y, RESTING, MOST, ALWAYS, LOOSE, ALIGN, SHOWN_W, SHOWN_H] = Array(15).keys();
const STEP = 1.5;
const PAN = 48;
const SLOP = 4;
const ICONS = { zoomOut: 'M5 12h14', reset: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', zoomIn: 'M5 12h14M12 5v14' };

const CSS = `
.pele-view{position:relative;overflow:hidden;height:100%;border-radius:2px}
.pele-view:focus-visible{outline:2px solid var(--pele-accent,#5b7bd5);outline-offset:-2px}
.pele-view>.pele-strut{display:block;max-width:100%;height:0;visibility:hidden}
.pele-view>svg.pele{position:absolute;inset:0;width:100%!important;height:100%!important;max-width:none!important}
.pele-view.pele-stale>svg.pele{opacity:.3}
.pele-view.pele-movable{cursor:var(--pele-zoom-cursor,grab)}
.pele-view.pele-moving{cursor:grabbing;user-select:none;-webkit-user-select:none}
.pele-error{position:relative;margin:0;padding:8px;max-height:100%;box-sizing:border-box;overflow:auto;white-space:pre-wrap;font:13px/1.4 var(--pele-font-mono,monospace);color:var(--pele-critical,#c62828)}
.pele-bar{position:absolute;top:var(--pele-zoom-top,4px);right:var(--pele-zoom-right,4px);bottom:var(--pele-zoom-bottom,auto);left:var(--pele-zoom-left,auto);display:flex;width:max-content;border:1px solid var(--pele-border,#8a8a8a);border-radius:6px;background:var(--pele-bg,#fff);color:var(--pele-fg,#1f1f1f);opacity:0;pointer-events:none}
.pele-view:hover>.pele-bar,.pele-view:focus-within>.pele-bar{opacity:1;pointer-events:auto}
.pele-bar[hidden]{display:none}
.pele-bar button{all:unset;display:grid;place-items:center;width:26px;height:26px;cursor:pointer;border-radius:5px}
.pele-bar button:hover{background:var(--pele-surface,#f3f3f3)}
.pele-bar button:focus-visible{outline:2px solid var(--pele-accent,#5b7bd5)}
.pele-bar button[aria-disabled=true]{opacity:.35;cursor:default}
@media (hover:none){.pele-bar button{width:36px;height:36px}}
@media print{.pele-bar{display:none}}`;
const sheets = new WeakMap();

function style(element) {
  const root = element.getRootNode();
  const home = root.adoptedStyleSheets ? root : element.ownerDocument;
  const view = element.ownerDocument.defaultView;
  if (!sheets.has(view)) {
    sheets.set(view, new view.CSSStyleSheet());
    sheets.get(view).replaceSync(CSS);
  }
  // First, so that the page's own rules win.
  if (!home.adoptedStyleSheets.includes(sheets.get(view))) home.adoptedStyleSheets = [sheets.get(view), ...home.adoptedStyleSheets];
}

const mounted = new WeakMap();

/** Draws `text` inside `element` and keeps it fitted. README: "In a page" lists the options. */
export async function mount(element, text, options = {}) {
  await load();
  mounted.get(element)?.destroy();
  const viewer = new Viewer(element, text, options);
  mounted.set(element, viewer);
  return viewer;
}

class Viewer {
  #element; #root; #strut; #svg; #markup; #error; #bar; #buttons = {}; #observer; #frame = 0;
  #text; #options; #zoom; #state = new Float64Array(15);
  #width = 0; #before = 0; #window = 0;
  #end = new AbortController();

  constructor(element, text, options) {
    this.#element = element;
    const doc = element.ownerDocument;
    this.#root = doc.createElement('div');
    this.#root.className = 'pele-view';
    this.#strut = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.#strut.setAttribute('class', 'pele-strut');
    this.#strut.setAttribute('aria-hidden', 'true');
    this.#strut.setAttribute('height', '0');
    this.#root.append(this.#strut);
    this.#text = String(text);
    this.#configure(options);
    this.#state[RESTING] = 1;
    style(element);
    element.replaceChildren(this.#root);
    this.#listen();
    this.#draw();
    if (options.view) this.setView(options.view);
  }

  get text() { return this.#text; }
  get svg() { return this.#markup; }
  get error() { return this.#error; }

  /** Where the reader is. Plain data: save it, and pass it to `setView` or `options.view` later. */
  get view() {
    const s = this.#state;
    return { scale: s[SCALE], x: s[X], y: s[Y], resting: s[RESTING] === 1 };
  }

  /** Go back to a saved view, or to the start without one. */
  setView(view) {
    if (!view || view.resting) this.reset();
    else this.#change('set', view.scale, view.x, view.y);
  }

  update(text, options) {
    this.#text = String(text);
    if (options) this.#configure({ ...this.#options, ...options });
    this.#draw();
  }

  /** Redraw after a change the page cannot report, such as a new `--pele-font`. */
  refresh() {
    fonts.clear();
    this.#draw();
  }

  zoomTo(scale) { this.#change('zoom', scale, NaN, NaN); }
  zoomBy(factor) { this.zoomTo(this.#state[SCALE] * factor); }
  reset() { this.#change('rest'); }

  destroy() {
    this.#end.abort();
    this.#observer.disconnect();
    cancelAnimationFrame(this.#frame);
    this.#root.remove();
    if (mounted.get(this.#element) === this) mounted.delete(this.#element);
  }

  #configure(options) {
    this.#options = options;
    const zoom = options.zoom ?? true;
    this.#zoom = zoom === false ? { off: true, max: 1, controls: false } : { max: 3, controls: true, wheel: 'modifier', ...(zoom === true ? {} : zoom) };
    const s = this.#state;
    s[MOST] = this.#zoom.max;
    s[ALWAYS] = this.#zoom.always ? 1 : 0;
    s[LOOSE] = this.#zoom.drag ? 1 : 0;
    s[ALIGN] = { left: 0, center: 0.5, right: 1 }[options.align] ?? 0;
  }

  // -- Sizes --

  /** The width the page offers. The strut asks for more than any page has, so a box that shrinks to its contents shows its limit. */
  #room() {
    const was = this.#strut.getAttribute('width');
    this.#strut.setAttribute('width', '100000');
    const room = this.#inner('width');
    this.#strut.setAttribute('width', was ?? '0');
    return room;
  }

  // Not getBoundingClientRect, which includes any CSS transform around the diagram.
  #inner(side) { return parseFloat(getComputedStyle(this.#root)[side]) || 0; }

  #draw() {
    const room = this.#room();
    if (room <= 0) return; // Hidden. The observer calls again once it shows.
    if (room !== this.#width) this.#before = this.#width;
    this.#width = room;
    this.#window = innerWidth;
    const css = getComputedStyle(this.#root);
    const family = css.getPropertyValue('--pele-font').trim() || FAMILY;
    const mono = css.getPropertyValue('--pele-font-mono').trim() || 'monospace';
    let markup;
    try {
      markup = render(this.#text, { width: room, family, mono, ...this.#options });
    } catch (error) {
      this.#fail(error);
      this.#fit();
      return;
    }
    this.#fail();
    if (markup !== this.#markup) {
      const svg = new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
      this.#state[NAT_W] = parseFloat(svg.getAttribute('width'));
      this.#state[NAT_H] = parseFloat(svg.getAttribute('height'));
      const fresh = document.importNode(svg, true);
      if (this.#svg) this.#svg.replaceWith(fresh);
      else this.#strut.after(fresh);
      this.#svg = fresh;
      this.#markup = markup;
    }
    this.#fit();
    this.#options.onRender?.(markup);
  }

  #fail(error) {
    this.#error = error;
    this.#root.querySelector(':scope>.pele-error')?.remove();
    this.#root.classList.toggle('pele-stale', error !== undefined);
    if (error === undefined) return;
    const note = this.#root.ownerDocument.createElement('pre');
    note.className = 'pele-error';
    note.setAttribute('role', 'alert');
    note.textContent = error.message;
    this.#root.append(note);
    this.#options.onError?.(error);
  }

  /** Give the box its height, which depends only on its width: zooming never moves the page. */
  #fit() {
    if (!this.#svg) return;
    const s = this.#state;
    this.#strut.setAttribute('width', s[NAT_W]);
    const width = this.#inner('width');
    if (width <= 0) return;
    const fit = Math.min(1, width / s[NAT_W]);
    const bar = this.#zoom.controls && (fit < 0.999 || this.#zoom.always) ? 36 : 0;
    this.#root.style.minHeight = `${Math.max(s[NAT_H] * fit, bar)}px`;
    this.#change('fit', s[NAT_W], s[NAT_H], width, this.#inner('height'));
  }

  #resized() {
    const room = this.#room();
    if (room <= 0) return;
    // A redraw can add or remove the page's scrollbar, which changes the width, which asks for the
    // other drawing again. Going straight back to the last width is that loop: only rescale.
    const loop = Math.abs(room - this.#before) < 0.5 && Math.abs(room - this.#width) < 24 && innerWidth === this.#window;
    if (Math.abs(room - this.#width) < 0.5 || loop) this.#fit();
    else this.#draw();
  }

  // -- The view --

  #ask(name, ...args) {
    return call([this.#state], (e, [p]) => {
      const answer = e[`pele_view_${name}`](p, ...args);
      this.#state.set(new Float64Array(e.memory.buffer, p, 15));
      return answer;
    });
  }

  /** Returns whether the view changed. */
  #change(name, ...args) {
    if (!this.#svg) return false;
    const s = this.#state;
    const was = [SCALE, X, Y, RESTING].map((i) => s[i]);
    this.#ask(name, ...args);
    const moved = [SCALE, X, Y, RESTING].some((i, k) => s[i] !== was[k]);
    this.#svg.setAttribute('viewBox', `${s[X]} ${s[Y]} ${s[SHOWN_W]} ${s[SHOWN_H]}`);
    this.#offer(this.#ask('can'));
    if (moved) this.#options.onView?.(this.view);
    return moved;
  }

  #offer(can) {
    const on = !this.#zoom.off && (can & 1) !== 0;
    const root = this.#root;
    root.classList.toggle('pele-movable', (can & 4) !== 0 || this.#state[LOOSE] === 1);
    if (on || this.#state[LOOSE]) {
      root.tabIndex = 0;
      root.setAttribute('role', 'group');
      root.setAttribute('aria-label', this.#zoom.labels?.view ?? LABELS.view);
    }
    if (on && this.#zoom.controls && !this.#bar) this.#build();
    if (!this.#bar) return;
    // Buttons are dimmed, never removed: removing the one in use would drop the keyboard focus.
    const usable = { zoomIn: can & 2, zoomOut: can & 4, reset: can & 4 || !this.#state[RESTING] };
    for (const name in usable) this.#buttons[name].setAttribute('aria-disabled', String(!usable[name]));
    const hide = !this.#zoom.controls || !(on || this.#state[LOOSE]);
    if (hide && this.#bar.contains(root.getRootNode().activeElement)) root.focus({ preventScroll: true });
    this.#bar.hidden = hide;
  }

  #build() {
    const doc = this.#root.ownerDocument;
    this.#bar = doc.createElement('div');
    this.#bar.className = 'pele-bar';
    const act = { zoomOut: () => this.zoomBy(1 / STEP), reset: () => this.reset(), zoomIn: () => this.zoomBy(STEP) };
    for (const name in act) {
      const button = doc.createElement('button');
      button.type = 'button';
      button.title = this.#zoom.labels?.[name] ?? LABELS[name];
      button.setAttribute('aria-label', button.title);
      button.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
      button.addEventListener('click', () => button.getAttribute('aria-disabled') === 'true' || act[name]());
      this.#buttons[name] = button;
      this.#bar.append(button);
    }
    this.#root.append(this.#bar);
  }

  // -- Events --

  /** Page coordinates to a point in the box. */
  #at(x, y) {
    const r = this.#root.getBoundingClientRect();
    const k = r.width ? this.#inner('width') / r.width : 1;
    return [(x - r.left) * k, (y - r.top) * k, k];
  }

  #zoomAt(scale, x, y) { return this.#change('zoom', scale, ...this.#at(x, y).slice(0, 2)); }

  #listen() {
    const root = this.#root;
    const signal = this.#end.signal;
    const on = (type, listener, how) => root.addEventListener(type, (event) => {
      // The buttons look after their own presses. The wheel and the keys work over them too.
      const button = type !== 'wheel' && type !== 'keydown' && this.#bar?.contains(event.target);
      if (!this.#zoom.off && this.#svg && !button) listener(event);
    }, { signal, passive: false, ...how });
    const zoomable = () => (this.#ask('can') & 1) !== 0;

    const later = () => {
      cancelAnimationFrame(this.#frame);
      this.#frame = requestAnimationFrame(() => this.#resized());
    };
    this.#observer = new ResizeObserver(later);
    this.#observer.observe(root);
    addEventListener('resize', later, { signal });
    // A font that arrives late changes every width.
    document.fonts.addEventListener('loadingdone', () => this.refresh(), { signal });

    on('wheel', (event) => {
      const mode = this.#zoom.wheel;
      if (mode === 'never' || (mode !== 'always' && !event.ctrlKey && !event.metaKey) || !zoomable()) return;
      const by = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
      const moved = this.#zoomAt(this.#state[SCALE] * Math.exp(Math.min(Math.max(-by, -24), 24) / 100), event.clientX, event.clientY);
      // At either end a plain wheel goes on scrolling the page. With Ctrl it would zoom the page instead.
      if (moved || event.ctrlKey || event.metaKey) event.preventDefault();
    });

    on('dblclick', (event) => {
      if (event.target.closest('a') || !zoomable()) return;
      event.preventDefault();
      if (this.#ask('can') & 4) this.reset();
      else this.#zoomAt(Math.max(1, this.#state[FIT] * 2), event.clientX, event.clientY);
    });
    // Otherwise the double click also selects a word.
    on('mousedown', (event) => { if (event.detail > 1 && zoomable()) event.preventDefault(); });

    on('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const pan = { ArrowLeft: [PAN, 0], ArrowRight: [-PAN, 0], ArrowUp: [0, PAN], ArrowDown: [0, -PAN] }[event.key];
      let used = false;
      if (pan) used = this.#change('drag', ...pan);
      else if (event.key === '+' || event.key === '=') used = this.#change('zoom', this.#state[SCALE] * STEP, NaN, NaN);
      else if (event.key === '-') used = this.#change('zoom', this.#state[SCALE] / STEP, NaN, NaN);
      else if (event.key === '0' || event.key === 'Escape') used = this.#change('rest');
      if (used) event.preventDefault();
    });

    this.#mouse(on);
    this.#touch(on, zoomable);
  }

  #mouse(on) {
    let from;
    let moving = false;
    let dragged = false;
    on('pointerdown', (event) => {
      dragged = false;
      if (event.pointerType !== 'touch' && event.button === 0) from = [event.clientX, event.clientY];
    });
    on('pointermove', (event) => {
      if (!from || event.pointerType === 'touch') return;
      if (!(event.buttons & 1)) { stop(); return; }
      const dx = event.clientX - from[0];
      const dy = event.clientY - from[1];
      if (!moving) {
        // Until it is clearly a drag it may be a click on a link, which a captured pointer would swallow.
        if (Math.hypot(dx, dy) < SLOP || !this.#root.classList.contains('pele-movable')) return;
        moving = dragged = true;
        this.#root.setPointerCapture(event.pointerId);
        this.#root.classList.add('pele-moving');
        getSelection()?.removeAllRanges();
      }
      from = [event.clientX, event.clientY];
      const k = this.#at(0, 0)[2];
      this.#change('drag', dx * k, dy * k);
    });
    const stop = () => {
      from = undefined;
      moving = false;
      this.#root.classList.remove('pele-moving');
    };
    on('pointerup', stop);
    on('pointercancel', stop);
    on('click', (event) => {
      if (dragged) { event.preventDefault(); event.stopPropagation(); }
      dragged = false;
    }, { capture: true });
    // The browser's own dragging of links and selected text.
    on('dragstart', (event) => { if (this.#root.classList.contains('pele-movable')) event.preventDefault(); });
    on('selectstart', (event) => { if (this.#root.classList.contains('pele-movable')) event.preventDefault(); });
  }

  /** One finger moves the drawing while there is more of it that way, and the page otherwise. Two zoom. */
  #touch(on, zoomable) {
    let last;
    let ours;
    const read = (event) => {
      const [a, b] = event.touches;
      if (!b) return { n: 1, x: a.clientX, y: a.clientY };
      return { n: 2, x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, apart: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) };
    };
    on('touchstart', (event) => {
      last = read(event);
      if (last.n === 1) ours = undefined;
      else {
        ours = zoomable();
        if (ours && event.cancelable) event.preventDefault();
      }
    });
    on('touchmove', (event) => {
      if (!last) return;
      const now = read(event);
      if (now.n !== last.n) { last = now; return; }
      const k = this.#at(0, 0)[2];
      const dx = (now.x - last.x) * k;
      const dy = (now.y - last.y) * k;
      // The browser settles on the first move whether the page scrolls, so this must too.
      if (ours === undefined && (dx || dy)) ours = this.#ask('takes_swipe', dx, dy) !== 0;
      if (!ours) return;
      if (event.cancelable) event.preventDefault();
      if (now.n === 2 && last.apart > 0) this.#zoomAt((this.#state[SCALE] * now.apart) / last.apart, last.x, last.y);
      this.#change('drag', dx, dy);
      last = now;
    });
    const end = (event) => { last = event.touches.length ? read(event) : undefined; };
    on('touchend', end);
    on('touchcancel', end);

    // Safari reports a trackpad pinch this way. On a phone the fingers above already did it.
    let start;
    on('gesturestart', (event) => {
      start = last || !zoomable() ? undefined : this.#state[SCALE];
      if (start) event.preventDefault();
    });
    on('gesturechange', (event) => {
      if (!start) return;
      event.preventDefault();
      this.#zoomAt(start * event.scale, event.clientX, event.clientY);
    });
    on('gestureend', () => { start = undefined; });
  }
}
