// Site-wide motion: links, loader, page change and header. The mountain lives in ../scene/.
import { gsap } from 'gsap';
import { journey } from '../scene/journey';
import { onPage, setLoaderFormat, setLoaderExit, setTransition, scrollToTarget, onScroll, prefersReducedMotion, ease } from '../engine';

export function setupMotion() {
  // Same-page links: the router and the smooth scroller both claim them and neither arrives.
  // Take them first, scroll once, and move keyboard focus to where the reader now is.
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href*="#"]');
    if (!a || a.origin !== location.origin || a.pathname !== location.pathname) return;
    const target = document.getElementById(a.hash.slice(1));
    if (!target) return;
    e.preventDefault();
    e.stopPropagation();
    history.pushState(history.state, '', a.hash);
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    scrollToTarget(target);
  }, true);

  setLoaderFormat((p) => `${Math.round(p)}%`);
  journey();

  // The loader lifts like mist off the summit.
  setLoaderExit((root) => gsap.timeline()
    .to(root, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.45, ease: ease.inOut }));

  // Page change: three ridges rise one behind the other.
  setTransition({
    leave: (c) => gsap.timeline()
      .set(c, { autoAlpha: 1 })
      .fromTo(c.children, { yPercent: 101 }, { yPercent: 0, duration: 0.6, ease: ease.inOut, stagger: 0.06 }),
    enter: (c) => gsap.timeline()
      .to([...c.children].reverse(), { yPercent: -101, duration: 0.65, ease: ease.inOut, stagger: 0.06 })
      .set(c, { autoAlpha: 0 }),
  });

  // The header steps aside while reading down and returns on the way up.
  onPage(() => {
    const header = document.querySelector<HTMLElement>('.top');
    if (!header) return;
    let last = window.scrollY;
    const off = onScroll(({ y }) => {
      if (Math.abs(y - last) < 4) return;
      header.classList.toggle('is-away', y > last && y > 120 && !document.getElementById('journey'));
      last = y;
    });
    return () => { off(); };
  });
}
