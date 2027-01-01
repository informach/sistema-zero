import type { PraticaGuiada } from '@sistemazero/core/activity-games/oficina'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type { ReactNode } from 'react'
import { Cartao } from '../../cartao'
import { Feira, Fruta, Moeda, Suco } from './arte'
import { CenaDaOficina } from './cenas'
import { Produto } from './produtos-da-feira'

/** A placa da feira mostra o que já foi separado, sem revelar a resposta. */
function Placa({ itens }: { itens: string[] }) {
  if (!itens.length)
    return (
      <g fill="none" stroke="#ffd772" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-42-12h84L33 21h-66ZM-24-12q24-47 48 0M-14-3v14M0-3v14M14-3v14" />
      </g>
    )
  return (
    <>
      {itens.map((nome, i) => (
        <svg
          key={['esquerda', 'meio', 'direita'][i]}
          x={-29 + (i - (itens.length - 1) / 2) * 61}
          y="-33"
          width="58"
          height="58"
          viewBox="0 0 52 52"
        >
          <Produto nome={nome} />
        </svg>
      ))}
    </>
  )
}

/** Os controles são HTML e continuam acessíveis ao teclado, inclusive sobre o balcão. */
export function BancaDaPratica({
  imagem,
  t,
  atual,
  opcoes,
}: {
  imagem: string
  t: PraticaGuiada
  atual: number[]
  opcoes: ReactNode
}) {
  const contar = t.tipo === 'medir' && t.pecas[0] !== 'moedas'
  const itens = !opcoes ? [] : atual.flatMap((i) => (i < 0 ? [] : [t.pecas[i]!.split('|')[0]!]))
  return (
    <Cartao solto className="kz-ofi-cena kz-ofi-banca">
      <Feira
        faisca
        imagem={imagem}
        banca={{
          nome: 'Feirinha',
          placa: contar ? <Placa itens={t.pecas} /> : opcoes ? <Placa itens={itens} /> : <Moedas />,
          produtos: opcoes ? null : contar ? (
            <svg x="384" y="211" width="116" height="116" viewBox="0 0 100 100">
              <Produto nome={t.pecas[0]!} />
            </svg>
          ) : (
            <g transform="translate(355 224)">
              <Moeda size={92} />
              <g transform="translate(92 15)">
                <Moeda size={78} />
              </g>
            </g>
          ),
        }}
      />
      {opcoes}
    </Cartao>
  )
}

function Moedas() {
  return (
    <g transform="translate(-30 -34)">
      <Moeda size={60} />
    </g>
  )
}

export function quantidadeComUnidade(total: number, unidade: string) {
  if (total !== 1) return total + ' ' + unidade
  const singular = unidade
    .replace(/^reais$/, 'real')
    .replace(/^aluguéis$/, 'aluguel')
    .replace(/s( |$)/, '$1')
  return '1 ' + singular
}

export function BarracaDaPratica({
  imagem,
  t,
  total,
}: {
  imagem: string
  t: PraticaGuiada
  total: number
}) {
  const uva = t.pecas.includes('Uvas')
  const medida = t.tipo === 'medir'
  return (
    <Cartao solto className="kz-ofi-cena kz-ofi-suco">
      <Feira
        imagem={imagem}
        banca={{
          nome: uva ? 'Suco de uva' : 'Limonada',
          produtos: uva ? (
            <>
              <g transform="translate(146 206)">
                <Fruta tipo="uva" size={120} />
              </g>
              <g transform="translate(465 222)">
                <Fruta tipo="uva" size={108} />
              </g>
            </>
          ) : (
            <Suco />
          ),
          placa: medida ? (
            <text y="9" textAnchor="middle" fontSize="31" fontWeight="800" fill="#fffce3">
              {quantidadeComUnidade(total, t.pecas[0]!)}
            </text>
          ) : (
            <Moedas />
          ),
        }}
      />
    </Cartao>
  )
}

const azul = 'var(--kz-azul)',
  marinho = 'var(--kz-noite-contorno)',
  amarelo = 'var(--kz-amarelo)',
  coral = '#ef5263',
  verde = 'var(--kz-teal)'
