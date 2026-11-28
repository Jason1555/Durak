export const ART = {
  heroTable: '/src/assets/images/hero_table_cards_1795814139141.jpg',
  cardBack: '/src/assets/images/card_back_ornate_1795814140518.jpg',
  courtJack: '/src/assets/images/court_jack_1795814140491.jpg',
  courtQueen: '/src/assets/images/court_queen_1795814139855.jpg',
  courtKing: '/src/assets/images/court_king_1795814141674.jpg',
  brandCrest: '/src/assets/images/durak_brand_crest_1795814141596.jpg',
} as const;

let preloaded = false;

export function preloadGameArt(): void {
  if (preloaded || typeof window === 'undefined') return;
  preloaded = true;
  for (const src of Object.values(ART)) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
  }
}
