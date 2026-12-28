import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface IShot {
  png: Buffer;
  focus: { x: number; y: number };
}

interface IPlacedShot {
  left: number;
  top: number;
  width: number;
}

interface ILens {
  zoom: number;
  radius: number;
  angle?: number;
  shift?: number;
}

export const POPUP_WIDTH = 540;
const ROOT = resolve(import.meta.dirname, '..');

const readBase64 = (path: string): string =>
  readFileSync(resolve(ROOT, path)).toString('base64');

const toImage = (png: Buffer): string =>
  `data:image/png;base64,${png.toString('base64')}`;

const FONT_FACES = [
  ['latin-ext', 'U+0100-02BA, U+20A0-20AB'],
  ['latin', 'U+0000-00FF, U+2000-206F, U+20AC']
]
  .map(
    ([subset, range]) =>
      `@font-face { font-family: 'Public Sans'; font-weight: 400 800; src: url(data:font/woff2;base64,${readBase64(`src/styles/fonts/public-sans-${subset}.woff2`)}); unicode-range: ${range}; }`
  )
  .join('');

export const FLOOR =
  '<div class="stage"><div class="checks floor" style="--size: 120px"></div></div>';

export const ICON = `data:image/svg+xml;base64,${readBase64('design/icons/magnifier.svg')}`;

export const STYLES = `<style>
  ${FONT_FACES}
  * { box-sizing: border-box; margin: 0; }
  body { position: relative; overflow: hidden; background: var(--ground); color: #fff; font: 500 28px/1.36 'Public Sans'; font-variant-numeric: tabular-nums; }
  body > * { position: absolute; }
  h1 { font-weight: 800; letter-spacing: -0.032em; line-height: 1.02; text-wrap: balance; }
  .text p { margin-top: 26px; opacity: 0.88; text-wrap: pretty; }
  .checks { background: repeating-conic-gradient(#fff 0 25%, #d8131f 0 50%) 0 0 / calc(var(--size) * 2) calc(var(--size) * 2); }
  .stage { inset: 0; perspective: 620px; perspective-origin: 50% 20%; }
  .floor { position: absolute; top: 60%; left: -70%; right: -70%; height: 1100px; transform: rotateX(64deg); transform-origin: 50% 0; -webkit-mask-image: linear-gradient(transparent 1%, #000 17%); }
  .glow { left: 620px; top: 60px; width: 680px; height: 680px; border-radius: 50%; background: radial-gradient(#4f7cf0, transparent 68%); }
  .shot { border-radius: 14px; box-shadow: 0 40px 90px rgb(0 0 0 / 45%), 0 4px 14px rgb(0 0 0 / 30%); }
  .lens { border-radius: 50%; overflow: hidden; }
  .lens img { position: absolute; max-width: none; }
  .ring { border-radius: 50%; border: 24px solid #2459d8; box-shadow: 0 0 0 7px #fff, 0 34px 70px rgb(0 0 0 / 50%), inset 0 0 0 5px #fff, inset 0 14px 30px rgb(0 0 0 / 28%); }
  .handle { width: 190px; height: 54px; border-radius: 27px; background: #2459d8; box-shadow: 0 0 0 7px #fff, 0 24px 44px rgb(0 0 0 / 40%); transform-origin: 0 50%; }
  .badge { background: #d8131f; box-shadow: 0 0 0 9px #fff, 0 26px 50px rgb(0 0 0 / 40%); font-weight: 800; letter-spacing: -0.04em; text-align: center; }
</style>`;

export const drawShot = (
  { png }: IShot,
  { left, top, width }: IPlacedShot
): string =>
  `<img class="shot" src="${toImage(png)}" style="left: ${left}px; top: ${top}px; width: ${width}px">`;

export function drawLens(
  { png, focus }: IShot,
  { left, top, width }: IPlacedShot,
  { zoom, radius, angle = 45, shift = 0 }: ILens
): string {
  const scale = width / POPUP_WIDTH;
  const centerX = left + focus.x * scale + shift;
  const centerY = top + focus.y * scale;
  const circle = (extra: number) =>
    `left: ${centerX - radius - extra}px; top: ${centerY - radius - extra}px; width: ${(radius + extra) * 2}px; height: ${(radius + extra) * 2}px`;
  const handleStart = radius + 18;
  const radians = (angle * Math.PI) / 180;

  return `
    <div class="handle" style="left: ${centerX + Math.cos(radians) * handleStart}px; top: ${centerY + Math.sin(radians) * handleStart - 27}px; transform: rotate(${angle}deg)"></div>
    <div class="ring" style="${circle(24)}"></div>
    <div class="lens" style="${circle(0)}">
      <img src="${toImage(png)}" style="width: ${width * zoom}px; left: ${radius - focus.x * scale * zoom}px; top: ${radius - focus.y * scale * zoom}px">
    </div>`;
}

export const drawText = (
  title: string,
  text: string,
  { left = 72, top = 96, width = 560, size = 82 } = {}
): string =>
  `<div class="text" style="left: ${left}px; top: ${top}px; width: ${width}px"><h1 style="font-size: ${size}px">${title}</h1><p>${text}</p></div>`;
