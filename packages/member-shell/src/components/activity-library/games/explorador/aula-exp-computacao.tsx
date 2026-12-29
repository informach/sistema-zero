'use client'
import {
  ArrowRight,
  ArrowUp,
  AudioLines,
  Bird,
  BookOpen,
  Bot,
  Bus,
  CakeSlice,
  Calculator,
  CalendarDays,
  Camera,
  Car,
  Carrot,
  Check,
  CircleDot,
  CircleHelp,
  Clapperboard,
  Cloud,
  CloudRain,
  Flag,
  Flower2,
  FolderOpen,
  Hand,
  Heart,
  Keyboard,
  KeyRound,
  Leaf,
  LockKeyhole,
  LogOut,
  type LucideIcon,
  MapPin,
  Mic,
  Monitor,
  Mountain,
  Mouse,
  Paintbrush,
  Palette,
  Pause,
  Image as Picture,
  Plane,
  Play,
  Plus,
  Printer,
  Rabbit,
  Repeat,
  ScanBarcode,
  Search,
  Send,
  Ship,
  Sparkles,
  Square,
  Star,
  Stethoscope,
  Store,
  Sun,
  Tablet,
  Truck,
  Tv,
  Type,
  Undo2,
  UserRound,
  Users,
  Volume2,
  Waves,
  Wheat,
  X,
  Zap,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { registerLessonMedia, requestLessonMediaFocus } from '../../../../lib/lesson-media-focus'
import { ZappyOuvirButton } from '../../../zappy-ouvir-button'
import { useFaiscaDrag } from '../faisca-game-kit'
import { MaoDaDemonstracao } from '../mao-da-demonstracao'
import type { ExploradorGameProps } from './tipos'
import { useMoverFicha } from './use-mover-ficha'

type Props = ExploradorGameProps<'aula_exp_computacao'>
type Cena = Props['config']['cena']
type Escolha = readonly [LucideIcon, string]
type Dupla = readonly [Escolha, Escolha]
type EmPartes = Exclude<
  Cena,
  'ponte' | 'flor' | 'entrega' | 'obra' | 'faixa' | 'selo' | 'parada' | 'partida' | 'formatos'
>
const vf: Dupla = [
  [Check, 'Verdadeiro'],
  [X, 'Falso'],
]
const movimento: Dupla = [
  [ArrowRight, 'Atravessar'],
  [ArrowUp, 'Subir'],
]
const capas: Dupla = [
  [Star, 'Estrela'],
  [Sun, 'Sol'],
]
const gravador: Escolha = [AudioLines, 'Gravador']
const pincel: Escolha = [Paintbrush, 'Pintura']
const caixa: Escolha = [Volume2, 'Caixa de som']
const comandos: Dupla = [
  [ArrowRight, 'Avançar'],
  [Plus, 'Somar'],
]
const livro: Escolha = [BookOpen, 'Guia de animais']
const escolhas: Record<EmPartes, readonly [Dupla, Dupla, string]> = {
  dentro: [vf, vf, 'Dentro da caixa'],
  fora: [vf, vf, 'Ao lado da caixa'],
  mar: [
    [
      [Mountain, 'Montanha'],
      [Waves, 'Mar'],
    ],
    movimento,
    'Barco em movimento',
  ],
  ceu: [
    [
      [Cloud, 'Céu'],
      [Waves, 'Mar'],
    ],
    movimento,
    'Balão no alto',
  ],
  pintar: [[[Tablet, 'Tablet'], caixa], [pincel, gravador], 'Cartaz pintado'],
  gravar: [
    [
      [Keyboard, 'Teclado'],
      [Mic, 'Microfone'],
    ],
    [pincel, gravador],
    'Convite gravado',
  ],
  letra: [
    [
      [Keyboard, 'Tecla A'],
      [Camera, 'Câmera'],
    ],
    [caixa, [Monitor, 'Tela']],
    'A letra apareceu',
  ],
  som: [
    [
      [Monitor, 'Tela de saída'],
      [Hand, 'Botão'],
    ],
    [caixa, [Monitor, 'Tela']],
    'Dim, dom!',
  ],
  folhas: [
    [
      [Picture, 'Desenho'],
      [Keyboard, 'Número 3'],
    ],
    [
      [Leaf, 'Folhas'],
      [Sun, 'Dias'],
    ],
    '3 folhas',
  ],
  canto: [
    [
      [AudioLines, 'Gravação'],
      [Camera, 'Foto'],
    ],
    [
      [CloudRain, 'Chuva'],
      [Bird, 'Sabiá'],
    ],
    'Canto do sabiá',
  ],
  capa: [capas, [capas[1], capas[0]], 'Capa aberta'],
  edicao: [
    [
      [Flower2, 'Flor'],
      [Heart, 'Coração'],
    ],
    [
      [Picture, 'Original'],
      [Sparkles, 'Nova'],
    ],
    'Cópia com estrela',
  ],
  busca: [
    [
      [Search, 'Comida'],
      [Search, 'Coelho e comida'],
    ],
    [[CakeSlice, 'Receita de bolo'], livro],
    'O coelho come feno.',
  ],
  sugestao: [
    [
      [Rabbit, 'Coelhos'],
      [Bird, 'Aves'],
    ],
    [
      [BookOpen, 'Livro • pelos'],
      [Bot, 'Palpite • penas'],
    ],
    'O coelho tem pelos.',
  ],
  mural: [
    [
      [Users, 'Perguntar'],
      [Send, 'Mostrar já'],
    ],
    [
      [Camera, 'Foto'],
      [Palette, 'Desenho'],
    ],
    'Desenho no mural',
  ],
  segredo: [
    [
      [Send, 'Enviar senha'],
      [Pause, 'Parar'],
    ],
    [
      [Users, 'Adulto de confiança'],
      [UserRound, 'Colega'],
    ],
    'Senha protegida',
  ],
  maquinas: [comandos, comandos, 'Cada máquina com o seu comando'],
  sites: [
    [
      [Carrot, 'Cenoura o dia todo'],
      [Wheat, 'Come feno'],
    ],
    [
      [Stethoscope, 'Clínica dos Bichos'],
      [Tv, 'Fã de Desenhos'],
    ],
    'Feno todo dia, cenoura só um pouquinho',
  ],
  grupos: [
    [
      [Bird, 'Todos voam'],
      [CircleDot, 'Todos têm roda'],
    ],
    [
      [Plane, 'Avião'],
      [Ship, 'Barco'],
    ],
    'Mudou a regra, mudou o grupo',
  ],
  torres: [vf, vf, 'A torre azul é a mais alta'],
  aparelhos: [
    [
      [Tablet, 'Tablet'],
      [Monitor, 'Computador de mesa'],
    ],
    [
      [Tv, 'Televisão'],
      [ScanBarcode, 'Leitor do caixa'],
    ],
    'Cada aparelho no seu lugar',
  ],
  computador: [
    [caixa, [Mouse, 'Mouse']],
    [
      [Keyboard, 'Teclado'],
      [Printer, 'Impressora'],
    ],
    'Entrou pelo mouse e saiu pela impressora',
  ],
  formas: [
    [
      [Square, 'Azul'],
      [Square, 'Vermelho'],
    ],
    [
      [CalendarDays, '05/08'],
      [CalendarDays, '08/05'],
    ],
    'Dia 5 do mês 8',
  ],
  sair: [
    [
      [X, 'Fechar a janela'],
      [LogOut, 'Sair da conta'],
    ],
    [
      [UserRound, 'Meu nome e minha escola'],
      [Zap, 'Raio Azul'],
    ],
    'Você saiu e escolheu um apelido',
  ],
}
/** As duas páginas da pesquisa simulada: um navegador, uma busca e um site de cada lado. */
const SITES = [
  {
    navegador: 'Navegador Azul',
    busca: 'Busca Lupa',
    site: 'Clínica dos Bichos',
    Marca: Stethoscope,
    autor: 'Rita, veterinária',
    texto: 'O coelho come feno todo dia. Cenoura, só um pouquinho.',
    cenouras: 1,
  },
  {
    navegador: 'Navegador Verde',
    busca: 'Busca Foguete',
    site: 'Fã de Desenhos',
    Marca: Tv,
    autor: 'não diz',
    texto: 'O coelho come feno. E cenoura o dia todo, igual no desenho!',
    cenouras: 4,
  },
] as const
const lerSites = SITES.map((s) => `${s.site}. Quem escreveu: ${s.autor}. ${s.texto}`).join(' ')
/** O que está escrito na cena, em cada passo, para quem ainda não lê sozinho. */
const LIDO: Partial<Record<EmPartes, readonly [string, string]>> = {
  dentro: ['O robô está na caixa.', 'O robô não está na caixa.'],
  fora: ['O robô está na caixa.', 'O robô não está na caixa.'],
  busca: [
    'O que o coelho come?',
    'A busca trouxe dois resultados. Receita: bolo em forma de coelho. Guia de animais: o coelho come feno.',
  ],
  sugestao: [
    'O que cobre o corpo do coelho? Palpite da máquina: penas.',
    'Palpite da máquina: penas. Livro: o corpo do coelho é coberto de pelos.',
  ],
  capa: ['Escolha uma figura para salvar a capa.', 'Encontre o mesmo nome entre as duas capas.'],
  edicao: ['Escolha um desenho para copiar.', 'A versão nova tem uma estrela.'],
  mural: ['Foto da colega.', 'A colega disse: prefiro que não.'],
  segredo: ['A mensagem diz: mande a senha para ganhar!', 'A mensagem ficou sem resposta.'],
  maquinas: ['A calculadora mostra 2 e 3.', 'O robô está longe da bandeira.'],
  pintar: ['Cartaz para pintar.', 'Falta o programa para pintar o cartaz.'],
  gravar: ['Convite de voz para gravar.', 'Falta o programa para guardar a voz.'],
  sites: [lerSites, lerSites],
  grupos: ['No grupo há um carro, um ônibus e um caminhão.', 'A regra do grupo é: voa.'],
  torres: [
    'A torre amarela é mais alta que a azul.',
    'Não é verdade que a torre amarela é mais alta que a azul.',
  ],
  aparelhos: ['Passeio da turma na horta.', 'O pacote chegou ao caixa do mercado.'],
  letra: ['Envie a letra A.', 'Falta escolher onde ver a letra.'],
  som: ['Faça a campainha tocar.', 'Falta escolher por onde o som vai sair.'],
  computador: [
    'Desenhe uma flor movendo a mão na mesa.',
    'A flor está pronta. Falta passar para o papel.',
  ],
  formas: [
    'Falta um pixel no coração.',
    'Leia primeiro o dia, depois o mês. O ano já está escrito.',
  ],
  sair: [
    'O tablet da turma está com a conta da Debinha aberta.',
    'Você saiu da conta. Agora o jogo pede um apelido.',
  ],
}
/** "Livro • pelos" vira "Livro, pelos" na fala. */
const falada = (texto: string) => {
  const data = /^(\d\d)\/(\d\d)$/.exec(texto)
  return data ? `dia ${Number(data[1])} do mês ${Number(data[2])}` : texto.replace(' • ', ', ')
}
const ouvirEscolhas = (opcoes: readonly string[]) =>
  `Você pode escolher: ${opcoes.slice(0, -1).map(falada).join(', ')} ou ${falada(opcoes.at(-1) ?? '')}.`
function Icone({ item }: { item: Escolha }) {
  const [Icon, texto] = item
  return (
    <>
      {texto === 'Ponte' ? (
        <svg
          aria-hidden
          viewBox="0 0 32 32"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
        >
          <path d="M3 22Q16 12 29 22M3 26Q16 16 29 26M4 21V9M12 17V6M20 17V6M28 21V9M4 12Q16 4 28 12" />
        </svg>
      ) : (
        <Icon aria-hidden />
      )}
      <span>{texto}</span>
    </>
  )
}
function Robozinho() {
  return (
    <span className="ix-bot">
      <Bot strokeWidth={2.4} aria-hidden />
    </span>
  )
}
/** O coração de pixels: cada letra é um quadradinho, e o "?" é o que falta. */
const CORACAO = ['.rr.rr.', 'rrrrrrr', 'rrr?rrr', '.rrrrr.', '..rrr..', '...r...']
function CoracaoDePixels({ completo }: { completo: boolean }) {
  return (
    <svg
      className="ix-pixels"
      viewBox="0 0 70 60"
      role="img"
      aria-label={
        completo ? 'Coração de pixels vermelhos' : 'Coração de pixels vermelhos, com um pixel vazio'
      }
    >
      {CORACAO.flatMap((linha, y) =>
        linha
          .split('')
          .map((cor, x) =>
            cor === '.' ? null : (
              <rect
                key={String(x) + '-' + String(y)}
                x={x * 10 + 0.5}
                y={y * 10 + 0.5}
                width="9"
                height="9"
                rx="1"
                data-vazio={cor === '?' && !completo}
              />
            ),
          ),
      )}
    </svg>
  )
}
function RoboNaCaixa({ dentro }: { dentro: boolean }) {
  return (
    <svg
      className="ix-caixa"
      viewBox="0 0 292 159"
      role="img"
      aria-label={dentro ? 'Robô dentro da caixa' : 'Caixa vazia e robô ao lado'}
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="4"
    >
      <ellipse cx="146" cy="146" rx="137" ry="10" fill="#aad9ee" />
      <g transform={dentro ? 'translate(56 0)' : 'translate(6 0)'} stroke="#804520">
        <path d="M10 83L34 49H143L167 83V140H10Z" fill="#de823e" />
        <path d="M34 49V83M143 49V83" fill="none" />
        <path d="M10 83L34 49H143L167 83" stroke="#ffdb92" fill="none" strokeWidth="8" />
      </g>
      <g transform={dentro ? 'translate(92 5)' : 'translate(184 28)'} stroke="#203759">
        <path
          d="M36 94V108H23M68 94V108H81M21 74H8V94M83 74H96V94M52 20V7"
          fill="none"
          strokeWidth="9"
        />
        <circle cx="52" cy="6" r="6" fill="#ff7566" />
        <rect x="22" y="58" width="60" height="40" rx="12" fill="#ffca48" />
        <path d="M42 81H63" strokeWidth="7" stroke="#276ab9" />
        <rect x="4" y="31" width="96" height="23" rx="9" fill="#fd9650" />
        <rect x="13" y="16" width="78" height="51" rx="17" fill="#ffda62" />
        <rect x="21" y="24" width="62" height="35" rx="13" fill="#203759" />
        <path
          d="M34 36V41M70 36V41M46 47Q52 54 58 47"
          fill="none"
          stroke="#a2ffff"
          strokeWidth="5"
        />
      </g>
      <g transform={dentro ? 'translate(56 0)' : 'translate(6 0)'} stroke="#804520">
        <rect x="10" y="82" width="157" height="62" rx="6" fill="#ee9b4b" />
        <path fill="#ffe0a1" d="M73 82H103V114L88 108L73 114Z" strokeWidth="3" />
        <rect x="6" y="79" width="165" height="11" rx="5" fill="#ffce80" />
        <path
          d="M30 131V110M24 117L30 110L36 117M49 131V110M43 117L49 110L55 117"
          fill="none"
          strokeWidth="3"
        />
      </g>
    </svg>
  )
}
function PalcoDeBolso({ mar, montado, fim }: { mar: boolean; montado: boolean; fim: boolean }) {
  const inicio = mar ? 'Barco à esquerda' : 'Balão embaixo'
  const chegada = mar ? 'Barco do outro lado do mar' : 'Balão no alto do céu'
  return (
    <svg
      className="ix-teatro"
      viewBox="0 0 320 176"
      role="img"
      aria-label={
        fim
          ? chegada
          : inicio +
            (montado ? (mar ? ', estrela à direita' : ', estrela no alto') : ', palco sem cenário')
      }
    >
      <rect width="320" height="176" fill={montado ? '#99defa' : '#e7f0ff'} />
      {montado && (
        <g>
          <g fill="#fff">
            <path d="M35 53a12 12 0 0 1 1-24 21 21 0 0 1 40 4 10 10 0 1 1 2 20Z" />
            <path d="M245 71a10 10 0 1 1 2-20 16 16 0 0 1 31 2 10 10 0 1 1 1 18Z" />
          </g>
          <circle cx="215" cy="34" r="21" fill="#fff0b7" />
          <circle cx="215" cy="34" r="16" fill="#ffd051" />
          {mar ? (
            <g>
              <path
                fill="#389bcc"
                d="M0 127Q20 115 40 127T80 127T120 127T160 127T200 127T240 127T280 127T320 127V176H0Z"
              />
              <path
                d="M26 152q19 8 38 0m53 8q15 7 30 0m35-11q17 7 34 0m49 10q14 7 32 0"
                stroke="#ddf9ff"
                strokeWidth="5"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          ) : (
            <path
              fill="#c8f2ff"
              d="M0 169Q9 122 64 140Q90 103 130 151Q219 120 238 135Q284 99 320 147V176H0Z"
            />
          )}
          <path
            className="ix-alvo-teatro"
            transform={mar ? 'translate(264 107)' : 'translate(160 48)'}
            d="M0-19L6-7L20-5L10 5L13 19L0 12L-13 19L-10 5L-20-5L-6-7Z"
            fill="#ffdf5e"
            stroke="#945022"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </g>
      )}
      <g stroke="#203759" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
        {mar ? (
          <g className="ix-navio">
            <path fill="#f66052" d="M14 118H98L84 138H29Z" />
            <path fill="#ffce47" d="M54 118V55L77 64L54 70" />
            <path fill="#fff" d="M47 74L22 111H47ZM60 78L88 111H60Z" />
            <path fill="none" d="M38 127H72" stroke="#ffdf8a" />
          </g>
        ) : (
          <g className="ix-balao">
            <path d="M149 136L155 152H165L171 136" fill="none" />
            <path d="M150 139C86 69 234 69 170 139Z" fill="#fa5e74" />
            <path d="M156 139C132 69 188 69 164 139Z" fill="#ffcf54" strokeWidth="2.5" />
            <rect x="150" y="150" width="20" height="13" rx="3" fill="#eda659" />
          </g>
        )}
      </g>
    </svg>
  )
}
function Torres() {
  return (
    <svg
      className="ix-torres"
      viewBox="0 0 150 112"
      role="img"
      aria-label="Torre azul com 5 blocos e torre amarela com 3 blocos"
    >
      <path d="M8 107H142" stroke="#498190" strokeWidth="5" strokeLinecap="round" />
      {[5, 3].flatMap((blocos, t) =>
        Array.from({ length: blocos }, (_, i) => (
          <rect
            key={String(t) + '-' + String(i)}
            x={t ? 92 : 24}
            y={85 - i * 20}
            width="34"
            height="19"
            rx="4"
            fill={t ? '#ffd23f' : '#3f8cff'}
            stroke="#293352"
            strokeWidth="2.5"
          />
        )),
      )}
    </svg>
  )
}
/** Os dois espaços distinguem a peça do programa, sem antecipar as respostas. */
function MissaoDigital({
  pintar,
  depois,
  fim,
}: {
  pintar: boolean
  depois: boolean
  fim: boolean
}) {
  const Estado = depois ? (pintar ? Tablet : Mic) : CircleHelp
  const Programa = fim ? (pintar ? Paintbrush : AudioLines) : CircleHelp
  return (
    <div
      className="ix-digital"
      role="img"
      aria-label={
        pintar
          ? fim
            ? 'Cartaz com uma flor pintada'
            : 'Cartaz para pintar'
          : fim
            ? 'Convite de voz gravado'
            : 'Convite de voz para gravar'
      }
    >
      <Estado />
      <ArrowRight />
      <Programa />
      <ArrowRight />
      <svg aria-hidden viewBox="0 0 104 100">
        <rect x="11" y="10" width="85" height="86" rx="12" fill="#244c88" opacity=".2" />
        <rect
          x="9"
          y="5"
          width="85"
          height="85"
          rx="11"
          fill="#fff"
          stroke="#244c88"
          strokeWidth="3"
        />
        {pintar ? (
          <g strokeWidth="3.5" strokeLinecap="round">
            <path
              d="M51 78V49 M51 73Q32 74 30 59Q48 60 51 73 M51 69Q72 68 75 55Q57 56 51 69"
              stroke="#157859"
              fill={fim ? '#59dc89' : 'white'}
            />
            <path
              d="M41 25C41 9 62 9 62 25C79 18 85 40 70 44C81 61 57 67 51 52C40 69 23 57 32 43C17 34 27 18 41 25Z"
              stroke="#ae3764"
              fill={fim ? '#ff70a0' : 'white'}
            />
            <circle cx="51" cy="37" r="10" stroke="#a85118" fill={fim ? '#ffdc36' : 'white'} />
          </g>
        ) : (
          <>
            <path d="M19 47L51 67L84 47V78H19Z" fill="#ffaa28" stroke="#ac510d" strokeWidth="2" />
            <path d="M19 78L51 57L84 78" fill="#ffdc64" />
            <path
              d="M24 36v4m9-13v18m9-25v32m9-40v43m9-30v24m9-29v25m9-13v7"
              stroke={fim ? '#ab359d' : '#526c98'}
              strokeWidth="5"
              strokeLinecap="round"
            />
          </>
        )}
      </svg>
    </div>
  )
}

function CaminhoDoSinal({
  c,
  depois,
  fim,
}: {
  c: 'letra' | 'som' | 'computador'
  depois: boolean
  fim: boolean
}) {
  const entrada = { letra: Keyboard, som: Hand, computador: Mouse }
  const saida = { letra: Monitor, som: Volume2, computador: Printer }
  const Entrada = depois ? entrada[c] : CircleHelp
  const Saida = fim ? saida[c] : CircleHelp
  const meta = { letra: 'Letra A', som: 'Campainha', computador: 'Desenho da flor' }
  const resultado = {
    letra: 'Letra A na tela',
    som: 'Campainha ligada',
    computador: 'Flor impressa',
  }
  return (
    <div className="ix-sinal" role="img" aria-label={fim ? resultado[c] : meta[c]}>
      <Entrada />
      <ArrowRight />
      <svg viewBox="0 0 100 96" aria-hidden="true">
        {c === 'som' ? (
          <>
            <path
              d="M39 17a11 11 0 0 1 22 0M39 76a11 11 0 1 0 22 0"
              fill="#fe9055"
              stroke="#26395f"
              strokeWidth="5"
            />
            <path
              d="M15 74C15 63 25 68 25 43C25 5 75 5 75 43C75 68 85 63 85 74Z"
              fill={depois ? '#ffbe36' : '#fff7d4'}
              stroke="#26395f"
              strokeWidth="5"
            />
            <path
              d="M39 43Q39 35 45 31"
              fill="none"
              stroke="white"
              strokeWidth="6"
              strokeLinecap="round"
            />
            {fim && (
              <path
                d="M13 12Q-3 32 11 53M87 12Q103 32 89 53"
                fill="none"
                stroke="#325be1"
                strokeWidth="5"
              />
            )}
          </>
        ) : (
          <>
            <rect
              x="15"
              y="7"
              width="70"
              height="81"
              rx="8"
              fill="white"
              stroke="#213968"
              strokeWidth="4"
            />
            {c === 'letra' ? (
              <path
                d="M31 69L48 24H52L69 69M38 54H62"
                fill="none"
                stroke={depois ? '#164ad8' : '#526482'}
                strokeWidth="9"
                strokeLinecap="round"
              />
            ) : (
              <>
                <path
                  d="M50 52V77 M50 72Q33 72 30 57Q47 59 50 72 M50 69Q71 65 70 55Q56 55 50 69"
                  stroke="#187556"
                  strokeWidth="3"
                  fill="#3ac799"
                />
                <path
                  d="M41 26C43 12 59 12 60 26C76 20 79 39 66 41C78 54 57 60 50 49C41 61 25 54 33 41C21 38 24 22 41 26"
                  fill={depois ? '#ff749a' : 'white'}
                  stroke="#a22554"
                  strokeWidth="3"
                />
                <circle cx="50" cy="37" r="8" fill="#ffcb30" />
              </>
            )}
          </>
        )}
      </svg>
      <ArrowRight />
      <Saida />
    </div>
  )
}

function DesenhoDoConvite({ nome }: { nome: string }) {
  return (
    <svg className="ix-estampa" viewBox="0 0 100 100" aria-hidden>
      {nome === 'Flor' && (
        <g stroke="#146448" strokeWidth="4" strokeLinejoin="round">
          <path d="M51 46V94" fill="none" />
          <path d="M51 89Q18 90 12 64Q43 61 51 89ZM51 90Q57 57 88 62Q84 88 51 90Z" fill="#72dd90" />
          <path
            d="M32 21C33 -2 67 -2 68 21C93 13 100 48 76 51C87 74 55 81 50 60C39 82 13 70 23 51C-1 48 8 13 32 21Z"
            fill="#ff85aa"
            stroke="#962d56"
          />
          <circle cx="50" cy="37" r="15" fill="#ffe271" stroke="#962d56" />
        </g>
      )}
      {nome === 'Coração' && (
        <g>
          <path
            d="M50 91C34 79 6 59 6 33C6 9 35 1 50 23C67 1 94 10 94 33C94 59 66 79 50 91Z"
            stroke="#9c2549"
            strokeWidth="5"
            fill="#fb5273"
          />
          <path
            d="M19 34Q21 21 33 23"
            stroke="#ffc6cf"
            strokeWidth="7"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      )}
      {nome === 'Estrela' && (
        <g>
          <path
            d="M45 10Q50 1 55 10L68 32L91 36Q99 38 93 45L76 63L80 86Q80 94 72 90L50 79L28 90Q20 94 20 86L24 63L7 45Q1 37 10 36L32 32Z"
            fill="#ffcb39"
            stroke="#a8520a"
            strokeWidth="5"
          />
          <path
            d="M24 45L40 42L48 26"
            stroke="#fff5b0"
            strokeWidth="6"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      )}
      {nome === 'Sol' && (
        <g stroke="#b85409" strokeWidth="6" strokeLinecap="round">
          <path d="M50 5V13M50 87V95M5 50H13M87 50H95M18 18L24 24M76 76L82 82M18 82L24 76M76 24L82 18" />
          <circle cx="50" cy="50" r="28" fill="#ffcf35" />
          <path d="M33 46Q36 36 45 34" stroke="#fff5b0" fill="none" />
        </g>
      )}
    </svg>
  )
}

function CoelhoDoGuia() {
  return (
    <svg
      role="img"
      aria-label="Coelho do guia de animais"
      viewBox="0 0 156 174"
      className="ix-coelho"
    >
      <g stroke="#44334e" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round">
        <circle cx="132" cy="136" r="18" fill="#fffaf1" />
        <path d="M44 160C26 143 23 107 66 92C111 71 139 109 128 149L112 159Z" fill="#df9965" />
        <path d="M56 128Q38 138 38 159H96V122" fill="#fff4dd" />
        <path
          d="M44 72C-10 -3 34 -19 57 53C57 -18 103 -7 78 60C112 66 125 117 88 126C45 139 6 123 13 96Q16 78 44 72Z"
          fill="#fff9ec"
        />
        <path
          d="M40 74Q69 47 91 66C111 77 110 97 95 106Q76 111 60 96Q56 78 40 74Z"
          fill="#ebad71"
          stroke="none"
        />
        <path d="M44 59L30 22M68 50Q69 29 77 17" stroke="#fa9d9a" strokeWidth="8" />
        <path
          d="M35 101Q27 106 17 98M35 108L10 110M78 104L101 99M80 109L104 112"
          strokeWidth="2.5"
        />
        <path d="M47 105Q44 112 38 109M47 105Q51 112 56 108" strokeWidth="3" fill="none" />
        <path d="M41 101Q47 98 52 101L47 105Z" fill="#ec767e" strokeWidth="2.5" />
        <path
          d="M52 151Q34 148 32 164H59L63 151M81 150Q62 149 60 164H91L93 151M92 148Q79 149 81 164H118Q137 159 126 139"
          fill="#fff9ec"
        />
      </g>
      <ellipse cx="34" cy="90" rx="6" ry="8" fill="#292742" />
      <ellipse cx="67" cy="90" rx="6" ry="8" fill="#292742" />
      <circle cx="36" cy="87" r="2" fill="#fff" />
      <circle cx="69" cy="87" r="2" fill="#fff" />
    </svg>
  )
}

function ComidaDoCoelho({ muitas }: { muitas: boolean }) {
  return (
    <svg viewBox="0 0 162 75" aria-hidden>
      <g
        stroke="#945327"
        fill="#ffdb6b"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path d="M9 62Q4 44 20 23L69 17Q89 25 80 57L61 67Z" />
        <path
          d="M64 24Q45 45 61 66M18 32L50 29M15 42L44 41M20 53L47 51M75 31L69 44M70 53L71 58"
          fill="none"
        />
        <path d="M33 22Q18 39 25 63M53 19Q34 40 43 65" fill="none" strokeWidth="5" />
      </g>
      {Array.from({ length: muitas ? 4 : 1 }, (_, k) => (
        <g
          key={'raiz' + String(k)}
          transform={'translate(' + (muitas ? 87 + k * 18 : 115) + ' 5) rotate(9)'}
        >
          <path
            d="M9 21L0 7M9 21L13 3M9 21L18 12"
            fill="none"
            stroke="#138958"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M1 25Q0 17 10 17Q21 17 19 25L11 59Q8 65 7 58Z"
            fill="#ff8e31"
            stroke="#a34717"
            strokeWidth="2.5"
          />
        </g>
      ))}
    </svg>
  )
}

function RetratoDaColega() {
  return (
    <svg viewBox="0 0 190 167" role="img" aria-label="Foto da colega" className="ix-retrato">
      <rect
        x="4"
        y="4"
        width="182"
        height="159"
        rx="12"
        fill="#fff"
        stroke="#26395b"
        strokeWidth="6"
      />
      <rect x="14" y="14" width="162" height="132" rx="7" fill="#a5defa" />
      <path d="M15 146V121Q70 91 175 117V146Z" fill="#64bd89" />
      <path d="M48 146Q52 114 95 114Q139 114 142 146Z" fill="#894fdb" />
      <path d="M87 110V121Q95 132 104 121V110" fill="#a65a3d" />
      <g fill="#3f2434">
        <circle cx="48" cy="46" r="23" />
        <circle cx="142" cy="46" r="23" />
        <circle cx="95" cy="71" r="48" />
      </g>
      <g fill="#bf734b">
        <circle cx="58" cy="89" r="11" />
        <circle cx="132" cy="89" r="11" />
        <path d="M58 78Q82 75 97 54Q111 75 132 78C142 134 48 134 58 78Z" />
      </g>
      <ellipse cx="80" cy="88" rx="4.4" ry="6" fill="#241c37" />
      <ellipse cx="111" cy="88" rx="4.4" ry="6" fill="#241c37" />
      <path
        d="M88 103Q95 107 102 103"
        stroke="#612b30"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M54 65Q64 45 76 42M113 42Q132 51 135 65"
        stroke="#ffcd44"
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  )
}

function DesenhoDaFeira() {
  return (
    <svg
      viewBox="0 0 190 167"
      role="img"
      aria-label="Desenho da barraca da feira"
      className="ix-retrato"
    >
      <rect
        x="4"
        y="4"
        width="182"
        height="159"
        rx="12"
        fill="#fff9db"
        stroke="#653a2a"
        strokeWidth="6"
      />
      <path d="M33 61H157V140H33Z" fill="#c9efff" stroke="#653a2a" strokeWidth="6" />
      <path d="M18 63L48 22H142L171 63Z" fill="#f65566" stroke="#653a2a" strokeWidth="5" />
      <path d="M65 25H82L75 60H49ZM108 25H125L141 60H115Z" fill="#fff" />
      <circle cx="61" cy="90" r="14" fill="#eb4656" />
      <circle cx="95" cy="91" r="16" fill="#ffac17" />
      <circle cx="130" cy="88" r="15" fill="#159673" />
      <path d="M25 105H165V140H25Z" stroke="#653a2a" strokeWidth="5" fill="#ffcf62" />
    </svg>
  )
}

function CenaDupla({
  c,
  depois,
  fim,
  primeira,
}: {
  c: EmPartes
  depois: boolean
  fim: boolean
  primeira: Escolha
}) {
  const Icon = primeira[0]
  switch (c) {
    case 'dentro':
    case 'fora':
      return <RoboNaCaixa dentro={c === 'dentro'} />
    case 'mar':
    case 'ceu':
      return <PalcoDeBolso mar={c === 'mar'} montado={depois} fim={fim} />
    case 'folhas':
      return (
        <>
          <svg
            className="ix-horta"
            viewBox="0 0 162 124"
            role="img"
            aria-label="Ramo com três folhas"
          >
            <path
              d="M76 120Q88 76 69 50"
              stroke="#875133"
              strokeWidth="8"
              fill="none"
              strokeLinecap="round"
            />
            <g stroke="#0b674f" strokeWidth="4" strokeLinejoin="round">
              <path d="M73 58Q34 50 41 5Q92 8 73 58Z" fill="#71d34d" />
              <path d="M81 80Q77 22 151 28Q149 77 81 80Z" fill="#38b978" />
              <path d="M80 102Q20 115 6 61Q61 49 80 102Z" fill="#8cda4f" />
              <path
                d="M75 57L56 24 M79 82L129 43 M80 101L30 73"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          </svg>
          {depois && (
            <>
              <ArrowRight />
              <strong>3 {fim ? 'folhas' : '…'}</strong>
            </>
          )}
        </>
      )
    case 'canto':
      return (
        <>
          <svg className="ix-horta" viewBox="0 0 162 124" role="img" aria-label="Sabiá cantando">
            <g stroke="#392e49" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
              <path d="M15 114L107 107" stroke="#895630" strokeWidth="10" />
              <path d="M76 93L75 108L82 109 M94 90L96 106L103 107" fill="none" />
              <path d="M66 74L21 108L11 100L43 62Z" fill="#814c44" />
              <path
                d="M37 70Q58 63 70 36C84 4 126 21 118 52Q120 99 82 99Q55 100 37 70Z"
                fill="#a36542"
              />
              <path
                d="M56 76Q77 67 86 49Q98 61 115 54Q118 95 85 96Q65 96 56 76"
                fill="#fc8a34"
                stroke="none"
              />
              <path d="M77 50Q56 44 35 75Q77 91 82 56" fill="#915335" />
              <path d="M50 72Q65 70 74 61" stroke="#dea264" />
              <path d="M116 35L138 35L119 43L135 48L117 50Z" fill="#ffc841" />
              <circle cx="102" cy="36" r="6" fill="#342641" />
              <circle cx="104" cy="34" r="2" fill="white" stroke="none" />
              <path d="M134 24L140 15 M144 30L154 25 M147 41L157 42" stroke="#315bdf" />
            </g>
          </svg>
          {depois && (
            <>
              <ArrowRight />
              <AudioLines />
            </>
          )}
        </>
      )
    case 'busca':
    case 'sugestao':
      return (
        <>
          <CoelhoDoGuia />
          <div className="ix-livro" aria-live="polite">
            {c === 'busca' ? (
              fim ? (
                'Guia • O coelho come feno.'
              ) : depois ? (
                <>
                  <b>Busca • Coelho e comida</b>
                  <span>Receita • Bolo em forma de coelho</span>
                  <span>Guia de animais • O coelho come feno.</span>
                </>
              ) : (
                'O que o coelho come?'
              )
            ) : fim ? (
              'Livro • O coelho tem pelos.'
            ) : (
              <>
                <span>Palpite da máquina • Penas</span>
                {depois && <b>Livro • O corpo do coelho é coberto de pelos.</b>}
              </>
            )}
          </div>
        </>
      )
    case 'capa':
    case 'edicao':
      return depois ? (
        <>
          <div className="ix-arquivo">
            <DesenhoDoConvite nome={primeira[1]} />
            {c === 'edicao' && <Star />}
          </div>
          <div>
            {fim ? 'Aberto' : 'Salvo'}
            <br />
            {primeira[1]}
            {c === 'edicao' ? ' • nova' : ''}
          </div>
        </>
      ) : (
        <>
          <FolderOpen />
          {c === 'capa' ? 'Capas' : 'Convites'}
        </>
      )
    case 'grupos':
      return (
        <>
          <span className="ix-regra">
            {depois ? <Bird aria-hidden /> : <CircleHelp aria-hidden />}
            {depois ? 'Voa' : 'Regra?'}
          </span>
          {fim ? (
            <Plane />
          ) : depois ? (
            <CircleHelp />
          ) : (
            <span className="ix-frota" role="img" aria-label="Carro, ônibus e caminhão">
              <Car />
              <Bus />
              <Truck />
            </span>
          )}
        </>
      )
    case 'torres':
      return <Torres />
    case 'pintar':
    case 'gravar':
      return <MissaoDigital pintar={c === 'pintar'} depois={depois} fim={fim} />
    case 'aparelhos':
      return depois ? (
        <>
          <div className="ix-pacote" role="img" aria-label="Pacote com listrinhas">
            <Wheat />
            <i />
          </div>
          <ArrowRight />
          {fim ? <ScanBarcode /> : <CircleHelp />}
          {fim && <strong>R$ 4</strong>}
        </>
      ) : (
        <>
          <Users />
          <ArrowRight />
          <span className="ix-frota" role="img" aria-label="Horta com cenoura e folhas">
            <Carrot />
            <Leaf />
          </span>
          <Camera />
        </>
      )
    case 'som':
    case 'letra':
    case 'computador':
      return <CaminhoDoSinal c={c} depois={depois} fim={fim} />
    case 'formas':
      return (
        <>
          <CoracaoDePixels completo={depois} />
          {depois && (
            <div
              className="ix-data"
              role="img"
              aria-label={fim ? 'Dia 5 do mês 8 de 2027' : 'Espaços para o dia e o mês de 2027'}
            >
              {['dia', 'mês', 'ano'].map((parte, i) => (
                <span key={parte}>
                  <b>{i === 2 ? '2027' : fim ? ['05', '08'][i] : '?'}</b>
                  {parte}
                </span>
              ))}
            </div>
          )}
        </>
      )
    case 'sair':
      return (
        <>
          <div className="ix-monitor ix-conta-aberta">
            {depois ? <LockKeyhole /> : <Picture />}
            <span>{depois ? 'Você saiu' : 'Conta da Debinha'}</span>
          </div>
          {depois && (
            <div className="ix-livro">
              <span>Apelido no jogo</span>
              <b>{fim ? 'Raio Azul' : '?'}</b>
            </div>
          )}
        </>
      )
    case 'maquinas':
      return (
        <>
          <div className="ix-monitor ix-conta" role="img" aria-label="Calculadora com 2 e 3">
            <Calculator />
            {depois ? '2 + 3 = 5' : '2 e 3'}
          </div>
          {depois && (
            <div className="ix-pista" role="img" aria-label="Robô e bandeira" data-chegou={fim}>
              <Robozinho />
              <Flag />
            </div>
          )}
        </>
      )
    case 'segredo':
      return fim ? (
        <>
          <LockKeyhole />
          <Users />
        </>
      ) : depois ? (
        <>
          <Pause />
          Sem responder
        </>
      ) : (
        <>
          <div className="ix-pedido">
            <KeyRound aria-hidden />
            <span>“Mande a senha para ganhar!”</span>
          </div>
        </>
      )
    case 'mural':
      return fim ? (
        <>
          <DesenhoDaFeira />
          Feira do clube
        </>
      ) : depois ? (
        <>
          <RetratoDaColega />
          “Prefiro que não.”
        </>
      ) : (
        <>
          <RetratoDaColega />
          Foto da colega
        </>
      )
    default:
      return (
        <>
          {depois ? <Icon /> : <CircleHelp />}
          <ArrowRight />
          <div className="ix-monitor">{fim ? <AudioLines /> : depois ? <Sparkles /> : <Bot />}</div>
          <ArrowRight />
          {fim ? <Mic /> : <CircleHelp />}
        </>
      )
  }
}
/**
 * A mesma pesquisa em dois navegadores, lado a lado. Tudo mora na página: nada abre a internet. As
 * escolhas só ligam depois que a criança pesquisa nos dois.
 */
function DoisSites({
  buscou,
  disabled,
  onBuscar,
}: {
  buscou: readonly boolean[]
  disabled: boolean
  onBuscar: (i: number) => void
}) {
  const [imagens, mostrar] = useState<readonly boolean[]>([false, false])
  return (
    <div className="ix-sites">
      {SITES.map((s, i) => (
        <section key={s.site} className="ix-site" data-nav={i} aria-label={s.navegador}>
          <b className="ix-aba">{s.navegador}</b>
          <span className="ix-campo">
            <Search aria-hidden />
            coelho comida
          </span>
          {buscou[i] ? (
            <>
              <div className="ix-filtro" role="group" aria-label={`Filtro da ${s.busca}`}>
                {['Textos', 'Imagens'].map((nome, k) => (
                  <button
                    key={nome}
                    type="button"
                    aria-pressed={imagens[i] === (k === 1)}
                    onClick={() => mostrar((v) => v.map((x, j) => (j === i ? k === 1 : x)))}
                  >
                    {nome}
                  </button>
                ))}
              </div>
              <div className="ix-pagina">
                <b>
                  <s.Marca aria-hidden />
                  {s.site}
                </b>
                {imagens[i] ? (
                  <span
                    className="ix-foto"
                    role="img"
                    aria-label={
                      s.cenouras > 1
                        ? 'Coelho, feno e muitas cenouras'
                        : 'Coelho, muito feno e uma cenoura'
                    }
                  >
                    <CoelhoDoGuia />
                    <ComidaDoCoelho muitas={s.cenouras > 1} />
                  </span>
                ) : (
                  <span>{s.texto}</span>
                )}
                <small>Quem escreveu: {s.autor}</small>
              </div>
            </>
          ) : (
            <button
              type="button"
              className="ix-buscar"
              disabled={disabled}
              onClick={() => onBuscar(i)}
            >
              <Search aria-hidden />
              {s.busca}
            </button>
          )}
        </section>
      ))}
    </div>
  )
}
// A criança decide quando ouvir. A indicação visual permanece sem áudio.
function SomDaOficina({ sino }: { sino: boolean }) {
  const audio = useRef<AudioContext | null>(null)
  const dono = useRef(Symbol('som-oficina'))
  const parar = useCallback(() => {
    const a = audio.current
    audio.current = null
    if (a && a.state !== 'closed') void a.close()
  }, [])
  useEffect(() => {
    const remover = registerLessonMedia(dono.current, parar)
    return () => {
      remover()
      parar()
    }
  }, [parar])
  if (typeof window === 'undefined' || !window.AudioContext) return null
  function tocar() {
    parar()
    void requestLessonMediaFocus(dono.current)
    const ctx = new AudioContext()
    audio.current = ctx
    void ctx.resume()
    const notas = sino ? [784, 622] : [1100, 1480, 1350, 1700]
    const inicio = ctx.currentTime
    for (const [i, hz] of notas.entries()) {
      const osc = ctx.createOscillator(),
        volume = ctx.createGain()
      const t = inicio + i * (sino ? 0.38 : 0.19)
      osc.frequency.setValueAtTime(hz, t)
      if (!sino) osc.frequency.exponentialRampToValueAtTime(hz * 1.32, t + 0.13)
      volume.gain.setValueAtTime(0.001, t)
      volume.gain.exponentialRampToValueAtTime(0.09, t + 0.025)
      volume.gain.exponentialRampToValueAtTime(0.001, t + (sino ? 0.55 : 0.16))
      osc.connect(volume).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.61)
    }
  }
  return (
    <button className="ix-ouvir" type="button" onClick={tocar}>
      <Volume2 />
      {sino ? 'Tocar sino' : 'Ouvir canto de brincadeira'}
    </button>
  )
}
function Oficina({ config, marks, play, onDecide, onPlay, disabled }: Props) {
  const c = config.cena as EmPartes
  const fim = marks.has('concluida')
  const segunda = marks.has('etapa-2')
  const anterior = useRef(segunda)
  const area = useRef<HTMLDivElement>(null)
  const depois = fim || segunda || (disabled && anterior.current)
  useEffect(() => {
    if (disabled) return
    if (segunda !== anterior.current)
      area.current?.querySelector('button')?.focus({ preventScroll: true })
    anterior.current = segunda
  }, [segunda, disabled])
  const [a, b, texto] = escolhas[c]
  const primeira = a[play.passos[0] ?? -1] ?? a[0]
  const negado = depois
  const op = depois ? b : a
  const cartaz = play.cartaz ?? 0
  // Quem volta à página com a primeira escolha feita já tinha pesquisado nos dois.
  const [buscou, buscar] = useState<readonly boolean[]>([depois, depois])
  const falta = c === 'sites' && !depois && buscou.includes(false)
  return (
    <div className="ix-oficina">
      <div className="ix-paisagem" data-cena={c} data-fim={fim}>
        <div
          key={c === 'sites' ? c : fim ? 'fim' : depois ? 'segunda' : 'inicio'}
          className="ix-desenho"
        >
          {c === 'sites' ? (
            <DoisSites
              buscou={depois ? [true, true] : buscou}
              disabled={disabled}
              onBuscar={(i) => buscar((v) => v.map((x, j) => x || j === i))}
            />
          ) : (
            <CenaDupla c={c} primeira={primeira} depois={depois} fim={fim} />
          )}
        </div>
        {c === 'dentro' || c === 'fora' ? (
          <div>O robô {negado && <mark>NÃO</mark>} está na caixa.</div>
        ) : null}
        {c === 'torres' && (
          <div>
            {negado ? <mark>NÃO É VERDADE QUE</mark> : 'A'} {negado && 'a '}torre amarela é mais
            alta que a azul.
          </div>
        )}
      </div>
      {c === 'capa' && (
        <>
          <div className="ix-convite" data-cor={cartaz % 2}>
            {depois ? <DesenhoDoConvite nome={primeira[1]} /> : <CircleHelp />}
            {cartaz < 2 ? 'Feira do clube' : 'Vem brincar!'}
          </div>
          {!depois && (
            <div className="ix-par ix-editor">
              <button
                type="button"
                disabled={disabled}
                onClick={() => onPlay({ ...play, cartaz: cartaz ^ 1 })}
              >
                Mudar cor
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onPlay({ ...play, cartaz: cartaz ^ 2 })}
              >
                Mudar legenda
              </button>
            </div>
          )}
        </>
      )}
      {fim && (c === 'som' || c === 'canto') && <SomDaOficina sino={c === 'som'} />}
      <div role="group" className="ix-trilha" aria-label="Suas ações">
        {[a, b].map((par, i) => {
          const valor = play.passos[i] ?? -1
          const feito = fim || (i === 0 && depois)
          const erro = marks.has('ajustar') && marks.has('passo-' + i)
          return (
            <span key={'etapa' + String(i)} data-erro={erro} data-ok={feito}>
              {feito ? <Check /> : erro ? <X /> : i + 1}{' '}
              {feito || erro ? par[valor]?.[1] : i === 0 ? 'Começo' : 'Depois'}
            </span>
          )
        })}
      </div>
      {fim ? (
        <p className="ix-feito">
          <Check />
          {texto}
        </p>
      ) : (
        <>
          <ZappyOuvirButton
            className="ix-escolhas-ouvir"
            rotulo="Ouvir as escolhas"
            textos={[
              falta
                ? 'Toque na busca de cada navegador para ver os dois sites.'
                : [LIDO[c]?.[depois ? 1 : 0], ouvirEscolhas(op.map((o) => o[1]))]
                    .filter(Boolean)
                    .join(' '),
            ]}
          />
          <div className="ix-par" ref={area} data-cores={c === 'formas' && !depois}>
            {op.map((item, i) => (
              <button
                type="button"
                key={String(depois) + item[1]}
                disabled={disabled || falta}
                data-op={i}
                onClick={() => {
                  ;(onDecide ?? onPlay)({
                    ...play,
                    passos: depois ? [play.passos[0] ?? -1, i] : [i, -1],
                  })
                }}
              >
                {c === 'edicao' && depois ? (
                  <>
                    <span className="ix-versao">
                      <DesenhoDoConvite nome={primeira[1]} />
                      {i === 1 && <Star />}
                    </span>
                    {item[1]}
                  </>
                ) : c === 'capa' || c === 'edicao' ? (
                  <>
                    <DesenhoDoConvite nome={item[1]} />
                    {item[1]}
                  </>
                ) : (
                  <Icone item={item} />
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function Praca({ destino, concluida }: { destino: 'ponte' | 'flor'; concluida: boolean }) {
  const caminho = destino === 'flor' ? 'M392 130Q440 163 579 144' : 'M392 130L460 115'
  return (
    <svg
      viewBox="0 0 640 170"
      role="img"
      aria-label="Praça com ponte sobre o rio, barraca e flor"
      className="ix-praca"
    >
      <path fill="#b2e8ff" d="M0 0h640v170H0z" />
      <circle cx="570" cy="44" r="25" fill="#ffd356" />
      <path d="M0 89Q75 5 210 89Q370 12 465 86Q565 35 640 88V170H0Z" fill="#80cbaa" />
      <path d="M0 99Q148 64 342 102Q508 57 640 96V170H0Z" fill="#b2e18a" />
      <path d="M246 85Q210 108 237 126T216 170H340Q370 142 314 114T314 86" fill="#49b9df" />
      <path
        d="M0 148L161 136M366 139L392 130L460 115M392 130Q440 163 579 144"
        fill="none"
        stroke="#ffe4ad"
        strokeWidth="29"
      />
      <g stroke="#795039" strokeWidth="5" strokeLinejoin="round" fill="#ffc76b">
        <path d="M153 132Q260 86 368 132V147Q260 104 153 147Z" />
        <path d="M158 132V94M212 111V80M311 112V80M363 132V94M156 99Q260 57 365 99" fill="none" />
      </g>
      <g stroke="#293352" strokeWidth="4" strokeLinejoin="round">
        <path fill="#ffe6a2" d="M421 67H510V125H421Z" />
        <path fill="#ff835b" d="M428 33H501L523 69H408Z" />
        <path fill="#fffbe8" stroke="none" d="M446 36H460L456 67H429ZM470 36H484L499 67H474Z" />
        <path fill="#ffb855" d="M412 96H518V124H412Z" />
      </g>
      <g transform="translate(579 104)">
        <path d="M0 0v39l-13 -14" fill="none" stroke="#30785d" strokeWidth="7" />
        {[0, 72, 144, 216, 288].map((t) => (
          <circle key={t} transform={'rotate(' + t + ')'} cy="-13" r="10" fill="#fd638d" />
        ))}
        <circle r="10" fill="#ffe379" />
      </g>
      <g fill="#438267">
        <circle cx="80" cy="58" r="36" />
        <circle cx="56" cy="71" r="18" />
        <circle cx="106" cy="76" r="22" />
      </g>
      <path d="M80 68v50" stroke="#895632" strokeWidth="11" />
      <g fill="#fff" stroke="#293352" strokeWidth="3">
        <path d="M33 141V84" strokeWidth="6" />
        <path d="M35 84H71L59 95L71 106H35Z" fill="#3368e8" />
        <circle cx="33" cy="144" r="9" />
      </g>
      {concluida && (
        <path
          d={`M42 144L161 139Q260 96 366 139L392 130 ${caminho}`}
          fill="none"
          stroke="#1d4fc6"
          strokeDasharray="6 12"
          strokeWidth="7"
          strokeLinecap="round"
        />
      )}
    </svg>
  )
}
/** A peça (ou a escolha do primeiro grupo) que o "Ver como" mostra, fora da resposta da cena. */
const EXEMPLO: Partial<Record<Cena, number>> = {
  ponte: 2,
  flor: 1,
  entrega: 0,
  faixa: 1,
  selo: 0,
  parada: 0,
  partida: 0,
  formatos: 0,
}
function percorrer(p: readonly number[], n: number, obra: boolean) {
  let pos = 3
  const vistos = [pos]
  let bateu = false
  for (const v of p.slice(0, n)) {
    const alvo = v === 0 ? pos + 1 : pos - 3
    if (alvo < 0 || (v === 0 && pos % 3 === 2) || (obra && alvo === 4)) {
      bateu = true
      break
    }
    vistos.push(alvo)
    pos = alvo
  }
  return { vistos, pos, bateu, passos: vistos.length - 1 + Number(bateu) }
}
function Pedra() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <ellipse cx="32" cy="54" rx="30" ry="5" fill="#c1d6ac" />
      <path d="M4 44 13 23 28 11 45 15 58 32 61 47 53 54H13L4 51Z" fill="#a3b2c9" />
      <path d="M13 23 28 11 45 15 37 26 19 31Z" fill="#e1eaf4" />
      <path d="M37 26 45 15 58 32 61 47 53 54H13L31 46Z" fill="#7485a3" />
      <path
        d="M4 44 13 23 28 11 45 15 58 32 61 47 53 54H13L4 51Z"
        stroke="#2d4164"
        strokeWidth="4"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d="M15 38 20 31 27 29"
        stroke="#d8e3f2"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  )
}
function Caminho({ p, n, obra }: { p: readonly number[]; n: number; obra: boolean }) {
  const { vistos, pos, bateu } = percorrer(p, n, obra)
  return (
    <div
      className="ix-mapa"
      role="img"
      aria-label={
        'Robô na linha ' +
        (1 + Math.floor(pos / 3)) +
        ', coluna ' +
        ((pos % 3) + 1) +
        '. Bandeira no alto à direita.' +
        (obra ? ' Pedra no meio embaixo.' : '') +
        (bateu ? ' Caminho bloqueado.' : '')
      }
    >
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} data-visitado={vistos.includes(i)} data-bateu={bateu && pos === i}>
          {i === 2 && <Flag />}
          {i === 4 && obra && <Pedra />}
          {i === pos && <Robozinho />}
        </div>
      ))}
    </div>
  )
}
/** Os programas do convite e o lugar que cada formato ocupa no mural. */
const PROGRAMAS: readonly Escolha[] = [
  [Picture, 'Desenho'],
  [Mic, 'Gravador'],
  [Type, 'Texto'],
  [Clapperboard, 'Animação'],
]
const PARA = ['Para ler', 'Para ouvir', 'Para ver mexer'] as const
/** O mesmo convite em três formatos: cada lugar mostra o que o programa escolhido produz. */
function Mural({
  p,
  n,
  cartaz,
  fim,
  disabled,
  onCartaz,
}: {
  p: readonly number[]
  n: number
  cartaz: number
  fim: boolean
  disabled: boolean
  onCartaz: (v: number) => void
}) {
  const frase = cartaz < 2 ? 'Feira do clube' : 'Vem brincar!'
  const Figura = cartaz % 2 ? Sun : Star
  return (
    <div className="ix-convites">
      {!fim && (
        <>
          <p className="ix-convite">
            <Figura aria-hidden />
            <b>{frase}</b>
          </p>
          <div className="ix-par ix-editor">
            {(['Mudar figura', 'Mudar frase'] as const).map((nome, i) => (
              <button
                key={nome}
                type="button"
                disabled={disabled}
                onClick={() => onCartaz(cartaz ^ (i + 1))}
              >
                {nome}
              </button>
            ))}
          </div>
        </>
      )}
      {n > 0 && (
        <div className="ix-mural">
          {PARA.map((para, i) => {
            const v = i < n ? p[i] : -1
            return (
              <div key={para} data-formato={v}>
                <small>{para}</small>
                {v === 2 ? (
                  <b>{frase}</b>
                ) : v === 1 ? (
                  fim ? (
                    <ZappyOuvirButton className="ix-ouvir" rotulo="Ouvir" textos={[frase]} />
                  ) : (
                    <AudioLines role="img" aria-label="Som gravado" />
                  )
                ) : v === 0 ? (
                  <Figura role="img" aria-label="Desenho parado" />
                ) : v === 3 ? (
                  <Figura className="ix-pula" role="img" aria-label="Desenho que se mexe" />
                ) : (
                  <CircleHelp aria-hidden />
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
function Pares({ v, n }: { v: number; n: number }) {
  return (
    <div
      role="img"
      className="ix-pares"
      aria-label={`${n} ${n === 1 ? 'par' : 'pares'}, ${v ? 'coração e estrela' : 'estrela e coração'}`}
    >
      {Array.from({ length: n }, (_, i) => (
        <span key={'par' + String(i)} data-inverter={v === 1}>
          <Star />
          <Heart />
        </span>
      ))}
    </div>
  )
}
/** A maria-fumaça de perfil, andando para a direita (o ícone de frente parecia uma mancha). */
function Trenzinho() {
  return (
    <svg
      aria-hidden
      className="ix-trenzinho"
      viewBox="0 0 48 40"
      strokeWidth="2.4"
      strokeLinejoin="round"
    >
      <path fill="#fff" stroke="none" d="M35 7a4 4 0 1 1 5-5 4 4 0 0 1-5 5Z" />
      <path fill="#ffd356" stroke="#193452" d="M31 11h7l-1.5 7h-4Z" />
      <path fill="#4f8df0" stroke="#193452" d="M18 17h22a4 4 0 0 1 4 4v9H18Z" />
      <path fill="#ef5b5b" stroke="#193452" d="M5 9h17v21H5Z" />
      <path fill="#193452" stroke="#193452" d="M2.5 6h22v3.5h-22Z" />
      <path fill="#dff3ff" stroke="#193452" d="M9 13h9v7H9Z" />
      <path fill="#ffd356" stroke="#193452" d="M44 25l3 7h-5v-2Z" />
      <g fill="#fff7d7" stroke="#193452">
        <circle cx="11" cy="32" r="5" />
        <circle cx="24" cy="32" r="5" />
        <circle cx="36" cy="32" r="5" />
      </g>
    </svg>
  )
}
function Trem({ pos, meta }: { pos: number; meta: number }) {
  return (
    <div
      className="ix-trem"
      role="img"
      aria-label={'Trem na casa ' + (pos + 1) + ', bandeira na casa ' + (meta + 1)}
    >
      {[0, 1, 2, 3].map((i) => (
        <span key={i} data-aqui={i === pos} data-passou={i > 0 && i < pos}>
          {i === meta && <Flag />}
          {i === pos && <Trenzinho />}
        </span>
      ))}
    </div>
  )
}
function Laboratorio({ config, play, marks, disabled, onPlay, onDecide }: Props) {
  const c = config.cena
  const mapa = c === 'ponte' || c === 'flor'
  const rota = c === 'entrega' || c === 'obra'
  const faixa = c === 'faixa' || c === 'selo'
  const trem = c === 'parada' || c === 'partida'
  const formatos = c === 'formatos'
  const livre = rota || mapa || formatos
  const unica = mapa || formatos
  const op: readonly Escolha[] = mapa
    ? [
        [MapPin, 'Ponte'],
        [Store, 'Barraca'],
        [Flower2, 'Flor'],
      ]
    : formatos
      ? PROGRAMAS
      : [
          [ArrowRight, 'Direita'],
          [ArrowUp, 'Cima'],
        ]
  const p = play.passos
  const [historico, hist] = useState<readonly (readonly number[])[]>([])
  const [demo, mostrar] = useState(0)
  const [etapa, rodar] = useState(0)
  const { quadro, lembrar } = useMoverFicha()
  const fim = marks.has('concluida')
  const erro = marks.has('ajustar')
  const marcado = Number([...marks].find((x) => x.startsWith('passo-'))?.slice(6) ?? -1)
  const pronto = !p.includes(-1)
  const trava = disabled || fim || !!etapa || !!demo
  const pos = p.indexOf(-1)
  const alvo = pos !== -1 ? pos : erro ? marcado : 0
  // O "Ver como" ensina o gesto com uma peça que não é o começo da resposta da cena.
  const exemplo = EXEMPLO[c] ?? 0
  const meta = c === 'partida' ? 0 : 2
  // Pare a animação no primeiro passo impossível, mesmo se faltarem setas.
  const limite = rota ? percorrer(p, p.length, c === 'obra').passos : p.length
  const total = trem ? (p[0] === 0 ? 3 : meta) : faixa ? 2 + (p[1] ?? 0) : limite
  const n = etapa ? Math.min(total, etapa - 1) : fim || erro || (disabled && pronto) ? total : 0
  const amostra = demo === 2 ? p.map((v, i) => (i === 0 ? exemplo : v)) : p
  const conferir = useRef(() => {})
  conferir.current = () => {
    ;(onDecide ?? onPlay)(play)
  }
  useEffect(() => {
    if (!etapa) return
    const id = setTimeout(
      () => {
        if (etapa > total) {
          rodar(0)
          conferir.current()
        } else rodar(etapa + 1)
      },
      total === 0 && trem ? 1100 : etapa === 1 ? 260 : 550,
    )
    return () => clearTimeout(id)
  }, [etapa, total, trem])
  useEffect(() => {
    if (!demo) return
    const id = setTimeout(
      () => {
        lembrar(exemplo)
        mostrar(demo === 3 ? 0 : demo + 1)
      },
      demo === 2 ? 1550 : 850,
    )
    return () => clearTimeout(id)
  }, [demo, exemplo, lembrar])
  function editar(i: number, v: number) {
    if (trava || i < 0 || i >= p.length || p[i] === v) return
    const novo = [...p]
    if (unica && v !== -1 && p.includes(v)) novo[p.indexOf(v)] = p[i] ?? -1
    novo[i] = v
    hist((h) => [...h.slice(-10), p])
    if (livre) lembrar(v === -1 ? (p[i] ?? -1) : v)
    onPlay({ ...play, passos: novo })
  }
  const drag = useFaiscaDrag((id, dest) => editar(Number(dest), Number(id)))
  const pares = faixa ? (c === 'faixa' ? 3 : 2) : 0
  const regras = trem ? ['Andar 3', 'Até a bandeira'] : ['Estrela primeiro', 'Coração primeiro']
  return (
    <div className="ix-lab" ref={quadro}>
      {mapa ? (
        <Praca destino={c} concluida={fim} />
      ) : rota ? (
        <Caminho p={p} n={n} obra={c === 'obra'} />
      ) : formatos ? (
        <Mural
          p={p}
          n={n}
          cartaz={play.cartaz ?? 0}
          fim={fim}
          disabled={trava}
          onCartaz={(cartaz) => onPlay({ ...play, cartaz })}
        />
      ) : faixa ? (
        <div className="ix-prensa">
          <div>
            Pedido
            <Pares n={pares} v={c === 'faixa' ? 0 : 1} />
          </div>
          <div>Sua tira{n > 0 ? <Pares n={n} v={p[0] ?? 0} /> : <span className="ix-papel" />}</div>
        </div>
      ) : (
        <>
          <Trem pos={n} meta={meta} />
          {(etapa > 0 || fim || erro) && (
            <p className="ix-previsao" role="status">
              Você marcou {p[1]} • O trem deu {n} {n === 1 ? 'passo' : 'passos'}
            </p>
          )}
        </>
      )}
      {livre ? (
        <>
          <div className="ix-lugares" data-nomes={formatos}>
            {amostra.map((v, i) => {
              const item = op[v]
              return (
                <button
                  key={'lugar' + String(i)}
                  data-fg-drop={i}
                  type="button"
                  disabled={trava || !item}
                  data-erro={erro && marcado === i && !etapa}
                  data-destaque={
                    (demo === 2 && i === 0) ||
                    (etapa && n === i + 1) ||
                    (!pronto && alvo === i && !demo)
                  }
                  aria-label={
                    (formatos ? PARA[i] : 'Lugar ' + (i + 1)) +
                    (item ? ', tirar ' + item[1] : ', vazio')
                  }
                  onClick={() => editar(i, -1)}
                >
                  {formatos && <small>{PARA[i]}</small>}
                  {item ? (
                    <span data-ficha={v}>
                      <Icone item={item} />
                    </span>
                  ) : (
                    !formatos && <strong>{i + 1}</strong>
                  )}
                </button>
              )
            })}
          </div>
          {!fim && (
            <div className="ix-pecas" data-nomes={formatos}>
              {op.map((item, i) => {
                const usada = unica && amostra.includes(i)
                const bloqueada = trava || usada || (pronto && (!erro || p[marcado] === i))
                return (
                  <button
                    key={item[1]}
                    type="button"
                    data-op={i}
                    data-usada={usada}
                    data-ficha={amostra.includes(i) ? undefined : i}
                    disabled={bloqueada}
                    data-destaque={demo === 1 && exemplo === i}
                    {...drag.bind(String(i), bloqueada)}
                    onClick={drag.tap(() => editar(alvo, i))}
                  >
                    <Icone item={item} />
                    {demo === 1 && i === exemplo && <MaoDaDemonstracao className="ix-mao" />}
                  </button>
                )
              })}
            </div>
          )}
        </>
      ) : (
        <div className="ix-regras">
          {[
            '1 • ' + (faixa ? 'Carimbo' : 'Regra'),
            '2 • ' + (faixa ? 'Batidas' : 'Quantos passos?'),
          ].map((t, i) => (
            <div key={t} data-erro={erro && marcado === i}>
              <b>{t}</b>
              <div>
                {(i === 0 ? regras : trem ? ['0', '1', '2', '3'] : ['0', '1', '2']).map((s, j) => (
                  <button
                    key={s}
                    aria-label={faixa && i === 0 ? s : undefined}
                    data-grupo={i}
                    data-op={j}
                    type="button"
                    aria-pressed={amostra[i] === j}
                    disabled={trava}
                    data-destaque={demo === 1 && i === 0 && j === exemplo}
                    onClick={() => editar(i, j)}
                  >
                    {i === 0 ? (
                      faixa ? (
                        <Pares n={1} v={j} />
                      ) : (
                        <>
                          {j === 0 ? <Repeat /> : <Flag />}
                          {s}
                        </>
                      )
                    ) : (
                      j + (faixa ? 2 : 0)
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {!fim && (
        <ZappyOuvirButton
          className="ix-escolhas-ouvir"
          rotulo={livre ? 'Ouvir as peças' : 'Ouvir as escolhas'}
          textos={[
            livre
              ? (formatos
                  ? 'O mural tem três lugares: para ler, para ouvir e para ver mexer. '
                  : '') + `As peças são: ${op.map((o) => o[1]).join(', ')}.`
              : faixa
                ? 'Primeiro, escolha o carimbo: estrela primeiro ou coração primeiro. Depois, escolha quantas batidas.'
                : 'Primeiro, escolha a regra: andar 3 ou até a bandeira. Depois, diga quantos passos o trem vai dar.',
          ]}
        />
      )}
      {!fim && (
        <p className="ix-aviso" role="status">
          {demo
            ? demo === 1
              ? 'Veja onde tocar.'
              : demo === 2
                ? livre
                  ? 'A peça entrou. Agora ela vai voltar.'
                  : 'A escolha ficou marcada.'
                : 'Sua vez!'
            : etapa
              ? 'Veja o resultado…'
              : pronto
                ? erro
                  ? 'Mude a parte marcada e teste outra vez.'
                  : livre
                    ? 'Teste o plano ou toque para tirar uma peça.'
                    : 'Teste e compare com a sua previsão.'
                : livre
                  ? 'Toque ou arraste para preencher.'
                  : 'Escolha uma opção de cada grupo.'}
        </p>
      )}
      {!fim && (
        <div className="ix-controles">
          {p.every((v) => v === -1) && !historico.length ? (
            <button type="button" disabled={trava} onClick={() => mostrar(1)}>
              <Hand />
              Ver como
            </button>
          ) : (
            <button
              type="button"
              disabled={trava || !historico.length}
              onClick={() => {
                const a = historico.at(-1)
                if (!a) return
                hist((h) => h.slice(0, -1))
                onPlay({ ...play, passos: a })
              }}
            >
              <Undo2 />
              Desfazer
            </button>
          )}
          <button
            type="button"
            className="ix-play"
            disabled={trava || !pronto}
            onClick={() => rodar(1)}
          >
            <Play />
            Testar
          </button>
        </div>
      )}
    </div>
  )
}
export function AulaExpComputacao(props: Props) {
  return (
    <div className="ix-clube" data-cena={props.config.cena}>
      {props.config.depois ? <Oficina {...props} /> : <Laboratorio {...props} />}
    </div>
  )
}
