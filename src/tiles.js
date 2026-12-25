// Original SVG food tiles — simple shapes, no emoji, no third-party art.
const ART = {
  rice: `<ellipse cx="50" cy="62" rx="34" ry="10" fill="#94a3b8"/><path d="M16 60a34 22 0 0 1 68 0z" fill="#f8fafc"/><circle cx="38" cy="46" r="4" fill="#e2e8f0"/><circle cx="55" cy="40" r="4" fill="#e2e8f0"/><circle cx="64" cy="50" r="4" fill="#e2e8f0"/>`,
  salmon: `<path d="M14 66c14-26 40-38 72-36-4 22-20 40-44 44-12 2-22-1-28-8z" fill="#fb923c"/><path d="M30 58c12-14 30-22 48-22M24 68c14-10 32-16 50-16" stroke="#ffedd5" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  egg: `<rect x="18" y="26" width="64" height="48" rx="14" fill="#fbbf24"/><rect x="18" y="26" width="64" height="14" rx="7" fill="#f59e0b"/><path d="M18 52h64" stroke="#b45309" stroke-width="4"/>`,
  pickles: `<ellipse cx="36" cy="52" rx="15" ry="24" fill="#22c55e" transform="rotate(-18 36 52)"/><ellipse cx="62" cy="52" rx="15" ry="24" fill="#16a34a" transform="rotate(14 62 52)"/><circle cx="33" cy="44" r="3" fill="#bbf7d0"/><circle cx="40" cy="60" r="3" fill="#bbf7d0"/><circle cx="60" cy="42" r="3" fill="#bbf7d0"/><circle cx="66" cy="60" r="3" fill="#bbf7d0"/>`,
  seaweed: `<rect x="20" y="20" width="60" height="60" rx="8" fill="#14532d"/><rect x="28" y="28" width="44" height="44" rx="6" fill="#166534"/><circle cx="42" cy="42" r="3" fill="#22c55e"/><circle cx="58" cy="56" r="3" fill="#22c55e"/><circle cx="60" cy="38" r="2.5" fill="#4ade80"/>`,
  tofu: `<rect x="22" y="30" width="56" height="44" rx="8" fill="#fef9c3"/><rect x="22" y="30" width="56" height="12" rx="6" fill="#fde68a"/><circle cx="40" cy="56" r="3" fill="#f59e0b"/><circle cx="58" cy="62" r="3" fill="#f59e0b"/><circle cx="62" cy="50" r="2.5" fill="#84cc16"/>`,
  fruit: `<circle cx="38" cy="58" r="17" fill="#ef4444"/><circle cx="62" cy="58" r="17" fill="#f97316"/><path d="M50 44c0-10 6-16 14-18-1 9-6 15-14 18z" fill="#22c55e"/><path d="M50 44v-8" stroke="#92400e" stroke-width="4" stroke-linecap="round"/>`,
  meatball: `<circle cx="38" cy="54" r="19" fill="#92400e"/><circle cx="64" cy="54" r="19" fill="#b45309"/><circle cx="32" cy="46" r="4" fill="#d97706"/><circle cx="58" cy="46" r="4" fill="#f59e0b"/><circle cx="46" cy="64" r="3" fill="#78350f"/>`,
};
export function tileSVG(tile) {
  return `<svg viewBox="0 0 100 100" role="img" aria-hidden="true" focusable="false">${ART[tile] || ""}</svg>`;
}
