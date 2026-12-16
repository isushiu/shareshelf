// Flat silhouettes shown until a real photo is added (img/items/<id>.png or .jpg).
// Drawn on a 100 x 100 grid. Shapes use the silhouette colour; class "h" cuts details
// out in the background colour.

const SIL = {
  // Casio calculator
  calculator: `
    <rect x="30" y="10" width="40" height="78" rx="5"/>
    <rect class="h" x="36" y="16" width="28" height="13" rx="2"/>
    ${[0, 1, 2, 3, 4].map(r => [0, 1, 2, 3].map(c =>
      `<rect class="h" x="${36 + c * 7.4}" y="${36 + r * 9.6}" width="5" height="5.4" rx="1.2"/>`).join('')).join('')}`,

  // rice cooker
  riceCooker: `
    <path d="M19 44 Q50 20 81 44 Z"/>
    <rect x="45" y="23" width="10" height="6" rx="2"/>
    <rect x="16" y="42" width="68" height="44" rx="11"/>
    <rect class="h" x="16" y="49" width="68" height="2.5"/>
    <rect class="h" x="41" y="60" width="18" height="10" rx="2"/>
    <rect x="44.5" y="63" width="3" height="4" rx="1"/><rect x="52.5" y="63" width="3" height="4" rx="1"/>
    <rect x="9" y="52" width="9" height="5" rx="2.5"/><rect x="82" y="52" width="9" height="5" rx="2.5"/>`,

  // tripod with phone
  tripod: `
    <rect x="40" y="6" width="20" height="32" rx="3"/>
    <rect class="h" x="43" y="10" width="14" height="23" rx="1"/>
    <rect x="45" y="38" width="10" height="6" rx="1.5"/>
    <rect x="48" y="44" width="4" height="16"/>
    <polygon points="47,58 53,58 30,92 25,92"/>
    <polygon points="48,58 52,58 52,92 48,92"/>
    <polygon points="47,58 53,58 75,92 70,92"/>`,

  // clothes iron
  iron: `
    <path d="M12 74 L80 74 Q92 74 89 62 L81 50 Q72 41 52 41 L30 41 Q14 45 12 62 Z"/>
    <path d="M28 42 Q30 22 50 22 L68 22 Q77 22 74 31 L71 42 L62 42 L64 31 L44 31 Q39 33 39 42 Z"/>
    <rect class="h" x="16" y="65" width="68" height="2.5"/>
    <circle class="h" cx="58" cy="55" r="3.5"/>
    <path d="M28 33 Q14 30 10 40" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`,

  // two badminton rackets and a shuttle
  rackets: `
    ${[-13, 11].map(dx => `
      <g transform="translate(${dx} 0) rotate(-8 50 90)">
        <path fill-rule="evenodd" d="M37 30 a13 18 0 1 0 26 0 a13 18 0 1 0 -26 0 Z M40.5 30 a9.5 14.5 0 1 0 19 0 a9.5 14.5 0 1 0 -19 0 Z"/>
        <polygon points="46,46 54,46 51.5,54 48.5,54"/>
        <rect x="48.5" y="53" width="3" height="16"/>
        <rect x="47" y="68" width="6" height="22" rx="2"/>
      </g>`).join('')}
    <circle cx="85" cy="86" r="3.5"/><polygon points="82,84 88,84 93,72 77,72"/>`,

  // power bank
  powerBank: `
    <rect x="28" y="12" width="44" height="76" rx="8"/>
    <rect class="h" x="44" y="12" width="12" height="3" rx="1"/>
    ${[0, 1, 2, 3].map(i => `<circle class="h" cx="${41 + i * 6}" cy="78" r="1.8"/>`).join('')}
    <rect class="h" x="36" y="26" width="28" height="2"/>`,

  // 4-way extension plug with cord
  extension: `
    <rect x="22" y="40" width="70" height="22" rx="6"/>
    ${[0, 1, 2, 3].map(i => `<rect class="h" x="${29 + i * 15.5}" y="46" width="10" height="10" rx="2.5"/>`).join('')}
    <path d="M22 51 Q8 51 8 64 Q8 80 26 80 L44 80" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="42" y="74" width="12" height="12" rx="2"/>
    <rect x="54" y="76" width="6" height="2"/><rect x="54" y="82" width="6" height="2"/>`,

  // mini projector
  projector: `
    <rect x="12" y="36" width="76" height="40" rx="8"/>
    <circle class="h" cx="66" cy="56" r="13"/>
    <circle cx="66" cy="56" r="8.5"/>
    <circle class="h" cx="63" cy="53" r="2.5"/>
    ${[0, 1, 2, 3].map(i => `<rect class="h" x="21" y="${45 + i * 6}" width="22" height="2.5" rx="1"/>`).join('')}
    <rect x="18" y="76" width="9" height="6" rx="1.5"/><rect x="73" y="76" width="9" height="6" rx="1.5"/>`,

  // blender
  blender: `
    <rect x="29" y="8" width="42" height="7" rx="2"/>
    <path d="M31 15 L69 15 L63 60 L37 60 Z"/>
    <path fill-rule="evenodd" d="M66 22 L78 22 Q82 22 81 27 L77 48 Q76 52 72 52 L64 52 L65 46 L71 46 L74 28 L66 28 Z"/>
    <rect class="h" x="40" y="22" width="3" height="30" rx="1.5"/>
    <path d="M33 60 L67 60 L74 88 L26 88 Z"/>
    <circle class="h" cx="50" cy="74" r="5"/>`,

  // graduation robe with cap
  robe: `
    <path d="M50 24 L64 27 L84 44 L76 54 L68 48 L71 90 L29 90 L32 48 L24 54 L16 44 L36 27 Z"/>
    <path class="h" d="M42 26 L50 40 L58 26 Z"/>
    <rect class="h" x="49" y="44" width="2" height="44"/>
    <polygon points="62,9 88,14 76,20 52,15"/>
    <rect x="73" y="17" width="2" height="12"/>`,

  // rolled yoga mat
  yogaMat: `
    <rect x="16" y="46" width="62" height="32"/>
    <ellipse cx="16" cy="62" rx="8" ry="16"/>
    <ellipse cx="78" cy="62" rx="8" ry="16"/>
    <ellipse class="h" cx="78" cy="62" rx="5" ry="11"/>
    <ellipse cx="78" cy="62" rx="2.5" ry="5.5"/>
    <rect class="h" x="32" y="46" width="3.5" height="32"/>
    <rect class="h" x="56" y="46" width="3.5" height="32"/>`,

  // textbook
  textbook: `
    <rect x="24" y="10" width="52" height="80" rx="3"/>
    <rect class="h" x="70" y="14" width="3" height="72"/>
    <rect class="h" x="30" y="10" width="2" height="80"/>
    <rect class="h" x="38" y="24" width="26" height="6" rx="1"/>
    <rect class="h" x="38" y="34" width="18" height="3.5" rx="1"/>`,

  // cabin luggage
  luggage: `
    <rect x="42" y="6" width="16" height="4.5" rx="2"/>
    <rect x="43" y="8" width="3" height="20"/><rect x="54" y="8" width="3" height="20"/>
    <rect x="26" y="26" width="48" height="58" rx="7"/>
    ${[0, 1, 2].map(i => `<rect class="h" x="${36.5 + i * 12}" y="33" width="3" height="44" rx="1.5"/>`).join('')}
    <circle cx="34" cy="88" r="4"/><circle cx="66" cy="88" r="4"/>`,

  // HDMI to USB-C adapter
  adapter: `
    <rect x="40" y="6" width="20" height="12" rx="2"/>
    <rect class="h" x="43" y="9" width="14" height="5" rx="1"/>
    <rect x="47.5" y="18" width="5" height="16"/>
    <rect x="34" y="34" width="32" height="40" rx="7"/>
    <rect class="h" x="41" y="46" width="18" height="7" rx="1.5"/>
    <rect x="45" y="74" width="10" height="14" rx="3.5"/>`,

  // folding table
  table: `
    <rect x="6" y="40" width="88" height="7" rx="2"/>
    <polygon points="18,47 25,47 35,90 28,90"/>
    <polygon points="82,47 75,47 65,90 72,90"/>
    <polygon points="25,47 31,47 72,90 66,90" opacity=".55"/>
    <rect x="28" y="66" width="44" height="3"/>`
};

// which drawing each demo item uses
const ITEM_SIL = {
  i1: 'calculator', i2: 'riceCooker', i3: 'tripod', i4: 'iron', i5: 'rackets',
  i6: 'powerBank', i7: 'extension', i8: 'projector', i9: 'blender', i10: 'robe',
  i11: 'yogaMat', i12: 'textbook', i13: 'luggage', i14: 'adapter', i15: 'table'
};

// fallback for items people add themselves
const CAT_SIL = {
  study: 'textbook', household: 'iron', electronics: 'powerBank',
  event: 'tripod', sports: 'rackets', kitchen: 'riceCooker'
};

function silhouette(it) {
  const name = ITEM_SIL[it.id] || CAT_SIL[it.category] || 'textbook';
  return `<svg class="sil" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
    <ellipse class="floor" cx="50" cy="94" rx="34" ry="2.6"/>${SIL[name]}</svg>`;
}
