// Soft isometric illustrations for course cards, in ROTAGI pinks on a pale grey stage.
// Decorative only: the variant is picked from the course id so a course always gets the same picture.
const P = { light: "#fdf2f8", mid: "#f6c6df", brand: "#e3529f", deep: "#b0206f", white: "#ffffff" };

function cube(x: number, y: number, s: number, top: string, left: string, right: string, key: string) {
  const h = s / 2;
  return (
    <g key={key}>
      <path d={`M${x} ${y - h}L${x + s} ${y}L${x} ${y + h}L${x - s} ${y}Z`} fill={top} />
      <path d={`M${x - s} ${y}L${x} ${y + h}V${y + h + s}L${x - s} ${y + s}Z`} fill={left} />
      <path d={`M${x + s} ${y}L${x} ${y + h}V${y + h + s}L${x + s} ${y + s}Z`} fill={right} />
    </g>
  );
}

const art = [
  // Building blocks
  () => (
    <>
      <path d="M200 150 320 90 440 150 320 210Z" fill={P.white} stroke="#ececf1" />
      {cube(270, 120, 34, P.white, "#efe9ef", "#e4dde6", "a")}
      {cube(330, 110, 40, P.mid, P.brand, P.deep, "b")}
      {cube(320, 60, 30, P.white, P.light, P.mid, "c")}
      {cube(380, 140, 26, P.light, P.mid, P.brand, "d")}
    </>
  ),
  // Screen with a play button
  () => (
    <>
      <path d="M200 170 330 105 450 165 320 230Z" fill={P.white} stroke="#ececf1" />
      <path d="M250 165 340 120 410 155 320 200Z" fill="#efe9ef" />
      <path d="M270 70 360 25V115L270 160Z" fill={P.white} stroke="#ececf1" />
      <path d="M360 25 375 32V122L360 115Z" fill={P.mid} />
      <path d="M278 78 352 41V110L278 147Z" fill={P.light} />
      <path d="M305 85 330 98 305 118Z" fill={P.brand} />
      {cube(410, 120, 18, P.mid, P.brand, P.deep, "e")}
    </>
  ),
  // Shield with a tick
  () => (
    <>
      <path d="M210 170 320 115 430 170 320 225Z" fill={P.white} stroke="#ececf1" />
      <path d="M290 40C320 52 345 55 360 50V130C360 160 330 180 300 190 280 175 265 155 265 130V55C275 55 283 48 290 40Z" fill={P.white} stroke="#ececf1" />
      <path d="M360 50 372 58V138C372 165 345 185 312 196L300 190C330 180 360 160 360 130Z" fill={P.mid} />
      <path d="M287 112 306 128 340 88" fill="none" stroke={P.brand} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      {cube(385, 165, 22, P.light, P.mid, P.brand, "f")}
    </>
  ),
];

export default function CourseArt({ seed, className = "" }: { seed: string; className?: string }) {
  const n = [...seed].reduce((a, c) => a + c.charCodeAt(0), 0) % art.length;
  const Art = art[n];
  return (
    <div aria-hidden="true" className={`relative overflow-hidden border-b border-line bg-[radial-gradient(90%_80%_at_50%_45%,#fff_0%,#f6f6f8_70%)] ${className}`}>
      <svg viewBox="160 0 320 240" className="absolute inset-0 size-full" preserveAspectRatio="xMidYMid meet"><Art /></svg>
    </div>
  );
}
