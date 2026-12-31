import { animate } from 'motion';

/** Lässt Elemente mit data-reveal einmal erscheinen, wenn sie ins Bild kommen. */
export function initScrollAnimations(): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Was beim Laden schon zu sehen ist, bleibt stehen, sonst würde es kurz verschwinden
  const elements = [...document.querySelectorAll<HTMLElement>('[data-reveal]')].filter(
    el => el.getBoundingClientRect().top > window.innerHeight,
  );
  for (const el of elements) el.style.opacity = '0';

  const observer = new IntersectionObserver(
    entries => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        animate(
          target,
          { opacity: [0, 1], transform: ['translateY(20px)', 'translateY(0px)'] },
          { duration: 0.5, delay: Number((target as HTMLElement).dataset.revealDelay ?? 0), ease: [0.23, 1, 0.32, 1] },
        );
      }
    },
    { rootMargin: '0px 0px -40px 0px' },
  );
  for (const el of elements) observer.observe(el);
}
