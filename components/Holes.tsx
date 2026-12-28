/** 표의 세 칸. 구멍이 난 칸은 뒤가 비쳐 보인다. */
export function Holes({ punches = 0, small = false }: { punches?: number; small?: boolean }) {
  return (
    <span className={small ? "holes small" : "holes"} role="img" aria-label={`3칸 중 ${[1, 2, 4].filter((b) => punches & b).length}칸 찍음`}>
      {[1, 2, 3].map((d) => (
        <span key={d} className={punches & (1 << (d - 1)) ? "hole out" : "hole"}>{d}</span>
      ))}
    </span>
  );
}
