// The driver: scroll position becomes a place on the mountain, and everything follows it.
import { gsap } from 'gsap';
import { onPage, prefersReducedMotion, scrollToTarget, startScroll, stopScroll } from '../engine';
import { resetScroll } from '../engine/scroll';
import { addCritical } from '../engine/loader';
import type { World } from './world';

let world: World | null = null;
let loading: Promise<World> | null = null;

const hasWebGL = () => {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
};

export function journey() {
  onPage(() => {
    const root = document.getElementById('journey');
    const host = document.getElementById('scene');
    host?.classList.toggle('is-on', !!root);
    if (!root || !host) return;

    const dialog = document.getElementById('contact-dialog') as HTMLDialogElement;
    const legs = [...root.querySelectorAll<HTMLElement>('[data-leg]')];
    const links = [...document.querySelectorAll<HTMLAnchorElement>('.trailmap a')];
    const spots = [...root.querySelectorAll<HTMLButtonElement>('[data-spot]')];
    const off: (() => void)[] = [];
    const on = <T extends EventTarget>(el: T, type: string, fn: (e: any) => void, opts?: AddEventListenerOptions) => {
      el.addEventListener(type, fn, opts);
      off.push(() => el.removeEventListener(type, fn, opts));
    };

    const live = !prefersReducedMotion() && hasWebGL();
    document.documentElement.classList.toggle('no-gl', !live);

    // Scroll ranges: the view holds still while a leg's panel is pinned, and travels between.
    let holds: [number, number][] = [];
    const measure = () => {
      holds = legs.map((leg) => {
        const top = leg.getBoundingClientRect().top + scrollY;
        return [top, top + Math.max(0, leg.offsetHeight - innerHeight)];
      });
      world?.resize();
    };
    const place = (y: number) => {
      for (let i = 0; i < holds.length; i++) {
        if (y <= holds[i][1]) {
          if (y >= holds[i][0] || i === 0) return i;
          const f = (y - holds[i - 1][1]) / Math.max(1, holds[i][0] - holds[i - 1][1]);
          return i - 1 + f * f * (3 - 2 * f);
        }
      }
      return holds.length - 1;
    };

    let u = 0;
    let ride: { r: number } | null = null; // the balloon flight, 0 to 1
    let flight: gsap.core.Tween | null = null;
    let current = -1;
    const dark = () => (document.documentElement.classList.contains('night') ? 1 : 0);
    let night = dark();

    const openContact = () => {
      if (dialog.open) return;
      world?.honk();
      setTimeout(() => { if (!dialog.open) { dialog.showModal(); stopScroll(); } }, live ? 450 : 0);
    };
    on(dialog, 'close', () => startScroll());
    on(dialog, 'click', (e) => { if (e.target === dialog) dialog.close(); });

    const arrive = () => {
      resetScroll();
      if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
      u = 0;
      ride = null;
      flight = null;
      document.documentElement.classList.remove('riding');
      startScroll();
      document.getElementById('summit-title')?.focus({ preventScroll: true });
    };
    const flyUp = () => {
      if (ride) return;
      if (!live || !world) return arrive();
      stopScroll();
      document.documentElement.classList.add('riding');
      ride = { r: 0 };
      flight = gsap.to(ride, { r: 1, duration: 6, ease: 'none', onComplete: arrive });
    };

    spots.forEach((b) => on(b, 'click', () => (b.dataset.spot === 'car' ? openContact() : flyUp())));
    // Keyboard users tabbing to a control that is further down the trail are taken to it.
    spots.forEach((b) => on(b, 'focus', () => {
      if (b.matches(':focus-visible') && u < holds.length - 1.2) scrollToTarget(holds[holds.length - 1][0]);
    }));

    const markers = (i: number) => {
      if (i === current) return;
      current = i;
      links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')));
    };

    let tick: ((time: number) => void) | null = null;
    let alive = true;

    if (live) {
      const stops = legs.slice(1, -1).map((l) => ({
        title: l.dataset.title!, kind: l.dataset.kind!, color: l.dataset.color!,
      }));
      loading ??= Promise.all([
        import('./world'),
        document.fonts.load('800 60px Archivo').catch(() => []),
      ]).then(([m]) => m.createWorld(host, stops));

      const ready = loading.then((w) => {
        if (!alive) return;
        world = w;
        measure();
        u = place(scrollY);
        night = dark();
        tick = (time) => {
          night += (dark() - night) * 0.05; // dusk takes about a second
          if (Math.abs(dark() - night) < 0.004) night = dark();
          const target = ride ? u : place(scrollY);
          u += (target - u) * 0.14;
          if (Math.abs(target - u) < 0.0005) u = target;
          w.frame(time, u, ride ? ride.r : null, night);
          host.style.setProperty('--sky-a', `#${w.sky[0].getHexString()}`);
          host.style.setProperty('--sky-b', `#${w.sky[1].getHexString()}`);
          markers(Math.round(u));
          const atBase = u > w.last - 0.3 && !ride;
          for (const b of spots) {
            b.classList.toggle('is-shown', atBase);
            if (atBase) {
              const p = w.anchor(b.dataset.spot as 'car' | 'balloon');
              const half = b.offsetWidth / 2 + 8;
              const rail = innerWidth < 768 ? 0 : 56; // the trail dots down the right edge
              const x = Math.min(innerWidth - half - rail, Math.max(half, p.x));
              b.style.translate = `calc(${x.toFixed(1)}px - 50%) calc(${Math.max(innerWidth < 768 ? 150 : 90, p.y).toFixed(1)}px - 50%)`;
            }
          }
        };
        gsap.ticker.add(tick);
        host.classList.add('is-ready');

        const free = (e: Event) => !(e.target as Element).closest('a, button, dialog, .panel, header');
        on(window, 'pointermove', (e: PointerEvent) => {
          const what = u > w.last - 0.3 && free(e) ? w.pick(e.clientX, e.clientY) : null;
          w.hover(what);
          document.body.style.cursor = what ? 'pointer' : '';
        });
        on(window, 'click', (e: MouseEvent) => {
          if (u <= w.last - 0.3 || !free(e)) return;
          const what = w.pick(e.clientX, e.clientY);
          if (what === 'car') openContact();
          if (what === 'balloon') flyUp();
        });
        spots.forEach((b) => {
          const what = b.dataset.spot as 'car' | 'balloon';
          for (const type of ['pointerenter', 'focus']) on(b, type, () => w.hover(what));
          for (const type of ['pointerleave', 'blur']) on(b, type, () => w.hover(null));
        });
      }).catch((err) => {
        console.warn('3D view unavailable', err);
        document.documentElement.classList.add('no-gl');
      });
      addCritical(ready);
    } else {
      // Without the 3D view the markers still follow along.
      const seen = new IntersectionObserver((es) => {
        es.forEach((e) => e.isIntersecting && markers(legs.indexOf(e.target as HTMLElement)));
      }, { rootMargin: '-50% 0px -50% 0px' });
      legs.forEach((l) => seen.observe(l));
      off.push(() => seen.disconnect());
    }

    measure();
    on(window, 'resize', measure);

    return () => {
      alive = false;
      flight?.kill();
      if (tick) gsap.ticker.remove(tick);
      off.forEach((f) => f());
      document.body.style.cursor = '';
      document.documentElement.classList.remove('riding');
      if (dialog.open) dialog.close();
    };
  });
}
