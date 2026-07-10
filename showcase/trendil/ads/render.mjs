/**
 * TrendIL — генератор рекламных видео (TikTok/Reels/Stories)
 *
 * На каждый товар: вертикальный ролик 4K (2160x3840) 60fps, ~10.4 сек.
 * 5 сцен: хук → продукт → выгоды → соцдоказательство → цена+CTA.
 * Сцены рендерятся Chromium'ом (иврит, RTL, фирменный стиль),
 * движение (push-in/out) и монтаж со сменами кадра — ffmpeg.
 *
 *   node render.mjs                # все товары
 *   node render.mjs neck-fan ...   # только указанные
 *   FAST=1 node render.mjs         # 1080x1920 (быстрый предпросмотр)
 *
 * Требует: playwright-core + системный Chromium, ffmpeg в PATH.
 * Результат: ads/out/<id>.mp4
 */
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, 'out');
const TMP = path.join(OUT, '.frames');
mkdirSync(TMP, { recursive: true });

const FAST = !!process.env.FFAST || !!process.env.FAST;
const SCALE = FAST ? 1 : 2;               // deviceScaleFactor: 2 => 2160x3840
const W = 1080 * SCALE, H = 1920 * SCALE;
const FPS = 60;
const SCENE_SEC = 2.4, FADE = 0.35;       // 5*2.4 - 4*0.35 = 10.6s

const catalogSrc = readFileSync(path.join(__dirname, '..', 'catalog.js'), 'utf8');
const ids = [...catalogSrc.matchAll(/^\s*id:\s*'([^']+)'/gm)].map((m) => m[1]);
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : ids;

const exe = process.env.CHROMIUM || '/opt/pw-browsers/chromium';
const browser = await chromium.launch({ executablePath: exe });
const page = await browser.newPage({
  viewport: { width: 1080, height: 1920 },
  deviceScaleFactor: SCALE,
});

const tpl = 'file://' + path.join(__dirname, 'template.html');

for (const id of wanted) {
  if (!ids.includes(id)) { console.warn(`skip: неизвестный товар "${id}"`); continue; }
  const t0 = Date.now();
  const stills = [];
  for (let s = 1; s <= 5; s++) {
    await page.goto(`${tpl}?product=${id}&scene=${s}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(120);
    const f = path.join(TMP, `${id}-${s}.png`);
    await page.screenshot({ path: f });
    stills.push(f);
  }

  // Движение: чередуем push-in / push-out, склейка через xfade.
  const D = Math.round(SCENE_SEC * FPS);
  const zooms = stills.map((_, i) =>
    i % 2 === 0
      ? `z='min(1+0.10*on/${D},1.10)'`                    // push-in
      : `z='max(1.10-0.10*on/${D},1.0)'`                  // push-out
  );
  const pre = stills.map((_, i) =>
    `[${i}:v]scale=${W}:${H},zoompan=${zooms[i]}:d=${D}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=${W}x${H}:fps=${FPS},setsar=1[v${i}]`
  );
  const trans = ['fade', 'slideup', 'circleopen', 'fadeblack'];
  let chain = '', prev = 'v0';
  for (let i = 1; i < stills.length; i++) {
    const out = i === stills.length - 1 ? 'vout' : `x${i}`;
    const offset = (SCENE_SEC * i - FADE * i).toFixed(2);
    chain += `;[${prev}][v${i}]xfade=transition=${trans[(i - 1) % trans.length]}:duration=${FADE}:offset=${offset}[${out}]`;
    prev = out;
  }
  const filter = pre.join(';') + chain;

  const outFile = path.join(OUT, `${id}.mp4`);
  // Каждый PNG подаётся одним кадром: zoompan размножает его ровно в D кадров сцены.
  const args = [
    '-y', ...stills.flatMap((f) => ['-i', f]),
    '-filter_complex', filter, '-map', '[vout]',
    '-r', String(FPS), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outFile,
  ];
  execFileSync('ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'] });
  const sec = ((Date.now() - t0) / 1000).toFixed(0);
  console.log(`✓ ${id}.mp4  (${W}x${H}@${FPS}, ${sec}s)`);
}

await browser.close();
rmSync(TMP, { recursive: true, force: true });
console.log('\nГотово →', OUT);
