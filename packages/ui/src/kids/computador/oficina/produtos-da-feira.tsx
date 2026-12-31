import { Fruta, Moeda } from './arte'

/** Só ilustrações locais, com silhuetas diferentes mesmo sem a cor. */
function Bebida({ cor }: { cor: string }) {
  return (
    <>
      <path d="M23 21H77L69 93H31Z" fill="#bbdcf9" stroke="#548bba" strokeWidth="3" />
      <path d="M30 37H70L64 87H36Z" fill={cor} />
      <path d="M50 57L60 12L80 6" fill="none" stroke="#ea5252" strokeWidth="6" />
      <path d="M34 44L38 78" stroke="#fff" strokeWidth="4" opacity=".7" />
    </>
  )
}
const produtos = {
  suco: <Bebida cor="#ffad0e" />,
  água: <Bebida cor="#47b9fa" />,
  leite: <Bebida cor="#fff" />,
  pão: (
    <>
      <path fill="#bc5d24" d="M8 63Q9 24 57 16Q89 12 93 46Q95 79 41 85Q8 88 8 63" />
      <path fill="#f5ad46" d="M8 59Q11 22 57 15Q87 12 91 41Q90 68 42 77Q8 79 8 59" />
      <path fill="none" stroke="#fff0bc" strokeWidth="8" d="M28 37l5 14m11-24 6 15m13-20 6 13" />
    </>
  ),
  queijo: (
    <>
      <path fill="#e79318" d="M9 42L55 15Q87 22 93 42V75L9 87Z" />
      <path fill="#ffdc56" d="M9 42L55 15Q89 19 93 42Z" />
      <path fill="#ffbf33" d="M9 42H93V72L9 87Z" />
      <g fill="#d68612">
        <circle cx="31" cy="63" r="9" />
        <circle cx="52" cy="50" r="5" />
        <circle cx="74" cy="61" r="8" />
        <ellipse cx="59" cy="31" rx="9" ry="4" />
      </g>
    </>
  ),
  bolo: (
    <>
      <rect x="9" y="38" width="82" height="48" rx="9" fill="#934222" />
      <path fill="#ffc174" d="M9 61H91V69H9Z" />
      <path fill="#fa759a" d="M9 50V35Q12 23 50 23T91 35V50Q85 63 72 48T48 50T27 48T9 50" />
      <circle cx="50" cy="21" r="11" fill="#da284f" />
      <path stroke="#33833c" strokeWidth="5" d="M50 13Q53 4 63 6" />
    </>
  ),
  bola: (
    <>
      <circle cx="50" cy="50" r="43" fill="#2867d7" />
      <path fill="#fece47" d="M21 18Q46 18 58 43Q66 67 85 75Q66 96 46 93Q29 78 30 57Q33 33 21 18" />
      <path fill="#ff6151" d="M25 15Q58 -5 85 25Q75 45 58 43Q47 22 25 15" />
      <circle cx="56" cy="42" r="10" fill="white" />
    </>
  ),
  pipa: (
    <>
      <path fill="none" stroke="#6652c4" strokeWidth="4" d="M53 73Q82 69 79 87Q76 98 52 89" />
      <path fill="#f9487c" d="M11 30L49 4L88 29L52 79Z" />
      <path fill="#16bbba" d="M11 30L49 4L51 30L52 79L88 29Z" />
      <path stroke="white" strokeWidth="3" d="M11 30L87 29M49 4L52 79" />
      <path fill="#ffb728" d="M52 79L70 96L51 97L70 78Z" />
    </>
  ),
  carrinho: (
    <>
      <path fill="#ed4144" d="M4 66V50Q5 42 19 42L32 23H68L82 42Q96 42 96 57V72H4Z" />
      <path fill="#c5edff" d="M28 42L36 29H48V42M53 29H64L74 42H53Z" />
      <g fill="#233452" stroke="#233452" strokeWidth="8">
        <circle cx="25" cy="70" r="11" fill="white" />
        <circle cx="75" cy="70" r="11" fill="white" />
      </g>
      <rect x="83" y="49" width="12" height="9" rx="4" fill="#ffe58d" />
    </>
  ),
  flor: (
    <>
      <path
        fill="#40a552"
        d="M47 94V42H54V75Q63 57 85 59Q84 82 54 83V94ZM47 84Q20 83 14 65Q37 64 47 84"
      />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse
          key={a}
          cx="50"
          cy="16"
          rx="13"
          ry="16"
          fill="#fe629b"
          transform={'rotate(' + a + ' 50 36)'}
        />
      ))}
      <circle cx="50" cy="36" r="16" fill="#ffcf37" />
    </>
  ),
  folha: (
    <>
      <path fill="#48af58" d="M19 79Q10 21 88 8Q93 80 19 79" />
      <path fill="#83ce46" d="M19 79L88 8Q93 80 19 79" />
      <path
        fill="none"
        stroke="#196d43"
        strokeWidth="5"
        d="M10 91L71 28M28 73L27 52M39 61H62M52 47L51 28"
      />
    </>
  ),
  morango: (
    <>
      <path fill="#ef3758" d="M13 43Q14 14 50 22Q88 14 88 43Q82 77 50 94Q20 78 13 43" />
      <path
        fill="#38a354"
        d="M48 24L39 4L56 5L54 23L81 12L67 31L78 43L54 35L46 48L36 35L19 40L29 28L17 11Z"
      />
      <path stroke="#ffd363" strokeWidth="5" d="M28 48v4m11 8v4m17-10v4m14-10v4m-17 20v4" />
    </>
  ),
  lápis: (
    <g transform="rotate(38 50 50)">
      <rect x="37" y="4" width="26" height="71" rx="5" fill="#ffad15" />
      <path fill="#ff6988" d="M37 18V9Q37 4 42 4H58Q63 4 63 9V18Z" />
      <path stroke="#58789c" strokeWidth="6" d="M37 19H63" />
      <path stroke="#ffe347" strokeWidth="9" d="M46 22V75" />
      <path fill="#fac984" d="M37 75H63L50 97Z" />
      <path fill="#273253" d="M45 89H55L50 98Z" />
    </g>
  ),
  pincel: (
    <g transform="rotate(38 50 50)">
      <path fill="#3b74db" d="M39 44H61L56 92Q50 103 44 92Z" />
      <path fill="#bf7136" d="M31 43Q23 27 46 4Q77 18 69 43Z" />
      <path fill="#f94d7e" d="M30 28L46 3Q68 11 70 28L58 22L49 32L40 23Z" />
      <rect x="30" y="39" width="40" height="18" rx="4" fill="#829ebc" />
    </g>
  ),
  livro: (
    <>
      <rect x="13" y="8" width="74" height="84" rx="9" fill="#4134ac" />
      <rect x="19" y="66" width="67" height="19" rx="6" fill="#fff3de" />
      <rect x="13" y="8" width="74" height="61" rx="7" fill="#7751e6" />
      <path
        fill="#ffca34"
        d="M52 18L58 30L72 32L62 42L64 55L52 49L39 55L41 42L32 32L46 30ZM40 73H55V96L47 91L40 96Z"
      />
    </>
  ),
  cenoura: (
    <>
      <path
        fill="#4da842"
        d="M61 35Q34 11 54 4Q64 1 65 25Q77 -3 87 8Q96 14 76 27Q100 19 98 33Q98 46 61 35"
      />
      <path fill="#ff8726" d="M5 94Q36 6 66 29Q98 53 5 94" />
      <path stroke="#df5717" strokeWidth="5" d="M32 45L42 53M20 67L27 72M53 63L61 69" />
    </>
  ),
  pera: (
    <>
      <path
        fill="#abcf35"
        d="M15 68Q12 54 32 36Q35 15 50 15Q66 15 68 37Q87 55 86 69Q86 93 50 93Q14 93 15 68"
      />
      <path fill="#408841" d="M53 17Q61 1 81 7Q76 22 53 17" />
      <path stroke="#834330" strokeWidth="6" d="M51 21L46 5" />
      <ellipse cx="31" cy="59" rx="6" ry="10" fill="#dfed89" />
    </>
  ),
  milho: (
    <>
      <rect x="26" y="5" width="48" height="80" rx="23" fill="#ffc634" />
      <path stroke="#ef9b0d" strokeWidth="3" d="M42 8V70M58 8V70M27 25H73M26 40H74M27 55H73" />
      <path fill="#54b351" d="M50 95Q11 81 10 35Q49 61 50 95" />
      <path fill="#2b9755" d="M50 95Q43 69 91 32Q87 81 50 95" />
    </>
  ),
}
function Amigo({ nome }: { nome: string }) {
  const gato = nome === 'gato',
    sapo = nome === 'sapo'
  const pele = gato ? '#ffaf3c' : sapo ? '#68c953' : '#ebe6ff'
  return (
    <>
      {gato ? (
        <path fill={pele} d="M11 52L13 8L47 33H56L87 8L90 57Z" />
      ) : sapo ? (
        <>
          <circle cx="30" cy="42" r="21" fill={pele} />
          <circle cx="70" cy="42" r="21" fill={pele} />
        </>
      ) : (
        <g stroke={pele} strokeWidth="7" fill="#fc97ae">
          <ellipse cx="33" cy="29" rx="11" ry="25" />
          <ellipse cx="67" cy="29" rx="11" ry="25" />
        </g>
      )}
      <ellipse cx="50" cy="60" rx="42" ry="33" fill={pele} />
      {[31, 69].map((x) => (
        <g key={x}>
          <circle cx={x} cy={sapo ? 43 : 55} r="10" fill="white" />
          <circle cx={x} cy={sapo ? 43 : 55} r="7" fill="#182238" />
          <circle cx={x - 2} cy={sapo ? 41 : 53} r="2" fill="white" />
        </g>
      ))}
      <path fill="none" stroke="#31264a" strokeWidth="4" d="M37 71Q50 82 63 71" />
      {!sapo && <ellipse cx="50" cy="65" rx="6" ry="4" fill="#cd6684" />}
    </>
  )
}
export function Produto({ nome }: { nome: string }) {
  const etiqueta = /^(Queijo|Pão|Bolo|Suco|Água|Leite) · (\d+)$/.exec(nome)
  if (etiqueta)
    return (
      <>
        <Produto nome={etiqueta[1]!.toLowerCase()} />
        <span>{nome}</span>
      </>
    )
  if (['uva', 'maçã', 'banana'].includes(nome)) return <Fruta tipo={nome} />
  if (nome === 'moedas') return <Moeda />
  const desenho = ['coelho', 'gato', 'sapo'].includes(nome) ? (
    <Amigo nome={nome} />
  ) : Object.hasOwn(produtos, nome) ? (
    produtos[nome as keyof typeof produtos]
  ) : null
  return desenho ? (
    <svg aria-hidden="true" viewBox="0 0 100 100" strokeLinecap="round">
      {desenho}
    </svg>
  ) : (
    <span>{nome}</span>
  )
}
