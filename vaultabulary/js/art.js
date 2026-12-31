/* Everything you see is drawn here as SVG: the alphabet, four vault doors and the treasures. The rooms are in scenery.js. No image files. */
(function () {
  'use strict';
  const INK = '#1b1220', o = (w = 5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  let uid = 0;
  const P = (r, a, d = 1) => { const t = a * Math.PI / 180; return [(r * Math.cos(t)).toFixed(d), (r * Math.sin(t)).toFixed(d)]; };
  const ring = (n, f, from = 0) => Array.from({ length: n }, (_, i) => f(from + i * 360 / n, i)).join('');
  const poly = (n, r, from = 0) => Array.from({ length: n }, (_, i) => P(r, from + i * 360 / n).join()).join(' ');

  // ---------- alphabet: one art deco stroke font, so letters look the same on every device ----------
  const ABC = {
    A: 'M9 72L30 8L51 72M17 52H43', B: 'M13 36H32A14 14 0 0 0 32 8H13V72H33A18 18 0 0 0 33 36', C: 'M50 20A24 32 0 1 0 50 60', D: 'M13 8H26C44 8 51 22 51 40S44 72 26 72H13Z',
    E: 'M47 8H13V72H47M13 40H40', F: 'M47 8H13V72M13 40H40', G: 'M50 20A24 32 0 1 0 52 58V44H34', H: 'M12 8V72M48 8V72M12 40H48', I: 'M18 8H42M30 8V72M18 72H42',
    J: 'M42 8V54A15 17 0 0 1 12 54', K: 'M13 8V72M48 8L14 45M25 34L50 72', L: 'M14 8V72H48', M: 'M9 72V8L30 48L51 8V72', N: 'M12 72V8L48 72V8',
    O: 'M30 8A23 32 0 1 0 30 72A23 32 0 1 0 30 8Z', P: 'M13 72V8H32A18 18 0 0 1 32 45H13', Q: 'M30 8A23 32 0 1 0 30 72A23 32 0 1 0 30 8ZM34 54L52 76', R: 'M13 72V8H32A18 18 0 0 1 32 45H13M30 45L50 72',
    S: 'M48 19C45 11 38 8 30 8C19 8 12 14 12 24C12 35 20 38 30 40C41 42 49 46 49 57C49 67 41 72 30 72C21 72 13 68 10 59', T: 'M8 8H52M30 8V72', U: 'M12 8V50A18 22 0 0 0 48 50V8', V: 'M9 8L30 72L51 8',
    W: 'M5 8L18 72L30 24L42 72L55 8', X: 'M11 8L49 72M49 8L11 72', Y: 'M10 8L30 42L50 8M30 42V72', Z: 'M12 8H48L12 72H48',
  };
  const glyph = (c, cls = '') => ABC[c] ? `<svg class="gl ${cls}" viewBox="-2 0 64 80" aria-hidden="true"><path d="${ABC[c]}"/></svg>` : '';
  const word = (t, cls = '') => `<span class="gw ${cls}" aria-hidden="true">${[...t].map(c => c === ' ' ? '<i></i>' : glyph(c)).join('')}</span>`;

  // ---------- colours of each world ----------
  const T = [
    { hi: '#fff3a0', mid: '#ffc22e', lo: '#f08c1e', steelHi: '#4fe6d0', steel: '#19bdb0', steelLo: '#0b7a86', lamp: '#8dffb0', glow: '#ffdf80' },
    { hi: '#fff0c4', mid: '#ffd083', lo: '#dc8f4c', steelHi: '#6db8ff', steel: '#2f86f5', steelLo: '#1d4fae', lamp: '#5ff5df', glow: '#ffd36a' },
    { hi: '#ffffff', mid: '#d3d8ff', lo: '#938ee6', steelHi: '#b79dff', steel: '#8461f5', steelLo: '#4529a8', lamp: '#5dffd9', glow: '#9ffcff' },
    { hi: '#ffc680', mid: '#f0903f', lo: '#b9541f', steelHi: '#d6c6f0', steel: '#9a88c4', steelLo: '#5b4488', lamp: '#ffd257', glow: '#ffc65a' },
  ];
  const grad = (id, a, b, c) => `<linearGradient id="${id}" x1=".2" y1="0" x2=".8" y2="1"><stop offset=".24" stop-color="${a}"/><stop offset=".24" stop-color="${b}"/><stop offset=".7" stop-color="${b}"/><stop offset=".7" stop-color="${c}"/></linearGradient>`;

  const spots = n => Array.from({ length: n }, (_, i) => (n === 4 ? -135 : -90) + i * 360 / n);

  // ---------- one small lock ----------
  const JEWELS = ['#ff3b52', '#ff9320', '#2cc45e', '#2b95ff', '#a855f7', '#ff4fae'];
  const gloss = '<path d="M-19 -5Q-17 -20 0 -20Q17 -20 19 -5Q0 -13 -19 -5Z" fill="#fff" opacity=".5"/>';
  function lock(w, i, x, y, u) {
    const t = T[w], body = [
      `<circle r="31" fill="url(#${u}m)" ${o()}/><circle class="face" r="24" fill="${JEWELS[i]}" ${o(3)}/>${gloss}`,
      `<path d="M-27 -27H27L31 0L27 29H-27L-31 0Z" fill="url(#${u}m)" ${o()}/><path d="M-21 -20H21L24 0L21 23H-21L-24 0Z" class="face" fill="${JEWELS[i]}" ${o(3)}/>${gloss}`,
      `<polygon points="${poly(6, 34)}" fill="url(#${u}m)" ${o()}/><polygon class="face" points="${poly(6, 26)}" fill="${JEWELS[i]}" ${o(3)}/>${gloss}`,
      `<path d="M-29 -26H29V8C29 24 12 32 0 36C-12 32 -29 24 -29 8Z" fill="url(#${u}s)" ${o()}/><path d="M-22 -19H22V7C22 18 9 24 0 27C-9 24 -22 18 -22 7Z" class="face" fill="${JEWELS[i]}" ${o(3)}/>${gloss}`][w];
    return `<g class="lock" data-lock="${i}" transform="translate(${x} ${y})"><ellipse cx="4" cy="12" rx="36" ry="33" fill="#08030f" opacity=".38"/><circle class="halo" r="45"/><g class="shackle"><path d="M-14 -20V-29A14 14 0 0 1 14 -29V-20" fill="none" stroke="${INK}" stroke-width="15"/><path d="M-14 -20V-29A14 14 0 0 1 14 -29V-20" fill="none" stroke="${t.steelHi}" stroke-width="7"/></g>
      <g class="body">${body}<text class="num" y="9" text-anchor="middle">${i + 1}</text><g class="got"></g></g><circle class="led" cx="20" cy="-20" r="7"/></g>`;
  }

  // ---------- the big wheel in the middle ----------
  function wheel(w, u) {
    const t = T[w];
    if (w === 0) return ring(5, a => { const [x, y] = P(58, a), [p, q] = P(20, a); return `<path d="M${p} ${q}L${x} ${y}" stroke="${INK}" stroke-width="17"/><path d="M${p} ${q}L${x} ${y}" stroke="${t.hi}" stroke-width="8"/><circle cx="${x}" cy="${y}" r="10" fill="url(#${u}m)" ${o(4)}/>`; }, -90) + `<circle r="38" fill="none" stroke="${INK}" stroke-width="16"/><circle r="38" fill="none" stroke="${t.mid}" stroke-width="8"/><circle class="core" r="21" fill="url(#${u}m)" ${o()}/>`;
    if (w === 1) return ring(12, a => { const [x, y] = P(61, a), [p, q] = P(38, a - 9), [r, s] = P(38, a + 9); return `<path d="M${p} ${q}L${x} ${y}L${r} ${s}Z" fill="#f0b53c" ${o(4)}/>`; }) + `<circle r="41" fill="url(#${u}g)" ${o()}/><circle class="core" r="29" fill="#25a596" ${o(4)}/><path d="M-19 0Q0 -17 19 0Q0 15 -19 0Z" fill="#fff4d8" ${o(3)}/><circle r="7" fill="${INK}"/><path d="M-4 11Q-6 22 -14 22" fill="none" ${o(4)}/>`;
    if (w === 2) return ring(3, a => { const [x, y] = P(47, a); return `<circle cx="${x}" cy="${y}" r="17" fill="url(#${u}m)" ${o()}/><circle cx="${x}" cy="${y}" r="7" fill="${t.steelLo}"/>`; }, -90) + `<circle r="43" fill="url(#${u}m)" ${o()}/><circle r="33" fill="${t.steelLo}" ${o(4)}/>${ring(12, a => { const [x, y] = P(27, a); return `<circle cx="${x}" cy="${y}" r="2.6" fill="#7dfbe6"/>`; })}<circle class="core" r="18" fill="#38d9c2" ${o(4)}/>`;
    return ring(8, a => { const [x, y] = P(62, a), [p, q] = P(14, a); return `<path d="M${p} ${q}L${x} ${y}" stroke="${INK}" stroke-width="16"/><path d="M${p} ${q}L${x} ${y}" stroke="${t.hi}" stroke-width="7"/>`; }) + `<circle r="40" fill="none" stroke="${INK}" stroke-width="20"/><circle r="40" fill="none" stroke="${t.mid}" stroke-width="11"/><circle r="40" fill="none" stroke="${t.hi}" stroke-width="2.5" stroke-dasharray="14 17"/><circle class="core" r="18" fill="#e9b03f" ${o()}/><circle r="6" fill="${INK}"/>`;
  }

  // ---------- the vault is a cartoon character: a face in the wheel, rubber arms, gloves and shoes.
  // Its mood comes from data-mood on the svg: smug, laugh, worry, panic ----------
  const SKIN = [['#ffc93a', '#f09a20'], ['#2fd6b8', '#17a596'], ['#7fe9ff', '#3fb9ec'], ['#ff9d5c', '#ea7436']], SHOE = ['#ff3b52', '#2b7ff5', '#ff4fae', '#7b3fb0'];
  function face(w) {
    const [skin, shade] = SKIN[w], brow = (x, d) => `<path class="brow b${d}" d="M${x - 13} -40Q${x} -50 ${x + 13} -40" fill="none" ${o(7)}/>`;
    const eye = x => `<ellipse cx="${x}" cy="-15" rx="15" ry="21" fill="#fff" ${o(4)}/>`, pupil = x => `<ellipse cx="${x}" cy="-12" rx="6.5" ry="10" fill="${INK}"/><ellipse cx="${x - 2}" cy="-17" rx="2.6" ry="3.6" fill="#fff"/>`;
    const behind = [`<path d="M-24 38L0 46L24 38V60L0 50L-24 60Z" fill="#ff3b52" ${o(4)}/>`, `<path d="M-42 -20Q-30 -54 0 -54Q30 -54 42 -20L54 34L34 42H-34L-54 34Z" fill="#2b7ff5" ${o(4)}/><path d="M-46 0L-36 -2M-50 16L-38 12M46 0L36 -2M50 16L38 12" stroke="#ffc93a" stroke-width="6"/><path d="M-8 40H8L6 57Q0 62 -6 57Z" fill="#ffc93a" ${o(4)}/>`,
      `<path d="M-42 -12H-54V10H-42M42 -12H54V10H42" fill="#ff4fae" ${o(4)}/>`, `<path d="M40 -22L58 -34L54 -18L60 -6L42 -14Z" fill="#ff3b52" ${o(4)}/><circle cx="-43" cy="20" r="7" fill="none" stroke="${INK}" stroke-width="7"/><circle cx="-43" cy="20" r="7" fill="none" stroke="#ffd34f" stroke-width="3"/>`][w];
    const front = [`<path d="M0 12Q-8 4 -19 9Q-31 15 -38 5Q-37 24 -19 22Q-6 21 0 15Q6 21 19 22Q37 24 38 5Q31 15 19 9Q8 4 0 12Z" fill="#7a3a1c" ${o(4)}/>`,
      `<path d="M-40 -28Q0 -48 40 -28" fill="none" stroke="${INK}" stroke-width="11"/><path d="M-39 -28Q0 -48 39 -28" fill="none" stroke="#ffc93a" stroke-width="5"/>`, '',
      `<path d="M-41 -26L42 -10" ${o(5)}/><path d="M0 -26Q15 -36 32 -22Q36 6 16 9Q-3 8 0 -26Z" fill="${INK}"/><path d="M-43 -20Q-32 -54 0 -54Q32 -54 43 -20Q0 -42 -43 -20Z" fill="#ff3b52" ${o(4)}/><circle cx="-15" cy="-40" r="4.5" fill="#fff"/><circle cx="7" cy="-44" r="4.5" fill="#fff"/><circle cx="26" cy="-34" r="4.500" fill="#fff"/>`][w];
    return `<g transform="scale(1.3)"><g class="mug">${behind}<circle r="43" fill="${shade}" ${o(5)}/><ellipse cx="-3" cy="-4" rx="37" ry="36" fill="${skin}"/><ellipse cx="-29" cy="13" rx="8" ry="5" fill="#ff5f7a" opacity=".55"/><ellipse cx="29" cy="13" rx="8" ry="5" fill="#ff5f7a" opacity=".55"/>
      <g class="eyes">${eye(-14)}${eye(14)}<g class="look">${pupil(-13)}${pupil(13)}</g><path class="eyelid" d="M-29 -13A15 21 0 0 1 1 -13ZM-1 -13A15 21 0 0 1 29 -13Z" fill="${skin}" ${o(4)}/></g>${w === 1 || w === 3 ? '' : brow(-15, 1) + brow(15, 2)}${front}
      <g transform="translate(0 ${w === 0 ? 7 : 1})"><g class="m smug"><path d="M-19 15Q0 23 21 11Q18 32 1 32Q-14 32 -19 15Z" fill="#fff" ${o(4)}/><path d="M-6 19V30M7 19V30" ${o(2.5)}/><path d="M17 9L25 11" ${o(4)}/></g>
        <g class="m laugh"><path d="M-25 12Q0 18 25 12Q24 41 0 41Q-24 41 -25 12Z" fill="#8a1038" ${o(4)}/><path d="M-20 15Q0 20 20 15L18 22Q0 26 -18 22Z" fill="#fff"/><path d="M-14 35Q0 24 14 35Q0 42 -14 35Z" fill="#ff7a92"/></g>
        <g class="m worry"><path d="M-19 18Q-10 12 0 17T19 16V29Q10 33 0 29T-19 30Z" fill="#fff" ${o(4)}/><path d="M-9 15V30M1 17V29M10 17V31M-18 24Q-9 20 0 23T18 23" fill="none" ${o(2.5)}/></g>
        <g class="m panic"><ellipse cy="26" rx="14" ry="15" fill="#8a1038" ${o(4)}/><path d="M-9 35Q0 24 9 35Q0 43 -9 35Z" fill="#ff7a92"/></g></g>
      <path class="sweat" d="M41 -36Q51 -20 42 -16Q32 -19 41 -36Z" fill="#7fe0ff" ${o(3)}/><path class="sweat s2" d="M-41 -34Q-51 -18 -42 -14Q-32 -17 -41 -34Z" fill="#7fe0ff" ${o(3)}/></g></g>`;
  }
  function shoes(w) {
    const s = `<g transform="translate(96 212)"><g class="shoe"><path d="M0 -14V8" stroke="${INK}" stroke-width="22"/><path d="M-22 27Q-26 -4 4 -4Q50 -6 56 27Z" fill="${SHOE[w]}" ${o(6)}/><path d="M-24 28H58" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M-23 27H57" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M22 5Q36 6 42 15" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/></g></g>`;
    return `<g class="limb"><ellipse cy="240" rx="215" ry="15" fill="#2a1040" opacity=".35"/>${s}<g transform="scale(-1 1)">${s}</g></g>`;
  }
  function arms(w) {
    const hose = 'M0 0Q50 34 18 82', fingers = 'M-10 12L-13 27M2 14V31M13 11L17 26M-15 0L-28 9';
    const a = `<g transform="translate(${w === 3 ? 180 : 207} -6)"><g class="arm"><path d="${hose}" fill="none" stroke="${INK}" stroke-width="21" stroke-linecap="round"/><path d="${hose}" fill="none" stroke="${SKIN[w][0]}" stroke-width="11" stroke-linecap="round"/><g transform="translate(16 96) rotate(12)"><path d="${fingers}" stroke="${INK}" stroke-width="21" stroke-linecap="round"/><ellipse rx="19" ry="18" fill="#fff" ${o(5)}/><path d="${fingers}" stroke="#fff" stroke-width="11.5" stroke-linecap="round"/><path d="M-5 -6V4M5 -6V4" ${o(3)}/><rect x="-17" y="-25" width="34" height="13" rx="6.500" fill="#fff" ${o(5)}/></g></g></g>`;
    return `<g class="limb">${a}<g transform="scale(-1 1)">${a}</g></g>`;
  }

  // ---------- doors ----------
  const rivets = (n, r, s, c, from = 0) => ring(n, a => { const [x, y] = P(r, a); return `<circle cx="${x}" cy="${y}" r="${s}" fill="${c}" ${o(2.5)}/>`; }, from);
  function plate(w, u) {
    const t = T[w];
    if (w === 0) return `<circle r="176" fill="url(#${u}s)" ${o(6)}/><circle r="164" fill="url(#${u}m)" ${o(4)}/><circle r="148" fill="url(#${u}e)" ${o(5)}/>${ring(24, a => { const [x, y] = P(148, a - 2.6), [p, q] = P(148, a + 2.6), [r, s] = P(62, a); return `<path d="M${r} ${s}L${x} ${y}L${p} ${q}Z" fill="#ffc94f" opacity=".5"/>`; })}${rivets(24, 157, 4, t.hi, 7.5)}<circle r="78" fill="url(#${u}m)" ${o(5)}/><circle r="66" fill="${t.steelLo}" ${o(4)}/><path d="M-120 -112A164 164 0 0 1 -30 -161" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"/>`;
    if (w === 1) return `<circle r="176" fill="url(#${u}m)" ${o(6)}/><circle r="163" fill="none" stroke="${t.lo}" stroke-width="3"/>${ring(36, (a, i) => { const [x, y] = P(156, a - 4), [p, q] = P(156, a + 4), [r, s] = P(170, a + 4), [k, l] = P(170, a - 4); return `<path d="M${x} ${y}L${p} ${q}L${r} ${s}L${k} ${l}Z" fill="${['#17b3a1', '#ffc23a', '#dd4632', '#2468c4'][i % 4]}" ${o(2)}/>`; })}<circle r="149" fill="none" ${o(5)}/><circle r="141" fill="none" stroke="#2468c4" stroke-width="8"/><circle r="135" fill="none" stroke="#ffc23a" stroke-width="4"/><path d="M-60 -126L-46 -112L-58 -92M128 62L104 58L92 74M-134 40L-112 50" fill="none" stroke="${t.lo}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      ${ring(4, a => `<g transform="rotate(${a}) translate(0 -113)" fill="none" stroke="${t.lo}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".75"><path d="M-8 10L0 -10L8 10ZM-24 8V-6M-30 -6H-18M20 -6Q26 -12 32 -6Q26 0 20 -6"/></g>`, 45)}<circle r="79" fill="url(#${u}g)" ${o(5)}/><circle r="67" fill="${t.steelLo}" ${o(4)}/>`;
    if (w === 2) return `<polygon points="${poly(8, 184, 22.5)}" fill="url(#${u}m)" ${o(6)}/><polygon points="${poly(8, 163, 22.5)}" fill="url(#${u}s)" ${o(4)}/>${ring(8, a => `<g transform="rotate(${a})"><path d="M-46 -150H46" stroke="${t.steelLo}" stroke-width="7" stroke-linecap="round"/><path class="strip" d="M-40 -150H40" stroke="#ff5fbc" stroke-width="4" stroke-linecap="round"/></g>`)}${rivets(8, 170, 5, t.hi, 22.5)}<path d="M0 -168V-78M0 78V168" stroke="${INK}" stroke-width="6"/><path d="M-120 -40H-88M88 40H120M-110 -28H-88M88 28H110" stroke="${t.steelLo}" stroke-width="5" stroke-linecap="round"/><polygon points="${poly(8, 84, 22.5)}" fill="url(#${u}m)" ${o(5)}/><circle r="67" fill="${t.steelLo}" ${o(4)}/>`;
    // the chest front: lid and body are drawn apart so the lid can lift
    return '';
  }
  const chestPart = (top, u) => {
    const t = T[3], planks = top ? 'M-170 -66H170M-164 -112H164M-128 -150H128' : 'M-179 62H179M-179 112H179';
    const shape = top ? 'M-184 -8V-70C-184 -140 -140 -176 -90 -176H90C140 -176 184 -140 184 -70V-8Z' : 'M-184 -8H184V152Q184 172 164 172H-164Q-184 172 -184 152Z';
    const bands = top ? 'M-150 -10V-150M150 -10V-150' : 'M-150 -6V170M150 -6V170';
    return `<path d="${shape}" fill="url(#${u}m)" ${o(6)}/><g clip-path="url(#${u}c)"></g><path d="${planks}" stroke="${t.lo}" stroke-width="5" stroke-linecap="round"/><path d="${top ? 'M-120 -92H-60M40 -130H96M80 -88H128M-100 -34H-70' : 'M-120 36H-70M60 88H124M-90 140H-40M90 142H128'}" stroke="${t.lo}" stroke-width="3" stroke-linecap="round" opacity=".7"/>
      <g clip-path="url(#${u}c)"><path d="${bands}" stroke="${INK}" stroke-width="40"/><path d="${bands}" stroke="${t.steel}" stroke-width="30"/><path d="${bands}" stroke="${t.steelHi}" stroke-width="4" transform="translate(-9 0)" opacity=".8"/></g><path d="M-184 ${top ? -18 : 4}H184" stroke="${INK}" stroke-width="28"/><path d="M-181 ${top ? -18 : 4}H181" stroke="#dfa23a" stroke-width="18"/><path d="M-178 ${top ? -23 : -1}H178" stroke="#ffe08f" stroke-width="4"/>
      ${(top ? [-140, -105, -60] : [40, 90, 145]).map(y => `<circle cx="-150" cy="${y}" r="6" fill="${t.steelHi}" ${o(3)}/><circle cx="150" cy="${y}" r="6" fill="${t.steelHi}" ${o(3)}/>`).join('')}`;
  };

  function frame(w, u) {
    const t = T[w];
    if (w === 0) return `<rect x="-212" y="-212" width="424" height="424" rx="34" fill="url(#${u}s)" ${o(7)}/><rect x="-197" y="-197" width="394" height="394" rx="22" fill="none" stroke="${INK}" stroke-width="15"/><rect x="-197" y="-197" width="394" height="394" rx="22" fill="none" stroke="url(#${u}m)" stroke-width="9"/>${[0, 90, 180, 270].map(a => `<g transform="rotate(${a}) translate(-184 -184)"><path d="M0 0H58A58 58 0 0 1 0 58Z" fill="${t.mid}" ${o(4)}/><path d="M6 6L46 14M6 6L36 36M6 6L14 46" stroke="${t.lo}" stroke-width="4" stroke-linecap="round"/><circle cx="8" cy="8" r="8" fill="${t.hi}" ${o(3)}/></g>`).join('')}<circle r="187" fill="${t.steelLo}" ${o(6)}/>`;
    if (w === 1) { const c = ['#f5cd8c', '#ffdc9f', '#ebbd78', '#fad394']; let s = `<path d="M-214 214V-120Q-214 -214 -120 -214H120Q214 -214 214 -120V214Z" fill="#c98d4a" ${o(7)}/>`; for (let r = 0; r < 7; r++) for (let k = -1; k < 5; k++) { const x = -214 + k * 100 + (r % 2 ? 50 : 0), a = Math.max(x + 3, -208), b = Math.min(x + 97, 208); if (b - a > 14 && !(r === 0 && Math.abs((a + b) / 2) > 130)) s += `<rect x="${a}" y="${-208 + r * 60}" width="${b - a}" height="54" rx="8" fill="${c[(r * 3 + k + 5) % 4]}"/>`; } return s + `<circle r="193" fill="url(#${u}g)" ${o(6)}/><circle r="184" fill="#2a1638" ${o(5)}/>`; }
    if (w === 2) return `<path d="M-150 -214H150L214 -150V150L150 214H-150L-214 150V-150Z" fill="url(#${u}s)" ${o(7)}/><path d="M-143 -201H143L201 -143V143L143 201H-143L-201 143V-143Z" fill="none" stroke="#ffcf3f" stroke-width="13"/><path d="M-143 -201H143L201 -143V143L143 201H-143L-201 143V-143Z" fill="none" stroke="${INK}" stroke-width="11" stroke-dasharray="15 15"/><polygon points="${poly(8, 194, 22.5)}" fill="#14173a" ${o(6)}/>`;
    return `<path d="M-214 186Q-120 160 0 176Q130 160 214 188V214H-214Z" fill="#ffd98a" ${o(5)}/><path d="M-190 192Q-150 184 -110 196M60 190Q110 182 160 198" fill="none" stroke="#a87f3f" stroke-width="4" stroke-linecap="round"/><path d="M-178 -8V-64C-178 -134 -138 -168 -90 -168H90C138 -168 178 -134 178 -64V160H-178Z" fill="#2a1408" ${o(6)}/>`;
  }

  /* The whole vault. It is centred on 0,0 inside a 480 box.
     Classes on <svg> change it: final (wheel glows), opening, opened. Classes on .lock: active, solved. */
  function vault(w, n, lootKey) {
    const u = 'v' + (++uid) + '_', t = T[w], at = spots(n), R = w === 3 ? 122 : 114;
    const xy = at.map(a => P(R, a)), hole = [`<circle r="182"/>`, `<circle r="183"/>`, `<polygon points="${poly(8, 188, 22.5)}"/>`, `<path d="M-176 30V-64C-176 -132 -137 -166 -90 -166H90C137 -166 176 -132 176 -64V30Z"/>`][w];
    const rods = at.map((a, i) => { const [x, y] = P(64, a), [p, q] = P(R - 26, a); return `<g class="rod" data-rod="${i}"><path d="M${x} ${y}L${p} ${q}" stroke="${INK}" stroke-width="17"/><path class="fill" d="M${x} ${y}L${p} ${q}" stroke="${t.steelLo}" stroke-width="8"/></g>`; }).join('');
    const bolts = w === 3 ? '' : at.map((a, i) => `<g transform="rotate(${a})"><g class="bolt" data-bolt="${i}"><rect x="164" y="-13" width="38" height="26" rx="7" fill="url(#${u}m)" ${o(5)}/><path d="M172 -5H194" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/></g></g>`).join('');
    const locks = xy.map(([x, y], i) => lock(w, i, x, y, u)).join(''), hub = `<g class="hub"><g class="spin">${wheel(w, u)}</g>${face(w)}</g>`;
    const gear = `<g class="gear">${rods}${locks}${hub}</g>`;
    let door;
    if (w === 0) door = `<g class="door swing"><g>${plate(w, u)}</g>${gear}<g class="behind"><circle r="176" fill="url(#${u}s)" ${o(6)}/><circle r="140" fill="none" stroke="${t.mid}" stroke-width="22"/><circle r="70" fill="${t.lo}"/></g></g>`;
    if (w === 1) door = `<g clip-path="url(#${u}h)"><g class="door roll">${plate(w, u)}${gear}</g></g>`;
    if (w === 2) door = `<g clip-path="url(#${u}h)"><g class="door left"><g clip-path="url(#${u}a)">${plate(w, u)}</g></g><g class="door right"><g clip-path="url(#${u}b)">${plate(w, u)}</g></g></g>${gear}`;
    if (w === 3) door = `<g class="door body">${chestPart(false, u)}</g><g class="door lid">${chestPart(true, u)}</g>${gear}`;
    const leak = w === 3 ? '<path d="M-176 -7H176"/>' : w === 2 ? '<path d="M0 -166V-84M0 84V166"/>' : '<circle r="180"/>';
    const light = `<g class="leak" fill="none" stroke="${t.glow}" stroke-linecap="round"><g stroke-width="30" opacity=".22">${leak}</g><g stroke-width="17" opacity=".4">${leak}</g><g stroke-width="6" stroke="#fffbe0">${leak}</g></g>`;
    const inside = `<g class="inside" clip-path="url(#${u}h)">${w === 3 ? '' : `<circle r="190" fill="${['#c01c4a', '#2b55c8', '#5f34c8'][w]}"/>`}<g class="shine" ${w === 3 ? 'transform="translate(0 -60)"' : ''}><circle r="${w === 3 ? 170 : 200}" fill="url(#${u}r)"/><g class="rays">${ring(12, a => { const [x, y] = P(230, a - 7), [p, q] = P(230, a + 7); return `<path d="M0 0L${x} ${y}L${p} ${q}Z" fill="${t.glow}" opacity=".55"/>`; })}</g></g>
      ${w === 3 ? '' : `<ellipse cy="112" rx="120" ry="22" fill="#000" opacity=".3"/>`}<g class="loot"><g transform="${w === 3 ? 'translate(0 -48) scale(1.05)' : 'translate(0 6) scale(1.5)'}">${loot(lootKey || 'coins')}</g></g></g>`;
    return `<svg class="vault w${w}" data-mood="smug" viewBox="-240 -224 480 482" aria-hidden="true"><defs>${grad(u + 'm', t.hi, t.mid, t.lo)}${grad(u + 's', t.steelHi, t.steel, t.steelLo)}${grad(u + 'g', '#fff0a0', '#ffc93a', '#f09a20')}<radialGradient id="${u}e"><stop offset=".62" stop-color="#ff4a62"/><stop offset=".62" stop-color="#ee2d52"/></radialGradient><radialGradient id="${u}r"><stop offset="0" stop-color="${t.glow}"/><stop offset="1" stop-color="${t.glow}" stop-opacity="0"/></radialGradient><clipPath id="${u}h">${hole}</clipPath><clipPath id="${u}c"><path d="M-182 170V-70C-182 -139 -139 -173 -90 -173H90C139 -173 182 -139 182 -70V170Z"/></clipPath><clipPath id="${u}a"><path d="M-230 -230H0V230H-230Z"/></clipPath><clipPath id="${u}b"><path d="M230 -230H0V230H230Z"/></clipPath></defs>
      ${shoes(w)}<g class="frame">${frame(w, u)}</g>${inside}${door.replace(gear, light + gear)}${bolts}${arms(w)}</svg>`;
  }

  // ---------- treasures, each about 150 wide and centred on 0,0 ----------
  const coin = (x, y, r = 17) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .55}" fill="#ffd34f" ${o(4)}/><ellipse cx="${x}" cy="${y - 1}" rx="${r * .55}" ry="${r * .26}" fill="none" stroke="#b87a14" stroke-width="2.5"/>`;
  const pile = (x, n, y = 52) => Array.from({ length: n }, (_, i) => coin(x, y - i * 9)).join('');
  const spark = (x, y, s = 9) => `<path class="twinkle" d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z" fill="#fff"/>`;
  const jewel = (x, y, s, c, d) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 -14H22L34 0L0 34L-34 0Z" fill="${c}" ${o(4.5)}/><path d="M-34 0H34M-22 -14L-12 0L0 34L12 0L22 -14M-12 0L0 -14L12 0" fill="none" stroke="${d}" stroke-width="3" stroke-linejoin="round"/></g>`;
  const LOOT = {
    coins: () => pile(-52, 3) + pile(52, 4) + pile(-18, 7) + pile(20, 5) + `<g transform="translate(0 -28) rotate(-12)"><circle r="25" fill="#ffd34f" ${o(5)}/><circle r="17" fill="none" stroke="#b87a14" stroke-width="3"/><path d="M0 -10L3 -3L10 -3L4 2L7 10L0 5L-7 10L-4 2L-10 -3L-3 -3Z" fill="#b87a14"/></g>` + spark(48, -20) + spark(-50, 4, 7),
    bars: () => [[-34, 40], [34, 40], [0, 8]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M-32 16L-24 -8H24L32 16Z" fill="#f3b431" ${o()}/><path d="M-24 -8L-16 -20H16L24 -8Z" fill="#ffe48a" ${o()}/><path d="M-16 6H16" stroke="#b87a14" stroke-width="4" stroke-linecap="round"/></g>`).join('') + spark(26, -22, 11) + spark(-52, 14, 7),
    gem: () => `<g transform="translate(0 10)"><ellipse cy="44" rx="46" ry="12" fill="#a33b57" ${o()}/></g>` + jewel(0, 0, 1.75, '#4fe0a0', '#17805a') + spark(-26, -30, 12) + spark(36, 10, 8),
    piggy: () => `<path d="M-34 34V54H-18V38M18 38V54H34V34" fill="#e8879d" ${o()}/><ellipse cy="12" rx="54" ry="38" fill="#ffa9bb" ${o()}/><path d="M-40 -14L-46 -38L-22 -26ZM-8 -24L4 -40L14 -20Z" fill="#e8879d" ${o()}/><ellipse cx="-44" cy="14" rx="14" ry="12" fill="#e8879d" ${o()}/><path d="M-48 11V17M-40 11V17" ${o(4)}/><circle cx="-24" cy="-2" r="5" fill="${INK}"/><path d="M10 -26H30" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M53 6Q68 0 62 14Q56 22 68 24" fill="none" ${o()}/><circle cx="20" cy="-42" r="13" fill="#ffd34f" ${o(4)}/>` + spark(40, -8, 8),
    duck: () => `<path d="M-50 18Q-48 52 0 52Q54 52 54 10Q40 22 22 8Q30 -40 -8 -44Q-40 -42 -36 -10Q-52 0 -50 18Z" fill="#ffd34f" ${o()}/><path d="M-36 -22Q-62 -26 -60 -12Q-46 -4 -34 -10Z" fill="#ff8a3c" ${o()}/><circle cx="-16" cy="-24" r="6" fill="${INK}"/><circle cx="-18" cy="-26" r="2" fill="#fff"/><path d="M-10 22Q14 38 34 18" fill="none" stroke="#c98a10" stroke-width="5" stroke-linecap="round"/><path d="M-26 -42L-22 -62L-10 -50L0 -66L6 -48L20 -54L14 -34" fill="#f3b431" ${o(4)}/>` + spark(40, -30),
    mask: () => `<path d="M-48 52L-58 -8Q-56 -58 0 -60Q56 -58 58 -8L48 52Z" fill="#2b6fb5" ${o()}/><path d="M-52 20H-34M-54 -4H-34M34 20H52M34 -4H54M-46 -30L-30 -20M46 -30L30 -20" stroke="#ffd34f" stroke-width="7"/><path d="M-32 -22Q0 -42 32 -22V18Q24 44 0 48Q-24 44 -32 18Z" fill="#ffd34f" ${o()}/><path d="M-22 -4Q-13 -11 -4 -3Q-13 3 -22 -4ZM22 -4Q13 -11 4 -3Q13 3 22 -4Z" fill="#fff" ${o(3)}/><circle cx="-13" cy="-4" r="3.4" fill="${INK}"/><circle cx="13" cy="-4" r="3.4" fill="${INK}"/><path d="M0 0V16M-10 26Q0 33 10 26" fill="none" ${o(4)}/><path d="M-7 46H7L4 66H-4Z" fill="#2b6fb5" ${o(4)}/><circle cy="-46" r="7" fill="#e8553d" ${o(3)}/>` + spark(-40, -44) + spark(30, 34, 7),
    scarab: () => `<path d="M-26 -20L-54 -42M26 -20L54 -42M-34 6H-64M34 6H64M-28 32L-52 54M28 32L52 54" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><ellipse cy="12" rx="38" ry="44" fill="#25b5a4" ${o()}/><path d="M0 -20V55" ${o(4)}/><path d="M-32 -14Q0 -58 32 -14Q0 -2 -32 -14Z" fill="#ffd34f" ${o()}/><circle cx="-13" cy="-30" r="4" fill="${INK}"/><circle cx="13" cy="-30" r="4" fill="${INK}"/><circle cy="-56" r="13" fill="#e8553d" ${o()}/><path d="M-24 8Q-16 0 -10 8M24 8Q16 0 10 8" fill="none" stroke="#b5fff2" stroke-width="5" stroke-linecap="round"/>` + spark(-22, 30, 8) + spark(46, -14),
    chalice: () => `<path d="M-40 -48H40Q42 4 10 12V34Q28 38 30 54H-30Q-28 38 -10 34V12Q-42 4 -40 -48Z" fill="#ffc93f" ${o()}/><ellipse cy="-48" rx="40" ry="10" fill="#8a2947" ${o()}/><path d="M-41 -34Q-64 -34 -60 -14Q-54 2 -30 -4M41 -34Q64 -34 60 -14Q54 2 30 -4" fill="none" stroke="${INK}" stroke-width="7"/><path d="M-26 -30Q-26 -8 -12 0" fill="none" stroke="#fff3b8" stroke-width="6" stroke-linecap="round"/>` + jewel(8, -18, .42, '#e8553d', '#8d2415') + spark(34, -58) + spark(-36, 24, 7),
    catstatue: () => `<path d="M-40 56H40V44H-40Z" fill="#25a596" ${o()}/><path d="M-26 46Q-36 4 -16 -12L-22 -50L-6 -34H8L24 -50L18 -12Q36 6 28 46Z" fill="#ffc93f" ${o()}/><path d="M28 40Q54 34 44 8" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M28 40Q54 34 44 8" fill="none" stroke="#ffc93f" stroke-width="5" stroke-linecap="round"/><path d="M-13 -20L-4 -18M15 -20L6 -18M-3 -8L1 -5L5 -8" fill="none" ${o(4)}/><path d="M-17 4Q0 14 18 4" fill="none" stroke="#e8553d" stroke-width="8"/><circle cx="1" cy="12" r="5" fill="#fff" ${o(3)}/><path d="M0 26V46" ${o(4)}/>` + spark(-34, -30) + spark(38, -20, 7),
    orb: () => `<path d="M-34 54L-24 30H24L34 54Z" fill="#6d5bd0" ${o()}/><circle cy="-10" r="46" fill="#7be9ff" ${o()}/><path d="M-30 6Q-10 -12 4 4Q18 20 36 2Q30 34 0 36Q-24 34 -30 6Z" fill="#ff8fd0"/><path d="M-32 -4Q-12 -26 4 -10Q20 6 34 -10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cy="-10" r="46" fill="none" ${o()}/><path d="M-28 -30Q-20 -44 -6 -46" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>` + spark(18, -30, 10) + spark(50, -46, 8),
    robot: () => `<path d="M0 -50V-62" ${o(6)}/><circle cy="-66" r="7" fill="#ff6b5e" ${o(4)}/><rect x="-32" y="-50" width="64" height="46" rx="14" fill="#c9d8ea" ${o()}/><rect x="-23" y="-40" width="46" height="26" rx="10" fill="#1d2350"/><circle cx="-10" cy="-28" r="5" fill="#5dffd9"/><circle cx="10" cy="-28" r="5" fill="#5dffd9"/><path d="M-6 -19Q0 -15 6 -19" fill="none" stroke="#5dffd9" stroke-width="3" stroke-linecap="round"/><rect x="-26" y="2" width="52" height="42" rx="12" fill="#8fa3c8" ${o()}/><path d="M-28 12Q-56 8 -50 -14M28 12Q50 18 50 34" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M-14 44V56M14 44V56" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M0 32L-10 21Q-10 12 0 17Q10 12 10 21Z" fill="#ff6b5e" ${o(3)}/>` + spark(44, -46),
    flask: () => `<path d="M-14 -54H14V-18L46 40Q50 56 34 56H-34Q-50 56 -46 40L-14 -18Z" fill="#e6f6ff" ${o()}/><path d="M-26 8H26L42 40Q45 51 34 51H-34Q-45 51 -42 40Z" fill="#a45bea"/><path d="M-26 8Q-12 0 0 8T26 8" fill="#c98bff"/><circle cx="-12" cy="32" r="7" fill="#e3c4ff"/><circle cx="14" cy="24" r="5" fill="#e3c4ff"/><circle cx="8" cy="42" r="4" fill="#e3c4ff"/><path d="M-20 -56H20" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><circle cx="-4" cy="-70" r="6" fill="#c98bff" ${o(3)}/><circle cx="12" cy="-80" r="4" fill="#c98bff" ${o(3)}/>` + spark(36, -8),
    brain: () => `<path d="M-40 -40Q-40 -58 0 -58Q40 -58 40 -40V40H-40Z" fill="#bdf6ea" ${o()}/><path d="M-26 6Q-36 -10 -22 -20Q-18 -36 0 -30Q18 -38 24 -20Q36 -10 26 6Q18 18 0 14Q-18 18 -26 6Z" fill="#ff9fb8" ${o(4)}/><path d="M0 -28V12M-18 -14Q-10 -10 -12 0M18 -14Q8 -12 12 0" fill="none" stroke="#b8456a" stroke-width="4" stroke-linecap="round"/><circle cx="-8" cy="2" r="3.5" fill="${INK}"/><circle cx="8" cy="2" r="3.5" fill="${INK}"/><rect x="-46" y="36" width="92" height="20" rx="7" fill="#6d5bd0" ${o()}/><path d="M-30 -44V20" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/><path d="M-26 46H-6" stroke="#5dffd9" stroke-width="5" stroke-linecap="round"/>` + spark(46, -44),
    crown: () => `<path d="M-52 -26L-30 4L-20 -42L0 -4L20 -42L30 4L52 -26L42 44H-42Z" fill="#ffc93f" ${o()}/><path d="M-42 28H42" stroke="${INK}" stroke-width="4"/>${[[-52, -30], [-20, -46], [20, -46], [52, -30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#fff" ${o(4)}/>`).join('')}` + jewel(0, 14, .42, '#e8553d', '#8d2415') + `<circle cx="-24" cy="16" r="6" fill="#4fe0a0" ${o(3)}/><circle cx="24" cy="16" r="6" fill="#59b8ff" ${o(3)}/>` + spark(36, -10, 8) + spark(-36, -52, 8),
    skull: () => `<path d="M-46 -14Q-46 -58 0 -58Q46 -58 46 -14Q46 8 28 16V40Q0 52 -28 40V16Q-46 8 -46 -14Z" fill="#ffc93f" ${o()}/><circle cx="-18" cy="-12" r="13" fill="${INK}"/><circle cx="18" cy="-12" r="13" fill="${INK}"/>${jewel(-18, -13, .28, '#59ffcf', '#17805a')}${jewel(18, -13, .28, '#59ffcf', '#17805a')}<path d="M0 6L-6 16H6Z" fill="${INK}"/><path d="M-20 28H20M-10 22V36M0 22V38M10 22V36" ${o(4)}/><path d="M-30 -34Q-22 -46 -8 -48" fill="none" stroke="#fff3b8" stroke-width="7" stroke-linecap="round"/>` + spark(44, -44) + spark(-44, 30, 7),
    pearl: () => `<path d="M-60 4Q-60 -56 0 -56Q60 -56 60 4L0 18Z" fill="#ff9fb8" ${o()}/><path d="M0 14V-54M0 14L-34 -46M0 14L34 -46M0 14L-56 -18M0 14L56 -18" stroke="#c25c80" stroke-width="4"/><path d="M-62 10Q0 34 62 10Q56 52 0 54Q-56 52 -62 10Z" fill="#ff86a6" ${o()}/><circle cy="4" r="23" fill="#fff" ${o()}/><circle cx="6" cy="10" r="14" fill="#dbe9ff"/><circle cx="-7" cy="-4" r="6" fill="#fff"/>` + spark(24, -18, 10) + spark(-46, -44, 7),
    hoard: () => pile(-62, 4) + pile(62, 5) + pile(-34, 8) + pile(34, 7) + pile(0, 6) + `<g transform="translate(0 -34) scale(.72)">${LOOT.crown()}</g><g transform="translate(-52 -2) scale(.42)">${LOOT.chalice()}</g>` + jewel(50, 0, .6, '#59b8ff', '#1c5d99') + jewel(18, 40, .5, '#4fe0a0', '#17805a') + jewel(-22, 46, .45, '#ff6b8a', '#99213f') + spark(-20, -66, 10) + spark(66, -26, 10),
  };
  const loot = k => (LOOT[k] || LOOT.coins)();
  const DEFAULT_LOOT = [['coins', 'bars', 'gem', 'piggy', 'duck'], ['scarab', 'mask', 'chalice', 'catstatue'], ['orb', 'flask', 'robot', 'brain'], ['skull', 'pearl', 'crown', 'coins']];

  // ---------- small things ----------
  const star = on => `<svg class="star${on ? ' on' : ''}" viewBox="-26 -26 52 52" aria-hidden="true"><path d="M0 -21L6.5 -7.5L21 -6L10 4L13.5 19L0 11.5L-13.5 19L-10 4L-21 -6L-6.5 -7.5Z"/></svg>`;
  const stars3 = n => [1, 2, 3].map(i => star(i <= n)).join('');
  const icon = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${{
    back: 'M15 5L8 12L15 19', pause: 'M8 5V19M16 5V19', music: 'M9 18V6L19 4V16M9 18A2.5 2.5 0 1 1 6.500 15.500A2.500 2.500 0 0 1 9 18M19 16A2.500 2.500 0 1 1 16.500 13.500A2.500 2.500 0 0 1 19 16', sound: 'M4 9.500V14.500H8L13 19V5L8 9.500ZM16.500 9Q18.500 12 16.500 15M19 6.500Q22.500 12 19 17.500',
    shuffle: 'M3 7H7L16 17H21M18 14L21 17L18 20M3 17H7L10 13.500M13 10.500L16 7H21M18 4L21 7L18 10', clear: 'M6 6L18 18M18 6L6 18', hint: 'M9 17H15M10 20.500H14M12 3A6 6 0 0 0 8.500 13.800V15H15.500V13.800A6 6 0 0 0 12 3', key: 'M8 8.500A4 4 0 1 0 8 15.500A4 4 0 1 0 8 8.500M11.700 12H21V15.500M17 12V15', skip: 'M5 5L13 12L5 19ZM18 5V19', padlock: 'M6 11H18V20H6ZM8.500 11V8A3.500 3.500 0 0 1 15.500 8V11', check: 'M5 12.500L10 17.500L19 7' }[k]}"/></svg>`;
  // the little round door on the level map
  function mini(w, n, state) {
    const t = T[w], shape = w === 2 ? `<polygon points="${poly(8, 46, 22.5)}" fill="${t.mid}" ${o(4)}/><polygon points="${poly(8, 35, 22.5)}" fill="${t.steel}" ${o(3)}/>` : w === 3 ? `<path d="M-43 -4V-14Q-43 -40 -18 -40H18Q43 -40 43 -14V40H-43Z" fill="${t.mid}" ${o(4)}/><path d="M-43 -6H43" stroke="${INK}" stroke-width="10"/><path d="M-41 -6H41" stroke="#dfa23a" stroke-width="5"/><path d="M-31 -34V38M31 -34V38" stroke="${t.steel}" stroke-width="8"/>` : `<circle r="44" fill="${t.mid}" ${o(4)}/><circle r="34" fill="${t.steel}" ${o(3)}/>`;
    return `<svg viewBox="-50 -50 100 100" aria-hidden="true">${shape}${state === 'shut' ? `<path d="M-11 -2H11V14H-11ZM-6 -2V-8A6 6 0 0 1 6 -8V-2" fill="${t.hi}" ${o(4)}/>` : `<circle r="23" fill="${state === 'won' ? t.glow : '#fff6e0'}" ${o(3)}/><text y="8" text-anchor="middle">${n}</text>`}</svg>`;
  }

  window.ART = { glyph, word, vault, JEWELS, bg: w => SCENE.room(w, loot), star, stars3, icon, mini, loot, DEFAULT_LOOT, T };
})();
