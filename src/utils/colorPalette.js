// Curated distinct vibrant neon & tactical colors for multi-number tracking
export const TARGET_COLORS = [
  { hex: '#3B82F6', name: 'Electric Blue', bg: 'bg-blue-500', text: 'text-blue-400', border: 'border-blue-500', rgb: '59, 130, 246' },
  { hex: '#10B981', name: 'Emerald Green', bg: 'bg-emerald-500', text: 'text-emerald-400', border: 'border-emerald-500', rgb: '16, 185, 129' },
  { hex: '#EF4444', name: 'Crimson Red', bg: 'bg-red-500', text: 'text-red-400', border: 'border-red-500', rgb: '239, 68, 68' },
  { hex: '#F59E0B', name: 'Amber Orange', bg: 'bg-amber-500', text: 'text-amber-400', border: 'border-amber-500', rgb: '245, 158, 11' },
  { hex: '#8B5CF6', name: 'Neon Purple', bg: 'bg-purple-500', text: 'text-purple-400', border: 'border-purple-500', rgb: '139, 92, 246' },
  { hex: '#EC4899', name: 'Hot Pink', bg: 'bg-pink-500', text: 'text-pink-400', border: 'border-pink-500', rgb: '236, 72, 153' },
  { hex: '#06B6D4', name: 'Cyber Cyan', bg: 'bg-cyan-500', text: 'text-cyan-400', border: 'border-cyan-500', rgb: '6, 182, 212' },
  { hex: '#84CC16', name: 'Lime Volt', bg: 'bg-lime-500', text: 'text-lime-400', border: 'border-lime-500', rgb: '132, 204, 22' },
  { hex: '#F97316', name: 'Deep Orange', bg: 'bg-orange-500', text: 'text-orange-400', border: 'border-orange-500', rgb: '249, 115, 22' },
  { hex: '#6366F1', name: 'Indigo Pulse', bg: 'bg-indigo-500', text: 'text-indigo-400', border: 'border-indigo-500', rgb: '99, 102, 241' },
  { hex: '#14B8A6', name: 'Teal Flare', bg: 'bg-teal-500', text: 'text-teal-400', border: 'border-teal-500', rgb: '20, 184, 166' },
  { hex: '#E11D48', name: 'Rose Red', bg: 'bg-rose-600', text: 'text-rose-400', border: 'border-rose-600', rgb: '225, 29, 72' },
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
