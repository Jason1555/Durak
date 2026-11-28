import { ART } from '../assets/art';

export interface DepartingSnapshot {
  clone: HTMLElement;
  rect: DOMRect;
}

export function captureTableSnapshots(root: ParentNode | null): DepartingSnapshot[] {
  if (!root) return [];
  const cards = root.querySelectorAll<HTMLElement>('[data-table-card] .card');
  const rects = Array.from(cards, (cardEl) => ({
    cardEl,
    rect: cardEl.getBoundingClientRect(),
  }));
  return rects.map(({ cardEl, rect }) => {
    const clone = cardEl.cloneNode(true) as HTMLElement;
    clone.removeAttribute('id');
    clone.setAttribute('aria-hidden', 'true');
    return { clone, rect };
  });
}

export function animateCardThrow(
  el: HTMLElement | null,
  fromRect: DOMRect | null,
  {
    duration = 320,
    isHuman = false,
    tiltDeg = 0,
  }: { duration?: number; isHuman?: boolean; tiltDeg?: number } = {},
): void {
  if (!el) return;
  const toRect = el.getBoundingClientRect();
  if (!toRect.width || !toRect.height) return;

  const dx = fromRect
    ? fromRect.left + fromRect.width / 2 - (toRect.left + toRect.width / 2)
    : 0;
  const dy = fromRect
    ? fromRect.top + fromRect.height / 2 - (toRect.top + toRect.height / 2)
    : isHuman
      ? 90
      : -90;

  const startScale = fromRect
    ? Math.max(0.42, Math.min(1.12, fromRect.width / toRect.width))
    : 0.72;
  const startRotate = isHuman ? -8 : 12;

  el.animate(
    [
      {
        transform: `translate3d(${dx}px, ${dy}px, 0) scale(${startScale}) rotate(${startRotate}deg)`,
        opacity: 0.78,
      },
      {
        transform: `translate3d(0, 0, 0) scale(1.05) rotate(${tiltDeg * 0.25}deg)`,
        opacity: 1,
        offset: 0.82,
      },
      {
        transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)',
        opacity: 1,
      },
    ],
    {
      duration,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'none',
    },
  );
}

export function animateDepartingSweep(
  layer: HTMLElement | null,
  snapshots: DepartingSnapshot[],
  destRect: DOMRect | null,
  {
    toDiscard = true,
    duration = 420,
    isHumanReceiver = false,
  }: { toDiscard?: boolean; duration?: number; isHumanReceiver?: boolean } = {},
): void {
  if (!layer || !snapshots.length || !destRect) return;
  const destCenterX = destRect.left + destRect.width / 2;
  const destCenterY = destRect.top + destRect.height / 2;
  const fragment = document.createDocumentFragment();

  const items = snapshots.map(({ clone, rect }, index) => {
    const startCenterX = rect.left + rect.width / 2;
    const startCenterY = rect.top + rect.height / 2;
    const dx = destCenterX - startCenterX;
    const dy = destCenterY - startCenterY;
    const endScale = toDiscard ? 0.44 : isHumanReceiver ? 0.85 : 0.42;
    const endRotate = toDiscard ? 18 + (index % 3) * 6 : (index - snapshots.length / 2) * 7;

    Object.assign(clone.style, {
      position: 'fixed',
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      margin: '0',
      pointerEvents: 'none',
      willChange: 'transform, opacity',
    });
    clone.style.setProperty('--card-w', `${rect.width}px`);

    fragment.appendChild(clone);
    return { clone, dx, dy, endScale, endRotate, index };
  });

  layer.appendChild(fragment);

  for (const { clone, dx, dy, endScale, endRotate, index } of items) {
    const anim = clone.animate(
      [
        {
          transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)',
          opacity: 1,
        },
        {
          transform: `translate3d(${dx * 0.72}px, ${dy * 0.72}px, 0) scale(${(1 + endScale) / 2}) rotate(${endRotate * 0.7}deg)`,
          opacity: 0.95,
          offset: 0.65,
        },
        {
          transform: `translate3d(${dx}px, ${dy}px, 0) scale(${endScale}) rotate(${endRotate}deg)`,
          opacity: 0,
        },
      ],
      {
        duration,
        delay: index * 24,
        easing: 'cubic-bezier(0.32, 0, 0.2, 1)',
        fill: 'both',
      },
    );

    const cleanup = () => clone.remove();
    anim.finished.then(cleanup, cleanup);
  }
}

