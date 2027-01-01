// Desenhos originais em SVG: peças, adversários e ícones.
const PIECES = [null,
  `<path class="b" d="M24 20c7 0 5 7 8 11 4 6 2 11-8 11s-12-5-8-11c3-4 1-11 8-11z"/><circle class="b" cx="24" cy="14.5" r="7.5"/><circle class="h" cx="21.4" cy="12" r="2.3"/><path class="s" d="M17 36q7 4 14 0 0 4-7 4t-7-4z"/>`,
  `<path class="b" d="M15 41c-2-8 1-11 4-16-3 3-5 3-8 3-4 0-5-4-3-7l8-8 1-7c4 0 6 2 7 4 11-1 16 6 16 15 0 7-1 11-2 16-6 2-17 2-23 0z"/><path class="h" d="M24 10c9-1 14 4 15.500 11-4-5-8-7-14-7z"/><circle class="k" cx="19" cy="18" r="1.9"/><path class="l" d="M9.500 25q3 1 5-1M20 35q9 3 17 0"/>`,
  `<circle class="b" cx="24" cy="8.500" r="3.800"/><path class="b" d="M24 12c9 5 14 12 12 20-1.500 7-5 10-12 10s-10.500-3-12-10c-2-8 3-15 12-20z"/><path class="l w" d="M33 17l-8 10"/><path class="h" d="M19 20c-4 4-5 8-4 11 1-4 2-7 4-11z"/><path class="s" d="M14 35q10 5 20 0-2 5-10 5t-10-5z"/>`,
  `<path class="b" d="M10 9q0-2 2-2h4q2 0 2 2v2h3V9q0-2 2-2h2q2 0 2 2v2h3V9q0-2 2-2h4q2 0 2 2v9q0 5-5 6l2 13c0 4-5 5-11 5s-11-1-11-5l2-13q-5-1-5-6z"/><path class="s" d="M15 24q9 3 18 0l.6 4q-9.600 3-19.200 0z"/><path class="h" d="M13 13h5v3h-5z"/><path class="k" d="M21 42v-5q0-3 3-3t3 3v5z"/>`,
  `<path class="b" d="M6 13l9 6 3-11 6 8 6-8 3 11 9-6-6 22c-1 5-5 7-12 7s-11-2-12-7z"/><circle class="h" cx="24" cy="31" r="3.200"/><path class="s" d="M13 35q11 5 22 0-2 5-11 5t-11-5z"/><path class="h" d="M11 19l4 3 1 8z"/>`,
  `<path class="b" d="M21.500 4h5v4h4v5h-4v5h-5v-5h-4V8h4z"/><path class="b" d="M24 20c4-5 18-5 18 5 0 7-6 9-7 13-1 3-4 4-11 4s-10-1-11-4c-1-4-7-6-7-13 0-10 14-10 18-5z"/><path class="h" d="M10 25c0-4 5-5 8-3-4 0-6 2-6 6z"/><path class="s" d="M13 35q11 5 22 0-1 5-11 5t-11-5z"/>`];
const pieceSVG = v => `<svg viewBox="0 0 48 48" aria-hidden="true" class="${v > 0 ? 'white' : 'black'}">${PIECES[Math.abs(v)]}</svg>`;

