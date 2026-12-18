// Offline artwork renderer. Run node scripts/render-steps.mjs after editing steps.txt.
import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import ts from 'typescript';
const catalog = readFileSync('src/lib/recipes/catalog.ts', 'utf8');
const { dishes } = await import(
  'data:text/javascript;base64,' +
    Buffer.from(
      ts.transpileModule(catalog, {
        compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
      }).outputText,
    ).toString('base64')
);
let seed = 1;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const group = (x, y, a, s, body) =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${body}</g>`;
const path = (d, c, w) =>
  `<path d="${d}" ${w ? 'fill="none" stroke="#' + c + '" stroke-width="' + w + '" stroke-linecap="round"' : 'fill="#' + c + '"'} />`;
const oval = (x, y, r, c, h = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="#${c}"/>`;
const rect = (x, y, w, h, r, c) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#${c}"/>`;
const ring = (r, c, w) => `<circle r="${r}" fill="none" stroke="#${c}" stroke-width="${w}"/>`;
const arc = (r, c, w) => path('M-' + r + ' 0A' + r + ' ' + r + ' 0 0 1 0 -' + r, c, w);
const cube = (c, side) =>
  path('M-23 -16L8 -23L24 -12V17L-7 24L-23 13Z', side) +
  path('M-23 -16L8 -23L24 -12L-6 -4Z', c) +
  path('M-23 -16L-6 -4V24L-23 13Z', 'fff7d69c') +
  path('M-21 -16L-6 -5L22 -12', 'fffef5a0', 2);
const coin = (r, c, center) =>
  oval(0, 3, r, '63270987') + oval(0, 0, r, c) + oval(0, 0, r * 0.8, center) + arc(r - 2, 'fffefa8c', 2);
const dots = (r, n, c) => repeat(n, (i) => group(0, 0, (i * 360) / n, 1, oval(r, 0, 4, c, 1.8)));
const leaf = (c, b) =>
  path('M0 32 Q-48 0 0 -42 Q46 0 0 32', c) +
  path('M0 32 Q-48 0 0 -42', 'ffffff28') +
  path('M0 39V-30M0 0L-12 -12M0 16L13 1', b, 2.5);
const bean =
  path('M-60 6 Q-13 -10 62 3', '265621', 13) +
  path('M-60 4 Q-13 -13 62 1', '77b133', 9) +
  path('M-58 1 Q-13 -16 59 -2', 'c6eb57', 2);
const toast =
  rect(-60, -60, 120, 132, 15, '8c3b12') +
  rect(-72, -76, 144, 60, 26, '8c3b12') +
  rect(-53, -64, 106, 128, 11, 'f3b64f') +
  rect(-65, -69, 130, 48, 20, 'ffcb65');
