import { formatNumber } from './format';
import type { HeatmapSeries } from './insights';

/**
 * M4 回顾分享卡：用原生 Canvas 画一张 1080×1920 的竖版 PNG。
 * 卡片只包含：品牌名、一句温和的话、已走过 N 周 · 记录 M 天、
 * 最近 365 天心情像素图与生成日期——绝不包含出生日期、年龄细项、
 * 习惯名称或笔记内容；全程本地绘制，不发起任何网络请求。
 */

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1920;

/** 与 tokens.css 的五档心情配色保持一致（--color-heat-*）；Canvas 读不到 CSS 变量，只能镜像一份。 */
const CARD_COLORS = {
  paper: '#faf7f1',
  paperWarm: '#f5eee3',
  ink: '#2b2a28',
  inkSoft: '#5b564e',
  inkMuted: '#6e665b',
  clayDeep: '#8f4329',
  clay: '#c96f4a',
  amber: '#e09a5b',
  line: 'rgba(62, 52, 43, 0.14)',
  heatEmpty: '#e8e0d3',
  heatMood: ['#8fa9ba', '#aec3c4', '#d4d1b6', '#eac08f', '#df9568'],
} as const;

const FONT_SERIF =
  'Georgia, "Noto Serif SC", "Songti SC", "STSong", "Source Han Serif SC", "SimSun", serif';
const FONT_SANS =
  '"Segoe UI", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif';

/** 温和的话按日期轮换，同一天生成的卡片总说同一句。 */
const CARD_SENTENCES: ReadonlyArray<string> = [
  '慢慢来，走过的每一天都算数。',
  '日子不用每天都精彩，来了就记一笔。',
  '一步一步，恰好是你。',
  '把日子看得清楚一点，就不用着急。',
  '记录不是任务，是留给自己的小纸条。',
];

export function getCardSentence(date: Date): string {
  const start = new Date(date.getFullYear(), 0, 1);
  const dayOfYear = Math.floor(
    (date.getTime() - start.getTime()) / 86_400_000,
  );
  return CARD_SENTENCES[dayOfYear % CARD_SENTENCES.length];
}

/** 分享卡文件名：life-card-YYYYMMDD.png，按本地日期。 */
export function getCardFileName(date: Date): string {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `life-card-${year}${month}${day}.png`;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

/** 温和的一句话按最大宽度折行（最多 2 行，超出的部分省略）。 */
function wrapSentence(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  let current = '';
  for (const character of text) {
    const candidate = current + character;
    if (current !== '' && ctx.measureText(candidate).width > maxWidth) {
      lines.push(current);
      current = character;
      if (lines.length === 2) return lines;
    } else {
      current = candidate;
    }
  }
  if (current !== '') lines.push(current);
  return lines.slice(0, 2);
}

export interface ShareCardOptions {
  weeksWalked: number;
  loggedDays: number;
  /** 最近 365 天心情序列（复用面板像素图同一套分档）。 */
  moodSeries: HeatmapSeries;
  today: Date;
}

/**
 * 把 1080×1920 的卡片画到传入的 canvas 上。
 * canvas 尺寸固定为 CARD_WIDTH × CARD_HEIGHT（本身就是高清分辨率，
 * 预览时由 CSS 缩小显示，下载的 PNG 即为全尺寸），中文字体用系统衬线/无衬线回退。
 */
export function drawShareCard(
  canvas: HTMLCanvasElement,
  options: ShareCardOptions,
): void {
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { weeksWalked, loggedDays, moodSeries, today } = options;

  // 纸色底 + 顶部一条暖纸装饰带
  ctx.fillStyle = CARD_COLORS.paper;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  ctx.fillStyle = CARD_COLORS.paperWarm;
  ctx.fillRect(0, 0, CARD_WIDTH, 16);
  ctx.fillStyle = CARD_COLORS.amber;
  ctx.fillRect(0, 0, 240, 16);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // 品牌名
  ctx.fillStyle = CARD_COLORS.ink;
  ctx.font = `72px ${FONT_SERIF}`;
  ctx.fillText('人生周历', CARD_WIDTH / 2, 210);

  // 一句温和的话
  ctx.font = `36px ${FONT_SANS}`;
  ctx.fillStyle = CARD_COLORS.inkSoft;
  const lines = wrapSentence(
    ctx,
    getCardSentence(today),
    CARD_WIDTH - 280,
  );
  lines.forEach((line, index) => {
    ctx.fillText(line, CARD_WIDTH / 2, 320 + index * 56);
  });

  // 已走过 N 周 · 记录 M 天（两个大数字，衬线体）
  ctx.fillStyle = CARD_COLORS.inkMuted;
  ctx.font = `34px ${FONT_SANS}`;
  ctx.fillText('已走过', CARD_WIDTH / 2, 560);
  ctx.fillStyle = CARD_COLORS.clayDeep;
  ctx.font = `176px ${FONT_SERIF}`;
  ctx.fillText(formatNumber(weeksWalked), CARD_WIDTH / 2, 760);
  ctx.fillStyle = CARD_COLORS.ink;
  ctx.font = `56px ${FONT_SERIF}`;
  ctx.fillText('周', CARD_WIDTH / 2, 860);

  ctx.fillStyle = CARD_COLORS.inkMuted;
  ctx.font = `34px ${FONT_SANS}`;
  ctx.fillText('已记录', CARD_WIDTH / 2, 1050);
  ctx.fillStyle = CARD_COLORS.clayDeep;
  ctx.font = `176px ${FONT_SERIF}`;
  ctx.fillText(formatNumber(loggedDays), CARD_WIDTH / 2, 1250);
  ctx.fillStyle = CARD_COLORS.ink;
  ctx.font = `56px ${FONT_SERIF}`;
  ctx.fillText('天', CARD_WIDTH / 2, 1350);

  // 分隔细线
  ctx.strokeStyle = CARD_COLORS.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(220, 1450);
  ctx.lineTo(CARD_WIDTH - 220, 1450);
  ctx.stroke();

  // 最近 365 天心情像素图：与面板同一套五档配色
  ctx.fillStyle = CARD_COLORS.inkSoft;
  ctx.font = `32px ${FONT_SANS}`;
  ctx.fillText('最近 365 天的心情', CARD_WIDTH / 2, 1530);

  const cell = 14;
  const gap = 3;
  const pitch = cell + gap;
  const columns = Math.max(moodSeries.weekCount, 1);
  const gridWidth = columns * pitch - gap;
  const startX = Math.round((CARD_WIDTH - gridWidth) / 2);
  const startY = 1590;
  for (let index = 0; index < moodSeries.days.length; index += 1) {
    const day = moodSeries.days[index];
    const column = Math.floor((moodSeries.leadingBlankDays + index) / 7);
    const row = (moodSeries.leadingBlankDays + index) % 7;
    const x = startX + column * pitch;
    const y = startY + row * pitch;
    ctx.fillStyle =
      day.level === null
        ? CARD_COLORS.heatEmpty
        : CARD_COLORS.heatMood[day.level];
    roundRect(ctx, x, y, cell, cell, 4);
    ctx.fill();
  }

  // 底部：生成日期 + 品牌
  ctx.fillStyle = CARD_COLORS.inkMuted;
  ctx.font = `28px ${FONT_SANS}`;
  const dateText = `${today.getFullYear()} 年 ${today.getMonth() + 1} 月 ${today.getDate()} 日`;
  ctx.fillText(`生成于 ${dateText}`, CARD_WIDTH / 2, 1850);
  ctx.fillStyle = CARD_COLORS.clay;
  ctx.fillText('· 人生周历 ·', CARD_WIDTH / 2, 1892);
}
