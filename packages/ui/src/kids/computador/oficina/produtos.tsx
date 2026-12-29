import {
  ALargeSmall,
  AlarmClock,
  ArrowLeftRight,
  ArrowUpNarrowWide,
  AudioLines,
  Backpack,
  BellRing,
  Bike,
  Box,
  Briefcase,
  Brush,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CircleDot,
  Clapperboard,
  Clock,
  Columns2,
  Columns3,
  ConciergeBell,
  Droplet,
  Droplets,
  Eye,
  FileText,
  Fingerprint,
  FlaskConical,
  FoldVertical,
  Globe,
  Grip,
  Hand,
  HandHeart,
  HandPlatter,
  Hash,
  Headphones,
  Image,
  KeyRound,
  Lamp,
  Lightbulb,
  Lock,
  Luggage,
  Mail,
  Map as Mapa,
  MapPinned,
  MessageSquareText,
  MessagesSquare,
  Mic,
  Newspaper,
  Palette,
  Phone,
  Presentation,
  RefreshCw,
  Sandwich,
  Shapes,
  Shield,
  ShowerHead,
  Smartphone,
  Sparkles,
  Sprout,
  Store,
  ThermometerSnowflake,
  Ticket,
  Trophy,
  Umbrella,
  Vibrate,
  Volume2,
  Vote,
  Warehouse,
  Wrench,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Desenho } from '../../icone'
import type { CorDeFuncao } from '../../regua'
import { type Icone, tinta } from '../../tipos'

/**
 * Os protótipos do Laboratório de ideias. A garrafa, a placa e o estojo são desenhados e recebem cada
 * peça no lugar dela; os outros dez produtos mostram o objeto ligado às duas escolhas.
 */

type Medidas = readonly [x: number, y: number, largura: number, altura: number]
const R = ({ m: [x, y, width, height], c, q = 0 }: { m: Medidas; c: string; q?: number }) => (
  <rect x={x} y={y} width={width} height={height} rx={q} fill={c} />
)
const P = ({ d, c }: { d: string; c: string }) => <path d={d} fill={c} />
const L = ({ d, c, e }: { d: string; c: string; e: number }) => (
  <path d={d} fill="none" stroke={c} strokeWidth={e} strokeLinecap="round" strokeLinejoin="round" />
)
/** O lugar da peça que ainda falta. */
const Vago = ({ m: [x, y, width, height], q }: { m: Medidas; q: number }) => (
  <rect
    x={x}
    y={y}
    width={width}
    height={height}
    rx={q}
    fill="#ffffff99"
    stroke="#7d8cab"
    strokeWidth="4"
    strokeDasharray="10 9"
  />
)

