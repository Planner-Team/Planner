export const getTextColor = (bgColor: string): string => {
  if(bgColor==="")return 'black'
  const color = bgColor?.replace('#', '');
if (color.length === 8) {
    const alpha = parseInt(color.substring(6, 8)) / 255;
    if (alpha) return 'black';
  }
  const r = parseInt(color?.substring(0, 2), 16);
  const g = parseInt(color?.substring(2, 4), 16);
  const b = parseInt(color?.substring(4, 6), 16);

  const brightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  return brightness > 0.5 ? 'black' : 'white';
};


export const getElementColor = (bgColor: string): string => {
  const hex = bgColor.slice(1);
  if (!/^[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$/.test(hex)) {
    return 'var(--background-color)';
  }

  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;

  if (brightness > 230) {
    return bgColor;
  }

  if (hex.length === 8) {
  const alpha = parseInt(hex.slice(6, 8));
  if (!isNaN(alpha) && alpha < 20) {
    return bgColor;
  }
  if (alpha > 230) {
    return bgColor.slice(0, 7) + '20'; // Too opaque, set to 20
  }
}

  return `#${hex.slice(0, 6)}20`;
};