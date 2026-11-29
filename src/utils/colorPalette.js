// Clean distinct colors for multi-target tracking on maps and lists
export const TARGET_COLORS = [
  { hex: '#2563EB', name: 'Blue', bg: 'bg-blue-600', text: 'text-blue-400', border: 'border-blue-500', rgb: '37, 99, 235' },
  { hex: '#059669', name: 'Emerald', bg: 'bg-emerald-600', text: 'text-emerald-400', border: 'border-emerald-500', rgb: '5, 150, 105' },
  { hex: '#DC2626', name: 'Crimson', bg: 'bg-red-600', text: 'text-red-400', border: 'border-red-500', rgb: '220, 38, 38' },
  { hex: '#D97706', name: 'Amber', bg: 'bg-amber-600', text: 'text-amber-400', border: 'border-amber-500', rgb: '217, 119, 6' },
  { hex: '#7C3AED', name: 'Violet', bg: 'bg-purple-600', text: 'text-purple-400', border: 'border-purple-500', rgb: '124, 58, 237' },
  { hex: '#DB2777', name: 'Pink', bg: 'bg-pink-600', text: 'text-pink-400', border: 'border-pink-500', rgb: '219, 39, 119' },
  { hex: '#0891B2', name: 'Cyan', bg: 'bg-cyan-600', text: 'text-cyan-400', border: 'border-cyan-500', rgb: '8, 145, 178' },
  { hex: '#65A30D', name: 'Lime', bg: 'bg-lime-600', text: 'text-lime-400', border: 'border-lime-500', rgb: '101, 163, 13' },
  { hex: '#EA580C', name: 'Orange', bg: 'bg-orange-600', text: 'text-orange-400', border: 'border-orange-500', rgb: '234, 88, 12' },
  { hex: '#4F46E5', name: 'Indigo', bg: 'bg-indigo-600', text: 'text-indigo-400', border: 'border-indigo-500', rgb: '79, 70, 229' },
  { hex: '#0D9488', name: 'Teal', bg: 'bg-teal-600', text: 'text-teal-400', border: 'border-teal-500', rgb: '13, 148, 136' },
  { hex: '#E11D48', name: 'Rose', bg: 'bg-rose-600', text: 'text-rose-400', border: 'border-rose-500', rgb: '225, 29, 72' },
];

export function getColorForIndex(index) {
  if (index < TARGET_COLORS.length) {
    return TARGET_COLORS[index];
  }
  // Generate deterministic HSL color for any index beyond predefined list
  const hue = (index * 137.5) % 360;
  const hex = hslToHex(hue, 85, 55);
  return {
    hex,
    name: `Target #${index + 1}`,
    bg: 'bg-slate-700',
    text: 'text-white',
    border: 'border-slate-500',
    rgb: hexToRgb(hex)
  };
}

export function getColorMapForNumbers(numbersList) {
  const map = {};
  numbersList.forEach((num, idx) => {
    map[num] = getColorForIndex(idx);
  });
  return map;
}

function hslToHex(h, s, l) {
  l /= 100;
  const a = s * Math.min(l, 1 - l) / 100;
  const f = n => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '100, 100, 100';
}
