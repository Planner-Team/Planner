export function hexToRgb(hex: string): [number, number, number] {
  return [0, 2, 4].map(i => parseInt(hex.slice(1 + i, 3 + i), 16)) as [number, number, number];
}

export function hexToShort(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  if (r % 17 === 0 && g % 17 === 0 && b % 17 === 0) {
    return `#${(r / 17).toString(16)}${(g / 17).toString(16)}${(b / 17).toString(16)}`;
  }
  return hex;
}

export function hexToHue(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(v => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max === min) return 0;
  const d = max - min;
  if (max === r) return ((g - b) / d + (g < b ? 6 : 0)) * 60;
  if (max === g) return ((b - r) / d + 2) * 60;
  return ((r - g) / d + 4) * 60;
}

export function hslToHex(h: number, s: number, l: number): string {
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l / 100 - (s / 100) * Math.min(l / 100, 1 - l / 100) * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

export function alphaToHex(alpha: number): string {
  return alpha < 100 ? Math.round(alpha * 2.55).toString(16).padStart(2, '0') : '';
}

export function parseAlpha(hex: string): number {
  return hex.length === 9 ? parseInt(hex.slice(7, 9), 16) / 2.55 : 100;
}

export function isValidHex(hex: string): boolean {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex);
}

export function normalizeHex(hex: string): string {
  if (hex.startsWith('#') && hex.length === 4) {
    return `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
  }
  return hex;
}