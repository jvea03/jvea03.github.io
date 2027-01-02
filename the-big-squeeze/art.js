// The portraits and shop pictures in The Big Squeeze, drawn as SVG strings. WHO also describes everyone for models.js. Light comes from the top left.
const ART = (() => {
  const INK = '#2b1b3d';
  let uid = 0;
  // ---------- characters: a 120 x 150 box, feet at the bottom ----------
  // ears: round tri long flop tuft none antler | face: snout bill beak pig jowl gator bear | mark: mask discs stripes patch collar
  const WHO = {
    don: { fur: '#ffd21f', ears: 'none', face: 'bill', nose: '#f58a1f', suit: '#3a2a5c', pin: 1, tie: '#ee3d4f', hat: 'fedora', hc: '#3a2a5c', band: '#ffd21f' },
    rocco: { fur: '#9a9aa8', ears: 'round', face: 'snout', mark: 'mask', dark: '#4a4657', suit: '#ee3d4f', tie: '#fff', hat: 'cap', hc: '#7a3b2e' },
    gus: { fur: '#ffffff', ears: 'none', face: 'bill', nose: '#f58a1f', suit: '#2f7fc1', tie: '#ffd21f', hat: 'bowler', hc: '#2b1b3d', band: '#2f7fc1' },
    paulie: { fur: '#7f93b8', ears: 'none', face: 'beak', nose: '#efe6d2', mark: 'collar', dark: '#2fa58c', suit: '#7b4fb5', tie: '#ffd21f', hat: 'cap', hc: '#33415f' },
    cleo: { fur: '#33293f', ears: 'tri', face: 'snout', light: '#5a4b69', eye: '#b8f04a', suit: '#d4387f', tie: '#fff', hat: 'fedora', hc: '#fff', band: '#d4387f', whisk: 1 },
    bruno: { fur: '#d99a5b', ears: 'flop', face: 'jowl', light: '#f7e0c0', dark: '#8f5a2c', suit: '#26705f', tie: '#ffd21f', hat: 'bowler', hc: '#26705f', band: '#ffd21f' },
    frankie: { fur: '#efd9b0', ears: 'round', face: 'snout', mark: 'mask', dark: '#7a5236', suit: '#f58a1f', tie: '#2b1b3d', hat: 'goggles', hc: '#7a3b2e' },
    olive: { fur: '#a9714b', ears: 'tuft', face: 'beak', nose: '#f5b21f', mark: 'discs', light: '#f6e2c2', suit: '#4b6b2f', tie: '#ee3d4f', hat: 'visor', hc: '#2fa58c', specs: 1 },
    al: { fur: '#5fae4b', ears: 'none', face: 'gator', light: '#a8d977', dark: '#3c7f33', suit: '#2b1b3d', pin: 1, tie: '#ffd21f', hat: 'fedora', hc: '#ee3d4f', band: '#2b1b3d' },
    buns: { fur: '#f7ede6', ears: 'long', face: 'snout', nose: '#f27ba0', suit: '#f27ba0', tie: '#fff', hat: 'none', teeth: 1 },
    ribbits: { fur: '#7cc142', ears: 'eyes', face: 'wide', light: '#d3eb8e', suit: '#7a3b2e', tie: '#ffd21f', hat: 'none' },
    hamhock: { fur: '#f7a7b4', ears: 'flop', face: 'pig', nose: '#e9788d', dark: '#e9788d', suit: '#3a2a5c', pin: 1, tie: '#ee3d4f', hat: 'bowler', hc: '#3a2a5c', band: '#ee3d4f' },
    salty: { fur: '#ffffff', ears: 'none', face: 'beak', nose: '#f5b21f', suit: '#2f7fc1', tie: '#ee3d4f', hat: 'cap', hc: '#1f4f86' },
    cheeks: { fur: '#e8a24e', ears: 'round', face: 'snout', light: '#fff1d8', suit: '#2fa58c', tie: '#fff', hat: 'visor', hc: '#ee3d4f', cheeks: 1 },
    val: { fur: '#ea6a2c', ears: 'tri', face: 'snout', light: '#fff1e2', eye: '#ffe06a', suit: '#8c1d3f', tie: '#ffd21f', hat: 'fedora', hc: '#8c1d3f', band: '#ffd21f', whisk: 1 },
    fifi: { fur: '#f3c6e2', ears: 'flop', face: 'snout', dark: '#df95c6', suit: '#fff', tie: '#d4387f', hat: 'puff', hc: '#f3c6e2' },
    tux: { fur: '#2c3550', ears: 'none', face: 'beak', nose: '#f58a1f', mark: 'discs', light: '#fff', suit: '#1f2740', tie: '#ee3d4f', hat: 'bowler', hc: '#11172b', band: '#8fd8ee' },
    panda: { fur: '#ffffff', ears: 'round', face: 'bear', mark: 'patch', dark: '#2b2733', suit: '#26705f', tie: '#a8d977', hat: 'none', earc: '#2b2733' },
    ratsy: { fur: '#8a7a86', ears: 'round', face: 'snout', nose: '#f27ba0', suit: '#5b6b2f', tie: '#2b1b3d', hat: 'cap', hc: '#3c4420', teeth: 1, whisk: 1, earc: '#f2a9b8' },
    moose: { fur: '#8a5a38', ears: 'antler', face: 'bear', light: '#c79a6d', suit: '#b3392f', tie: '#ffd21f', hat: 'none' },
    cola: { fur: '#5b3a2a', ears: 'round', face: 'bear', light: '#c99a72', suit: '#16101f', pin: 1, tie: '#ee3d4f', hat: 'fedora', hc: '#16101f', band: '#ee3d4f', scar: 1 },
    law: { fur: '#8fb35a', ears: 'none', face: 'wide', light: '#cfe0a0', suit: '#e8edf2', tie: '#2f7fc1', hat: 'cap', hc: '#2f7fc1', specs: 1 },
  };
  function person(id, over) {
    const c = { ...WHO[id], ...over }, k = 'c' + ++uid, fur = c.fur, li = c.light || '#fff', dk = c.dark || INK, S = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
    const ear = {
      round: `<circle cx="34" cy="36" r="13" fill="${c.earc || fur}" ${S}/><circle cx="86" cy="36" r="13" fill="${c.earc || fur}" ${S}/><circle cx="34" cy="37" r="6" fill="${INK}33"/><circle cx="86" cy="37" r="6" fill="${INK}33"/>`,
      tri: `<path d="M27 52Q22 26 26 16Q42 22 53 36ZM93 52Q98 26 94 16Q78 22 67 36Z" fill="${fur}" ${S}/><path d="M32 40Q29 30 31 25Q39 29 43 35ZM88 40Q91 30 89 25Q81 29 77 35Z" fill="#f2a9b8"/>`,
      long: `<path d="M42 42Q24 12 34 1Q49 2 53 38ZM78 42Q96 12 86 1Q71 2 67 38Z" fill="${fur}" ${S}/><path d="M43 34Q33 14 37 8Q45 12 48 34ZM77 34Q87 14 83 8Q75 12 72 34Z" fill="#f7a7c0"/>`,
      tuft: `<path d="M30 50Q20 30 24 18Q40 26 50 32ZM90 50Q100 30 96 18Q80 26 70 32Z" fill="${fur}" ${S}/>`,
      antler: `<path d="M40 38Q14 38 6 12M16 30Q14 16 20 6M27 35Q28 22 34 14M80 38Q106 38 114 12M104 30Q106 16 100 6M93 35Q92 22 86 14" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M40 38Q14 38 6 12M16 30Q14 16 20 6M27 35Q28 22 34 14M80 38Q106 38 114 12M104 30Q106 16 100 6M93 35Q92 22 86 14" fill="none" stroke="#e8c48e" stroke-width="6.500" stroke-linecap="round"/><ellipse cx="27" cy="50" rx="11" ry="6" fill="${fur}" ${S}/><ellipse cx="93" cy="50" rx="11" ry="6" fill="${fur}" ${S}/>`,
      eyes: `<circle cx="42" cy="34" r="14" fill="${fur}" ${S}/><circle cx="78" cy="34" r="14" fill="${fur}" ${S}/>`,
    }[c.ears] || '';
    const flop = c.ears === 'flop' ? `<path d="M34 36Q14 38 15 66Q28 72 36 54ZM86 36Q106 38 105 66Q92 72 84 54Z" fill="${dk}" ${S}/>` : '';
    const mark = {
      mask: `<path d="M26 52Q44 42 60 54Q76 42 94 52Q96 68 78 68Q66 68 60 60Q54 68 42 68Q24 68 26 52Z" fill="${dk}"/>`,
      discs: `<ellipse cx="45" cy="56" rx="17" ry="18" fill="${li}"/><ellipse cx="75" cy="56" rx="17" ry="18" fill="${li}"/>`,
      patch: `<ellipse cx="45" cy="57" rx="12" ry="14" fill="${dk}" transform="rotate(24 45 57)"/><ellipse cx="75" cy="57" rx="12" ry="14" fill="${dk}" transform="rotate(-24 75 57)"/>`,
      collar: `<path d="M28 78Q60 96 92 78V100H28Z" fill="${dk}"/>`,
    }[c.mark] || '';
    const n = c.nose || INK, face = {
      snout: `<ellipse cx="60" cy="74" rx="19" ry="13" fill="${li}"/><path d="M53 66H67Q66 74 60 75Q54 74 53 66Z" fill="${n}"/><path d="M60 75V79Q55 85 48 81M60 79Q65 85 74 79" fill="none" ${S}/>`,
      bill: `<path d="M38 72Q60 58 82 72Q86 82 60 84Q34 82 38 72Z" fill="${n}" ${S}/><path d="M41 75Q60 80 80 73" fill="none" stroke="${INK}" stroke-width="2.500"/><path d="M46 70Q58 64 68 67" fill="none" stroke="#fff8" stroke-width="3" stroke-linecap="round"/>`,
      beak: `<path d="M49 66Q60 60 71 66Q69 82 60 88Q51 82 49 66Z" fill="${n}" ${S}/><path d="M53 74Q60 78 67 74" fill="none" stroke="${INK}" stroke-width="2.500"/>`,
      pig: `<ellipse cx="60" cy="72" rx="17" ry="12" fill="${n}" ${S}/><ellipse cx="54" cy="72" rx="3" ry="5" fill="${INK}"/><ellipse cx="66" cy="72" rx="3" ry="5" fill="${INK}"/><path d="M50 88Q62 92 72 85" fill="none" ${S}/>`,
      jowl: `<path d="M60 68Q44 64 34 78Q34 92 48 90Q56 90 60 82Q64 90 72 90Q86 92 86 78Q76 64 60 68Z" fill="${li}" ${S}/><path d="M51 62H69Q68 71 60 72Q52 71 51 62Z" fill="${INK}"/><path d="M42 82L45 74L49 83ZM71 83L75 74L78 82Z" fill="#fff" stroke="${INK}" stroke-width="2"/>`,
      gator: `<path d="M30 70Q60 56 90 70Q100 88 84 92Q60 98 36 92Q20 88 30 70Z" fill="${li}" ${S}/><path d="M30 80Q60 90 90 78" fill="none" ${S}/><path d="M36 82L40 90L44 84ZM50 85L54 93L58 86ZM66 85L70 92L74 84ZM80 82L83 88L86 80Z" fill="#fff" stroke="${INK}" stroke-width="1.500"/><circle cx="51" cy="70" r="2.500" fill="${INK}"/><circle cx="69" cy="70" r="2.500" fill="${INK}"/>`,
      wide: `<path d="M28 72Q60 62 92 72Q92 94 60 95Q28 94 28 72Z" fill="${li}"/><path d="M30 74Q58 88 90 71" fill="none" ${S}/><circle cx="55" cy="66" r="2" fill="${INK}"/><circle cx="65" cy="66" r="2" fill="${INK}"/>`,
      bear: `<ellipse cx="60" cy="77" rx="23" ry="16" fill="${li}"/><path d="M50 66Q60 62 70 66Q69 75 60 76Q51 75 50 66Z" fill="${INK}"/><path d="M60 76V80Q53 88 44 83M60 80Q66 87 76 81" fill="none" ${S}/>`,
    }[c.face];
    const ey = c.ears === 'eyes' ? 34 : 55, ex = c.ears === 'eyes' ? 18 : 15, lid = c.mark === 'mask' || c.mark === 'patch' ? dk : c.mark === 'discs' ? li : fur;
    const eyes = [-1, 1].map(d => `<g transform="translate(${60 + d * ex} ${ey})"><ellipse rx="7.500" ry="8.500" fill="${c.eye || '#fff'}" stroke="${INK}" stroke-width="2"/><circle cx="${1.5}" cy="1.500" r="3.800" fill="${INK}"/><circle cx="0" cy="0" r="1.300" fill="#fff"/><path class="lid" d="M-9 -1Q0 ${d * 0 - 4} 9 -1V-10H-9Z" fill="${lid}"/><path d="M-9 ${d < 0 ? -4 : 1}L9 ${d < 0 ? 1 : -4}" stroke="${c.mark === 'mask' || c.mark === 'patch' || id === 'cleo' ? '#fff' : INK}" stroke-width="3" stroke-linecap="round"/></g>`).join('');
    const hat = {
      fedora: `<path d="M34 34Q36 8 48 8Q56 7 60 13Q64 7 72 8Q84 8 86 34Z" fill="${c.hc}" ${S}/><path d="M35 27H85L87 37H33Z" fill="${c.band}"/><path d="M14 38Q60 24 106 38Q104 46 60 42Q16 46 14 38Z" fill="${c.hc}" ${S}/><path d="M42 22Q43 13 49 12" fill="none" stroke="#fff5" stroke-width="4" stroke-linecap="round"/>`,
      bowler: `<path d="M35 35Q34 8 60 8Q86 8 85 35Z" fill="${c.hc}" ${S}/><path d="M35 28H85V37H35Z" fill="${c.band}"/><path d="M24 34Q22 42 34 41H86Q98 42 96 34Q90 38 60 38Q30 38 24 34Z" fill="${c.hc}" ${S}/><path d="M43 22Q46 15 53 13" fill="none" stroke="#fff5" stroke-width="4" stroke-linecap="round"/>`,
      cap: `<path d="M30 38Q28 14 58 13Q92 12 92 36Q74 30 30 38Z" fill="${c.hc}" ${S}/><path d="M28 38Q20 47 32 47Q48 38 70 40Q60 30 28 38Z" fill="${c.hc}" ${S}/><circle cx="60" cy="13" r="3.500" fill="${INK}"/><path d="M40 26Q46 19 55 18" fill="none" stroke="#fff5" stroke-width="4" stroke-linecap="round"/>`,
      visor: `<path d="M31 38Q60 26 89 38V31Q60 18 31 31Z" fill="${INK}"/><path d="M24 42Q60 26 96 42Q96 48 60 43Q24 48 24 42Z" fill="${c.hc}" fill-opacity=".9" ${S}/>`,
      goggles: `<path d="M28 42Q30 14 60 14Q90 14 92 42Q60 30 28 42Z" fill="${c.hc}" ${S}/><circle cx="47" cy="31" r="10" fill="#8fd8ee" ${S}/><circle cx="73" cy="31" r="10" fill="#8fd8ee" ${S}/><path d="M42 30L48 25M68 30L74 25" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
      puff: `<g fill="${c.hc}" ${S}><circle cx="44" cy="28" r="14"/><circle cx="76" cy="28" r="14"/><circle cx="60" cy="18" r="16"/></g><path d="M50 14Q54 8 62 8" fill="none" stroke="#fffa" stroke-width="4" stroke-linecap="round"/>`,
    }[c.hat] || '';
    return `<svg viewBox="0 0 120 150" class="who" aria-hidden="true"><defs><clipPath id="${k}"><path d="M22 150Q20 104 42 95H78Q100 104 98 150Z"/></clipPath><clipPath id="${k}h"><path d="M24 58Q24 30 60 30Q96 30 96 58Q97 97 60 97Q23 97 24 58Z"/></clipPath></defs>
<path d="M22 150Q20 104 42 95H78Q100 104 98 150Z" fill="${c.suit}"/><g clip-path="url(#${k})">${c.pin ? '<path d="M30 90V150M38 90V150M82 90V150M90 90V150M74 90V150M46 90V150" stroke="#ffffff3d" stroke-width="1.500"/>' : ''}<path d="M44 92L60 132L76 92Z" fill="${c.suit === '#fff' ? '#f7e3ef' : '#fff'}"/><path d="M56 99H64L67 122L60 131L53 122Z" fill="${c.tie}"/><path d="M42 94L36 110L60 134L48 96ZM78 94L84 110L60 134L72 96Z" fill="${c.suit}" stroke="${INK}" stroke-width="2.500"/><path d="M76 94Q86 120 80 150H104V94Z" fill="${INK}" opacity=".22"/></g><path d="M22 150Q20 104 42 95H78Q100 104 98 150Z" fill="none" ${S}/><path d="M36 150Q34 134 37 124M84 150Q86 134 83 124" fill="none" stroke="${INK}" stroke-width="2.500" stroke-linecap="round"/>
<g class="head">${ear}<path d="M24 58Q24 30 60 30Q96 30 96 58Q97 97 60 97Q23 97 24 58Z" fill="${fur}"/>${c.cheeks ? `<circle cx="34" cy="78" r="15" fill="${li}" ${S}/><circle cx="86" cy="78" r="15" fill="${li}" ${S}/>` : ''}<g clip-path="url(#${k}h)">${mark}<path d="M84 26Q98 66 66 100H104V26Z" fill="${INK}" opacity=".13"/></g><path d="M24 58Q24 30 60 30Q96 30 96 58Q97 97 60 97Q23 97 24 58Z" fill="none" ${S}/>${flop}${c.teeth ? `<path d="M55 80H65V90H55ZM60 80V90" fill="#fff" stroke="${INK}" stroke-width="2"/>` : ''}${face}${c.whisk ? `<path d="M34 74L16 70M34 79L17 82M86 74L104 70M86 79L103 82" stroke="${id === 'cleo' ? '#fff' : INK}" stroke-width="2" stroke-linecap="round"/>` : ''}${eyes}${c.specs ? `<g fill="none" stroke="${INK}" stroke-width="3"><circle cx="45" cy="56" r="13"/><circle cx="75" cy="56" r="13"/><path d="M58 55H62"/></g>` : ''}${c.scar ? '<path d="M83 44L88 66M81 52L89 50M83 60L91 58" stroke="#f0b9a0" stroke-width="2.500" stroke-linecap="round"/>' : ''}${hat}</g></svg>`;
  }

  // ---------- small things, used inside the pictures below ----------
  const s = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  const lemon = (x, y, r, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${r / 10})"><path d="M-13 0Q-10 -2 -8 -5Q0 -12 8 -5Q10 -2 13 0Q10 2 8 5Q0 12 -8 5Q-10 2 -13 0Z" fill="#ffdc2b" stroke="${INK}" stroke-width="${30 / r}" stroke-linejoin="round"/><path d="M-5 -4Q-1 -7 3 -6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>`;
  const cup = (x, y, c = '#ffe45c') => `<g transform="translate(${x} ${y})"><path d="M-9 -20H9L6 0H-6Z" fill="#fff" ${s}/><path d="M-7.500 -13H7.500L6 -2H-6Z" fill="${c}"/><path d="M3 -20L8 -32" stroke="#ee3d4f" stroke-width="3" stroke-linecap="round"/></g>`;
  const pitcher = (x, y, c, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M18 -38Q36 -38 34 -22Q32 -10 18 -10" fill="none" ${s} stroke-width="6"/><path d="M-20 -52L-28 -46L-20 -40L-18 0H18L20 -50Z" fill="#e9f8fd" ${s}/><path d="M-19 -34H19L17 -2H-17Z" fill="${c}"/><circle cx="-6" cy="-22" r="6" fill="#fff8"/><circle cx="7" cy="-13" r="5" fill="#fff8"/><path d="M-12 -45L-11 -8" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`;
  // ---------- things you build: a 200 x 200 box, standing on y = 185 ----------
  const shade = '<ellipse cx="106" cy="184" rx="78" ry="13" fill="#2b1b3d" opacity=".22"/>';
  const awning = Array.from({ length: 8 }, (_, i) => `<path d="M${22 + i * 19.5} 12h19.500L${10 + (i + 1) * 22.5} 54q-11.250 17 -22.500 0Z" fill="${i % 2 ? '#fff' : '#ffdc2b'}" ${s}/>`).join('');
  const BUILT = {
    tree: `${shade}<path d="M88 184Q94 150 90 120H112Q108 150 118 184Z" fill="#8a5a38" ${s}/><path d="M104 122Q102 150 108 184H118Q108 150 112 122Z" fill="#2b1b3d" opacity=".2"/><path d="M34 98Q14 84 28 62Q26 34 56 32Q74 6 104 14Q138 4 152 34Q182 40 176 72Q190 98 162 112Q146 136 116 124Q92 140 70 122Q42 126 34 98Z" fill="#4d9e46" ${s}/><path d="M152 36Q180 42 174 72Q188 98 161 110Q146 134 116 122Q100 132 84 126Q138 112 140 72Q142 48 130 22Q146 24 152 36Z" fill="#2f7a3c"/><path d="M44 60Q46 46 60 42M76 28Q88 20 100 24" fill="none" stroke="#9bd86f" stroke-width="6" stroke-linecap="round"/>`,
    press: `${shade}<path d="M42 66V176M158 66V176" stroke="#7a4a2a" stroke-width="14" stroke-linecap="round"/><path d="M32 58H168V78H32Z" fill="#c98a4b" ${s}/><path d="M94 30H106V108H94Z" fill="#b9b2c6" ${s}/><path d="M94 44H106M94 52H106M94 86H106M94 94H106" stroke="${INK}" stroke-width="2"/><path d="M62 104H138V118H62Z" fill="#8f5a2c" ${s}/><path d="M56 112H144L138 160H62Z" fill="#e0a052" ${s}/><path d="M118 114H144L138 160H118Z" fill="#2b1b3d" opacity=".16"/><path d="M57 126H143M60 146H140" stroke="#6b5d7d" stroke-width="5"/><path d="M36 160H164V178H36Z" fill="#f4bd70" ${s}/><path d="M42 178V190M158 178V190" stroke="${INK}" stroke-width="6"/>`,
    shack: `${shade}<path d="M36 82H164V184H36Z" fill="#ff9dbb" ${s}/><path d="M136 84H164V184H136Z" fill="#2b1b3d" opacity=".14"/><path d="M22 88L100 22L178 88Z" fill="#fff" ${s}/><path d="M22 88q13 20 26 0q13 20 26 0q13 20 26 0q13 20 26 0q13 20 26 0q13 20 26 0Z" fill="#fff" ${s}/><path d="M52 118H92V184H52Z" fill="#7b4fb5" ${s}/><circle cx="84" cy="152" r="3.500" fill="#ffdc2b"/><path d="M106 112H150V144H106Z" fill="#fff7c4" ${s}/><path d="M128 112V144" ${s}/><g transform="translate(100 62)"><circle r="17" fill="#ee3d4f" ${s}/><path d="M0 0Q8 -8 0 -13M0 0Q11 4 12 -5M0 0Q3 12 11 9M0 0Q-9 9 -3 14M0 0Q-13 1 -11 9M0 0Q-8 -9 -12 -3" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`,
    ad: `${shade}<path d="M58 120V186M142 120V186" stroke="#4a3563" stroke-width="12" stroke-linecap="round"/><path d="M12 40H188V136H12Z" fill="#ee3d4f" ${s}/><path d="M24 52H176V124H24Z" fill="#8fd8ee" ${s}/><circle cx="72" cy="88" r="30" fill="#fff"/>${lemon(72, 88, 20, -12)}<g transform="translate(136 118) scale(1.7)">${cup(0, 0)}</g>${lemon(100, 24, 14, 8)}<path d="M36 140V150M78 140V150M122 140V150M164 140V150" ${s}/>`,
    stand: `<path d="M26 50V120M174 50V120" stroke="#c98a4b" stroke-width="9"/>${awning}<path d="M12 116H188V188H12Z" fill="#e0a052" ${s}/><path d="M12 140H188M12 164H188" stroke="#b97832" stroke-width="3"/><path d="M160 118H188V188H160Z" fill="#2b1b3d" opacity=".16"/><path d="M6 106H194V120H6Z" fill="#f4bd70" ${s}/><path d="M46 134H154V174H46Z" fill="#fff" ${s}/>${lemon(74, 154, 11, -10)}${lemon(100, 154, 11, 10)}${lemon(126, 154, 11, -10)}`,
  };
  const built = t => `<svg viewBox="0 0 200 200" class="thing" aria-hidden="true">${BUILT[t]}</svg>`;
  const item = k => `<svg viewBox="0 0 40 40" aria-hidden="true">${k === 'cup' ? cup(20, 38) : k === 'juice' ? pitcher(18, 38, '#ff7fa8', .66) : k === 'cola' ? `<path d="M20 4Q34 22 32 28Q30 37 20 37Q10 37 8 28Q6 22 20 4Z" fill="#a8327a" ${s}/>` : k === 'drop' ? `<path d="M20 4Q34 22 32 28Q30 37 20 37Q10 37 8 28Q6 22 20 4Z" fill="#ffdc2b" ${s}/>` : lemon(20, 20, 14)}</svg>`;
  const shoe = c => `<path d="M6 12H17L20 20Q33 21 35 31H5Z" fill="${c}" ${s}/><path d="M4 31H36V35H4Z" fill="#fff" ${s}/><path d="M19 19L15 22M23 21L19 25" ${s}/>`, coat = c => `<path d="M14 6H26L36 15L31 21L28 19V36H12V19L9 21L4 15Z" fill="${c}" ${s}/><path d="M20 8V36" ${s}/>`;
  const IRON = '#5c5675';
  const SPEC = {
    bomb: `${lemon(19, 23, 14, -14)}<path d="M26 11L30 5" ${s}/><path d="M31 1L33 5L37 5L34 8L36 12L31 10L27 12L28 8L25 5L30 5Z" fill="#ff9a2e" ${s}/>`,
    bat: `<path d="M5 31L27 5Q32 1 36 5Q39 9 35 13L10 36Z" fill="#d9a05c" ${s}/><path d="M5 31L10 36L15 31L9.500 26Z" fill="${INK}"/><circle cx="6" cy="35" r="3.500" fill="#a86a34" ${s}/><path d="M25 8L32 15" stroke="#d92b45" stroke-width="4"/>`,
    sauce: `<path d="M16 4H24V11Q30 14 30 20V37H10V20Q10 14 16 11Z" fill="#d92b45" ${s}/><path d="M15 3H25V9H15Z" fill="#3d8f4f" ${s}/><path d="M10 20H30V32H10Z" fill="#fff" ${s}/><path d="M20 21Q26 26 23 30H17Q14 27 18 25Q20 24 20 21Z" fill="#ff9a2e"/>`,
  }, special = k => `<svg viewBox="0 0 40 40" aria-hidden="true">${SPEC[k]}</svg>`;
  const ICON = { crew: '<path d="M4 25Q20 34 36 25Q36 20 29 20L27 9Q24 5 20 9Q16 5 13 9L11 20Q4 20 4 25Z"/><path d="M11 18Q20 23 29 18" class="cut"/>', gear: '<path d="M5 12H34V20H20L17 24H13L10 34H4L8 20H5Z"/><path d="M13 20Q20 22 18 27" class="cut"/>', raids: '<path d="M10 4H30V36H10Z"/><path d="M24 20H26M14 9H26M14 14H26" class="cut"/>', more: '<path d="M6 10H34M6 20H34M6 30H34" class="bar3"/>', pause: '<path d="M11 8V32M27 8V32" class="bar3"/>' }, icon = k => `<svg viewBox="0 0 40 40" class="icon" aria-hidden="true">${ICON[k]}</svg>`;
  const PERK = {
    bang: `<path d="M20 2L25 12L36 9L30 19L38 27L27 27L24 38L18 29L7 34L11 23L2 16L13 14Z" fill="#ff9a2e" ${s}/><path d="M20 13L23 19L28 20L23 23L21 29L17 23L12 21L17 18Z" fill="#ffdc2b"/>`,
    wide: `<circle cx="20" cy="20" r="16" fill="#ffdc2b" ${s}/><circle cx="20" cy="20" r="6" fill="#fff" ${s}/><path d="M20 10V4M20 30V36M10 20H4M30 20H36" ${s}/>`,
    quick: `<circle cx="20" cy="22" r="15" fill="#fff" ${s}/><path d="M20 13V22L27 25" fill="none" ${s}/><path d="M16 3H24" ${s}/>`,
    pouch: `<path d="M7 12H33L30 36H10Z" fill="#7b4fb5" ${s}/><path d="M5 6H35V14H5Z" fill="#9a6fd0" ${s}/><circle cx="20" cy="16" r="3" fill="#ffdc2b" ${s}/>`,
    soil: `<path d="M4 26Q20 18 36 26V36H4Z" fill="#8a5a38" ${s}/><path d="M20 24V13" ${s}/><path d="M20 15Q7 15 8 5Q19 5 20 15ZM20 13Q31 14 33 4Q22 3 20 13Z" fill="#58ab4c" ${s}/>`,
    double: `<g transform="translate(-6 0)">${cup(20, 37)}</g><g transform="translate(8 0)">${cup(20, 37)}</g>`,
    tips: `<path d="M10 14H30L33 20V35H7V20Z" fill="#cdeff8" ${s}/><path d="M11 8H29V14H11Z" fill="#ee3d4f" ${s}/><g fill="#ffdc2b" ${s}><circle cx="14" cy="29" r="5"/><circle cx="25" cy="29" r="5"/><circle cx="20" cy="23" r="5"/></g>`,
    kicks: shoe('#2fa58c'), roll: shoe('#7b4fb5'), coats: coat('#ffb03a'),
    packs: `<path d="M14 9Q14 4 20 4Q26 4 26 9" fill="none" ${s}/><rect x="7" y="9" width="26" height="28" rx="8" fill="#ee3d4f" ${s}/><rect x="12" y="22" width="16" height="11" rx="3" fill="#ffdc2b" ${s}/><path d="M12 16H28" ${s}/>`,
    pep: `<path d="M5 16H13L31 6V34L13 24H5Z" fill="#ffdc2b" ${s}/><path d="M10 24L13 35H18L16 26" fill="#ee3d4f" ${s}/><path d="M35 15V25" ${s}/>`,
    night: `<path d="M26 5A16 16 0 1 0 35 27A13 13 0 0 1 26 5Z" fill="#ffdc2b" ${s}/><circle cx="31" cy="12" r="2" fill="${INK}"/>`,
    rapid: `<path d="M23 3L8 23H18L15 37L32 16H21Z" fill="#ffdc2b" ${s}/>`,
    nozzle: `<path d="M3 15H22V27H3Z" fill="${IRON}" ${s}/><path d="M22 17L30 13V29L22 25Z" fill="#ffdc2b" ${s}/><path d="M34 15L37 13M34 21H38M34 27L37 29" ${s}/>`,
    towel: `<path d="M8 6H30V34H8Z" fill="#fff" ${s}/><path d="M8 12H30M8 28H30" stroke="#ff7fa8" stroke-width="4"/><path d="M8 6H30V34H8Z" fill="none" ${s}/>`,
    sacks: `<path d="M14 11Q2 22 6 31Q9 36 20 36Q31 36 34 31Q38 22 26 11Z" fill="#e0a052" ${s}/><path d="M12 5H28L26 11H14Z" fill="#c98a4b" ${s}/><path d="M24 19Q16 16 16 21Q16 24 20 24Q25 25 24 28Q22 31 16 29M20 16V33" fill="none" ${s}/>`,
  };
  const perk = k => `<svg viewBox="0 0 40 40" aria-hidden="true">${PERK[k]}</svg>`;
  const STEEL = '#b3aec6', WOOD = '#a65f33', at = (d, c) => `<path d="${d}" fill="${c}" ${s}/>`;
  const GUN = {
    pistol: at('M24 22H40L34 46H18Z', WOOD) + at('M22 12H48V26H26Z', STEEL) + at('M46 12H84V20H46Z', STEEL) + at('M34 11H54V27H34Z', IRON) + `<path d="M34 16H54M34 22H54M44 28Q44 36 36 34" fill="none" ${s}/>` + at('M78 7H83V12H78Z', IRON) + at('M20 12L16 5H24L27 12Z', IRON),
    pump: at('M4 24L26 14H36V26H30L8 40Z', WOOD) + at('M34 12H92V19H34Z', STEEL) + at('M34 19H92V26H34Z', STEEL) + at('M30 11H46V28H34Z', IRON) + at('M52 24H76V33H54Z', WOOD) + `<path d="M36 28Q38 37 45 28" fill="none" ${s}/>` + at('M80 11H84V27H80Z', '#f0bd3c'),
    hose: at('M2 18L24 14V24L6 34Z', WOOD) + at('M28 24H37L33 42H25Z', WOOD) + at('M22 12H60V26H24Z', IRON) + at('M60 15H94V21H60Z', STEEL) + at('M61 23H69L67 39H60Z', WOOD) + `<circle cx="48" cy="32" r="11" fill="${STEEL}" ${s}/><circle cx="48" cy="32" r="4" fill="${IRON}" ${s}/><path d="M66 12V24M71 12V24M76 12V24M81 12V24M38 12V8H44" fill="none" ${s}/>` + at('M88 13H97V23H88Z', IRON),
    balloon: at('M6 25Q6 8 23 8Q32 8 37 13Q42 9 50 10Q57 11 60 18H82V32H60Q57 39 50 40Q42 41 37 37Q32 42 23 42Q6 42 6 25Z', '#7a4028') + `<path d="M13 25Q13 15 23 15Q32 15 37 20Q44 16 50 18" fill="none" stroke="#b0714c" stroke-width="3" stroke-linecap="round"/>` + at('M20 38H28V45H20ZM46 36H54V43H46Z', '#f0bd3c') + at('M80 15H86V35H80Z', '#f0bd3c') + at('M86 18H97V32H86Z', IRON),
  };
  const gun = g => `<svg viewBox="0 0 100 50" aria-hidden="true">${GUN[g]}</svg>`;

  // Passers-by: friendly, no suits.
  const FOLK = ['buns', 'ribbits', 'cheeks', 'rocco', 'panda', 'moose', 'paulie', 'bruno', 'fifi'];
  const folkOf = n => { const c = ['#ff7fa8', '#2fa58c', '#f58a1f', '#2f7fc1', '#ee3d4f', '#7b4fb5'][n % 6]; return { ...WHO[FOLK[n % FOLK.length]], suit: c, tie: c, hat: 'none', pin: 0 }; };
  const goonOf = id => ({ ...WHO[id], hat: 'cap', hc: INK, suit: '#5d5470', tie: '#fff', pin: 0, scar: 0 });

  return { WHO, person, built, item, perk, special, icon, gun, folkOf, goonOf };
})();
