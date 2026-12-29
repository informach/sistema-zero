import { type ReactNode, useId, useLayoutEffect, useRef, useState } from 'react'

const seq = (n: number, fn: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => fn(i))

export function Fruta({ tipo = 'limão', size = 52 }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      {tipo === 'limão' ? (
        <g transform="rotate(36 50 52)">
          <path fill="#efa812" d="M45 19q5-12 12 0C98 29 89 74 58 88q-8 11-15 0C12 79 8 32 45 19" />
          <ellipse cx="48" cy="50" rx="30" ry="34" fill="#ffce1c" />
          <ellipse cx="44" cy="45" rx="23" ry="28" fill="#ffdf34" />
          <path
            d="M27 51q1-15 12-22"
            stroke="#fff699"
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          <path fill="#168356" d="M53 21Q61-7 92 7 81 34 53 21" />
          <path fill="#4fc665" d="M53 21Q61-7 92 7Q65 9 53 21" />
          <path fill="#259d55" d="M51 21Q45-2 22 5 30 25 51 21" />
          <g fill="#f3a800">
            <circle cx="61" cy="63" r="2" />
            <circle cx="55" cy="70" r="2" />
            <circle cx="68" cy="54" r="2" />
          </g>
        </g>
      ) : tipo === 'maçã' ? (
        <g>
          <path
            d="M50 36Q47 16 55 7"
            stroke="#88503a"
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
          />
          <path fill="#27aa54" d="M48 25Q17 29 14 4Q42 2 48 25" />
          <path fill="#65ce59" d="M48 25L14 4Q42 2 48 25" />
          <path
            fill="#cb3045"
            d="M50 30C98 7 103 71 71 91Q63 96 50 92C18 103-3 45 19 29Q30 21 50 30"
          />
          <path d="M48 31C96 8 92 69 64 82C33 97 2 53 20 30Q31 22 48 31" fill="#ff4d54" />
          <ellipse cx="30" cy="45" rx="6" ry="11" transform="rotate(29 30 45)" fill="#ffada1" />
        </g>
      ) : tipo === 'banana' ? (
        <g transform="rotate(-9 50 50)">
          <path d="M12 61Q62 80 69 22L68 9H79L80 22Q107 80 43 91Q13 90 5 69Z" fill="#e59a14" />
          <path d="M12 61Q62 80 69 22L68 9H79L80 22Q84 77 36 84Q14 84 6 67Z" fill="#ffda24" />
          <path
            d="M15 69Q62 84 73 32"
            fill="none"
            stroke="#fff889"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path d="M68 15V7H80V15M5 65l7-3 3 10-7 2" fill="#80512a" />
        </g>
      ) : (
        <g>
          {[
            [49, 83],
            [33, 66],
            [65, 66],
            [20, 44],
            [50, 44],
            [79, 44],
            [36, 55],
            [62, 55],
            [49, 71],
          ].map(([cx, cy]) => (
            <g key={`${cy}-${cx}`}>
              <circle cx={cx} cy={cy} r="14" fill="#6536b4" />
              <circle cx={cx! - 1} cy={cy! - 3} r="12" fill="#9453df" />
              <circle cx={cx! - 5} cy={cy! - 7} r="4" fill="#d599ff" />
            </g>
          ))}
          <path
            d="M48 34Q48 11 61 6"
            stroke="#825036"
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          <path fill="#20a153" d="M48 28Q27 30 14 8 44-2 48 28" />
          <path fill="#50c53b" d="M49 28Q57 7 86 15 76 36 49 28" />
        </g>
      )}
    </svg>
  )
}
export function Moeda({ size = 40 }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 50 50">
      <circle cx="25" cy="26" r="22" fill="#cc7601" />
      <circle cx="25" cy="23" r="21" fill="#ffce28" stroke="#f4a413" strokeWidth="2" />
      <circle cx="25" cy="23" r="15" fill="#ffac08" stroke="#ffea6b" strokeWidth="2.5" />
      <path fill="#ffeb72" d="M25 11l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" />
      <path
        d="M8 19Q9 10 19 6"
        fill="none"
        stroke="#fffaab"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  )
}
function Flor({ x, y, r = 1, cor = 'white' }: { x: number; y: number; r?: number; cor?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      {seq(5, (i) => (
        <ellipse key={i} cy="-6" rx="4" ry="6" fill={cor} transform={`rotate(${i * 72})`} />
      ))}
      <circle r="4.5" fill="#ffa922" />
    </g>
  )
}
function Arvore({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-10 0L-6-126 9-126 15 0" fill="#9b6741" />
      <path d="M0-69l-32-33m35 45l35-32" fill="none" stroke="#9b6741" strokeWidth="8" />
      <path
        d="M-6-80C-87-56-110-128-77-153Q-87-185-53-191C-38-250 48-239 55-195Q88-191 81-152C115-96 51-55-6-80"
        fill="#309e66"
      />
      <path
        d="M-32-102Q-81-98-77-153Q-87-185-53-191C-38-250 48-239 55-195Q88-191 81-152Q78-106 37-115Q2-90-32-102"
        fill="#64c456"
      />
      <path
        d="M-77-149Q-86-183-53-191C-35-249 42-233 55-195Q34-204 23-187Q-19-204-34-161Q-65-168-77-149"
        fill="#9fde56"
      />
      <path
        d="M-21-127l9 7 6-9m35-37l9 6 7-7m-86-17l11 5 4-9"
        fill="none"
        stroke="#399f54"
        strokeLinecap="round"
        strokeWidth="6"
      />
    </g>
  )
}
function Parque({ rain, evening }: { rain: boolean; evening: boolean }) {
  const id = useId()
  return (
    <>
      <defs>
        <linearGradient id={`${id}sky`} x2="0" y2="1">
          <stop stopColor={rain ? '#9dc2df' : evening ? '#78b9fe' : '#79d6ff'} />
          <stop offset="1" stopColor={evening ? '#ffdf9f' : '#edfffc'} />
        </linearGradient>
        <linearGradient id={`${id}grass`} x2="0" y2="1">
          <stop stopColor="#b5e662" />
          <stop offset="1" stopColor="#85d34c" />
        </linearGradient>
        <g id={`${id}nuvem`}>
          <path d="M0 0Q-9-20 18-24C10-62 75-82 87-35Q119-44 126-19Q151-21 155 0Z" fill="white" />
        </g>
      </defs>
      <path fill={`url(#${id}sky)`} d="M-400-200H1200V365H-400z" />
      {!rain && (
        <g transform="translate(655 82)">
          <circle r="51" fill="#fffab2" opacity=".32" />
          {seq(12, (i) => (
            <path
              key={i}
              transform={`rotate(${30 * i})`}
              d="M0 -43V-54"
              stroke="#fffcca"
              strokeWidth="7"
              strokeLinecap="round"
            />
          ))}
          <circle r="36" fill="#ffda43" stroke="#fff7a2" strokeWidth="5" />
        </g>
      )}
      <g className="nuvens" opacity=".92">
        <use href={`#${id}nuvem`} x="18" y="100" />
        <use href={`#${id}nuvem`} transform="translate(571 143) scale(.6)" />
        <use href={`#${id}nuvem`} transform="translate(695 115) scale(.8)" />
      </g>
      <path
        d="M-320 241Q-80 112 161 255Q370 140 502 237Q702 133 1052 241V375H-320"
        fill="#8ed6a2"
      />
      <path d="M-280 241Q0 185 212 296Q571 186 905 269V381H-280" fill="#60bd81" />
      {[
        [-53, 323, 1.04],
        [64, 315, 0.72],
        [687, 316, 0.71],
        [789, 332, 1.05],
        [-157, 327, 1.24],
        [895, 327, 1.35],
      ].map(([x, y, s]) => (
        <Arvore key={x} x={x!} y={y!} s={s} />
      ))}
      <path fill={`url(#${id}grass)`} d="M-400 310Q320 272 1110 321V720H-400Z" />
      <path fill="#ffe4a9" d="M269 321Q361 292 465 318L958 610H-182Z" />
      <path
        d="M-93 350Q33 320 167 347M592 335Q695 325 810 348"
        stroke="#70bf4c"
        strokeWidth="10"
        fill="none"
        strokeLinecap="round"
      />
      {[-16, 745].map((x, i) => (
        <g key={x} transform={`translate(${x} 345) scale(${i ? -1 : 1} 1)`}>
          <path
            d="M-193 0Q-176-81-114-46C-91-154 29-91 36-57Q85-85 103-39Q145-44 153 3Z"
            fill="#23ac6a"
          />
          <path d="M-142 9Q-101-93-46-42Q-1-66 26-22Q67-52 101 1Z" fill="#58c94f" />
          {seq(10, (j) => (
            <Flor
              key={j}
              x={j * 14 - 68}
              y={-7 - ((j * 23) % 48)}
              r={0.45 + (j % 3) * 0.18}
              cor={['#ffef78', 'white', '#ff8c89'][j % 3]}
            />
          ))}
        </g>
      ))}
      {[-16, 24, 90, 115, 648, 688, 714, 740].map((x, i) => (
        <g key={x} transform={`translate(${x} ${395 + ((i * 47) % 79)})`}>
          <path d="M0 0q-2-15-12-18Q-1-18 2-10Q5-19 14-16L5 0" fill="#48b157" />
          <Flor y={-17} x={1} r={0.75 + (i % 2) * 0.23} cor={i % 2 ? '#fff' : '#ff9c66'} />
        </g>
      ))}
      {[0, 1].map((j) => (
        <g key={j} transform={j ? 'translate(740 0) scale(-1 1)' : ''}>
          <path d="M-80 57Q134 190 300 55" fill="none" stroke="#8d694b" strokeWidth="3" />
          {seq(6, (i) => (
            <path
              key={i}
              d="M-15 0L15 0 1 38Z"
              transform={
                'translate(' +
                (i * 41 - 23) +
                ' ' +
                (125 - (i * 41 - 142) ** 2 * 0.00175) +
                ') rotate(' +
                (26 - i * 8) +
                ')'
              }
              fill={['#2770ee', '#ff7560', '#ffce2e', '#7969e9', '#f05484', '#ffca32'][i]}
            />
          ))}
        </g>
      ))}
      {rain && (
        <g className="chuva">
          {seq(59, (i) => (
            <path
              key={i}
              d={`M${(i * 199) % 762} ${(i * 37) % 342}l-7 17`}
              stroke="#e7f7ff"
              opacity=".78"
              strokeWidth="4"
              strokeLinecap="round"
            />
          ))}
        </g>
      )}
    </>
  )
}
function Fatia({ x = 0, y = 0, r = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      <circle r="36" fill="#ffc20f" />
      <circle r="32" fill="#fffcdc" />
      {seq(8, (i) => (
        <path key={i} d="M-8-27Q0-30 10-27L1-4Z" transform={`rotate(${i * 45})`} fill="#ffda23" />
      ))}
    </g>
  )
}
function Copo() {
  return (
    <g>
      <path d="M0-10L8 70Q37 80 64 70L72-10" fill="#d8fbff" stroke="#83baba" strokeWidth="3" />
      <path
        d="M53 52L37-36L62-53"
        stroke="#ff5964"
        fill="none"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path d="M5 3H67L61 67Q35 74 11 67" fill="#ffcb17" />
      <path d="M9 11H66L61 47Q43 52 15 48" fill="#ffeb71" />
      <Fatia x={6} y={-9} r={0.58} />
      <path d="M19 21l4 33" stroke="white" opacity=".77" strokeWidth="6" strokeLinecap="round" />
    </g>
  )
}
export function Drink() {
  return (
    <svg viewBox="-22 -62 108 146" aria-hidden width="38" height="46">
      <Copo />
    </svg>
  )
}
function Suco() {
  return (
    <g>
      <g transform="translate(226 276) rotate(-5)">
        <path d="M-29-54C-101-79-102 18-34 9" stroke="#71afbc" fill="none" strokeWidth="14" />
        <path d="M-29-54C-101-79-102 18-34 9" stroke="#dafffb" fill="none" strokeWidth="7" />
        <path
          d="M-42-87H67L48-62Q85 53 47 55H-38Q-60 53-42-87Z"
          fill="#d3fcff"
          stroke="#68b6be"
          strokeWidth="4"
        />
        <path d="M-35-50H44Q74 47 43 49H-36Q-51 43-35-50" fill="#ffbe17" />
        <path d="M-35-49H44L56 3Q35 27-41 25" fill="#ffe049" />
        <Fatia x={17} y={12} r={0.77} />
        <Fatia x={-2} y={-39} r={0.53} />
        <path d="M-35-50Q6-40 44-50" fill="none" stroke="#fff395" strokeWidth="6" />
        <path
          d="M-26-68L-30 19M-29 30l1 4"
          stroke="white"
          opacity=".8"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <rect
          x="-51"
          y="-94"
          width="123"
          height="13"
          rx="6"
          fill="#fff"
          stroke="#85c9d7"
          strokeWidth="3"
        />
      </g>
      <g transform="translate(271 287) scale(.65)">
        <Copo />
      </g>
      <g transform="translate(479 271) rotate(6)">
        <path fill="#138057" d="M62 24Q31-46 96-61Q108-1 62 24M69 29Q85-22 141-14Q122 29 69 29" />
      </g>
      {[
        [443, 263, -20],
        [503, 232, 14],
        [560, 249, -18],
        [497, 265, 5],
      ].map(([x, y, a]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${a} 39 39)`}>
          <Fruta size={78} />
        </g>
      ))}
      <path d="M450 299H621L608 342H464Z" fill="#af5726" />
      {[0, 1, 2].map((j) => (
        <rect
          key={j}
          x={447 + j * 5}
          y={298 + 15 * j}
          width={176 - 10 * j}
          height="12"
          rx="5"
          fill={j === 0 ? '#ffcd74' : '#e99049'}
        />
      ))}
    </g>
  )
}
export function Feira({
  faisca = false,
  price,
  day = 0,
  imagem,
  sold,
  order = [],
  limite,
  adicionar,
}: {
  faisca?: boolean
  price?: number
  day?: number
  imagem: string
  sold?: number | null
  order?: readonly string[]
  limite?: number
  adicionar?: (t: string) => void
}) {
  const id = useId()
  const cena = useRef<SVGSVGElement>(null)
  const [view, ajustar] = useState('0 0 740 496')
  useLayoutEffect(() => {
    if (!cena.current || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const { width, height } = entry.contentRect
      if (!width || !height) return
      const ratio = width / height
      const w = Math.max(626, ratio * 496),
        h = w / ratio
      ajustar([370 - w / 2, 248 - h / 2, w, h].join(' '))
    })
    observer.observe(cena.current)
    return () => observer.disconnect()
  }, [])
  const colors = faisca ? ['#ef5966', '#c43b4a'] : ['#17b590', '#087f73']
  return (
    <svg
      ref={cena}
      viewBox={view}
      preserveAspectRatio="xMidYMid meet"
      className="feira"
      role="img"
      aria-label={
        faisca ? 'Zappy na feira de frutas' : `Barraca do Zappy. Limonada a ${price} reais.`
      }
    >
      <Parque rain={day === 1 && !faisca} evening={day === 2 && !faisca} />
      <ellipse cx="371" cy="459" rx="296" ry="26" fill="#aa783a" opacity=".26" />
      {[151, 559].map((x) => (
        <g key={x}>
          <rect x={x} y="85" width="33" height="363" rx="5" fill="#aa552e" />
          <rect x={x + 4} y="166" width="21" height="159" fill="#df8d43" />
          <path d={`M${x + 9} 171v90`} stroke="#ffb560" strokeWidth="5" />
        </g>
      ))}
      <path d="M127 335H615L598 463H144Z" fill="#984723" />
      {seq(4, (i) => (
        <g key={i} transform={`translate(${133 + 3 * i} ${338 + 30 * i})`}>
          <rect
            width={475 - 6 * i}
            height="28"
            rx="4"
            fill={['#cd6c31', '#f09a4a', '#e5893e', '#ee9544'][i]}
          />
          <path
            d="M10 3H438M13 17q55-11 117 0m148 0q90 9 160 0"
            stroke="#ffc270"
            opacity=".6"
            fill="none"
            strokeWidth="3"
          />
          <circle cx="20" cy="15" r="3" fill="#954928" />
          <circle cx="437" cy="15" r="3" fill="#954928" />
        </g>
      ))}
      <clipPath id={`${id}atrasDaBanca`}>
        <rect width="740" height="318" />
      </clipPath>
      <g clipPath={`url(#${id}atrasDaBanca)`}>
        <image
          href={imagem}
          x={faisca ? 122 : 255}
          y="133"
          width="234"
          height="242"
          className="mascote"
        />
      </g>
      <rect x="108" y="324" width="524" height="29" rx="7" fill="#9c4b29" />
      <rect x="104" y="315" width="532" height="30" rx="8" fill="#ec8b41" />
      <rect x="104" y="315" width="532" height="14" rx="7" fill="#ffd18a" />
      {!faisca ? (
        <Suco />
      ) : (
        <g>
          {['maçã', 'banana', 'uva'].map((t, i) => (
            <g
              key={t}
              onPointerUp={() => adicionar?.(t)}
              className={adicionar ? 'pegar' : ''}
              transform={`translate(${333 + i * 94} 239)`}
            >
              <Fruta size={98} tipo={t} />
            </g>
          ))}
        </g>
      )}
      <g transform="translate(370 0)">
        <path
          d="M-267 94L-223 36Q-218 26-207 26H207Q218 26 223 36L267 94V118H-267Z"
          fill={colors[1]}
        />
        {seq(11, (i) => {
          const x = (i - 5.5) * 48,
            a = (i - 5.5) * 39
          return (
            <g key={i}>
              <path d={`M${a} 33h39L${x + 48} 99H${x}Z`} fill={i % 2 ? '#fffbe6' : colors[0]} />
              <path d={`M${x} 96h48v26a24 24 0 0 1 -48 0Z`} fill={i % 2 ? '#dfdcca' : colors[1]} />
              <path d={`M${x} 96h48v16a24 24 0 0 1 -48 0Z`} fill={i % 2 ? '#fffef2' : colors[0]} />
            </g>
          )
        })}
        <rect x="-268" y="93" width="536" height="7" rx="3" fill="#063f48" opacity=".19" />
        <g transform="translate(0 61) rotate(-2)">
          <rect x="-136" y="-37" width="272" height="83" rx="20" fill="#914e2e" />
          <rect
            x="-136"
            y="-40"
            width="272"
            height="79"
            rx="20"
            fill="#ffbf62"
            stroke="#a25b28"
            strokeWidth="4"
          />
          <rect x="-126" y="-30" width="252" height="59" rx="13" fill="#fff6ce" />
          <text
            x="0"
            y="14"
            fontSize="43"
            fill="#70381f"
            textAnchor="middle"
            fontFamily="Baloo 2"
            fontWeight="800"
          >
            {faisca ? 'Feirinha' : 'Limonada'}
          </text>
          {[-118, 118].map((x) => (
            <circle key={x} cx={x} r="4" fill="#b5652e" />
          ))}
        </g>
      </g>
      <g transform="translate(370 405) rotate(1)">
        <rect x="-111" y="-49" width="222" height="100" rx="12" fill="#7a4029" />
        <rect x="-110" y="-52" width="220" height="97" rx="11" fill="#ffca77" />
        <rect x="-102" y="-44" width="204" height="81" rx="7" fill="#164449" />
        {limite ? (
          <text textAnchor="middle" fontSize="34" fontWeight="800" fill="#fffce3" y="9">
            {limite} moedas
          </text>
        ) : faisca ? (
          <g transform="translate(-79 -36)">
            {order.map((t, i) => (
              <g
                key={['esquerda', 'centro', 'direita'][i]}
                transform={`translate(${(3 - order.length) * 26 + i * 53} 4)`}
              >
                <Fruta size={54} tipo={t} />
              </g>
            ))}
          </g>
        ) : (
          <>
            <text
              y="14"
              fill="#fffce3"
              textAnchor="middle"
              fontFamily="Baloo 2"
              fontWeight="800"
              fontSize="51"
            >
              R$ {price}
            </text>
            {[-1, 1].map((k) => (
              <path
                key={k}
                transform={`scale(${k} 1)`}
                d="M67-12l10-9M69-3h15M67 6l10 8"
                stroke="#ffdf55"
                strokeWidth="5"
                strokeLinecap="round"
              />
            ))}
          </>
        )}
      </g>
      {!faisca && (
        <g transform="translate(71 403) rotate(-20)">
          <Fruta size={67} />
          <Fatia x={47} y={59} r={0.62} />
        </g>
      )}
      {sold != null && (
        <g className="placa">
          <rect
            x="226"
            y="17"
            width="288"
            height="90"
            rx="18"
            fill="#103e46"
            stroke="#ffdc78"
            strokeWidth="7"
          />
          <text
            x="370"
            y="74"
            fill="white"
            textAnchor="middle"
            fontFamily="Baloo 2"
            fontWeight="800"
            fontSize="37"
          >
            {sold} {sold === 1 ? 'venda' : 'vendas'}
          </text>
        </g>
      )}
    </svg>
  )
}