/* ── a garrafa ── */
const corpo = (
  <>
    <P
      c="#4dc3d6"
      d="M88 66h44v16c22 8 30 24 30 44v124a18 18 0 0 1-18 18H76a18 18 0 0 1-18-18V126c0-20 8-36 30-44z"
    />
    <P c="#1f9fb8" d="M58 156h104v94a18 18 0 0 1-18 18H76a18 18 0 0 1-18-18z" />
    <R m={[72, 128, 12, 104]} c="#ffffff66" q={6} />
    <R m={[94, 170, 52, 46]} c="#fff" q={10} />
    <P c="#4085ff" d="M120 176c10 13 14 18 14 25a14 14 0 0 1-28 0c0-7 4-12 14-25z" />
  </>
)
const tampas = [
  <g key="rosca">
    <R m={[82, 26, 56, 40]} c="#5d6b8a" q={8} />
    {[92, 104, 116, 128].map((x) => (
      <R key={x} m={[x - 2, 30, 4, 32]} c="#8b98b5" q={2} />
    ))}
  </g>,
  <g key="botao">
    <R m={[78, 38, 64, 30]} c="#33415f" q={10} />
    <R m={[94, 20, 32, 22]} c="#f0453d" q={9} />
    <R m={[100, 24, 20, 6]} c="#ff8f87" q={3} />
  </g>,
  <g key="rolha">
    <P c="#c98a4b" d="M90 66l-6-44h52l-6 44z" />
    <R m={[84, 20, 52, 8]} c="#dea76b" q={4} />
    <circle cx="100" cy="40" r="3" fill="#a86c33" />
    <circle cx="116" cy="50" r="3" fill="#a86c33" />
    <circle cx="122" cy="36" r="2.5" fill="#a86c33" />
  </g>,
]
const transportes = [
  <g key="presilha">
    <R m={[150, 128, 20, 16]} c="#c96a12" q={5} />
    <L
      e={11}
      c="#ff9639"
      d="M172 116h14a22 22 0 0 1 22 22v36a22 22 0 0 1-44 0v-36a22 22 0 0 1 8-17"
    />
    <L e={7} c="#ffd29a" d="M208 142v26" />
  </g>,
  <g key="base">
    <R m={[34, 262, 152, 24]} c="#33415f" q={12} />
    <R m={[46, 268, 128, 6]} c="#5d6b8a" q={3} />
  </g>,
  <g key="suporte">
    <R m={[24, 270, 172, 16]} c="#b9773c" q={8} />
    <R m={[40, 190, 12, 84]} c="#d99757" q={6} />
    <R m={[168, 190, 12, 84]} c="#d99757" q={6} />
    <R m={[40, 204, 140, 14]} c="#d99757" q={7} />
  </g>,
]
/* ── a placa da horta ── */
const horta = (
  <>
    <R m={[100, 140, 20, 130]} c="#a5652f" q={6} />
    <P c="#8a5530" d="M30 270c20-20 140-20 160 0v18H30z" />
    <P c="#3fae5a" d="M60 262c-4-18 6-26 16-28 2 12-2 24-16 28z" />
    <P c="#3fae5a" d="M160 262c4-18-6-26-16-28-2 12 2 24 16 28z" />
  </>
)
const chapas = [
  <g key="papel">
    <R m={[20, 30, 180, 120]} c="#fff" q={4} />
    <P c="#d3dcea" d="M200 122l-28 28h28z" />
    <R m={[86, 20, 48, 18]} c="#ffe08a" q={3} />
  </g>,
  <g key="lavavel">
    <R m={[16, 26, 188, 128]} c="#1b8fd1" q={18} />
    <R m={[26, 36, 168, 108]} c="#eafaff" q={12} />
    <circle cx="178" cy="52" r="5" fill="#7cd0f5" />
    <circle cx="166" cy="130" r="4" fill="#7cd0f5" />
    <circle cx="42" cy="128" r="5" fill="#7cd0f5" />
  </g>,
  <g key="papelao">
    <R m={[20, 30, 180, 120]} c="#cf9a5f" q={6} />
    {[50, 80, 110, 140, 170].map((x) => (
      <R key={x} m={[x, 30, 4, 120]} c="#bb8449" />
    ))}
  </g>,
]
const rotulos = [
  <text
    key="nome"
    x="110"
    y="104"
    textAnchor="middle"
    fontWeight="800"
    fontSize="36"
    fill="#0f1a33"
  >
    Tomate
  </text>,
  <text
    key="numero"
    x="110"
    y="118"
    textAnchor="middle"
    fontWeight="800"
    fontSize="80"
    fill="#0f1a33"
  >
    3
  </text>,
  <g key="desenho">
    <circle cx="110" cy="104" r="30" fill="#e8453c" />
    <circle cx="100" cy="94" r="7" fill="#ff8f87" />
    <P c="#2f9e4f" d="M110 80c-10-12-24-10-28-6 10 0 14 8 28 10 14-2 18-10 28-10-4-4-18-6-28 6z" />
    <L e={6} c="#2f9e4f" d="M110 80V66" />
  </g>,
]
/* ── o estojo ── */
const Lapis = ({ x, y, c, gira = 0 }: { x: number; y: number; c: string; gira?: number }) => (
  <g transform={gira ? `rotate(${gira} ${x + 6} ${y + 37})` : undefined}>
    <R m={[x, y, 12, 74]} c={c} q={3} />
    <P c="#f5d3a5" d={`M${x} ${y}l6-14 6 14z`} />
    <R m={[x, y + 64, 12, 10]} c="#f59bb2" q={3} />
  </g>
)
const pano = <R m={[14, 78, 192, 164]} c="#ff9639" q={24} />
const forro = <R m={[30, 96, 160, 130]} c="#fdf1dc" q={12} />
const interiores = [
  <g key="divisorias">
    {forro}
    <R m={[80, 100, 6, 122]} c="#c96a12" q={3} />
    <R m={[130, 100, 6, 122]} c="#c96a12" q={3} />
    <Lapis x={48} y={130} c="#4085ff" />
    <Lapis x={100} y={130} c="#37b979" />
    <Lapis x={152} y={130} c="#f0453d" />
  </g>,
  <g key="bolso">
    {forro}
    <Lapis x={72} y={124} c="#4085ff" gira={24} />
    <Lapis x={128} y={126} c="#37b979" gira={-30} />
    <Lapis x={104} y={136} c="#f0453d" gira={74} />
  </g>,
  <g key="fundo">
    {forro}
    <R m={[36, 186, 148, 36]} c="#c9b6f7" q={16} />
    <Lapis x={76} y={112} c="#4085ff" gira={14} />
    <Lapis x={124} y={112} c="#37b979" gira={8} />
  </g>,
]
const fechos = [
  <L key="sem" e={6} c="#c96a12" d="M24 84h172" />,
  <g key="aba">
    <P c="#ffb36b" d="M20 82h180l-18-50H38z" />
    <circle cx="110" cy="56" r="8" fill="#fff" />
  </g>,
  <g key="ziper">
    <R m={[18, 66, 184, 22]} c="#33415f" q={11} />
    {[36, 54, 72, 90, 108, 126, 144, 162, 180].map((x) => (
      <R key={x} m={[x - 3, 71, 6, 12]} c="#cbd4e8" q={2} />
    ))}
    <R m={[176, 60, 20, 38]} c="#ffc22e" q={8} />
  </g>,
]

