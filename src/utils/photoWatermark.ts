import { LINE_MAP } from '../data/constants';
import type { LineKey, PointPhoto } from '../types';

export function getCurrentCoords(): Promise<string | undefined> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve(undefined);
      return;
    }
    const timer = window.setTimeout(() => resolve(undefined), 2800);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        window.clearTimeout(timer);
        resolve(`${pos.coords.latitude.toFixed(5)}°N, ${pos.coords.longitude.toFixed(5)}°E`);
      },
      () => {
        window.clearTimeout(timer);
        resolve(undefined);
      },
      { enableHighAccuracy: true, timeout: 2500, maximumAge: 60000 }
    );
  });
}

export async function stampWatermarkedPhoto(
  file: File,
  meta: {
    line: LineKey;
    location: string;
    title: string;
    date: string;
    time: string;
  }
): Promise<PointPhoto> {
  const coords = await getCurrentCoords();
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Image load failed'));
    el.src = rawUrl;
  });

  // Resize for crisp PDF & fast IndexedDB storage
  const maxW = 1000;
  const scale = img.width > maxW ? maxW / img.width : 1;
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);

  const lineCfg = LINE_MAP[meta.line];
  const barH = Math.max(76, Math.round(h * 0.14));

  // Translucent dark navy strip at bottom
  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  ctx.fillRect(0, h - barH, w, barH);

  // Colored line accent bar on left edge of banner
  ctx.fillStyle = lineCfg.hex;
  ctx.fillRect(0, h - barH, Math.max(10, Math.round(w * 0.015)), barH);

  const padX = Math.max(20, Math.round(w * 0.03));
  const fBig = Math.max(15, Math.round(barH * 0.27));
  const fSmall = Math.max(12, Math.round(barH * 0.21));

  ctx.fillStyle = '#f8fafc';
  ctx.font = `700 ${fBig}px "Plus Jakarta Sans", Arial, sans-serif`;
  ctx.fillText(`NR/DLI · ADEN/TKD · ${lineCfg.label.toUpperCase()} · ${meta.location}`, padX, h - barH + fBig + 10);

  ctx.fillStyle = '#fde047';
  ctx.font = `600 ${fSmall}px "Plus Jakarta Sans", Arial, sans-serif`;
  const titleTrim = meta.title.length > 68 ? meta.title.slice(0, 65) + '...' : meta.title;
  ctx.fillText(titleTrim, padX, h - barH + fBig + fSmall + 20);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = `500 ${Math.max(11, fSmall - 1)}px "JetBrains Mono", monospace`;
  const bottomLine = `${meta.date} ${meta.time}${coords ? `  |  GPS: ${coords}` : '  |  GPS: N/A'}`;
  ctx.fillText(bottomLine, padX, h - 10);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.82);

  return {
    id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    dataUrl,
    caption: `${lineCfg.shortLabel} | ${meta.location} — ${meta.title.slice(0, 40)}`,
    timestamp: `${meta.date} ${meta.time}`,
    coords,
  };
}
