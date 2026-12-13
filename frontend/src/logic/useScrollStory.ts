// Plays the landing page as the visitor scrolls: sections stack up and their content appears.
import { useEffect, useRef } from 'react';

export function useScrollStory() {
  const page = useRef<HTMLElement>(null);

  useEffect(() => {
    const layers = [...page.current!.querySelectorAll<HTMLElement>('[data-layer]')];
    const stopWatchingHeights = watchHeights(layers);
    const stopRevealing = revealOnScroll(page.current!);
    const update = () => layers.forEach(shadeWhenCovered);

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      stopWatchingHeights();
      stopRevealing();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return page;
}

// A layer taller than the screen must scroll to its end before it stops, so CSS needs its height.
function watchHeights(layers: HTMLElement[]) {
  const observer = new ResizeObserver(() => layers.forEach((layer) => {
    layer.style.setProperty('--layer-height', `${layer.offsetHeight}px`);
  }));
  layers.forEach((layer) => observer.observe(layer));
  return () => observer.disconnect();
}

function revealOnScroll(page: HTMLElement) {
  const observer = new IntersectionObserver((entries) => entries.filter((entry) => entry.isIntersecting).forEach((entry) => {
    entry.target.setAttribute('data-shown', '');
    observer.unobserve(entry.target);
  }), { rootMargin: '0px 0px -5% 0px' });
  page.querySelectorAll('[data-reveal]').forEach((item) => observer.observe(item));
  return () => observer.disconnect();
}

function shadeWhenCovered(layer: HTMLElement) {
  const next = layer.nextElementSibling;
  if (!next?.hasAttribute('data-layer')) return;
  const covered = 1 - next.getBoundingClientRect().top / window.innerHeight;
  layer.style.setProperty('--covered', Math.min(1, Math.max(0, covered)).toFixed(3));
}
