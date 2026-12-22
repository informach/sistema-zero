'use client'

import {
  BatteryCharging,
  Binary,
  Box,
  Check,
  CircleDashed,
  CloudDownload,
  Diamond,
  FileText,
  Folder,
  LockKeyhole,
  Mail,
  MessageCircle,
  Moon,
  Package,
  RadioTower,
  Recycle,
  Satellite,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  TriangleAlert,
  Users,
  Wifi,
  X,
} from 'lucide-react'
import { Corrida, Robo } from './aurora-corrida'
import {
  atualizar,
  calcular,
  disparo,
  mover,
  nome,
  type PainelAurora,
  rochas,
  simular,
  terreno,
  valores,
} from './aurora-simulador'

function Grafo({ config, p, passo }: PainelAurora) {
  const grau = config.cena === 'grau'
  const alvo = grau ? p[0]! : passo === 2 && p[0] === 2 * p[1]! ? 3 : passo ? p[1]! + 1 : 0
  const pontos = [
    [48, 86],
    [195, 34],
    [195, 138],
    [342, 86],
  ] as const
  const parada = p[1]! + 1
  const rede = [
    [0, 1],
    [0, 2],
    ...(grau
      ? [
          [1, 2],
          [1, 3],
          [2, 3],
        ]
      : p[0] === -1
        ? []
        : [
            [1, 3],
            [1, 2],
            [2, 3],
          ].slice(p[0], p[0]! + 1)),
  ]
  return (
    <svg
      className="au-grafo"
      viewBox="0 0 390 172"
      role="img"
      aria-label={
        grau
          ? 'Conexões A B, A C, B C, C D. Interrompida B D.'
          : 'Conexões A B, A C. Nova ligação • ' + nome(config, p, 0)
      }
    >
      {rede.map(([a, b], i) => {
        const [x1, y1] = pontos[a!]!,
          [x2, y2] = pontos[b!]!
        const falha = grau && a === 1 && b === 3
        const aceso = grau
          ? a === alvo || b === alvo
          : passo > 0 && ((a === 0 && b === parada) || (passo === 2 && a === parada && b === 3))
        return (
          <line
            key={String(a) + b}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={
              falha ? '#ff947e' : aceso ? '#ffcf50' : i === 2 && !grau ? '#55edcf' : '#a2b5ef'
            }
            strokeWidth={aceso ? 7 : 4}
            strokeDasharray={falha ? '6 8' : undefined}
          />
        )
      })}
      {pontos.map(([x, y], i) => (
        <g key={x + '-' + y}>
          <circle
            cx={x}
            cy={y}
            r={25}
            stroke="#e4e6ff"
            strokeWidth="3"
            fill={i === alvo ? '#ffda66' : '#3c357b'}
          />
          <text
            x={x}
            y={y + 7}
            textAnchor="middle"
            fontSize="22"
            fill={i === alvo ? '#27224f' : 'white'}
          >
            {'ABCD'[i]}
          </text>
        </g>
      ))}
    </svg>
  )
}
function Pista({ p, passo }: PainelAurora) {
  const { x, y, visitados, estado } = mover(p, passo)
  return (
    <div
      className="au-grade"
      role="img"
      aria-label={
        'Antena no alto à direita. Cratera no centro. Veículo na linha ' +
        (y + 1) +
        ', coluna ' +
        (x + 1) +
        '. ' +
        estado
      }
    >
      {Array.from({ length: 9 }, (_, i) => (
        <div key={'pos' + String(i)} data-rastro={visitados.includes(i)}>
          {i === 4 ? <span className="au-buraco" /> : i === 2 ? <RadioTower /> : '·'}
        </div>
      ))}
      <div className="au-veiculo" style={{ left: (x * 100) / 3 + '%', top: (y * 100) / 3 + '%' }}>
        <Robo />
      </div>
    </div>
  )
}
function Faixa({ p, passo }: PainelAurora) {
  const restaurado = ['A', 'B', 'A']
    .map((v, i) => v.repeat(Math.max(0, p[i]! + (i === 1 ? 1 : 2))))
    .slice(0, passo)
    .join('')
  return (
    <div className="au-bin">
      {['AAABBAAA', restaurado].map((t, i) => (
        <div
          key={i ? 'copia' : 'original'}
          role="img"
          aria-label={(i ? 'Restaurado ' : 'Original ') + t}
        >
          <small>{i ? 'Restaurado' : 'Original'}</small>
          <div>
            {Array.from({ length: Math.max(8, t.length) }, (_, j) => (
              <span key={String(j)} data-cor={t[j]}>
                {t[j] ?? '·'}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
function Mostrador(q: PainelAurora) {
  const { config: c, p, passo: n, erro } = q
  const l = (i: number) => nome(c, p, i)
  const v = valores(c)
  const idade = c.cena
  const [a, b, d] = p
  switch (idade) {
    case 'trilha':
      return <Pista {...q} />
    case 'rota':
    case 'grau':
      return <Grafo {...q} />
    case 'jogo':
    case 'ajustar':
    case 'pagina':
      return <Corrida {...q} />
    case 'tipos':
      return (
        <div className="au-identidade">
          <Robo />
          <div className="au-linha">
            {[Satellite, BatteryCharging, Wifi].map((Icon, i) => (
              <div key={c.grupos[i]!.nome} data-agora={n === i + 1}>
                <Icon />
                {c.grupos[i]!.nome}
                <strong>{l(i)}</strong>
              </div>
            ))}
          </div>
        </div>
      )
    case 'contrato':
      return (
        <div className="au-linha">
          {v.map((x, i) => (
            <div key={x} data-agora={i === n - 1}>
              <BatteryCharging />
              Carga {x}
              <strong>
                {i >= n
                  ? '?'
                  : a !== 1
                    ? 'Sem carga informada'
                    : b === 0
                      ? x >= 3
                        ? 'Partir'
                        : 'Aguardar'
                      : l(1)}
              </strong>
            </div>
          ))}
        </div>
      )
    case 'ciclo':
      return (
        <div className="au-linha">
          {terreno.map((r, i) => {
            const pegou = i < n && (b === 0 || (b === 1 ? r : !r))
            return (
              <div key={String(i)} data-agora={n === i + 1}>
                {r ? <Diamond fill="#80edcc" color="#318267" /> : <CircleDashed />}
                {r ? 'Pedra' : 'Vazio'}
                <strong>{i >= n ? '…' : pegou ? (r ? 'Coletada' : 'Erro') : 'Passou'}</strong>
              </div>
            )
          })}
        </div>
      )
    case 'contar':
    case 'depurar':
    case 'medir':
      return (
        <div className="au-linha">
          {v.map((x, i) => (
            <div key={'d' + String(i)} data-agora={n === i + 1}>
              {idade === 'medir' ? x ? <Sun /> : <Moon /> : <Binary />}
              <b>{idade === 'medir' ? (x ? 'Luz' : 'Sombra') : x}</b>
              <strong>
                {i >= n
                  ? '…'
                  : disparo(c, a!, x)
                    ? idade === 'medir'
                      ? '+' + [1, 2, 4][b!]
                      : b === 2
                        ? 'Zera'
                        : b === 1
                          ? '+' + x
                          : '+1'
                    : 'Ignora'}
              </strong>
            </div>
          ))}
        </div>
      )
    case 'dobro':
    case 'custo':
      return (
        <div className="au-linha">
          {v.map((x, i) => (
            <div key={x} data-agora={n === i + 1}>
              <SlidersHorizontal />
              {x} {idade === 'custo' ? (x === 1 ? 'trecho' : 'trechos') : 'painéis'}
              <strong>{i < n ? calcular(c, p, x) + ' unidades' : '?'}</strong>
            </div>
          ))}
        </div>
      )
    case 'ficha':
    case 'vetor':
      return (
        <div className="au-linha">
          {atualizar(c, p, n).map((x, i) => (
            <div key={String(i)} data-agora={n ? n === i + 1 : idade === 'ficha' && a === i}>
              <BatteryCharging />
              {i + 1} • {['Sol', 'Lua', 'Íris'][i]}
              <strong>
                {rochas[i]}
                {i < n ? ' → ' + x : ''}
              </strong>
            </div>
          ))}
        </div>
      )
    case 'modulos':
    case 'pacotes':
    case 'reuso':
    case 'protocolo':
    case 'vida':
      return (
        <div className="au-linha">
          {c.grupos.map((g, i) => (
            <div key={g.nome} data-agora={n === i + 1} data-rever={erro === i}>
              {idade === 'modulos' ? (
                <Box />
              ) : idade === 'vida' ? (
                <Recycle />
              ) : idade === 'protocolo' ? (
                <Wifi />
              ) : (
                <Package />
              )}
              <small>
                {idade === 'protocolo' ? ['1 · 3 · 3', 'Reenvio', 'Confirmação'][i] : g.nome}
              </small>
              <strong>{idade === 'pacotes' && i < n ? ['RA', 'AU', 'RO'][p[i]!] : l(i)}</strong>
            </div>
          ))}
        </div>
      )
    case 'compactar':
      return <Faixa {...q} />
    case 'versoes':
      return (
        <div className="au-linha">
          {['v2 • Camadas', 'PNG • Imagem', 'v1 • Camadas'].map((t, i) => (
            <div key={t} data-agora={a === i}>
              {i === 1 ? <FileText /> : <Folder />}
              {t}
              <strong>Dia {i ? 8 : 9}</strong>
            </div>
          ))}
        </div>
      )
    case 'sinal':
    case 'forum':
    case 'ajuda':
      return (
        <div className="au-inbox">
          <div>
            {idade === 'sinal' ? <Mail /> : <MessageCircle />}
            {idade === 'sinal'
              ? 'Solicitação externa'
              : idade === 'forum'
                ? 'Conversa da equipe'
                : 'Situação fictícia'}
          </div>
          <p>{c.quadro}</p>
          <div className="au-resposta">
            {p.every((x) => x === -1)
              ? 'Escolha como agir'
              : p.map((x, i) => (x !== -1 ? <span key={c.grupos[i]!.nome}>{l(i)} </span> : null))}
          </div>
        </div>
      )
    case 'acesso':
      return (
        <div className="au-linha">
          {[RadioTower, Users, LockKeyhole].map((Icon, i) => (
            <div key={c.grupos[i]!.nome} data-agora={n === i + 1}>
              <Icon />
              {c.grupos[i]!.nome}
              <strong>{l(i)}</strong>
            </div>
          ))}
        </div>
      )
    case 'coleta':
      return (
        <div className="au-linha">
          <div>
            <ShieldCheck />
            Dados<strong>{l(0)}</strong>
          </div>
          <div>
            <Recycle />
            Destino<strong>{l(1)}</strong>
          </div>
        </div>
      )
    case 'modelo':
      return (
        <div className="au-linha">
          {['A', 'B'].map((t, i) => (
            <div key={t}>
              Série {t}
              <div
                className="au-soles"
                role="img"
                aria-label={
                  i
                    ? 'Dois períodos de luz e dois de sombra'
                    : 'Três períodos de luz e um de sombra'
                }
              >
                {[0, 1, 2, 3].map((j) => (j < 3 - i ? <Sun key={j} /> : <Moon key={j} />))}
              </div>
              <strong>{i ? l(0) : '6 unidades'}</strong>
            </div>
          ))}
        </div>
      )
    case 'publicar':
      return (
        <div className="au-capa">
          <div>{a === 0 ? <TriangleAlert /> : a === 1 ? <Robo /> : <CloudDownload />}</div>
          <section>
            <small>{d === -1 ? 'Prévia local' : l(2)}</small>
            <strong>Missão Aurora</strong>
            <span>{l(1)}</span>
          </section>
        </div>
      )
  }
}
export function Painel({ q, exemplo }: { q: PainelAurora; exemplo: boolean }) {
  const { config, p, passo, fim, erro } = q
  const fala = simular(config, p, passo)
  return (
    <div className="au-visor" data-cena={config.cena}>
      {!['forum', 'ajuda', 'sinal'].includes(config.cena) && <p>{config.quadro}</p>}
      {exemplo && <strong className="au-amostra">Exemplo em execução • observe o resultado</strong>}
      <Mostrador {...q} />
      <div role="status" className="au-saida" data-ok={fim} data-alerta={erro >= 0}>
        {fim ? <Check /> : erro >= 0 ? <X /> : <RadioTower />}
        {fim && ['pagina', 'jogo', 'ajustar'].includes(config.cena)
          ? 'Jogo pronto • use os controles acima'
          : fala || 'Aguardando o teste'}
      </div>
    </div>
  )
}
