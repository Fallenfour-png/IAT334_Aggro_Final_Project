import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useScrollLock } from '../../lib/useScrollLock';
import type { Shot } from './shots';

export interface LightboxItem {
  img: Shot;
  alt: string;
  title: string;
  /** CSS width for "Actual size" (a 2x image shows at half its pixel width); defaults to the image's full width. */
  width?: number;
}

/** Width of the largest variant in a srcset ("… 4088w"), the image's full size. */
const fullWidth = (img: Shot) => Number(img.srcSet.split(', ').pop()?.split(' ')[1]?.replace('w', '')) || undefined;

/** Full-size view of a dense image (wireframes, final screens): fit to the window, or actual size to read the small text. */
export function Lightbox({ item, onClose }: { item: LightboxItem | null; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [actual, setActual] = useState(false);
  const actualWidth = item ? (item.width ?? fullWidth(item.img)) : undefined;
  useScrollLock(!!item);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (item && !el.open) el.showModal();
    if (!item && el.open) el.close();
    setActual(false);
  }, [item]);

  // A click on the backdrop or the empty area around the image closes it.
  const onClick = (event: MouseEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  return (
    <dialog ref={dialog} className="mk-lightbox" aria-label={item?.title} onClose={onClose} onClick={onClick}>
      {item && (
        <>
          <div className="mk-lightbox__bar">
            <p className="mk-h4 mk-lightbox__title">{item.title}</p>
            <button type="button" className="mk-btn mk-btn--outline" onClick={() => setActual((a) => !a)} aria-pressed={actual}>
              {actual ? 'Fit to window' : 'Actual size'}
            </button>
            <button type="button" className="mk-btn mk-btn--primary" onClick={onClose}>
              Close
            </button>
          </div>
          <div className={`mk-lightbox__body${actual ? ' mk-lightbox__body--actual' : ''}`} onClick={onClick}>
            <img
              src={item.img.src}
              srcSet={item.img.srcSet}
              sizes={actual ? `${actualWidth}px` : '100vw'}
              alt={item.alt}
              style={actual ? { width: actualWidth } : undefined}
            />
          </div>
        </>
      )}
    </dialog>
  );
}
