'use client'
import {
  Binary,
  Box,
  ChevronRight,
  Cloud,
  Flag,
  Gauge,
  GitBranch,
  KeyRound,
  Landmark,
  LockKeyhole,
  Map as MapIcon,
  MessageSquare,
  Newspaper,
  PackageOpen,
  RadioTower,
  Server,
  ShieldCheck,
  TrainFront,
  Users,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import { MapaResgate, Resgate } from './estacao-resgate'
import {
  acionar,
  type Cenario,
  catracaInicial,
  type Evento,
  type Plano,
  type Quadro,
} from './estacao-simulador'

function Catraca({ c, p }: { c: Cenario; p: Plano }) {
  const [estado, definir] = useState(catracaInicial)
  const eventos: Evento[] = ['Ingresso válido', 'Passagem']
  if (c.cena === 'evento') eventos.push('Fim do prazo')
  return (
    <details className="ea-manual">
      <summary>Testar outra ordem de eventos</summary>
      <p role="status">
        {estado.resultado} • {estado.aberta ? 'Aberta' : 'Fechada'} • Passagens • {estado.total}
      </p>
      <div className="ea-jogar">
        {eventos.map((v) => (
          <button type="button" key={v} onClick={() => definir((prev) => acionar(c, p, prev, v))}>
            {v}
          </button>
        ))}
        <button type="button" onClick={() => definir(catracaInicial)}>
          Zerar teste
        </button>
      </div>
    </details>
  )
}
function Ramo({
  x,
  y,
  n,
  graus,
  tamanho,
}: {
  x: number
  y: number
  n: number
  graus: number
  tamanho: number
}) {
  if (n <= 0) return null
  const x2 = x + Math.sin(graus) * tamanho,
    y2 = y - Math.cos(graus) * tamanho
  return (
    <g>
      <line
        x1={x}
        y1={y}
        x2={x2}
        y2={y2}
        stroke={n === 1 ? '#ffe177' : '#64ead3'}
        strokeWidth={n + 2}
        strokeLinecap="round"
      />
      <circle cx={x2} cy={y2} r="4" fill="white" />
      {[-1, 1].map((l) => (
        <Ramo key={l} x={x2} y={y2} graus={graus + l * 0.65} tamanho={tamanho * 0.75} n={n - 1} />
      ))}
    </g>
  )
}
function Rotas({ q }: { q: Quadro }) {
  const pontos = [
    [47, 92],
    [175, 41],
    [175, 137],
    [309, 92],
    [302, 22],
  ] as const
  const nomes = ['Entrada', 'Jardim', 'Praça', 'Palco', 'Café']
  return (
    <svg
      className="ea-mapa"
      viewBox="0 0 360 178"
      role="img"
      aria-label={
        'Entrada liga a Jardim e Praça. Ambos levam ao Palco. Só Jardim liga ao Café. Caminho • ' +
        q.itens.slice(0, q.foco + 1).join(', ')
      }
    >
      {[
        [0, 1],
        [0, 2],
        [1, 3],
        [2, 3],
        [1, 4],
      ].map(([a, b]) => {
        const orig = pontos[a!]!,
          dest = pontos[b!]!
        const aceso = q.itens
          .slice(0, q.foco + 1)
          .some(
            (x, i) =>
              i < q.foco &&
              ((x === nomes[a!] && q.itens[i + 1] === nomes[b!]) ||
                (x === nomes[b!] && q.itens[i + 1] === nomes[a!])),
          )
        return (
          <line
            key={a + '-' + b}
            x1={orig[0]}
            y1={orig[1]}
            x2={dest[0]}
            y2={dest[1]}
            stroke={aceso ? '#ffdb6b' : '#5c90ce'}
            strokeWidth={aceso ? 7 : 4}
          />
        )
      })}
      {pontos.map(([x, y], i) => (
        <g key={x + '-' + y}>
          <circle
            cx={x}
            cy={y}
            r="12"
            fill={nomes[i] === q.itens[q.foco] ? '#ffdb6b' : '#125cad'}
            stroke="white"
            strokeWidth="3"
          />
          <text x={x} y={y + 31} textAnchor="middle" fill="white">
            {nomes[i]}
          </text>
        </g>
      ))}
    </svg>
  )
}
function Visual({ c, p, q, passo }: { c: Cenario; p: Plano; q: Quadro; passo: number }) {
  const id = c.cena
  if (id === 'resgate' || id === 'projeto')
    return (
      <MapaResgate
        atual={
          q.texto === 'Solar'
            ? 'Solar'
            : q.texto === 'Oficina' || q.texto === 'Energia insuficiente'
              ? 'Oficina'
              : passo >= 3
                ? 'Palco'
                : 'Estação'
        }
        bonus={id === 'resgate' ? 2 : Math.max(0, p[1]!)}
      />
    )
  if (id === 'ramos')
    return (
      <svg
        className="ea-mapa"
        viewBox="0 0 350 164"
        role="img"
        aria-label={'Desenho com ' + (passo ? q.foco : 1) + ' níveis'}
      >
        <path d="M90 155H260" stroke="#5994c4" strokeWidth="2" />
        <Ramo x={175} y={154} graus={0} tamanho={55} n={passo ? q.foco : 1} />
      </svg>
    )
  if (id === 'grafo') return <Rotas q={q} />
  if (id === 'arvore')
    // Cada pergunta tem o seu Sim e o seu Não, e a segunda pergunta fica abaixo do ramo do Sim da
    // primeira, sem linha passando por cima do texto.
    return (
      <svg
        className="ea-mapa"
        viewBox="0 0 360 164"
        role="img"
        aria-label="Oficina? Não leva ao primeiro lugar. Sim leva à pergunta Com som?: Sim ao segundo lugar, Não ao terceiro."
      >
        <path
          d="M150 26H59V124M150 26H250V66M250 88V94M175 94H302M175 94V124M302 94V124"
          fill="none"
          stroke="#6fc4fb"
          strokeWidth="4"
        />
        <text x="150" y="18" fill="white" textAnchor="middle">
          Oficina?
        </text>
        <text x="250" y="83" fill="white" textAnchor="middle">
          Com som?
        </text>
        {(
          [
            ['Não', 67, 70],
            ['Sim', 258, 52],
            ['Sim', 183, 116],
            ['Não', 310, 116],
          ] as const
        ).map(([s, x, y]) => (
          <text key={`${s}-${x}`} x={x} y={y} fill="white">
            {s}
          </text>
        ))}
        {[59, 175, 302].map((x, i) => (
          <g key={'ramo' + String(i)} transform={'translate(' + x + ' 130)'}>
            <rect
              width="104"
              height="33"
              rx="10"
              x="-52"
              y="-6"
              fill={i === q.foco ? '#ffdc67' : '#dceafb'}
            />
            <text y="16" textAnchor="middle" fill="#132d4d">
              {q.itens[i]}
            </text>
          </g>
        ))}
      </svg>
    )
  if (id === 'bairro')
    return (
      <div className="ea-barras">
        {['Centro', 'Vale'].map((l, i) => (
          <div key={l}>
            <span>{l}</span>
            <div>
              <i style={{ width: (!passo ? 0 : i ? 40 : 20) + '%' }} />
            </div>
            <b>{!passo ? (i ? '12/30' : '20/100') : i ? '40%' : '20%'}</b>
          </div>
        ))}
      </div>
    )
  if (id === 'paralelo' && passo)
    return (
      <div className="ea-barras">
        {q.itens.map((l, i) => (
          <div key={l}>
            <span>{l}</span>
            <div>
              <i style={{ width: Math.min(passo, i ? 3 - p[0]! : p[0]! + 1) * 33.33 + '%' }} />
            </div>
            <b>{Math.min(passo, i ? 3 - p[0]! : p[0]! + 1)} min</b>
          </div>
        ))}
      </div>
    )
  const Icon =
    (
      {
        estoque: Box,
        editar: PackageOpen,
        porta: Flag,
        evento: Flag,
        replica: Cloud,
        arquivo: LockKeyhole,
        canal: KeyRound,
        dados: MapIcon,
        termos: ShieldCheck,
        convite: MessageSquare,
        incidente: ShieldCheck,
        fontes: Newspaper,
        credito: Landmark,
        amostra: Users,
        acesso: RadioTower,
        impacto: Zap,
        trabalho: Gauge,
        boato: MessageSquare,
        rede: Server,
        concorrencia: GitBranch,
      } as Record<string, typeof Box>
    )[id] ?? Binary
  return (
    <div className="ea-dados">
      {q.itens.map((item, i) => (
        <div
          key={c.cena + '-' + String(i)}
          data-agora={q.foco === i}
          data-apagado={item === '×' || item === '✓'}
        >
          {['estoque', 'editar', 'porta', 'evento', 'rede', 'concorrencia', 'trabalho'].includes(
            id,
          ) ? (
            <Icon />
          ) : (
            <small>{String(i + 1).padStart(2, '0')}</small>
          )}
          <b>{item}</b>
          {id === 'rede' && i < q.itens.length - 1 && <ChevronRight />}
        </div>
      ))}
      {!q.itens.length && <Icon />}
    </div>
  )
}
export function PainelEstacao({
  c,
  p,
  q,
  passo,
  contador,
  total,
  demo,
  fim,
  erro,
}: {
  c: Cenario
  p: Plano
  q: Quadro
  passo: number
  contador: number
  total: number
  demo: boolean
  fim: boolean
  erro: boolean
}) {
  const jogo = fim && (c.cena === 'resgate' || c.cena === 'projeto')
  return (
    <div className="ea-painel">
      <div className="ea-led">
        <TrainFront />
        {demo
          ? 'Demonstração'
          : jogo
            ? 'Sua fase'
            : fim
              ? 'Teste concluído'
              : erro
                ? 'Teste para revisar'
                : passo
                  ? 'Executando'
                  : 'Estação Aberta'}
        {contador > 0 && !jogo && (
          <span>
            {contador} / {total}
          </span>
        )}
      </div>
      {jogo ? (
        <Resgate
          inicio={c.cena === 'projeto' ? p[0]! + 3 : 5}
          bonus={c.cena === 'projeto' ? p[1]! : 2}
          exportar={c.cena === 'projeto'}
        />
      ) : (
        <>
          <Visual c={c} p={p} q={q} passo={passo} />
          <div className="ea-leitura" role="status" data-erro={erro}>
            <strong>{q.texto}</strong>
            {q.nota && <small>{q.nota}</small>}
          </div>
          {fim && (c.cena === 'porta' || c.cena === 'evento') && <Catraca c={c} p={p} />}
        </>
      )}
    </div>
  )
}
