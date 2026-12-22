// 전후 구조를 상자와 화살표로 그린다. 색과 글꼴은 theme.css의 그림 규칙을 따른다.
//
// 자료: { alt, before: { title, layers, edges }, after: { title, layers, edges } }
//   layers  왼쪽부터 한 줄씩 담은 상자 이름. '!이름'은 막힌 곳(빗금), '*이름'은 바꾼 곳(파랑),
//           '긴 이름|짧은 이름'은 휴대폰의 작은 그림에서 짧은 이름을 쓴다.
//   edges   ['줄.칸', '줄.칸', 모양]. 모양은 queue(밀린 요청), one(요청 하나), cut(끊김), both(양방향)
const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const r = (n) => Math.round(n * 10) / 10;
// 글꼴을 재지 않고 넉넉하게 어림한다.
const em = (c) => (/[가-힣]/.test(c) ? 0.9 : /[A-ZMW%+]/.test(c) ? 0.7 : /[a-z0-9]/.test(c) ? 0.57 : 0.32);
const textWidth = (s, size) => [...s].reduce((sum, c) => sum + em(c), 0) * size;

const SIZES = {
  /** 사례 옆 그림 */
  case: { W: 288, H: 150, font: 13, box: 46, gap: 14 },
  /** 첫 화면 표의 한 칸 */
  row: { W: 288, H: 118, font: 13, box: 46, gap: 14 },
  /** 첫 화면 표의 한 칸, 휴대폰에서 위에서 아래로 */
  stack: { W: 160, H: 134, font: 12.5, box: 34, gap: 10, down: true },
  /** 전체 사례 표의 글자 없는 그림 */
  thumb: { W: 72, H: 40, box: 14, gap: 4 },
};

const parse = (raw) => {
  const kind = raw[0] === '!' ? 'blk' : raw[0] === '*' ? 'chg' : '';
  const [name, short = name] = (kind ? raw.slice(1) : raw).split('|');
  return { kind, name, short };
};

/** 상자의 자리를 정한다. 여럿과 이어진 혼자뿐인 상자는 그만큼 길어진다. */
function place({ layers, edges }, size) {
  const { W, H, font, down } = SIZES[size];
  const boxes = layers.map((layer) => layer.map(parse));
  const most = Math.max(...boxes.map((layer) => layer.length));
  const wide = boxes.map((layer, i) => layer.length === 1 && edges.filter(([a, b]) => a === `${i}.0` || b === `${i}.0`).length > 1
    && [boxes[i - 1], boxes[i + 1]].some((next) => next?.length > 1));
  if (down) {
    boxes.forEach((layer, i) => layer.forEach((box, j) => {
      const { box: h, gap } = SIZES[size];
      const w = layer.length > 1 ? (W - 2 - gap * (layer.length - 1)) / layer.length : wide[i] ? W - 2 : textWidth(box.short, font) + 28;
      const x = layer.length > 1 ? 1 + j * (w + gap) : (W - w) / 2;
      Object.assign(box, { x, y: 1 + (i * (H - 2 - h)) / (boxes.length - 1), w, h, wide: wide[i] });
    }));
    return boxes;
  }
  const { gap, box: tallest } = SIZES[size];
  const each = size === 'thumb'
    ? (H - 2 - gap * (most - 1)) / most
    : Math.min(tallest, (H - 2 - gap * (most - 1)) / most);
  const full = each * most + gap * (most - 1);
  let widths;
  let space;
  if (size === 'thumb') {
    widths = boxes.map(() => (boxes.length > 2 ? 14 : 16));
    space = (W - 2 - widths.reduce((a, b) => a + b)) / (boxes.length - 1);
  } else {
    widths = boxes.map((layer) => Math.max(58, ...layer.map((box) => textWidth(box.name, font) + 20)));
    const left = W - 2 - widths.reduce((a, b) => a + b);
    space = Math.min(84, left / (boxes.length - 1));
    const spare = (left - space * (boxes.length - 1)) / boxes.length;
    widths = widths.map((w) => w + spare);
  }
  let x = 1;
  boxes.forEach((layer, i) => {
    const h = wide[i] ? full : size === 'thumb' && layer.length === 1 ? tallest : each;
    const top = (H - (h * layer.length + gap * (layer.length - 1))) / 2;
    layer.forEach((box, j) => Object.assign(box, { x, y: top + j * (h + gap), w: widths[i], h, wide: wide[i] }));
    x += widths[i] + space;
  });
  return boxes;
}

