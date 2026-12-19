import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

interface SortableLanguageCloudProps {
  languages: string[];
  ariaLabel: string;
  firstBadge: string;
  onReorder: (languages: string[]) => void;
  onRemove: (language: string) => void;
  onAdd: () => void;
  addLabel: string;
}

/**
 * Horizontal language chips: drag to reorder, leftmost = first language.
 * A tap without a drag removes the language.
 */
export function SortableLanguageCloud({
  languages,
  ariaLabel,
  firstBadge,
  onReorder,
  onRemove,
  onAdd,
  addLabel,
}: SortableLanguageCloudProps) {
  const [liveOrder, setLiveOrder] = useState<string[] | null>(null);
  const [dragLang, setDragLang] = useState<string | null>(null);
  const startRef = useRef<{
    lang: string;
    x: number;
    y: number;
    pointerId: number;
    moved: boolean;
    order: string[];
  } | null>(null);
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const order = liveOrder ?? languages;

  const commitOrder = (next: string[]) => {
    const same =
      next.length === languages.length && next.every((lang, i) => lang === languages[i]);
    if (!same) onReorder(next);
  };

  const indexFromPoint = (clientX: number, clientY: number, fallback: number) => {
    for (let i = 0; i < chipRefs.current.length; i += 1) {
      const node = chipRefs.current[i];
      if (!node) continue;
      const rect = node.getBoundingClientRect();
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top - 8 &&
        clientY <= rect.bottom + 8
      ) {
        return i;
      }
    }
    let best = fallback;
    let bestDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < chipRefs.current.length; i += 1) {
      const node = chipRefs.current[i];
      if (!node) continue;
      const rect = node.getBoundingClientRect();
      const mid = (rect.left + rect.right) / 2;
      const dist = Math.abs(clientX - mid);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    return best;
  };

  const moveItem = (list: string[], from: number, to: number) => {
    if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) {
      return list;
    }
    const next = [...list];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    return next;
  };

  const onPointerDown = (lang: string, event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    startRef.current = {
      lang,
      x: event.clientX,
      y: event.clientY,
      pointerId: event.pointerId,
      moved: false,
      order: [...languages],
    };
    setDragLang(lang);
    setLiveOrder([...languages]);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const start = startRef.current;
    if (!start || start.pointerId !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!start.moved && Math.hypot(dx, dy) < 8) return;
    start.moved = true;
    const from = start.order.indexOf(start.lang);
    const to = indexFromPoint(event.clientX, event.clientY, from);
    if (from < 0 || to === from) return;
    const next = moveItem(start.order, from, to);
    start.order = next;
    setLiveOrder(next);
  };

  const finishPointer = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const start = startRef.current;
    if (!start || start.pointerId !== event.pointerId) return;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Capture may already be released.
    }
    const moved = start.moved;
    const next = start.order;
    const removedLang = start.lang;
    startRef.current = null;
    setDragLang(null);
    setLiveOrder(null);
    if (moved) {
      commitOrder(next);
      return;
    }
    onRemove(removedLang);
  };

  return (
    <div className="lang-rail tag-cloud" role="list" aria-label={ariaLabel}>
      {order.map((lang, index) => {
        const isFirst = index === 0;
        const isDragging = dragLang === lang;
        return (
          <button
            key={lang}
            ref={(node) => {
              chipRefs.current[index] = node;
            }}
            type="button"
            role="listitem"
            className={`tag tag--active lang-rail__chip ${isFirst ? "tag--first" : ""} ${
              isDragging ? "is-dragging" : ""
            }`}
            aria-grabbed={isDragging}
            aria-pressed="true"
            aria-description={isFirst ? firstBadge : undefined}
            onPointerDown={(event) => onPointerDown(lang, event)}
            onPointerMove={onPointerMove}
            onPointerUp={finishPointer}
            onPointerCancel={finishPointer}
          >
            {isFirst ? <span className="lang-rail__badge">{firstBadge}</span> : null}
            <span>{lang}</span>
          </button>
        );
      })}
      <button type="button" className="tag-plus" aria-label={addLabel} onClick={onAdd}>
        +
      </button>
    </div>
  );
}