function Folha({ cor = azul }: { cor?: string }) {
  return (
    <g>
      <rect width="100" height="126" rx="10" fill={cor} />
      <rect x="5" y="5" width="90" height="114" rx="7" fill="white" />
      <rect x="21" y="21" width="51" height="11" rx="5" fill={cor} />
      <path stroke="#afc7ef" strokeWidth="6" d="M21 47h58M21 61h48M21 75h58" />
      <path stroke={verde} strokeWidth="5" fill="none" d="M47 103q23-34 16-9t18-3" />
    </g>
  )
}
function Celular() {
  return (
    <g>
      <rect width="70" height="124" rx="13" fill={marinho} />
      <rect x="5" y="6" width="60" height="107" rx="9" fill="#8cdaf5" />
      <path d="M5 84L65 24v23L5 107Z" fill="#fff" opacity=".42" />
      <path d="M23 6h24" stroke={marinho} strokeWidth="7" />
      <circle cx="35" cy="118" r="3" fill="white" />
    </g>
  )
}
function Aviso() {
  return (
    <g>
      <circle cx="50" cy="52" r="49" fill={coral} />
      <path d="M50 24v33m0 18v2" stroke="white" strokeWidth="11" strokeLinecap="round" />
    </g>
  )
}
function Mala({ cabos = false }: { cabos?: boolean }) {
  return (
    <g>
      <path
        d="M38 34V16q0-12 12-12h22q12 0 12 12v18"
        fill="none"
        stroke={marinho}
        strokeWidth="9"
      />
      <rect y="21" width="122" height="100" rx={cabos ? 17 : 35} fill={azul} />
      <rect x="10" y="32" width="102" height="73" rx="15" fill="#abc9ff" />
      {cabos ? (
        <path d="M20 50q80 0 47 33T44 63T99 77" fill="none" stroke={marinho} strokeWidth="7" />
      ) : (
        <g transform="translate(67 40) scale(.62)">
          <Celular />
        </g>
      )}
      <path d="M6 80h110v20q0 15-16 15H22Q6 115 6 100Z" fill={verde} />
      <path d="M10 85h100" stroke="#80ead4" strokeWidth="5" />
      <rect x="14" y="84" width="10" height="16" rx="3" fill={amarelo} />
    </g>
  )
}
function Roda() {
  return (
    <g fill="none" stroke={marinho}>
      <circle r="34" strokeWidth="8" />
      <path d="M0-30v60M-30 0h60M-21-21l42 42M-21 21l42-42" strokeWidth="2" />
    </g>
  )
}
function Bicicleta({ trava = false }: { trava?: boolean }) {
  return (
    <g strokeWidth="7" strokeLinejoin="round">
      <g transform="translate(32 83)">
        <Roda />
      </g>
      <g transform="translate(145 83)">
        <Roda />
      </g>
      <path d="M32 83l29-50h64L84 83H32m52 0L55 18m90 65L117 8h22" fill="none" stroke={azul} />
      <path d="M40 16h29" stroke={marinho} />
      {trava && (
        <g transform="translate(52 18)">
          <path d="M8 27V15a15 15 0 0 1 30 0v12" stroke={marinho} fill="none" />
          <rect y="24" width="46" height="36" rx="7" fill={amarelo} />
          <circle cx="23" cy="41" r="5" fill={marinho} />
        </g>
      )}
    </g>
  )
}
function PlacaDeRua({ degraus = false }: { degraus?: boolean }) {
  return (
    <g>
      <rect x="65" y="4" width="12" height="117" rx="4" fill={marinho} />
      <path fill={azul} d="M32 9h87l19 19-19 19H32Z" />
      <path fill={verde} d="M110 55H21L2 74l19 19h89Z" />
      {degraus ? (
        <path d="M51 37h13V28h13v-9h14" stroke="white" strokeWidth="6" fill="none" />
      ) : (
        <path d="M47 27h50M33 74h50" stroke="white" strokeWidth="6" />
      )}
    </g>
  )
}
function Tela({ jogo = false }: { jogo?: boolean }) {
  return (
    <g>
      <path d="M76 90v30m-37 0h74" stroke={marinho} strokeWidth="10" />
      <rect width="152" height="100" rx="12" fill={marinho} />
      <rect x="6" y="6" width="140" height="88" rx="8" fill="#fff" />
      {jogo ? (
        <>
          <path d="M6 86V66Q57 27 86 61T146 39V86Q146 94 138 94H14Q6 94 6 86" fill={verde} />
          <path d="M47 60V25l32 10-32 10" fill={coral} stroke={coral} strokeWidth="4" />
          <circle cx="113" cy="28" r="14" fill={amarelo} />
        </>
      ) : (
        <>
          <path d="M24 25h95M24 43h83" stroke="#b2ccf8" strokeWidth="10" />
          <rect x="77" y="62" width="52" height="18" rx="6" fill={azul} />
        </>
      )}
    </g>
  )
}
function Agenda({ dupla = false }: { dupla?: boolean }) {
  return (
    <g>
      <rect y="10" width="133" height="108" rx="12" fill="#fff" stroke="#96afda" strokeWidth="3" />
      <path d="M0 42V23Q0 10 12 10h109q12 0 12 13v19" fill={coral} />
      <path d="M28 4v17M105 4v17" strokeWidth="10" stroke={marinho} strokeLinecap="round" />
      <path d="M17 63h100M17 86h100" stroke="#bed0ee" strokeWidth="14" strokeDasharray="18 9" />
      <rect x="43" y="54" width="23" height="20" rx="4" fill={azul} />
      {dupla && <rect x="52" y="64" width="23" height="20" rx="4" fill={amarelo} />}
    </g>
  )
}
function Pote({ tinta = false }: { tinta?: boolean }) {
  return (
    <g>
      <path d="M6 44h110l-12 72H18Z" fill={tinta ? azul : coral} />
      <path d="M0 43h122v18H0z" fill={tinta ? '#6eb2ff' : '#ff9072'} />
      {tinta ? (
        <>
          <rect
            x="15"
            y="8"
            width="121"
            height="18"
            rx="7"
            fill={marinho}
            transform="rotate(9 60 17)"
          />
          <path d="M39 52v33q7 13 14 0V52" fill="#8ed7ff" />
        </>
      ) : (
        <path d="M61 43Q21 41 22 6Q55 3 61 37Q74 3 108 5Q101 43 61 43" fill={verde} />
      )}
    </g>
  )
}
function Estojo({ sementes = false }: { sementes?: boolean }) {
  return (
    <g>
      <rect y="17" width="160" height="95" rx="18" fill={azul} />
      <rect x="7" y="24" width="146" height="70" rx="13" fill="#c5eafe" />
      {sementes ? (
        [25, 48, 72, 96, 117, 134].map((x, i) => (
          <ellipse
            key={x}
            cx={x}
            cy={i % 2 ? 42 : 70}
            rx="11"
            ry="7"
            fill={[verde, '#a76127', amarelo][i % 3]}
          />
        ))
      ) : (
        <>
          <path d="M22 73l4-35q28-15 66 8t44 19l-7 16H22" fill={amarelo} />
          <path d="M27 59l45 9 51-6" stroke={coral} strokeWidth="7" fill="none" />
        </>
      )}
    </g>
  )
}