// humor: calm, happy, sly, shock, sad, angry
let clipN = 0;
function eyes(x1, x2, y, r, mood, lid) {
  const one = (x, s) => {
    if (mood === 'happy') return `<path d="M${x - r} ${y + 1}q${r} ${-r * 1.7} ${r * 2} 0" fill="none" stroke="#1b2327" stroke-width="3.500" stroke-linecap="round"/>`;
    const R = mood === 'shock' ? r * 1.25 : r, pr = mood === 'shock' ? r * .3 : r * .5, cut = { calm: -.35, sly: -.05, angry: -.1, sad: -.2, shock: -9 }[mood];
    const tilt = mood === 'angry' ? s * 16 : mood === 'sad' ? -s * 16 : 0;
    return `<g class="eye"><circle cx="${x}" cy="${y}" r="${R}" fill="#fff"/><circle cx="${x + (mood === 'sly' ? 1.500 : 0)}" cy="${y + 1}" r="${pr}" fill="#1b2327"/>${cut > -9 ? `<clipPath id="lid${++clipN}"><circle cx="${x}" cy="${y}" r="${R + .8}"/></clipPath><g clip-path="url(#lid${clipN})"><rect x="${x - R - 1}" y="${y - R * 1.150}" width="${R * 2 + 2}" height="${R * (1.150 + cut)}" fill="${lid}" transform="rotate(${tilt} ${x} ${y})"/></g>` : ''}</g>`;
  };
  return one(x1, 1) + one(x2, -1);
}
function mouth(x, y, w, mood, c = '#3a1d1a') {
  if (mood === 'shock') return `<ellipse cx="${x}" cy="${y + 3}" rx="${w * .35}" ry="${w * .45}" fill="${c}"/>`;
  if (mood === 'happy') return `<path d="M${x - w} ${y}h${w * 2}q-2 ${w}-${w} ${w}t-${w}-${w}z" fill="${c}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/><path d="M${x - w * .5} ${y + w * .75}q${w * .5}-${w * .5} ${w} 0-${w * .5} ${w * .35}-${w} 0z" fill="#ff7d7d"/>`;
  const q = { calm: 2, sly: 6, sad: -7, angry: -4 }[mood];
  return `<path d="M${x - w} ${y + (q < 0 ? 4 : 0)}q${mood === 'sly' ? w * 1.500 : w} ${q} ${w * 2} ${mood === 'sly' ? -4 : 0}" fill="none" stroke="${c}" stroke-width="3.200" stroke-linecap="round"/>`;
}
const FACES = {
  teo: m => `<path d="M18 120q0-24 42-24t42 24z" fill="#58cc70"/><path d="M30 101q30 12 60 0v8q-30 12-60 0z" fill="#3ea556"/>
    <circle cx="32" cy="35" r="9" fill="#8a5636"/><circle cx="88" cy="35" r="9" fill="#8a5636"/><circle cx="32" cy="36" r="4.500" fill="#5e3722"/><circle cx="88" cy="36" r="4.500" fill="#5e3722"/>
    <path d="M28 54q0-26 32-26t32 26l3 30q0 22-35 22T25 84z" fill="#b97b4c"/><path d="M80 31q12 7 12 23l3 30q0 15-18 20 9-34 3-73z" fill="#a2683c"/>
    <path d="M34 78q0-16 26-16t26 16v8q0 16-26 16T34 86z" fill="#8a5636"/><path d="M46 69q6-5 10 0-1 6-5 6t-5-6zM64 69q4-5 10 0-1 6-5 6t-5-6z" fill="#3f2417"/>
    ${eyes(42, 78, 53, 7, m, '#b97b4c')}${mouth(60, 86, 11, m)}
    <ellipse cx="60" cy="19" rx="14" ry="12.500" fill="#ff9428"/><path d="M49 13q4-6 10-5-7 2-8 9z" fill="#ffc06b"/><path d="M60 8q2-8 12-6-2 8-12 6z" fill="#58cc70"/>`,
  zuca: m => `<path d="M16 120q2-30 40-30t42 30z" fill="#34444f"/><path d="M36 120q2-22 22-22t22 22z" fill="#fff3dc"/>
    <path d="M46 18q-8-10-4-16 8 4 10 12 0-10 7-13 4 8 0 17z" fill="#34444f"/><path d="M20 58q0-44 38-44t38 44q0 44-38 44T20 58z" fill="#34444f"/><path d="M28 66q0-26 28-26t30 26q0 30-28 30T28 66z" fill="#fff3dc"/>
    ${[36, 74].map(x => `<circle cx="${x}" cy="49" r="13" fill="#3db2ff"/>`).join('')}${eyes(36, 74, 49, 8, m, '#1b8ad6')}
    <path d="M38 64q16-14 40-8 30 6 30 24 0 8-6 10-6-10-26-12-38 0-38-14z" fill="#ff9f2e"/><path d="M88 60q20 7 20 20 0 8-6 10-3-5-9-8 4-12-5-22z" fill="#34444f"/><path d="M46 62q14-7 30-3-16 0-26 6z" fill="#ffd08a"/>
    ${m === 'happy' || m === 'shock' ? '<path d="M42 72q12 7 34 7 14 1 20 7-16 12-34 7-16-5-20-21z" fill="#e0771a"/><path d="M52 80q16 5 30 5-14 7-22 3z" fill="#ff7d7d"/>' : '<path d="M40 71q12 8 36 8 16 2 22 8-16 5-36 0-18-4-22-16z" fill="#e0771a"/>'}`,
  rita: m => `<path d="M16 120q0-26 44-26t44 26z" fill="#8e44cc"/><path d="M40 98l20 16 20-16 6 6-26 16-26-16z" fill="#c77dff"/>
    ${[28, 92].map(x => `<circle cx="${x}" cy="27" r="14" fill="#f2a93b"/><circle cx="${x}" cy="28" r="7.500" fill="#3b2a1c"/>`).join('')}
    <path d="M18 62q0-42 42-42t42 42q0 42-42 42T18 62z" fill="#f2a93b"/><path d="M84 27q18 11 18 35 0 30-22 39 16-36 4-74z" fill="#dd8f22"/>
    <g fill="none" stroke="#5c3a17" stroke-width="3.600" stroke-linecap="round"><path d="M52 27q-5 4-1 8M68 27q5 4 1 8M60 24v6M27 48q5-4 7 1M93 48q-5-4-7 1M25 66q6-2 6 4M95 66q-6-2-6 4M31 82q5-3 7 2M89 82q-5-3-7 2"/></g>
    ${eyes(43, 77, 55, 9, m, '#dd8f22')}<path d="M32 50l-5-6M88 50l5-6" stroke="#3b2a1c" stroke-width="3" stroke-linecap="round"/>
    <path d="M40 82q0-13 20-13t20 13-20 17-20-17z" fill="#fff3dc"/><path d="M52 70q8-4 16 0-1 8-8 9-7-1-8-9z" fill="#ff7d8f"/>${mouth(60, 85, 9, m)}
    <circle cx="20" cy="80" r="4.500" fill="#fff"/><circle cx="100" cy="80" r="4.500" fill="#fff"/>`,
  barao: m => `<path d="M18 120q2-22 42-22t42 22z" fill="#34444f"/><path d="M46 99h28l-14 21z" fill="#fff"/><path d="M60 108l-15-8v16zM60 108l15-8v16z" fill="#ff4b4b"/><circle cx="60" cy="108" r="4" fill="#c92f2f"/>
    <circle cx="38" cy="42" r="16" fill="#2fae74"/><circle cx="82" cy="42" r="16" fill="#2fae74"/><path d="M30 32h60v18l8 26q2 26-38 26T22 76z" fill="#2fae74"/><path d="M84 48l6 2 8 26q2 20-20 25 10-25 6-53z" fill="#239160"/>
    <path d="M20 78q0-16 40-16t40 16q0 22-40 22T20 78z" fill="#48c98d"/><circle cx="50" cy="68" r="2.800" fill="#1b6644"/><circle cx="70" cy="68" r="2.800" fill="#1b6644"/>
    ${eyes(38, 82, 42, 9.500, m, '#239160')}${m === 'shock' ? '' : '<circle cx="82" cy="42" r="12.500" fill="none" stroke="#ffc800" stroke-width="3"/><path d="M94 46q6 16 2 32" fill="none" stroke="#ffc800" stroke-width="1.800"/>'}
    <path d="M60 74q-9-5-15 1-5 4-9 0 3 8 12 6 8-1 12-5 4 4 12 5 9 2 12-6-4 4-9 0-6-6-15-1z" fill="#34444f"/>${mouth(60, 86, 15, m)}${m === 'shock' || m === 'happy' ? '' : '<path d="M42 87l3.500 6 3.500-6zM71 87l3.500 6 3.500-6z" fill="#fff"/>'}
    <path d="M36 27h48q3 0 3 3t-3 3H36q-3 0-3-3t3-3z" fill="#34444f"/><path d="M44 2h32l-2 26H46z" fill="#34444f"/><path d="M45 19h30l-.6 7H45.600z" fill="#ff4b4b"/>`,
  jabuti: m => `<path d="M6 120q0-62 54-62t54 62z" fill="#7a5230"/><path d="M14 120q0-54 46-54t46 54z" fill="#9a6b3f"/><g fill="#c9a15a"><path d="M20 92l12-10 9 8-4 14-15 2zM100 92L88 82l-9 8 4 14 15 2z"/></g>
    <path d="M40 120q-2-22 4-36h32q6 14 4 36z" fill="#8fa65a"/><path d="M44 104q16 8 32 0M43 113q17 8 34 0" fill="none" stroke="#6f8540" stroke-width="3" stroke-linecap="round"/>
    <path d="M26 52q0-36 34-36t34 36q0 38-34 38T26 52z" fill="#a9c06c"/><path d="M80 24q14 10 14 28 0 28-20 36 14-32 6-64z" fill="#8fa65a"/><g fill="#8fa65a"><circle cx="50" cy="25" r="3.500"/><circle cx="61" cy="22" r="2.600"/><circle cx="69" cy="28" r="3"/></g>
    ${eyes(43, 77, 50, 8.500, m, '#8fa65a')}<g fill="none" stroke="#5a4632" stroke-width="2.600"><circle cx="43" cy="51" r="12.500"/><circle cx="77" cy="51" r="12.500"/><path d="M55.500 49q4.500-3 9 0"/></g>
    <path d="M28 36q8-9 22-3-2 5-10 4t-12-1zM92 36q-8-9-22-3 2 5 10 4t12-1z" fill="#fff"/><circle cx="55" cy="67" r="1.800" fill="#5a6b33"/><circle cx="65" cy="67" r="1.800" fill="#5a6b33"/>${mouth(60, 75, 13, m)}
    ${m === 'happy' || m === 'shock' ? '' : '<path d="M52 84q8 3 16 0-1 15-8 18-7-3-8-18z" fill="#fff"/>'}`
};
const face = (id, mood = 'calm') => `<svg viewBox="0 0 120 120" aria-hidden="true">${FACES[id](mood)}</svg>`;

