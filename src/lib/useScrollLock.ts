import { useEffect } from 'react';

/*
 * Stops the page scrolling behind an overlay without hiding its scrollbar (hiding it shifts the layout).
 * Wheel / touch only scroll areas inside the overlay that can still move that way; anything else that
 * scrolls the page (keys, dragging the scrollbar) is put back. Stacked overlays share one lock.
 */

let locks = 0;
let release: (() => void) | null = null;

/** Whether `target` or an ancestor below the page can still scroll by (dx, dy). */
function canScroll(target: EventTarget | null, dx: number, dy: number): boolean {
  let el = target instanceof Element ? target : null;
  while (el && el !== document.body && el !== document.documentElement) {
    const style = getComputedStyle(el);
    if (dy && /(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight) {
      if (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
    }
    if (dx && /(auto|scroll)/.test(style.overflowX) && el.scrollWidth > el.clientWidth) {
      if (dx < 0 ? el.scrollLeft > 0 : el.scrollLeft + el.clientWidth < el.scrollWidth - 1) return true;
    }
    el = el.parentElement;
  }
  return false;
}

function lock(): () => void {
  const x = window.scrollX;
  const y = window.scrollY;
  let touch = { x: 0, y: 0 };

  const onWheel = (e: WheelEvent) => {
    if (!e.ctrlKey && !canScroll(e.target, e.deltaX, e.deltaY)) e.preventDefault();
  };
  const onTouchStart = (e: TouchEvent) => {
    touch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchMove = (e: TouchEvent) => {
    const t = e.touches[0];
    if (!canScroll(e.target, touch.x - t.clientX, touch.y - t.clientY)) e.preventDefault();
  };
  const onScroll = () => {
    if (window.scrollX !== x || window.scrollY !== y) window.scrollTo(x, y);
  };

  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: false });
  window.addEventListener('scroll', onScroll);
  return () => {
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('touchstart', onTouchStart);
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('scroll', onScroll);
  };
}

export function useScrollLock(active = true) {
  useEffect(() => {
    if (!active) return;
    if (locks++ === 0) release = lock();
    return () => {
      if (--locks === 0) {
        release?.();
        release = null;
      }
    };
  }, [active]);
}