export function animateHumanDealCards(
  root: ParentNode | null,
  cards: string[],
  stockRect: DOMRect | null,
  {
    duration = 340,
    stagger = 68,
    delayOffset = 0,
  }: { duration?: number; stagger?: number; delayOffset?: number } = {},
): void {
  if (!root || !cards.length || !stockRect) return;
  const stockCenterX = stockRect.left + stockRect.width / 2;
  const stockCenterY = stockRect.top + stockRect.height / 2;

  // Batch all DOM measurements before triggering WAAPI writes
  const targets = cards
    .map((card, index) => {
      const slot = root.querySelector<HTMLElement>(`[data-hand-card="${card}"]`);
      if (!slot) return null;
      const targetRect = slot.getBoundingClientRect();
      if (!targetRect.width) return null;
      return { slot, targetRect, index };
    })
    .filter((entry): entry is { slot: HTMLElement; targetRect: DOMRect; index: number } =>
      Boolean(entry),
    );

  for (const { slot, targetRect, index } of targets) {
    const dx = stockCenterX - (targetRect.left + targetRect.width / 2);
    const dy = stockCenterY - (targetRect.top + targetRect.height / 2);
    const startScale = Math.max(0.45, Math.min(0.95, stockRect.width / targetRect.width));

    slot.animate(
      [
        {
          transform: `translate3d(${dx}px, ${dy}px, 0) scale(${startScale}) rotate(-18deg)`,
          opacity: 0,
        },
        {
          transform: `translate3d(${dx * 0.65}px, ${dy * 0.65}px, 0) scale(${(startScale + 1) / 2}) rotate(-10deg)`,
          opacity: 1,
          offset: 0.22,
        },
        {
          transform: 'translate3d(0, -5px, 0) scale(1.03) rotate(0deg)',
          opacity: 1,
          offset: 0.85,
        },
        {
          transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)',
          opacity: 1,
        },
      ],
      {
        duration,
        delay: delayOffset + index * stagger,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'backwards',
      },
    );
  }
}

export function animateOpponentDealBacks(
  layer: HTMLElement | null,
  stockRect: DOMRect | null,
  seatCounts: { seat: number; count: number; rect: DOMRect | null }[],
  {
    duration = 310,
    stagger = 50,
    delayOffset = 0,
  }: { duration?: number; stagger?: number; delayOffset?: number } = {},
): void {
  if (!layer || !stockRect) return;
  const startX = stockRect.left;
  const startY = stockRect.top;
  const startW = stockRect.width;
  const startH = stockRect.height;

  const fragment = document.createDocumentFragment();
  const created: { back: HTMLSpanElement; dx: number; dy: number; i: number; order: number }[] = [];

  let globalIdx = 0;
  for (const { count, rect } of seatCounts) {
    if (!rect || count <= 0) continue;
    const capped = Math.min(count, 4);
    const destCenterX = rect.left + rect.width / 2;
    const destCenterY = rect.top + rect.height / 2;
    const dx = destCenterX - (startX + startW / 2);
    const dy = destCenterY - (startY + startH / 2);

    for (let i = 0; i < capped; i++) {
      const back = document.createElement('span');
      back.className = 'card back-card';
      back.setAttribute('aria-hidden', 'true');
      const img = document.createElement('img');
      img.src = ART.cardBack;
      img.alt = '';
      img.className = 'back-card-img';
      img.draggable = false;
      back.appendChild(img);

      Object.assign(back.style, {
        position: 'fixed',
        left: `${startX}px`,
        top: `${startY}px`,
        width: `${startW}px`,
        height: `${startH}px`,
        margin: '0',
        pointerEvents: 'none',
        willChange: 'transform, opacity',
      });

      fragment.appendChild(back);
      created.push({ back, dx, dy, i, order: globalIdx });
      globalIdx += 1;
    }
  }

  if (!created.length) return;
  layer.appendChild(fragment);

  for (const { back, dx, dy, i, order } of created) {
    const anim = back.animate(
      [
        { transform: 'translate3d(0, 0, 0) scale(0.95) rotate(0deg)', opacity: 0.95 },
        {
          transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.38) rotate(${12 + i * 5}deg)`,
          opacity: 0,
        },
      ],
      {
        duration,
        delay: delayOffset + order * stagger,
        easing: 'cubic-bezier(0.25, 0.85, 0.35, 1)',
        fill: 'both',
      },
    );
    const cleanup = () => back.remove();
    anim.finished.then(cleanup, cleanup);
  }
}
