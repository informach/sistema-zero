/** Vinhetas dos quadros de decisão. Não indicam quantidade, preço ou opção correta. */
export type Tema = 'cadernos' | 'copos' | 'catalogo' | 'identidade' | 'campanha' | 'fotos'

export function temaDoServico(nome: string): Tema {
  if (nome.startsWith('Identidade')) return 'identidade'
  if (nome.startsWith('Campanha')) return 'campanha'
  if (nome.startsWith('Fotos')) return 'fotos'
  return 'catalogo'
}

const azul = 'var(--kz-azul)'
const fundo = 'var(--kz-azul-degrau)'
const sol = 'var(--kz-amarelo)'
const verde = 'var(--kz-verde)'
const roxo = 'var(--kz-roxo)'
const rosa = 'var(--kz-rosa)'

function DesenhoDaCena({ tema }: { tema: Tema }) {
  switch (tema) {
    case 'cadernos':
      return (
        <>
          <g transform="rotate(-12 51 37)">
            <rect x="23" y="8" width="45" height="57" rx="6" fill={fundo} />
            <rect x="24" y="7" width="44" height="53" rx="6" fill={azul} />
            <path d="M33 7v53" stroke={fundo} strokeWidth="3" />
            <path d="M22 17h7m-7 10h7m-7 10h7m-7 10h7" stroke="white" strokeWidth="4" />
            <rect x="40" y="17" width="21" height="14" fill="white" rx="3" />
            <path d="M45 22h11m-11 4h7" stroke={azul} strokeWidth="2" />
          </g>
          <path d="M49 43h42v24H49z" fill="#df8134" />
          <path d="M48 43h43l8-10H56z" fill={sol} />
          <path d="M49 43H39l8-10h9z" fill="#ec9c25" />
          <path d="M71 43v24h-8V43l8-10h8z" fill="#ffdf93" />
          <path d="M80 53v8m-4-4 4-4 4 4" stroke="white" strokeWidth="3" fill="none" />
        </>
      )
    case 'copos':
      return (
        <>
          <path d="M22 15h37l-5 45q-1 6-7 6H34q-6 0-7-6Z" fill={azul} />
          <path d="M23 19h27l-4 42H28Z" fill="#5397ff" />
          <rect x="19" y="11" width="43" height="10" rx="5" fill={fundo} />
          <path d="M49 27h39l-5 34q-1 6-7 6H61q-6 0-7-6Z" fill={verde} />
          <path d="M50 31h29l-4 34H58Z" fill="#27b98a" />
          <rect x="46" y="22" width="45" height="10" rx="5" fill={verde} />
          <path
            d="M61 47a8 8 0 0 1 15-3m0-5v6h-6m6 6a8 8 0 0 1-15 3m0 5v-6h6"
            fill="none"
            stroke="white"
            strokeWidth="3"
          />
          <path d="M65 21 73 6h13" stroke={sol} strokeWidth="5" fill="none" />
        </>
      )
    case 'catalogo':
      return (
        <>
          <path d="M12 14h84v49H63l-9 4-9-4H12Z" fill={fundo} />
          <path d="M16 9q22-4 38 6 19-10 38-6v48q-20-3-38 5-17-8-38-5Z" fill="white" />
          <path d="M54 15v47" stroke="#c8d8f8" strokeWidth="3" />
          <rect x="21" y="16" width="27" height="24" rx="3" fill={azul} />
          <circle cx="40" cy="23" r="4" fill={sol} />
          <path d="m22 38 9-12 9 12" fill="#87edc5" />
          <path d="M23 46h22m-22 5h13m25-30h23m-23 6h16" stroke="#849fce" strokeWidth="3" />
          <rect x="61" y="34" width="24" height="17" rx="3" fill={sol} />
          <path d="m69 44 4-6 5 8h-10" fill={rosa} />
        </>
      )
    case 'identidade':
      return (
        <>
          {([roxo, azul, verde, rosa] as const).map((cor, i) => (
            <g key={cor} transform={`rotate(${i * 31 - 48} 52 56)`}>
              <rect
                x="39"
                y="6"
                width="26"
                height="62"
                rx="6"
                fill="white"
                stroke="#cadbf6"
                strokeWidth="2"
              />
              <path d="M42 10h20v33H42z" fill={cor} />
              <path d="M42 30h20v13H42z" fill="white" opacity=".3" />
            </g>
          ))}
          <circle cx="52" cy="56" r="5" fill={fundo} />
        </>
      )
    case 'campanha':
      return (
        <g transform="rotate(-14 54 38)">
          <path d="m32 43 8 23h13l-7-22" fill={fundo} />
          <path d="M31 25h14L78 9v53L45 46H31Z" fill={sol} />
          <rect x="17" y="24" width="31" height="24" rx="7" fill={azul} />
          <ellipse cx="77" cy="35" rx="9" ry="27" fill="#ee9031" />
          <ellipse cx="78" cy="35" rx="5" ry="19" fill={rosa} />
          <path d="M93 35h10M91 23l8-5m-8 29 8 5" stroke={azul} strokeWidth="4" />
        </g>
      )
    case 'fotos':
      return (
        <>
          <path d="m33 26 7-15h28l8 15" fill={fundo} />
          <rect x="15" y="20" width="78" height="43" rx="9" fill={azul} />
          <circle cx="54" cy="41" r="21" fill="white" />
          <circle cx="54" cy="41" r="16" fill={fundo} />
          <circle cx="49" cy="36" r="6" fill="#8ddff9" />
          <rect x="76" y="26" width="10" height="6" rx="2" fill={sol} />
        </>
      )
  }
}

export function CenaDaOficina({ tema }: { tema: Tema }) {
  return (
    <svg
      viewBox="0 0 110 76"
      aria-hidden
      className="kz-ofi-vinheta"
      data-tema={tema}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx="54" cy="66" rx="43" ry="6" fill="#c8dafa" />
      <path d="M15 60Q-5 19 36 10T90 15Q115 38 87 61Z" fill="#d8e9ff" />
      <path d="M12 8v10m-5-5h10" stroke={sol} strokeWidth="4" />
      <circle cx="98" cy="60" r="3" fill={roxo} />
      <DesenhoDaCena tema={tema} />
    </svg>
  )
}