/** O produto montado: `-1` é a peça que ainda falta. */
const MONTADOS: readonly ((a: number, b: number) => ReactNode)[] = [
  (a, b) => (
    <>
      {corpo}
      {tampas[a] ?? <Vago m={[80, 20, 60, 44]} q={12} />}
      {transportes[b] ?? <Vago m={[172, 118, 40, 82]} q={14} />}
    </>
  ),
  (a, b) => (
    <>
      {horta}
      {chapas[b] ?? <Vago m={[20, 30, 180, 120]} q={14} />}
      {rotulos[a]}
    </>
  ),
  (a, b) => (
    <>
      {pano}
      {interiores[a] ?? <Vago m={[30, 98, 160, 126]} q={14} />}
      {fechos[b] ?? <Vago m={[20, 56, 180, 30]} q={14} />}
    </>
  ),
]
/** A figura de cada opção: a peça de perto ou, quando ela só se entende no conjunto, o produto com ela. */
const DE_PERTO: readonly (readonly [string, readonly ReactNode[]])[][] = [
  [
    ['70 14 80 62', tampas],
    [
      '0 10 220 286',
      transportes.map((t) => (
        <g key={t.key}>
          {corpo}
          {tampas[0]}
          {t}
        </g>
      )),
    ],
  ],
  [
    ['36 50 148 90', rotulos],
    ['10 14 200 146', chapas],
  ],
  [
    ['24 90 172 142', interiores],
    [
      '4 20 212 230',
      fechos.map((t, i) => (
        <g key={t.key}>
          {pano}
          {i ? null : interiores[0]}
          {t}
        </g>
      )),
    ],
  ],
]

