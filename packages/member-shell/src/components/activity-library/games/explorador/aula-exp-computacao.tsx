'use client'
import {
  ArrowRight,
  ArrowUp,
  AudioLines,
  Bird,
  BookOpen,
  Bot,
  CakeSlice,
  Camera,
  Check,
  CircleHelp,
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
  type LucideIcon,
  MapPin,
  Mic,
  Monitor,
  Mountain,
  Paintbrush,
  Palette,
  Pause,
  Image as Picture,
  Play,
  Rabbit,
  Repeat,
  Search,
  Send,
  Ship,
  Sparkles,
  Star,
  Store,
  Sun,
  Tablet,
  Undo2,
  UserRound,
  Users,
  Volume2,
  Waves,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { registerLessonMedia, requestLessonMediaFocus } from '../../../../lib/lesson-media-focus'
import { ZappyOuvirButton } from '../../../zappy-ouvir-button'
import { useFaiscaDrag } from '../faisca-game-kit'
import type { ExploradorGameProps } from './tipos'
import { useMoverFicha } from './use-mover-ficha'

type Props = ExploradorGameProps<'aula_exp_computacao'>
type Cena = Props['config']['cena']
type Escolha = readonly [LucideIcon, string]
type Dupla = readonly [Escolha, Escolha]
type EmPartes = Exclude<
  Cena,
  'ponte' | 'flor' | 'entrega' | 'obra' | 'faixa' | 'selo' | 'parada' | 'partida'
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
}
/** O que está escrito na cena, em cada passo, para quem ainda não lê sozinho. */
const LIDO: Partial<Record<EmPartes, readonly [string, string]>> = {
  dentro: ['O robô está na caixa.', 'O robô não está na caixa.'],
  fora: ['O robô está na caixa.', 'O robô não está na caixa.'],
  busca: [
    'O que o coelho come?',
    'A busca trouxe dois resultados. Receita: bolo em forma de coelho. Guia de animais: o coelho come feno.',
  ],
  sugestao: [
    'Palpite da máquina: penas.',
    'Palpite da máquina: penas. Livro: o corpo do coelho é coberto de pelos.',
  ],
  mural: ['Foto da turma.', 'Um colega disse: prefiro que não.'],
  segredo: ['A mensagem diz: mande a senha para ganhar!', 'A mensagem ficou sem resposta.'],
}
/** "Livro • pelos" vira "Livro, pelos" na fala. */
const falada = (texto: string) => texto.replace(' • ', ', ')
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
      return (
        <div
          className="ix-caixa"
          role="img"
          aria-label={c === 'dentro' ? 'Robô dentro da caixa' : 'Caixa vazia e robô ao lado'}
        >
          <div>{c === 'dentro' && <Robozinho />}</div>
          {c === 'fora' && <Robozinho />}
        </div>
      )
    case 'mar':
    case 'ceu':
      return (
        <div className="ix-palco" data-fundo={depois ? c : 'vazio'}>
          {depois && (
            <>
              <Cloud className="ix-nuvem" />
              <Sun className="ix-sol" />
            </>
          )}
          {c === 'mar' ? <Ship className="ix-navio" /> : <span className="ix-balao" />}
        </div>
      )
    case 'folhas':
      return (
        <>
          <div className="ix-ramo" role="img" aria-label="Ramo com três folhas">
            <Leaf />
            <Leaf />
            <Leaf />
          </div>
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
          <Bird />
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
          <Rabbit />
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
            <Icon />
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
    case 'segredo':
      return fim ? (
        <>
          <LockKeyhole />
          <Users />
        </>
      ) : depois ? (
        <>
          <Pause />
          Sem resposta
        </>
      ) : (
        <>
          <KeyRound />
          <span>“Mande a senha para ganhar!”</span>
        </>
      )
    case 'mural':
      return fim ? (
        <>
          <Picture />
          Feira do clube
        </>
      ) : depois ? (
        <>
          <UserRound />
          “Prefiro que não.”
        </>
      ) : (
        <>
          <Users />
          Foto da turma
        </>
      )
    default:
      return (
        <>
          {depois ? <Icon /> : <CircleHelp />}
          <ArrowRight />
          <div className="ix-monitor">
            {fim ? (
              c === 'pintar' ? (
                <Flower2 />
              ) : c === 'letra' ? (
                'A'
              ) : (
                <AudioLines />
              )
            ) : depois ? (
              c === 'letra' ? (
                'A'
              ) : (
                <Sparkles />
              )
            ) : (
              <Bot />
            )}
          </div>
          <ArrowRight />
          {fim ? (
            c === 'som' ? (
              <Volume2 />
            ) : c === 'letra' ? (
              <Monitor />
            ) : c === 'pintar' ? (
              <Picture />
            ) : (
              <Mic />
            )
          ) : (
            <CircleHelp />
          )}
        </>
      )
  }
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
function Maquinas({ disabled }: { disabled: boolean }) {
  const [robo, selecionar] = useState(true)
  const [saida, executar] = useState<'passo' | 'par' | null>(null)
  const andou = saida === 'passo' && robo
  const imprimiu = saida === 'par' && !robo
  return (
    <details className="ix-extra">
      <summary>O robô e a prensa entendem os mesmos comandos?</summary>
      <p>Escolha a máquina. Experimente os dois comandos.</p>
      <div>
        {['Robô', 'Prensa'].map((nome, i) => (
          <button
            key={nome}
            type="button"
            disabled={disabled}
            aria-pressed={robo === (i === 0)}
            onClick={() => {
              selecionar(i === 0)
              executar(null)
            }}
          >
            {nome}
          </button>
        ))}
      </div>
      <div className="ix-maquina" data-andou={andou}>
        {robo ? <Robozinho /> : imprimiu ? <Pares v={0} n={1} /> : <span className="ix-papel" />}
      </div>
      <p role="status">
        {!saida
          ? 'Qual comando vai funcionar?'
          : andou
            ? 'O robô avançou uma casa.'
            : imprimiu
              ? 'A prensa imprimiu um par.'
              : robo
                ? 'O robô não tem carimbo.'
                : 'A prensa não tem rodas.'}
      </p>
      <div>
        <button type="button" disabled={disabled} onClick={() => executar('passo')}>
          Avançar
        </button>
        <button type="button" disabled={disabled} onClick={() => executar('par')}>
          Carimbar
        </button>
      </div>
    </details>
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
  const Figura = primeira[0]
  return (
    <div className="ix-oficina">
      <div className="ix-paisagem" data-cena={c} data-fim={fim}>
        <div key={fim ? 'fim' : depois ? 'segunda' : 'inicio'} className="ix-desenho">
          <CenaDupla c={c} primeira={primeira} depois={depois} fim={fim} />
        </div>
        {c === 'dentro' || c === 'fora' ? (
          <div>O robô {negado && <mark>NÃO</mark>} está na caixa.</div>
        ) : null}
      </div>
      {c === 'capa' && (
        <>
          <div className="ix-convite" data-cor={cartaz % 2}>
            {depois ? <Figura /> : <CircleHelp />}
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
      {fim && c === 'sugestao' && (
        <p className="ix-dupla">
          Para fazer com um adulto: procurem o que o coelho come em dois sites que ele escolher.
          Quem escreveu cada um?
        </p>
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
              [LIDO[c]?.[depois ? 1 : 0], ouvirEscolhas(op.map((o) => o[1]))]
                .filter(Boolean)
                .join(' '),
            ]}
          />
          <div className="ix-par" ref={area}>
            {op.map((item, i) => (
              <button
                type="button"
                key={String(depois) + item[1]}
                disabled={disabled}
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
                      <Figura />
                      {i === 1 && <Star />}
                    </span>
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

function Praca() {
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
        d="M0 148L161 130M366 128L480 119L572 139"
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
          {i === 4 && obra && <Mountain />}
          {i === pos && <Robozinho />}
        </div>
      ))}
    </div>
  )
}
function Pares({ v, n }: { v: number; n: number }) {
  return (
    <div
      role="img"
      className="ix-pares"
      aria-label={n + ' pares, ' + (v ? 'coração e estrela' : 'estrela e coração')}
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
        <span key={i}>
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
  const livre = rota || mapa
  const op: readonly Escolha[] = mapa
    ? [
        [MapPin, 'Ponte'],
        [Store, 'Barraca'],
        [Flower2, 'Flor'],
      ]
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
      etapa === 1 ? 260 : 550,
    )
    return () => clearTimeout(id)
  }, [etapa, total])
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
    if (mapa && v !== -1 && p.includes(v)) novo[p.indexOf(v)] = p[i] ?? -1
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
      {c === 'faixa' && !fim && <Maquinas disabled={trava} />}
      {mapa ? (
        <Praca />
      ) : rota ? (
        <Caminho p={p} n={n} obra={c === 'obra'} />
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
              Previsão • {p[1]}　 Passos dados • {n}
            </p>
          )}
        </>
      )}
      {livre ? (
        <>
          <div className="ix-lugares">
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
                  aria-label={'Lugar ' + (i + 1) + (item ? ', tirar ' + item[1] : ', vazio')}
                  onClick={() => editar(i, -1)}
                >
                  {item ? (
                    <span data-ficha={v}>
                      <Icone item={item} />
                    </span>
                  ) : (
                    <strong>{i + 1}</strong>
                  )}
                </button>
              )
            })}
          </div>
          {!fim && (
            <div className="ix-pecas">
              {op.map((item, i) => {
                const usada = mapa && amostra.includes(i)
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
                    {demo === 1 && i === exemplo && <Hand className="ix-mao" />}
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
              ? `As peças são: ${op.map((o) => o[1]).join(', ')}.`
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