function line(from, to, shape, tone, size) {
  const down = SIZES[size].down;
  const on = tone === 'after' ? ' on' : '';
  const cut = shape.includes('cut');
  const middle = (box) => (down ? box.x + box.w / 2 : box.y + box.h / 2);
  const across = middle(from.wide ? to : from);
  const xy = (along, side) => (down ? `${r(across + side)} ${r(along)}` : `${r(along)} ${r(across + side)}`);
  const end = down ? from.y + from.h : from.x + from.w;
  const next = down ? to.y : to.x;
  if (size === 'thumb') return `<path class="ed${on}${cut ? ' cutl' : ''}" d="M${xy(end + 1.5, 0)}L${xy(next - 1, 0)}"/>`;
  const start = end + 3;
  const tip = next - 2;
  const both = shape.includes('both');
  let out = `<path class="ed${on}${cut ? ' cutl' : ''}" d="M${xy(both ? start + 6 : start, 0)}L${xy(tip - 6, 0)}"/>`
    + `<path class="hd${on}" d="M${xy(tip, 0)}L${xy(tip - 6, 3.6)}L${xy(tip - 6, -3.6)}Z"/>`;
  if (both) out += `<path class="hd${on}" d="M${xy(start, 0)}L${xy(start + 6, -3.6)}L${xy(start + 6, 3.6)}Z"/>`;
  const packet = (along) => {
    const [x, y] = (down ? [across - 3.5, along] : [along, across - 3.5]).map(r);
    return `<rect class="pk${on}" x="${x}" y="${y}" width="7" height="7" rx="1"/>`;
  };
  if (shape.includes('queue')) for (let i = 0; i < (down ? 3 : 4); i++) out += packet(tip - 14.5 - i * 10);
  if (shape.includes('one')) out += packet((start + tip) / 2 - 3.5);
  if (cut) {
    const [x, y] = xy((start + tip) / 2, 0).split(' ').map(Number);
    out += `<circle class="xb" cx="${x}" cy="${y}" r="8.5"/><path class="xx" d="M${r(x - 3.5)} ${r(y - 3.5)}l7 7m0 -7l-7 7"/>`;
  }
  return out;
}

function draw(box, size) {
  const { font, down } = SIZES[size];
  const at = (cls) => `<rect class="${cls}" x="${r(box.x)}" y="${r(box.y)}" width="${r(box.w)}" height="${r(box.h)}" rx="${font ? 4 : 2}"/>`;
  let out = at(box.kind ? `nd ${box.kind}` : 'nd') + (box.kind === 'blk' ? at('hatch') : '');
  if (!font) return out;
  const text = down ? box.short : box.name;
  const x = box.x + box.w / 2;
  const y = box.y + box.h / 2;
  if (box.kind === 'blk') {
    const w = textWidth(text, font) + 10;
    out += `<rect class="pl" x="${r(x - w / 2)}" y="${r(y - font * 0.85)}" width="${r(w)}" height="${r(font * 1.7)}" rx="2"/>`;
  }
  return `${out}<text class="nt${box.kind ? ` ${box.kind}` : ''}" x="${r(x)}" y="${r(y + font * 0.36)}" font-size="${font}" text-anchor="middle">${escape(text)}</text>`;
}

/** @param {'before' | 'after'} tone @param {'case' | 'row' | 'stack' | 'thumb'} size */
export function panel(data, tone, size, cls = '') {
  const { W, H } = SIZES[size];
  const part = data[tone];
  const boxes = place(part, size);
  const pick = (at) => at.split('.').reduce((list, i) => list[i], boxes);
  // 상자가 한 줄뿐이면 위아래 빈 곳을 줄인다. 전후 그림의 높이는 같게 둔다.
  const single = size === 'case' && [data.before, data.after].every(({ layers }) => layers.every((layer) => layer.length === 1));
  return `<svg${cls && ` class="${cls}"`} viewBox="0 ${single ? 20 : 0} ${W} ${single ? H - 40 : H}" aria-hidden="true">`
    + part.edges.map(([from, to, shape = '']) => line(pick(from), pick(to), shape, tone, size)).join('')
    + boxes.flat().map((box) => draw(box, size)).join('')
    + '</svg>';
}