const ROSTOS: Record<string, Icone> = {
  Rodinhas: Luggage,
  'Alças duplas': Backpack,
  'Alça de mão': Briefcase,
  'Capa de chuva': Umbrella,
  Espuma: Shield,
  'Faixa refletiva': Sparkles,
  Luz: Lightbulb,
  Som: Volume2,
  Vibração: Vibrate,
  'Na hora': AlarmClock,
  'Um dia antes': CalendarClock,
  'No domingo': CalendarDays,
  'Dois potes': Columns2,
  'Bandeja única': Sandwich,
  'Três potes': Columns3,
  Térmica: ThermometerSnowflake,
  Transparente: Eye,
  Dobrável: FoldVertical,
  Relevo: Fingerprint,
  Áudio: Headphones,
  Pictogramas: Shapes,
  'Painel fixo': Presentation,
  Folheto: Newspaper,
  Aplicativo: Smartphone,
  Gotejamento: Droplet,
  Chuveiro: ShowerHead,
  Regador: Droplets,
  Foto: Image,
  'Nome em braile': Grip,
  Gravação: Mic,
  Maquete: Box,
  Animação: Clapperboard,
  Cartaz: FileText,
  Urna: Vote,
  Entrevista: MessagesSquare,
  'Votação por fichas': CircleDot,
  Telefone: Phone,
  Balcão: ConciergeBell,
  Site: Globe,
  SMS: MessageSquareText,
  'E-mail': Mail,
  'Cartão impresso': Ticket,
  'Por cor': Palette,
  'Por função': Brush,
  'Por tamanho': ArrowUpNarrowWide,
  Refil: RefreshCw,
  Reparo: Wrench,
  Doação: HandHeart,
  Cadeado: Lock,
  Cobertura: Warehouse,
  Iluminação: Lamp,
  Contador: Hash,
  Mapa: MapPinned,
  Reserva: CalendarCheck,
  Libras: Hand,
  'Leitura em voz alta': AudioLines,
  'Letras grandes': ALargeSmall,
  'Entrega na mesa': HandPlatter,
  Agendamento: Clock,
  'Armário com senha': KeyRound,
}
const OBJETOS: Record<string, readonly [Icone, CorDeFuncao]> = {
  'Mochila para todos': [Backpack, 'laranja'],
  'Aviso da biblioteca': [BellRing, 'azul'],
  'Lancheira escolar': [Sandwich, 'verde'],
  'Mapa da escola': [Mapa, 'teal'],
  'Horta compartilhada': [Sprout, 'verde'],
  'Mostra de ciências': [FlaskConical, 'roxo'],
  'Inscrições no torneio': [Trophy, 'laranja'],
  'Feira de trocas': [ArrowLeftRight, 'rosa'],
  Bicicletário: [Bike, 'azul'],
  'Quiosque acessível': [Store, 'teal'],
}
/** Existe um desenho para cada opção e cada produto: o teste confere os dois lados. */
export const temFigura = (titulo: string, opcoes: readonly string[]) =>
  titulo in OBJETOS && opcoes.every((o) => o in ROSTOS)

/** A figura do cartão da opção `i` do grupo. */
export function FiguraDaOpcao({
  dia,
  grupo,
  i,
  nome,
}: {
  dia: number
  grupo: 0 | 1
  i: number
  nome: string
}) {
  const perto = DE_PERTO[dia]?.[grupo]
  if (perto)
    return (
      <svg viewBox={perto[0]} aria-hidden="true">
        {perto[1][i]}
      </svg>
    )
  const rosto = ROSTOS[nome]
  return rosto ? <Desenho icone={rosto} traco={2} /> : null
}

/** O protótipo com o que já foi escolhido. */
export function Prototipo({
  dia,
  titulo,
  opcoes,
  partes: [a, b],
}: {
  dia: number
  titulo: string
  opcoes: readonly (readonly string[])[]
  partes: readonly [number, number]
}) {
  const montado = MONTADOS[dia]
  if (montado)
    return (
      <svg viewBox="0 0 220 300" aria-hidden="true">
        {montado(a, b)}
      </svg>
    )
  const [icone, cor] = OBJETOS[titulo] ?? [Box, 'azul']
  return (
    <div className="kz-ofi-ideia" style={tinta(cor)} aria-hidden="true">
      {[a, b].map((x, g) => {
        const nome = opcoes[g]?.[x]
        const rosto = nome && ROSTOS[nome]
        return (
          <span key={g ? 'segunda' : 'primeira'} data-vago={!rosto || undefined}>
            {rosto ? <Desenho icone={rosto} traco={2.2} /> : null}
          </span>
        )
      })}
      <b>
        <Desenho icone={icone} traco={1.8} />
      </b>
    </div>
  )
}
