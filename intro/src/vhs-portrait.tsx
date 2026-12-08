import { useCallback, useEffect, useRef } from 'react';
import portrait from '../../RAMS/resources/assets/rams-introduction-portrait.webp';

type Tape = { frame: HTMLCanvasElement; chroma: HTMLCanvasElement };

function prepareTape(image: HTMLImageElement): Tape | null {
  const frame = document.createElement('canvas');
  const chroma = document.createElement('canvas');
  frame.width = chroma.width = Math.min(420, image.naturalWidth);
  frame.height = chroma.height = Math.round(image.naturalHeight * frame.width / image.naturalWidth);
  const original = frame.getContext('2d', { willReadFrequently: true });
  const color = chroma.getContext('2d');
  if (!original || !color) return null;

  const { width, height } = frame;
  original.fillStyle = '#fff';
  original.fillRect(0, 0, width, height);
  original.drawImage(image, 0, 0, width, height);
  const pixels = original.getImageData(0, 0, width, height);
  const bleed = color.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = (y * width + x) * 4;
      const ahead = (y * width + Math.min(x + 4, width - 1)) * 4;
      const behind = (y * width + Math.max(x - 4, 0)) * 4;
      bleed.data[index] = pixels.data[ahead];
      bleed.data[index + 1] = pixels.data[index + 1];
      bleed.data[index + 2] = pixels.data[behind + 2];
      bleed.data[index + 3] = 255;
    }
  }
  color.putImageData(bleed, 0, 0);
  return { frame, chroma };
}

function drawTracking(context: CanvasRenderingContext2D, tape: Tape, time: number, duration: number) {
  const { width, height } = tape.frame;
  const tick = Math.floor(time / (1000 / 24));
  const strength = Math.sin(Math.PI * time / duration) ** 0.72;
  context.globalAlpha = 1;
  context.drawImage(tape.frame, 0, 0);

  // A split in horizontal sync passes through the image. Chroma carries across the disturbed rows.
  const tracking = Math.floor(height * (0.81 - time / duration * 0.6));
  const bandHeight = Math.ceil(height * 0.16);
  for (let row = 0; row < bandHeight; row += 2) {
    const y = tracking + row;
    const taper = Math.sin(Math.PI * row / bandHeight);
    const shift = Math.round(width * strength * taper * (0.047 * Math.sin(row * 0.19 + tick * 0.8) + 0.029));
    context.globalAlpha = 0.91;
    context.drawImage(tape.chroma, 0, y, width, 2, shift, y, width, 2);
  }

  // A shorter head-switching band hugs the bottom of the frame.
  const noiseTop = Math.floor(height * 0.94);
  const noiseHeight = Math.max(4, Math.floor(height * 0.023));
  context.globalAlpha = 0.7 * strength;
  context.drawImage(tape.chroma, 0, noiseTop, width, noiseHeight, -Math.round(width * 0.04), noiseTop, width, noiseHeight);
  for (let line = 0; line < 16; line++) {
    const x = (line * 97 + tick * (43 + line * 9)) % width;
    context.globalAlpha = (line % 3 === 0 ? 0.27 : 0.13) * strength;
    context.fillStyle = line % 3 === 0 ? '#dce5d2' : '#151324';
    context.fillRect(x, noiseTop + line % noiseHeight, 6 + line * 11 % 39, 1);
  }
  context.globalAlpha = 1;
}

export function VhsPortrait() {
  const photo = useRef<HTMLImageElement>(null);
  const artifact = useRef<HTMLCanvasElement>(null);
  const tape = useRef<Tape | null>(null);
  const frame = useRef(0);
  const stop = useCallback(() => {
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = 0;
    if (artifact.current) artifact.current.hidden = true;
  }, []);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => { if (preference.matches) stop(); };
    preference.addEventListener('change', update);
    return () => {
      preference.removeEventListener('change', update);
      stop();
    };
  }, [stop]);

  function play(figure: HTMLElement) {
    const image = photo.current;
    const canvas = artifact.current;
    if (!image?.naturalWidth || !canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const time = getComputedStyle(figure).getPropertyValue('--rams-motion-emphasis-duration').trim();
    if (!time.endsWith('s')) return;
    const duration = Number.parseFloat(time) * (time.endsWith('ms') ? 1 : 1000);
    if (!Number.isFinite(duration) || duration <= 0) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    const source = tape.current ?? prepareTape(image);
    if (!source) return;
    tape.current = source;

    stop();
    canvas.width = source.frame.width;
    canvas.height = source.frame.height;
    canvas.hidden = false;
    const start = performance.now();
    drawTracking(context, source, duration * 0.14, duration);

    const render = (now: number) => {
      const elapsed = now - start;
      if (elapsed >= duration) {
        stop();
        return;
      }
      drawTracking(context, source, Math.max(duration * 0.12, elapsed), duration);
      frame.current = requestAnimationFrame(render);
    };
    frame.current = requestAnimationFrame(render);
  }

  return <figure className="elyx-portrait"
    onPointerEnter={event => { if (event.pointerType === 'mouse') play(event.currentTarget); }}
    onPointerLeave={stop}>
    <img ref={photo} src={portrait} alt="Pablo Zárate" width="720" height="718" loading="lazy"
      onLoad={event => {
        const figure = event.currentTarget.parentElement;
        if (figure?.matches(':hover') && window.matchMedia('(hover: hover) and (pointer: fine)').matches) play(figure);
      }}/>
    <canvas ref={artifact} className="elyx-vhs-artifact" aria-hidden="true" hidden/>
  </figure>;
}