const ic = (d, x = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" class="ic" ${x}>${d}</svg>`;
const line = d => ic(`<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>`);
const ICON = {
  x: line('M5 5l14 14M19 5L5 19'), undo: line('M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3'), redo: line('M16 5l4 4-4 4M20 9H10a5 5 0 0 0 0 10h3'),
  prev: line('M15 5l-7 7 7 7'), next: line('M9 5l7 7-7 7'), check: line('M5 13l4.500 4.500L19 7'),
  flag: ic('<path d="M5 3v18" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/><path d="M7 4h12l-3 4.500L19 13H7z" fill="currentColor"/>'),
  bulb: ic('<path d="M12 2a7 7 0 0 0-4 12.700V17h8v-2.300A7 7 0 0 0 12 2z" fill="#ffc800"/><path d="M9 20h6" stroke="#ffc800" stroke-width="2.600" stroke-linecap="round"/>'),
  clock: ic('<circle cx="12" cy="12" r="10" fill="#bfd0df"/><path d="M12 12l4-4" stroke="#4a6475" stroke-width="2.600" stroke-linecap="round"/><circle cx="12" cy="12" r="2" fill="#4a6475"/>'),
  up: ic('<path d="M12 2l9 10h-5v9H8v-9H3z" fill="#58cc02"/>'), down: ic('<path d="M12 22l9-10h-5V3H8v9H3z" fill="#ff4b4b"/>'),
  star: ic('<path d="M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.9z" fill="currentColor" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/>'),
  bolt: ic('<path d="M14 2L4 14h6l-1 8 11-13h-7z" fill="#ffc800"/>'), fire: ic('<path d="M12 1c1 5 8 7 8 14a8 8 0 0 1-16 0c0-3 2-5 3-7l3 3c1-3 2-6 2-10z" fill="#ff9600"/><path d="M12 12c1 2 4 3 4 6a4 4 0 0 1-8 0c0-3 3-4 4-6z" fill="#ffe08a"/>'),
  elo: ic('<path d="M4 4h4v3h2V4h4v3h2V4h4v8l-3 2v3h2v4H5v-4h2v-3l-3-2z" fill="#00c48c"/>'),
  board: ic('<rect x="3" y="3" width="18" height="18" rx="4" fill="#00916a"/><path d="M3 7a4 4 0 0 1 4-4h5v9H3zM12 12h9v5a4 4 0 0 1-4 4h-5z" fill="#00dca0"/>'),
  target: ic('<circle cx="12" cy="12" r="10" fill="#ff5d5d"/><circle cx="12" cy="12" r="6.500" fill="#fff"/><circle cx="12" cy="12" r="3.200" fill="#ff5d5d"/>'),
  eye: ic('<path d="M2 12q10-13 20 0-10 13-20 0z" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.200" fill="currentColor"/>'),
  gear: line('M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500v5M8 14.500v5'),
  me: ic('<circle cx="12" cy="7.500" r="5.500" fill="#c77dff"/><path d="M2 22q0-9 10-9t10 9z" fill="#8e44cc"/>'),
  play: ic('<path d="M13 2c6 0 8 4 8 9 0 4-1 7-1 11H7c0-5 2-6 3-9-2 2-4 2-5 2-3 0-3-3-2-5l6-5z" fill="#00c48c"/><circle cx="11" cy="8" r="1.500" fill="#0d3b2e"/>')
};
const FLAME = `<svg viewBox="0 0 120 130" aria-hidden="true"><path d="M62 4c6 26 46 38 46 76a48 46 0 0 1-96 0c0-18 9-28 17-38l15 14c9-14 14-30 18-52z" fill="#ff9600"/><path d="M62 54c4 14 26 20 26 42a27 27 0 0 1-54 0c0-18 22-24 28-42z" fill="#ffc800"/><ellipse cx="61" cy="103" rx="13" ry="15" fill="#fff"/></svg>`;