/** Um desenho por relato do laboratório, nas duas séries de atividades. */
const laboratorio: Record<number, ReactNode> = {
  1: (
    <>
      <Mala />
      <path d="M120 41l35 37h15v14h-17l-44-41" fill={amarelo} />
      <circle cx="112" cy="43" r="13" stroke={amarelo} strokeWidth="9" fill="none" />
    </>
  ),
  2: (
    <>
      <Celular />
      <g transform="translate(49 -4) scale(.72)">
        <Aviso />
      </g>
    </>
  ),
  3: <Estojo />,
  4: <PlacaDeRua degraus />,
  5: <Pote />,
  6: <Tela jogo />,
  7: <Agenda />,
  8: (
    <>
      <g transform="translate(45 78)">
        <Roda />
      </g>
      <g transform="translate(116 78)">
        <Roda />
      </g>
      <path d="M18 69h130l-10-40H81L58 9H30Z" fill={coral} />
      <path d="M23 55h42" stroke={amarelo} strokeWidth="9" />
    </>
  ),
  9: <Bicicleta />,
}
const biblioteca: Record<number, ReactNode> = {
  1: <Mala cabos />,
  2: (
    <>
      <path d="M15 48h40l44-34v94L55 76H15Z" fill={azul} />
      <path
        d="M115 35q22 25 0 50m13-65q36 40 0 80"
        fill="none"
        stroke={coral}
        strokeLinecap="round"
        strokeWidth="8"
      />
    </>
  ),
  3: <Estojo sementes />,
  4: <PlacaDeRua />,
  5: <Agenda dupla />,
  6: <Tela />,
  7: (
    <>
      <Tela />
      <g transform="translate(123 40) scale(.7)">
        <Celular />
      </g>
    </>
  ),
  8: <Pote tinta />,
  9: <Bicicleta trava />,
  10: (
    <>
      <Tela />
      <rect x="13" y="12" width="125" height="74" fill={azul} />
      <text x="75" y="62" fill="white" fontSize="40" fontWeight="800" textAnchor="middle">
        A07
      </text>
    </>
  ),
}
function Cadernos({ etapa }: { etapa: number }) {
  return (
    <>
      {[verde, amarelo, azul].map((cor, i) => (
        <g key={cor} transform={`translate(${i * 7} ${(2 - i) * 18 + 32})`}>
          <path d="M0 0h126v26H0z" fill={cor} />
          <path d="M8 5h118v16H8q-6-8 0-16" fill="white" />
          <path d="M29 13h94" stroke="#d7e2f6" strokeWidth="3" />
        </g>
      ))}
      <g transform="translate(104 7) scale(.67)">
        {[1, 2, 4, 6, 7].includes(etapa) ? <Agenda /> : <Folha cor={verde} />}
      </g>
    </>
  )
}
function Evento({ etapa }: { etapa: number }) {
  return (
    <>
      <path d="M8 19h87L83 119H21Z" fill={verde} />
      <rect x="2" y="12" width="99" height="15" rx="5" fill={marinho} />
      <path d="M32 50h38l-8-9m8 44H32l8 9" stroke="white" strokeWidth="6" fill="none" />
      {[6, 7].includes(etapa) ? (
        <g transform="translate(95 57) rotate(-14)">
          <path d="M0 0h28L73-24V52L28 28H0" fill={coral} />
          <path d="M12 28l5 23" stroke={marinho} strokeWidth="11" />
        </g>
      ) : (
        <g transform="translate(93 58)">
          <Moeda size={64} />
        </g>
      )}
    </>
  )
}
function Contrato({ etapa }: { etapa: number }) {
  return (
    <>
      <g transform="rotate(-9 55 60)">
        <Folha cor="#cf772e" />
      </g>
      {[2, 7, 9, 10].includes(etapa) ? (
        <g transform="translate(78 52)">
          <rect y="8" width="99" height="61" rx="10" fill={marinho} />
          <rect x="24" width="41" height="20" rx="5" fill={marinho} />
          <circle cx="49" cy="38" r="23" fill="#9ed8fa" />
          <circle cx="49" cy="38" r="15" fill={azul} />
          <circle cx="55" cy="32" r="5" fill="white" />
        </g>
      ) : (
        <g transform="translate(79 48)">
          <Moeda size={76} />
        </g>
      )}
    </>
  )
}

