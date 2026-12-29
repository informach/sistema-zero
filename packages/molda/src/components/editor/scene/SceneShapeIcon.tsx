import type { SceneShapeKind } from '../../../scene/commands'

// As peças de montar têm a mesma silhueta no trilho e na peça escolhida.
// As faces usam cores de ilustração, sem depender do tema ou da paleta do arquivo.
const pieces: Record<SceneShapeKind, React.ReactNode> = {
  box: (
    <>
      <path fill="#2862ec" d="M5 14 24 5l19 9v20l-19 10L5 34Z" />
      <path fill="#5b9cff" d="m5 14 19-10 19 10-19 10Z" />
      <path fill="#1944b9" d="m24 24 19-10v20L24 44Z" />
      <path stroke="#bfe3ff" strokeWidth="2" d="m10 14 14 7" />
    </>
  ),
  sphere: (
    <>
      <circle cx="24" cy="24" r="20" fill="#05966b" />
      <path fill="#29ce8c" d="M4 24a20 20 0 0 1 33-15A21 21 0 0 1 9 37Q4 32 4 24" />
      <path fill="none" stroke="#c5ffe2" strokeWidth="4" d="M12 20q2-6 8-8" />
    </>
  ),
  cylinder: (
    <>
      <path fill="#f78b14" d="M7 12h34v24a17 8 0 0 1-34 0Z" />
      <path fill="#d4610a" d="M32 14h9v22q0 5-9 7Z" />
      <ellipse cx="24" cy="12" rx="17" ry="8" fill="#ffca42" />
      <path stroke="#ffdf97" strokeWidth="3" d="M14 22v12" />
    </>
  ),
  wedge: (
    <>
      <path fill="#e73584" d="m4 32 20-5 18-19v26l-19 9Z" />
      <path fill="#ff80b3" d="M4 32 23 4l19 4-19 35Z" />
      <path stroke="#ffd0e5" strokeWidth="2.5" d="m12 28 12-17" />
    </>
  ),
  cone: (
    <>
      <path fill="#ff8738" d="M5 34 22 5q2-3 4 0l17 29c4 14-42 14-38 0" />
      <path fill="#de591a" d="m26 5 17 29q2 7-12 9 4-4 2-10Z" />
      <path stroke="#ffe3a1" strokeWidth="3" d="m14 30 7-13" />
    </>
  ),
  torus: (
    <g fill="none" strokeWidth="10">
      <ellipse cx="24" cy="27" rx="16" ry="10" stroke="#6634c6" />
      <ellipse cx="24" cy="22" rx="16" ry="10" stroke="#9964f5" />
      <path stroke="#e3ccff" strokeWidth="3" d="M9 20q3-6 12-7" />
    </g>
  ),
  plane: (
    <>
      <path fill="#6a43cb" d="m2 24 23-13 21 11v4L23 39 2 28Z" />
      <path fill="#ad87ff" d="m2 24 23-13 21 11-23 13Z" />
      <path stroke="#eee3ff" strokeWidth="2" d="m9 24 15-9" />
    </>
  ),
}

export function SceneShapeIcon({ kind }: { kind: SceneShapeKind }) {
  return (
    <svg aria-hidden="true" className="mld-shape-icon" viewBox="0 0 48 48" strokeLinecap="round">
      {pieces[kind]}
    </svg>
  )
}
