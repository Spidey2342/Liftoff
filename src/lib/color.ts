const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Mixes two #rrggbb colours: mix('#4dff6a', 34, '#131417') is 34% green. Done here because older browsers lack CSS color-mix(). */
export function mix(color: string, percent: number, base: string) {
  const a = rgb(color), b = rgb(base), p = percent / 100;
  return `rgb(${a.map((v, i) => Math.round(v * p + b[i] * (1 - p))).join(', ')})`;
}
/** The same colour, see-through: fade('#4dff6a', 24) is 24% solid. */
export const fade = (color: string, percent: number) => `rgba(${rgb(color).join(', ')}, ${percent / 100})`;
