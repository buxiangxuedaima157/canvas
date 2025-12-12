// utils/colorUtils.js
export const hexToNumber = (hexColor) => {
  if (!hexColor || hexColor === 'transparent') return 0x000000;
  const hex = hexColor.startsWith('#') ? hexColor.slice(1) : hexColor;
  const fullHex = hex.length === 3 ? 
    hex.split('').map(c => c + c).join('') : 
    hex.padStart(6, '0');
  return parseInt(fullHex, 16);
};

export const numberToHex = (numberColor) => {
  if (typeof numberColor !== 'number') return '#000000';
  return '#' + numberColor.toString(16).padStart(6, '0');
};