const pieces = {
  paneer: cube('fffbe3', 'e5b885'),
  crisp: cube('ed9e29', 'a84b12'),
  glazed: cube('bf5614', '7f2812'),
  potato: cube('ffe39a', 'e5ad47'),
  apple: cube('ffefaa', 'd84a1e'),
  soft: cube('f7d18a', 'c88736'),
  onion: cube('fff3db', 'd2a098'),
  gold: cube('f6bf5d', 'bb6421'),
  tomato: cube('ff6743', 'c4210c'),
  carrot: cube('ff9627', 'da5103'),
  ginger: cube('ffe69c', 'c88622'),
  avocado: cube('cde65a', '7ea125'),
  celery: cube('cdec78', '85af43'),
  peas: oval(0, 0, 12, '307218') + oval(-2, -2, 10, '8ec52c') + oval(-5, -6, 3, 'def380'),
  lentil: oval(0, 0, 10, 'da660f', 8) + oval(0, -2, 9, 'ffad38', 7),
  garlic: oval(0, 0, 20, 'ffe7a4', 12) + oval(0, 0, 10, 'e1b956', 4),
  seed: oval(0, 0, 7, '613613', 2),
  rice: oval(0, 0, 12, 'fffbea', 4),
  oat: oval(0, 0, 10, 'f2ce89', 6) + path('M-6 0L6 0', 'bb894c', 1.6),
  curd: oval(0, 1, 12, 'e4c89a', 9) + oval(0, 0, 11, 'fffdee', 8),
  cherry: coin(28, 'd22211', 'ff5735') + dots(15, 7, 'ffca59') + oval(0, 0, 7, 'ffae5a'),
  roast: coin(29, '882116', 'cd3516') + dots(16, 6, 'ff9e42'),
  scallion: ring(12, '368038', 6) + ring(9, 'c6e473', 2),
  radish: coin(30, 'dd1d42', 'fffce5'),
  lemon: coin(34, 'ffbe15', 'fff3b6') + dots(20, 8, 'ffce2c'),
  banana: coin(26, 'e8af4c', 'fff1bc') + dots(6, 3, 'c5994e'),
  cucumber: coin(30, '287e39', 'c3ed84') + dots(12, 8, 'fffad1'),
  kiwi: coin(26, '80a32a', 'b1db38') + dots(12, 12, '252a14') + oval(0, 0, 8, 'fffaac'),
  orange:
    coin(27, 'ffefa3', 'ff9313') +
    repeat(8, (i) => group(0, 0, i * 45, 1, path('M0 0L20 0', 'ffe59f', 2))),
  berry: coin(17, '242446', '3e4371') + dots(5, 5, '252034'),
  half:
    oval(0, 3, 55, 'eac797', 70) +
    oval(0, 0, 55, 'fffdf4', 70) +
    oval(0, 9, 34, 'ffb11f') +
    arc(26, 'ffda58', 5),
  bay: leaf('677528', 'c3bc4a'),
  greens: leaf('548c22', 'b3d43d'),
  spinach: leaf('196439', '71af3b'),
  chili:
    path('M-39 16Q0 15 34 -18Q50 0 20 15Q0 26 -39 16', 'cf1909') + path('M34 -12L46 -24', '38612b', 6),
  bean,
  seared: bean + path('M-41 0L-31 -2M9 -3L26 -2', '773111', 7),
  asparagus:
    rect(-7, -64, 14, 145, 6, '51972e') +
    oval(0, -64, 12, '33772c', 22) +
    path('M-3 -55V75', 'c0db57', 3),
  sprout: path('M-40 10Q0 -32 43 13', 'ffe3a6', 6) + oval(43, 13, 8, 'e8bc32', 5),
  shred: path('M-46 -10 Q3 15 46 -9', '92ba3a', 8) + path('M-46 -7 Q3 18 46 -6', 'cfea78', 3),
  cheese: rect(-31, -4, 62, 8, 2, 'ffdd74'),
  noodle:
    path('M-102 -9C-42 -86 17 90 99 -14', 'bf7127', 11) +
    path('M-102 -10C-42 -87 17 89 99 -15', 'ffe08b', 8),
  mushroom:
    path('M-9 0V24H9V0Q40 16 28 -10Q0 -48 -28 -10Q-40 16 -9 0', 'd69b62') +
    path('M-21 -3Q0 -22 21 -3', '73421d', 7),
  egg: oval(0, 0, 28, 'ffbf13', 18) + oval(-7, -8, 20, 'ffdc52', 13) + oval(13, 2, 11, 'ffed95'),
  toast: toast + repeat(35, () => oval(rand() * 90 - 45, rand() * 115 - 59, rand() * 4, 'c4772b')),
  spread: toast + rect(-49, -58, 98, 113, 17, 'fff7e4') + arc(36, 'efd9b7', 5),
  tortilla: coin(168, 'e3b468', 'ebc57f') + arc(117, 'ffe1a1', 8) + arc(72, 'd9a862', 5),
  pancake:
    coin(74, 'dc892c', 'ffdb85') +
    repeat(14, () => oval(rand() * 80 - 40, rand() * 80 - 40, 4, 'cb8731')),
  crumbs:
    coin(77, 'faf5eb', 'bd743d') +
    repeat(95, () =>
      group(0, 0, rand() * 360, 1, oval(Math.sqrt(rand()) * 55, 0, rand() * 6 + 2, 'eca74e')),
    ),
};
for (const [name, color] of Object.entries({
  chick: 'eeb467',
  golden: 'ed941f',
  spicy: 'cf5110',
  whitebean: 'fff4cf',
  peanut: 'ebaf6a',
})) {
  pieces[name] =
    oval(0, 2, 17, '9e4817', 16) +
    oval(0, -1, 17, color, 16) +
    oval(10, 6, 9, color, 8) +
    arc(11, 'ffffff65', 3);
}
const scales = {
  onion: 0.59,
  ginger: 0.35,
  soft: 0.65,
  carrot: 0.6,
  celery: 0.49,
  gold: 0.67,
  seed: 1,
  garlic: 0.74,
  scallion: 0.74,
};
function scatter(kind, n, r = 155, stretch = 1) {
  if (!pieces[kind]) throw Error(kind);
  return repeat(n, (i) => {
    const a = i * 2.4,
      radius = r * Math.sqrt(i / n),
      x = Math.cos(a) * radius,
      y = Math.sin(a) * radius * stretch;
    const turn = ['toast', 'spread', 'half', 'crumbs', 'tortilla', 'asparagus'].includes(kind)
      ? 0
      : rand() * 360;
    const size = (scales[kind] ?? 1) * (n === 1 ? 1 : 0.78 + rand() * 0.38);
    return group(x, y, turn, size, pieces[kind]);
  });
}
function render(scene) {
  const [dish, base, ...items] = scene.split(' ');
  const board = dish === 'd',
    pan = dish === 'p';
  let bg = rect(-400, -230, 800, 460, 0, pan ? 'ffdfb9' : 'bcd7c9');
  bg += group(
    -310,
    92,
    19,
    1,
    rect(-230, -390, 290, 750, 2, 'fffcf1') +
      repeat(8, (i) => rect(-220 + i * 40, -390, 18, 750, 0, 'dd453b55')) +
      repeat(19, (i) => rect(-230, -390 + i * 40, 290, 19, 0, 'dd453b55')),
  );
  bg += group(
    302,
    -65,
    13,
    1,
    rect(-12, 0, 24, 370, 9, '96401b') +
      rect(-10, 0, 16, 370, 8, 'd17b35') +
      oval(0, -36, 46, '99421a', 73) +
      oval(-1, -41, 46, 'dc8843', 73) +
      oval(0, -45, 34, 'a95123', 52) +
      arc(24, 'efb160', 3),
  );
  bg += group(319, -171, -44, 0.85, pieces.greens) + group(356, -137, 70, 0.7, pieces.greens);
  bg += group(-297, -99, -24, 0.95, coin(52, 'f6f0db', 'f3bf75') + scatter('seed', 39, 34));
  let body = '';
  if (board) {
    body =
      rect(-303, -155, 618, 352, 43, '46231644') +
      rect(-310, -174, 620, 356, 42, 'a65628') +
      rect(-310, -183, 620, 352, 42, 'e5a75d') +
      repeat(46, () =>
        rect(rand() * 310 - 270, rand() * 312 - 163, rand() * 140 + 80, rand() * 4, 2, 'b86e3233'),
      ) +
      '<rect x="-295" y="-168" width="590" height="322" rx="31" fill="none" stroke="#bd7439" stroke-width="4"/>';
    const foods = [base, ...items],
      size = foods.length;
    body += foods
      .map((k, i) => {
        const count = ['spread', 'toast', 'half', 'crumbs'].includes(k)
          ? 1
          : ['rice', 'lentil', 'oat'].includes(k)
            ? 112
            : ['peas', 'ginger', 'peanut', 'cheese', 'scallion'].includes(k)
              ? 44
              : [
                    'cherry',
                    'paneer',
                    'cucumber',
                    'lemon',
                    'radish',
                    'kiwi',
                    'orange',
                    'banana',
                    'roast',
                    'asparagus',
                  ].includes(k)
                ? 8
                : 18;
        return group(
          ((i + 0.5) / size - 0.5) * 540,
          0,
          rand() * 12 - 6,
          size === 4 ? 0.78 : 1,
          scatter(k, count, Math.min(93, 225 / size), size === 2 ? 1.15 : 1.58),
        );
      })
      .join('');
  } else {
    body = oval(6, 12, 207, '5224004d');
    if (pan)
      body +=
        rect(166, -25, 302, 50, 15, '382e31') +
        rect(200, -24, 46, 48, 5, 'ada9a0') +
        rect(254, -20, 166, 10, 5, 'ffffff19');
    body +=
      oval(0, 0, 205, pan ? '302929' : '25706d') +
      ring(199, pan ? '89827c' : 'f9f1dd', 5) +
      oval(0, 0, 188, pan ? '423b38' : 'ddd4bf') +
      oval(1, 5, 182, pan ? '353232' : 'fffaf1');
    if (base !== '-') {
      body += oval(0, 0, 179, base) + ring(174, '74260436', 8) + arc(164, 'fff3b049', 5);
      body += repeat(120, () =>
        group(0, 0, rand() * 360, 1, oval(Math.sqrt(rand()) * 164, 0, rand() * 3 + 1, '62180129')),
      );
      if (!items.length || pan)
        body += repeat(35, () =>
          group(
            0,
            0,
            rand() * 360,
            1,
            group(
              145 + rand() * 20,
              0,
              0,
              rand() * 0.8 + 0.4,
              oval(0, 0, 8, 'a133172e') + arc(6, 'fffac887', 3),
            ),
          ),
        );
      if (!items.length)
        body +=
          path(
            'M-111 32C-155 -57 -58 -127 52 -97C156 -67 115 72 22 68C-63 64 -71 -23 -11 -25',
            'fff6d547',
            10,
          ) + path('M-104 47C-54 133 72 135 115 53', '6a291226', 9);
    }
    for (const item of items) {
      const [k, amount] = item.split(':'),
        n = Number(amount);
      if (k === 'pancake')
        body += repeat(3, (i) => group(0, 0, 120 * i, 1, group(0, -91, 0, 1, pieces.pancake)));
      else if (items[0] === 'tortilla:1' && k !== 'tortilla') body += scatter(k, n, 110, 0.26);
      else
        body += scatter(
          k,
          n,
          k === 'noodle' ? 72 : ['bean', 'seared', 'asparagus'].includes(k) ? 103 : 155,
        );
    }
  }
  return Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="460" viewBox="-400 -230 800 460">' +
      bg +
      group(0, 0, board ? -4 : pan ? -12 : 0, 1, body) +
      '</svg>',
  );
}
mkdirSync('public/assets/steps', { recursive: true });
const cues = {};
let id;
for (const line of readFileSync('scripts/steps.txt', 'utf8').split('\n')) {
  if (!line || line.startsWith('#')) continue;
  if (line.startsWith('[')) {
    id = line.slice(1, -1);
    cues[id] = [];
    continue;
  }
  const [scene, text] = line.split(' | ');
  const i = cues[id].push(text);
  const dish = dishes.find((d) => d.id === id);
  if (!text || !dish || (scene === '-') !== (i === dish.steps.length)) throw Error(line);
  if (scene === '-') continue;
  seed = 1;
  const { data, info } = await sharp(render(scene))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let j = 0; j < data.length; j += 3) {
    const noise = rand() * 7 - 3;
    for (let k = j; k < j + 3; k++) data[k] = Math.max(0, Math.min(255, data[k] + noise));
  }
  await sharp(data, { raw: info })
    .webp({ quality: 76 })
    .toFile('public/assets/steps/' + id + '-' + i + '.webp');
}
for (const d of dishes) if (d.steps.length !== cues[d.id]?.length) throw Error(d.id);
writeFileSync('src/lib/recipes/step-cues.json', JSON.stringify(cues, null, 2) + '\n');