export function Ilustracao({ faixa, t }: { faixa: AgeBand; t: PraticaGuiada }) {
  const { etapa, previsao } = t
  if (previsao)
    return (
      <div className="kz-ofi-grafico" aria-hidden>
        <CenaDaOficina tema="copos" />
        {previsao.map(({ preco, usos }) => (
          <div key={preco}>
            <span>
              <i style={{ height: usos + '%' }}>
                <b>{usos}</b>
              </i>
            </span>
            <strong>R$ {preco}</strong>
          </div>
        ))}
      </div>
    )
  const desenho =
    faixa === 'inventor' ? (
      (t.biblioteca ? biblioteca : laboratorio)[etapa]
    ) : faixa === 'arquiteto' ? (
      <Cadernos etapa={etapa} />
    ) : faixa === 'visionario' ? (
      <Evento etapa={etapa} />
    ) : (
      <Contrato etapa={etapa} />
    )
  return (
    <svg className="kz-ofi-ilustracao" viewBox="0 0 330 178" aria-hidden>
      <ellipse cx="165" cy="151" rx="127" ry="12" fill="#c7d9f5" />
      <path d="M38 84Q18 20 88 26T221 9Q285 0 297 70T254 146H68Q41 121 38 84" fill="#d8e9ff" />
      <path
        d="M50 40v18m-9-9h18M280 86v18m-9-9h18"
        stroke={amarelo}
        strokeLinecap="round"
        strokeWidth="6"
      />
      <circle cx="265" cy="33" r="6" fill="#9f83f5" />
      <circle cx="65" cy="112" r="6" fill={verde} />
      <g transform={`translate(${faixa === 'inventor' ? 93 : 76} 25)`}>{desenho}</g>
    </svg>
  )
}
