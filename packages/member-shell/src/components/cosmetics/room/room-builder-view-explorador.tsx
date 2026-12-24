'use client'

import {
  MORADA_CATALOG,
  type MoradaBuildType,
  type MoradaRoom,
  moradaBuildType,
  moradaFileUrl,
} from '@sistemazero/core/morada'
import {
  Archive,
  ArrowDown,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BedDouble,
  Camera,
  Check,
  Cloud,
  Copy,
  DoorOpen,
  Download,
  Eye,
  Gift,
  Grid3x3,
  Heart,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  List,
  Loader2,
  Lock,
  Move,
  Palette,
  Pointer,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Sparkles,
  Sprout,
  Square,
  Trophy,
  Undo2,
  X,
} from 'lucide-react'
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { LIGHTING_PRESETS, ROOM_THEME_INFO, ROOM_WALL_PALETTE } from '../../../lib/room-catalog'
import { ZappyStill } from '../../lesson-ui/mascot'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import {
  BotaoDoExplorador,
  CategoriasDoPainel,
  ContaDasMoedas,
  JanelaDoExplorador,
  LadrilhoDaCor,
  MoedasDoPainel,
  PecaDoPainel,
  pinta,
  SeloDoGuardado,
  TopoDoPalco,
} from '../explorador/pecas'
import type { MoradaShopFilter } from './morada-editor-model'
import type { MoradaRoomControls } from './morada-room-controls'
import type { MoradaRoomViewProps, RoomPanel } from './morada-room-view'
import { CORES_DA_PECA, fraseDoQuarto, ondeVai } from './quarto-explorador-textos'
import type { RoomBuilderTab } from './room-builder-model'

const CATEGORIAS = [
  { id: 'moveis', nome: 'Móveis', icone: BedDouble },
  { id: 'enfeites', nome: 'Enfeites', icone: Gift },
  { id: 'trofeus', nome: 'Troféus', icone: Trophy },
  { id: 'plantas', nome: 'Plantas', icone: Sprout },
  { id: 'luzes', nome: 'Luzes', icone: Lightbulb },
  { id: 'clima', nome: 'Clima', icone: Cloud },
  { id: 'bichinho', nome: 'Bichinho', icone: Heart },
  { id: 'tema', nome: 'Tema', icone: Palette },
] as const satisfies readonly { id: RoomBuilderTab; nome: string; icone: typeof Gift }[]

const FILTROS: readonly { id: MoradaShopFilter; nome: string }[] = [
  { id: 'todos', nome: 'Tudo' },
  { id: 'grandes', nome: 'Grandes' },
  { id: 'em-cima', nome: 'Em cima' },
  { id: 'parede', nome: 'Na parede' },
]

const MODOS = [
  { id: 'decorar', nome: 'Decorar', icone: Sparkles },
  { id: 'construir', nome: 'Construir', icone: Layers },
  { id: 'quarto', nome: 'No quarto', icone: List },
] as const

type ParteDaObra = 'parede' | 'chao' | 'porta' | 'janela'
const OBRA: readonly { id: ParteDaObra; nome: string; icone: typeof Square }[] = [
  { id: 'parede', nome: 'Parede', icone: Square },
  { id: 'chao', nome: 'Chão', icone: Grid3x3 },
  { id: 'porta', nome: 'Porta', icone: DoorOpen },
  { id: 'janela', nome: 'Janela', icone: ImageIcon },
]
/** Os seis tipos de construção do quarto, nas quatro partes que a criança reconhece. */
const TIPOS_DA_OBRA: Record<ParteDaObra, readonly MoradaBuildType[]> = {
  parede: ['paredes', 'acabamentos'],
  chao: ['pisos'],
  porta: ['portas'],
  janela: ['janelas', 'festas'],
}
const TITULO_DA_OBRA: Record<ParteDaObra, string> = {
  parede: 'Pinte a parede',
  chao: 'Troque o chão',
  porta: 'Escolha uma porta',
  janela: 'Escolha uma janela',
}
/** Quantas peças aparecem de cada vez (são mais de mil móveis). */
const LEVA = 24
/** Quanto um recado fica por cima do quarto. */
const RECADO_MS = 6000

const Lista = ({ children, colunas = 2 }: { children: ReactNode; colunas?: 2 | 3 }) => (
  <ul
    className={cn(
      'm-0 grid list-none gap-3 p-0.5',
      colunas === 3 ? 'grid-cols-3' : 'grid-cols-2 @min-[26rem]/painel:gap-3.5',
    )}
  >
    {children}
  </ul>
)

function Figura({ src }: { src: string }) {
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      draggable={false}
      className="h-24 w-full object-contain"
    />
  )
}

function VerMais({ falta, onClick }: { falta: number; onClick: () => void }) {
  if (falta <= 0) return null
  return (
    <BotaoDoExplorador onClick={onClick} className="w-full">
      Ver mais
    </BotaoDoExplorador>
  )
}

/**
 * O "Meu quarto" do Explorador (7–8 anos, proposta de 24/12/2026): o quarto ocupa a tela, os gestos
 * ficam embaixo dele em botões com palavra, e o painel tem figuras grandes. Tocar numa peça troca o
 * painel pelo dela (as setas, a cor); "Pronto" volta. As regras são as do `MoradaRoomBuilder`: aqui
 * só há desenho e o que está aberto.
 */
export function RoomBuilderViewExplorador(
  props: MoradaRoomViewProps & {
    /** A saída (o "Pronto" e a seta), só depois de guardar. */
    onSair: () => void
  },
) {
  const c = props.controls
  if (!c) return null
  return <Quarto {...props} c={c} />
}

function Quarto({
  c,
  onSair,
  ...props
}: MoradaRoomViewProps & { c: MoradaRoomControls; onSair: () => void }) {
  const [modo, setModo] = useState<RoomPanel>('decorar')
  /** A peça que o "Achar" acendeu: acende sem abrir o painel dela. */
  const [acesa, setAcesa] = useState<string | null>(null)
  const [foto, setFoto] = useState<string | null>(null)
  const [guardarTudo, setGuardarTudo] = useState(false)
  const [naoGuardou, setNaoGuardou] = useState(false)
  const [saindo, setSaindo] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const estado = props.saveState ?? 'idle'
  const mexendo = c.peca && c.peca.id !== acesa ? c.peca : null

  // Os recados do editor e o arraste que não coube viram a mesma tarja, por cima do quarto. O que
  // a janela do "não guardou" já diz não se repete.
  const limpar = useRef(c.limparRecado)
  limpar.current = c.limparRecado
  useEffect(() => {
    if (!c.recado || estado === 'error') return
    setAviso(fraseDoQuarto(c.recado))
    limpar.current()
  }, [c.recado, estado])
  useEffect(() => {
    if (c.naoCoube) setAviso(fraseDoQuarto(c.naoCoube))
  }, [c.naoCoube])
  useEffect(() => {
    if (!aviso) return
    const timer = setTimeout(() => setAviso(null), RECADO_MS)
    return () => clearTimeout(timer)
  }, [aviso])

  // A gravação falhou: a janela abre uma vez por falha (o selo a reabre).
  const antes = useRef(estado)
  useEffect(() => {
    if (estado === 'error' && antes.current !== 'error') setNaoGuardou(true)
    if (estado === 'saved') setNaoGuardou(false)
    if (estado !== 'saving') antes.current = estado
  }, [estado])

  // Sair: guarda o que falta e só então vai. Com falha, a janela aparece e a criança decide.
  const sair = () => {
    if (!c.porGravar) return onSair()
    setSaindo(true)
    if (estado === 'error') setNaoGuardou(true)
    else props.onSave()
  }
  const ir = useRef(onSair)
  ir.current = onSair
  useEffect(() => {
    if (!saindo) return
    if (!c.porGravar) {
      setSaindo(false)
      ir.current()
    } else if (estado === 'error') setSaindo(false)
  }, [saindo, c.porGravar, estado])

  const tirarFoto = async () => {
    c.soltar()
    // A linha em volta da peça escolhida sai da cena antes da foto.
    await new Promise((resolve) => setTimeout(resolve, 120))
    const blob = await c.tirarFoto()
    if (!blob) return setAviso('A foto não saiu. Tente de novo.')
    setFoto(URL.createObjectURL(blob))
  }
  useEffect(() => {
    if (!foto) return
    return () => URL.revokeObjectURL(foto)
  }, [foto])

  const escuro = LIGHTING_PRESETS[c.clima]?.dark === true
  const pronto = c.carga === 'ready'
  const comprou = !c.naMao?.problema && aviso === fraseDoQuarto('Desbloqueado')
  return (
    <div className="@container/quarto text-(--sz-ink)" data-quarto="explorador">
      <div className="flex flex-col @min-[45rem]/quarto:grid @min-[45rem]/quarto:h-[max(36rem,100dvh)] @min-[45rem]/quarto:grid-cols-[minmax(0,1fr)_21rem] @min-[68rem]/quarto:grid-cols-[minmax(0,1fr)_30rem]">
        <div className="sticky top-16 z-20 h-[58vh] min-h-80 min-w-0 overflow-hidden bg-[#d9e6fa] md:top-0 @min-[45rem]/quarto:relative @min-[45rem]/quarto:h-auto [&>div:first-child]:aspect-auto [&>div:first-child]:h-full [&>div:first-child]:rounded-none [&>div:first-child]:border-0">
          {c.carga === 'error' ? (
            <div className="grid place-items-center p-6">
              <div className="flex flex-col items-center gap-4 text-center">
                <ZappyStill expression="thinking" className="size-28" />
                <p className="sz-display m-0 text-3xl">O quarto não abriu.</p>
                <BotaoDoExplorador cor="azul" icone={RefreshCw} onClick={c.abrirDeNovo}>
                  Tentar de novo
                </BotaoDoExplorador>
              </div>
            </div>
          ) : (
            props.stage
          )}
          <TopoDoPalco
            titulo="Meu quarto"
            voltar="Voltar para Meu espaço"
            onVoltar={sair}
            fundo={escuro}
            frases={['Meu quarto', 'Escolha uma peça e ponha no lugar.']}
          />
          {pronto ? (
            <div className="pointer-events-none absolute inset-x-2 bottom-3 z-10 flex flex-col items-center gap-3 md:bottom-6 [&>*]:pointer-events-auto">
              {aviso || c.naMao?.problema ? (
                <div
                  role="status"
                  className="flex w-full max-w-[37.5rem] items-center gap-3 rounded-3xl bg-card px-4 py-3 shadow-[0_0_0_4px_var(--sz-yellow),0_7px_0_4px_#b98100]"
                >
                  <ZappyStill
                    expression={comprou ? 'celebrating' : 'thinking'}
                    className="size-14 shrink-0 md:size-19"
                  />
                  <p className="sz-display m-0 min-w-0 flex-1 text-lg leading-tight md:text-2xl">
                    {c.naMao?.problema ? fraseDoQuarto(c.naMao.problema) : aviso}
                  </p>
                  <ZappyOuvirButton
                    textos={[
                      comprou
                        ? 'Agora é seu! Toque no lugar para pôr.'
                        : 'Aqui não deu. Leia com calma e tente outro lugar.',
                    ]}
                    rotulo="Ouvir"
                    compacto
                    className="fx-ouvir shrink-0"
                  />
                </div>
              ) : c.naMao ? (
                <p
                  role="status"
                  className="sz-display m-0 rounded-2xl bg-card px-5 py-3 text-center text-lg shadow-[0_0_0_2px_var(--sz-line)] md:text-xl"
                >
                  {ondeVai(c.naMao.onde)}
                </p>
              ) : null}
              <div className="flex flex-wrap justify-center gap-2 md:gap-3 max-md:[&_.fx-botao]:min-h-12 max-md:[&_.fx-botao]:gap-1.5 max-md:[&_.fx-botao]:px-3 max-md:[&_.fx-botao]:text-base">
                {c.naMao ? (
                  <>
                    <BotaoDoExplorador icone={RotateCw} onClick={c.virar}>
                      Virar
                    </BotaoDoExplorador>
                    <BotaoDoExplorador icone={X} onClick={c.largar}>
                      Parar
                    </BotaoDoExplorador>
                  </>
                ) : mexendo ? (
                  <>
                    <BotaoDoExplorador icone={RotateCw} onClick={c.virar}>
                      Virar
                    </BotaoDoExplorador>
                    {mexendo.copia ? (
                      <BotaoDoExplorador icone={Copy} onClick={c.maisUma}>
                        Mais uma
                      </BotaoDoExplorador>
                    ) : null}
                    <BotaoDoExplorador icone={Archive} onClick={c.guardar}>
                      Guardar na caixa
                    </BotaoDoExplorador>
                    <BotaoDoExplorador
                      icone={Undo2}
                      disabled={!c.desfazer}
                      onClick={() => c.desfazer?.()}
                    >
                      Desfazer
                    </BotaoDoExplorador>
                  </>
                ) : (
                  <>
                    <BotaoDoExplorador
                      icone={Undo2}
                      disabled={!c.desfazer}
                      onClick={() => c.desfazer?.()}
                    >
                      Desfazer
                    </BotaoDoExplorador>
                    <BotaoDoExplorador icone={RotateCcw} onClick={c.girarVista}>
                      Girar o quarto
                    </BotaoDoExplorador>
                    <BotaoDoExplorador icone={Camera} onClick={() => void tirarFoto()}>
                      Tirar foto
                    </BotaoDoExplorador>
                  </>
                )}
              </div>
            </div>
          ) : null}
        </div>
        <section
          aria-label="Itens do quarto"
          className="@container/painel relative flex min-w-0 flex-col gap-4 bg-card p-4 @min-[45rem]/quarto:min-h-0 @min-[68rem]/quarto:p-5.5"
        >
          <div className="flex items-center gap-3">
            {props.wallet ? (
              <MoedasDoPainel saldo={props.wallet.balance} semLimite={props.wallet.unlimited} />
            ) : null}
            {pronto ? (
              <SeloDoGuardado estado={estado} onTentar={() => setNaoGuardou(true)} />
            ) : null}
          </div>
          <div
            role="group"
            aria-label="O que fazer"
            className="flex gap-1 rounded-[1.25rem] bg-[#d9e1ed] p-1.5"
          >
            {MODOS.map(({ id, nome, icone: Icone }) => (
              <button
                key={id}
                type="button"
                aria-pressed={modo === id}
                onClick={() => {
                  setModo(id)
                  setAcesa(null)
                  c.largar()
                }}
                className="flex min-h-13 flex-1 items-center justify-center gap-1.5 rounded-[0.9375rem] px-1 font-black text-base leading-tight aria-pressed:bg-card @min-[26rem]/painel:text-[1.0625rem]"
              >
                <Icone
                  className="hidden size-5 shrink-0 @min-[24rem]/painel:block"
                  strokeWidth={2.8}
                  aria-hidden
                />
                {nome}
              </button>
            ))}
          </div>
          {!pronto ? (
            <div className="min-h-40 flex-1" />
          ) : mexendo ? (
            <PainelDaPeca peca={mexendo} c={c} />
          ) : modo === 'decorar' ? (
            <Decorar tab={props.tab} onTab={props.onTab} c={c} />
          ) : modo === 'construir' ? (
            <Construir c={c} />
          ) : (
            <NoQuarto
              c={c}
              acesa={c.peca ? acesa : null}
              onAchar={(id) => {
                setAcesa(id)
                c.escolher(id)
              }}
              onMexer={() => setAcesa(null)}
              onGuardarTudo={() => setGuardarTudo(true)}
            />
          )}
          <BotaoDoExplorador
            cor="verde"
            icone={saindo ? Loader2 : Check}
            disabled={saindo}
            className="fx-botao--g mt-auto w-full shrink-0"
            onClick={() => {
              if (c.naMao) c.largar()
              else if (mexendo) c.soltar()
              else sair()
            }}
          >
            {saindo ? 'Guardando' : 'Pronto'}
          </BotaoDoExplorador>
        </section>
      </div>

      <JanelaDoExplorador
        aberta={pronto && c.guia}
        onFechar={c.fecharGuia}
        titulo="Monte o seu quarto!"
        pose="happy"
        largura="max-w-[51rem]"
        frases={[
          'Monte o seu quarto!',
          'Um. Escolha uma peça.',
          'Dois. Toque no lugar dela.',
          'Três. Toque em Pronto.',
        ]}
        acoes={
          <BotaoDoExplorador cor="azul" icone={BedDouble} className="w-full" onClick={c.fecharGuia}>
            Vamos lá!
          </BotaoDoExplorador>
        }
      >
        <ol className="m-0 grid list-none gap-3 p-0 sm:grid-cols-3 md:gap-4">
          {(
            [
              [Pointer, 'azul', 'Escolha uma peça'],
              [Move, 'roxo', 'Toque no lugar dela'],
              [Check, 'verde', 'Toque em Pronto'],
            ] as const
          ).map(([icone, cor, texto], i) => (
            <li
              key={texto}
              className="flex items-center gap-4 rounded-3xl bg-(--sz-surface-2) p-4 sm:flex-col sm:text-center md:px-3.5 md:py-5.5"
            >
              <LadrilhoDaCor icone={icone} cor={cor} className="size-16 md:size-21" />
              <span className="sz-display text-xl leading-tight md:text-[1.4375rem]">
                {i + 1}. {texto}
              </span>
            </li>
          ))}
        </ol>
      </JanelaDoExplorador>

      <JanelaDaCompra c={c} wallet={props.wallet} />

      <JanelaDoExplorador
        aberta={c.versoes !== null}
        onFechar={() => {}}
        semFechar
        titulo="Seu quarto mudou em outro lugar."
        texto="Qual você quer?"
        pose="speaking"
        largura="max-w-[56rem]"
      >
        {c.versoes ? <DuasVersoes versoes={c.versoes} /> : null}
      </JanelaDoExplorador>

      <JanelaDoExplorador
        aberta={naoGuardou}
        onFechar={() => setNaoGuardou(false)}
        titulo="Não guardou agora."
        texto={
          c.recado.startsWith('Uma peça não cabe')
            ? fraseDoQuarto(c.recado)
            : 'Seu quarto continua assim nesta tela. Tente de novo antes de sair.'
        }
        pose="thinking"
        acoes={
          <>
            <BotaoDoExplorador
              cor="azul"
              icone={RefreshCw}
              className="flex-1"
              onClick={() => {
                setNaoGuardou(false)
                props.onSave()
              }}
            >
              Tentar de novo
            </BotaoDoExplorador>
            <BotaoDoExplorador onClick={() => setNaoGuardou(false)}>
              Continuar aqui
            </BotaoDoExplorador>
          </>
        }
      />

      <JanelaDoExplorador
        aberta={guardarTudo}
        onFechar={() => setGuardarTudo(false)}
        titulo="Guardar tudo na caixa?"
        texto="O quarto fica vazio. Suas peças continuam com você."
        pose="thinking"
        acoes={
          <>
            <BotaoDoExplorador
              cor="azul"
              icone={Archive}
              className="flex-1"
              onClick={() => {
                setGuardarTudo(false)
                c.guardarTudo()
              }}
            >
              Guardar tudo
            </BotaoDoExplorador>
            <BotaoDoExplorador onClick={() => setGuardarTudo(false)}>Agora não</BotaoDoExplorador>
          </>
        }
      />

      <JanelaDoExplorador
        aberta={foto !== null}
        onFechar={() => setFoto(null)}
        titulo="A foto do seu quarto!"
        pose="celebrating"
        largura="max-w-[51rem]"
        acoes={
          <>
            <a
              href={foto ?? undefined}
              download="meu-quarto.png"
              className="fx-botao fx-botao--ex flex-1"
              style={pinta('azul')}
            >
              <Download className="size-6 shrink-0" strokeWidth={2.6} aria-hidden />
              Baixar a foto
            </a>
            <BotaoDoExplorador onClick={() => setFoto(null)}>Fechar</BotaoDoExplorador>
          </>
        }
      >
        {foto ? (
          <img
            src={foto}
            alt="O seu quarto"
            className="max-h-[50vh] w-full rounded-3xl bg-[#d9e6fa] object-contain"
          />
        ) : null}
      </JanelaDoExplorador>
    </div>
  )
}

/** As oito categorias, os filtros e as peças. A busca fica no alto da lista: aparece ao rolar para cima. */
function Decorar({
  tab,
  onTab,
  c,
}: {
  tab: RoomBuilderTab
  onTab(tab: RoomBuilderTab): void
  c: MoradaRoomControls
}) {
  const [leva, setLeva] = useState(LEVA)
  const rolagem = useRef<HTMLDivElement>(null)
  const busca = useRef<HTMLInputElement>(null)
  const { loja } = c
  const comPecas = tab !== 'clima' && tab !== 'tema'
  // biome-ignore lint/correctness/useExhaustiveDependencies: a lista recomeça a cada categoria ou filtro.
  useLayoutEffect(() => {
    setLeva(LEVA)
    if (loja.busca || !rolagem.current) return
    rolagem.current.scrollTop = comPecas ? (busca.current?.offsetHeight ?? 0) + 12 : 0
  }, [tab, loja.filtro])
  return (
    <>
      <CategoriasDoPainel
        rotulo="Categorias"
        itens={CATEGORIAS}
        escolhido={tab as (typeof CATEGORIAS)[number]['id']}
        onEscolher={onTab}
        cor="azul"
        colunas={4}
      />
      {loja.temFiltro ? (
        <div role="group" aria-label="Quais peças" className="grid grid-cols-4 gap-1.5 md:gap-2">
          {FILTROS.map(({ id, nome }) => (
            <button
              key={id}
              type="button"
              aria-pressed={loja.filtro === id}
              onClick={() => loja.filtrar(id)}
              className="min-h-12 rounded-[0.875rem] bg-card px-0.5 font-black text-[0.9375rem] leading-tight shadow-[0_0_0_2px_var(--sz-line),0_4px_0_2px_var(--sz-card-step)] aria-pressed:bg-(--sz-ink) aria-pressed:text-white @min-[26rem]/painel:text-base"
            >
              {nome}
            </button>
          ))}
        </div>
      ) : null}
      <div
        ref={rolagem}
        className="scrollbar-subtle relative -mx-1 flex flex-col gap-3 px-1 py-1 @min-[45rem]/quarto:min-h-0 @min-[45rem]/quarto:flex-1 @min-[45rem]/quarto:overflow-y-auto"
      >
        {comPecas ? (
          <>
            <input
              ref={busca}
              type="search"
              aria-label="Procurar uma peça"
              placeholder="Procurar uma peça"
              value={loja.busca}
              onChange={(evento) => {
                loja.buscar(evento.target.value)
                setLeva(LEVA)
              }}
              className="min-h-13 w-full shrink-0 rounded-2xl border-0 bg-(--sz-surface-2) px-4 font-extrabold text-lg shadow-[inset_0_0_0_2px_var(--sz-line)]"
            />
            <Lista>
              {tab === 'bichinho' ? (
                <li>
                  <PecaDoPainel
                    nome="Sem bichinho"
                    marcada={!loja.semBichinho}
                    situacao={loja.semBichinho ? 'Tirar' : 'Agora'}
                    mostrarNome
                    onClick={() => loja.semBichinho?.()}
                  >
                    <X className="size-14 text-(--sz-ink-muted)" strokeWidth={2} aria-hidden />
                  </PecaDoPainel>
                </li>
              ) : null}
              {loja.pecas.slice(0, leva).map((peca) => (
                <li key={peca.id}>
                  <PecaDoPainel
                    nome={peca.nome}
                    mostrarNome
                    marcada={peca.usando}
                    preco={peca.situacao === 'preco' ? peca.preco : null}
                    situacao={
                      peca.situacao === 'outro'
                        ? 'Em outro cômodo'
                        : peca.situacao === 'presa'
                          ? peca.dica
                          : peca.usando
                            ? 'Usando'
                            : 'É seu'
                    }
                    desligada={peca.situacao === 'presa' || peca.situacao === 'outro'}
                    onClick={() => loja.pegar(peca.id)}
                  >
                    <span className="relative block w-full">
                      <Figura src={peca.figura} />
                      {peca.situacao === 'presa' ? (
                        <Lock
                          className="absolute top-0 right-0 size-6 text-(--sz-ink-muted)"
                          strokeWidth={2.6}
                          aria-hidden
                        />
                      ) : null}
                    </span>
                  </PecaDoPainel>
                </li>
              ))}
            </Lista>
            {loja.pecas.length ? null : (
              <p className="m-0 py-4 text-center font-extrabold text-(--sz-ink-muted) text-lg">
                Não achei essa peça. Tente outro nome.
              </p>
            )}
            <VerMais falta={loja.pecas.length - leva} onClick={() => setLeva((n) => n + LEVA)} />
          </>
        ) : tab === 'clima' ? (
          <Lista>
            {Object.entries(LIGHTING_PRESETS).map(([id, preset]) => (
              <li key={id}>
                <PecaDoPainel
                  nome={preset.labelPt}
                  mostrarNome
                  marcada={c.clima === id}
                  situacao={c.clima === id ? 'Agora' : 'É seu'}
                  onClick={() => c.mudarClima(id as NonNullable<MoradaRoom['lighting']>)}
                >
                  <span
                    className="block h-20 w-full rounded-2xl"
                    style={{ background: preset.background }}
                  />
                </PecaDoPainel>
              </li>
            ))}
          </Lista>
        ) : (
          <Lista>
            {Object.entries(ROOM_THEME_INFO).map(([id, tema]) => (
              <li key={id}>
                <PecaDoPainel
                  nome={tema.labelPt}
                  mostrarNome
                  marcada={false}
                  situacao="É seu"
                  onClick={() => c.mudarTema(id)}
                >
                  <Palette
                    className="size-14 text-(--sz-ink-muted)"
                    strokeWidth={1.8}
                    aria-hidden
                  />
                </PecaDoPainel>
              </li>
            ))}
          </Lista>
        )}
      </div>
    </>
  )
}

/** Construir: a tinta e o papel da parede, o chão, as portas e as janelas. */
function Construir({ c }: { c: MoradaRoomControls }) {
  const [parte, setParte] = useState<ParteDaObra>('parede')
  const [leva, setLeva] = useState(LEVA)
  const pecas = useMemo(() => {
    const tipos = TIPOS_DA_OBRA[parte]
    return Object.values(MORADA_CATALOG.pieces)
      .flatMap((peca) => {
        const ordem = tipos.indexOf(moradaBuildType(peca) as MoradaBuildType)
        return ordem < 0 ? [] : [{ peca, ordem }]
      })
      .sort((a, b) => a.ordem - b.ordem)
      .map(({ peca }) => peca)
  }, [parte])
  const onde = parte === 'parede' ? 'parede' : parte === 'chao' ? 'piso' : null
  const texturas = onde
    ? Object.values(MORADA_CATALOG.textures).filter((textura) => textura.kind === onde)
    : []
  const agora = onde ? c.revestido[onde] : null
  const amostra = (
    id: string,
    nome: string,
    marcada: boolean,
    valor: { texture?: string; color?: string },
    figura: ReactNode,
  ) => (
    <li key={id}>
      <PecaDoPainel
        nome={nome}
        marcada={marcada}
        situacao={marcada ? 'Usando' : 'É seu'}
        onClick={() => onde && c.revestir(onde, valor)}
      >
        {figura}
      </PecaDoPainel>
    </li>
  )
  return (
    <>
      <CategoriasDoPainel
        rotulo="Partes do quarto"
        itens={OBRA}
        escolhido={parte}
        onEscolher={(id) => {
          setParte(id)
          setLeva(LEVA)
        }}
        cor="azul"
        colunas={4}
      />
      <div className="scrollbar-subtle relative -mx-1 flex flex-col gap-3.5 px-1 py-1 @min-[45rem]/quarto:min-h-0 @min-[45rem]/quarto:flex-1 @min-[45rem]/quarto:overflow-y-auto">
        <h2 className="sz-display m-0 text-[1.5625rem]">{TITULO_DA_OBRA[parte]}</h2>
        {onde ? (
          <Lista colunas={3}>
            {onde === 'parede'
              ? ROOM_WALL_PALETTE.map((cor) =>
                  amostra(
                    cor.hex,
                    cor.labelPt,
                    agora?.color === cor.hex,
                    { color: cor.hex },
                    <span
                      className="block h-21 w-full rounded-[0.875rem] shadow-[inset_0_0_0_1px_var(--sz-line)]"
                      style={{ background: cor.hex }}
                    />,
                  ),
                )
              : null}
            {texturas.map((textura) =>
              amostra(
                textura.id,
                textura.label,
                agora?.texture === textura.id,
                { texture: textura.id },
                <img
                  src={moradaFileUrl(textura.file)}
                  alt=""
                  loading="lazy"
                  className="h-21 w-full rounded-[0.875rem] object-cover"
                />,
              ),
            )}
          </Lista>
        ) : null}
        {onde ? (
          <h2 className="sz-display m-0 text-[1.5625rem]">
            {parte === 'parede' ? 'Levante mais paredes' : 'Aumente o chão'}
          </h2>
        ) : null}
        <Lista>
          {pecas.slice(0, leva).map((peca) => (
            <li key={peca.id}>
              <PecaDoPainel
                nome={peca.label}
                mostrarNome
                marcada={false}
                situacao="É seu"
                onClick={() => c.pegarConstrucao(peca.id)}
              >
                <Figura src={moradaFileUrl(peca.thumb)} />
              </PecaDoPainel>
            </li>
          ))}
        </Lista>
        <VerMais falta={pecas.length - leva} onClick={() => setLeva((n) => n + LEVA)} />
      </div>
    </>
  )
}

/** O que já está no quarto: achar (acende a peça), mexer e guardar tudo. */
function NoQuarto({
  c,
  acesa,
  onAchar,
  onMexer,
  onGuardarTudo,
}: {
  c: MoradaRoomControls
  acesa: string | null
  onAchar(id: string): void
  onMexer(): void
  onGuardarTudo(): void
}) {
  const total = c.noQuarto.length
  if (!total)
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-6 text-center">
        <ZappyStill expression="speaking" className="size-28" />
        <h2 className="sz-display m-0 text-2xl">Seu quarto está vazio.</h2>
        <p className="m-0 font-extrabold text-lg">Escolha uma peça em Decorar.</p>
      </div>
    )
  return (
    <>
      <h2 className="sz-display m-0 text-[1.5625rem]">
        {total === 1 ? '1 coisa no quarto' : `${total} coisas no quarto`}
      </h2>
      <ul className="scrollbar-subtle relative m-0 -mx-1 flex list-none flex-col gap-2.5 px-1 py-1 @min-[45rem]/quarto:min-h-0 @min-[45rem]/quarto:flex-1 @min-[45rem]/quarto:overflow-y-auto">
        {c.noQuarto.map((peca) => {
          const luz = acesa === peca.id
          return (
            <li
              key={peca.id}
              className={cn(
                'flex min-h-18 items-center gap-3 rounded-[1.25rem] bg-card px-3 py-2',
                luz
                  ? 'bg-[#fffaea] shadow-[0_0_0_4px_var(--sz-yellow)]'
                  : 'shadow-[0_0_0_2px_var(--sz-line)]',
              )}
            >
              <img src={peca.figura} alt="" loading="lazy" className="size-13 object-contain" />
              <span className="line-clamp-2 min-w-0 flex-1 font-black text-lg leading-tight">
                {peca.nome}
              </span>
              <button
                type="button"
                aria-label={luz ? `Mexer: ${peca.nome}` : `Achar: ${peca.nome}`}
                onClick={() => (luz ? onMexer() : onAchar(peca.id))}
                className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-2xl bg-card px-3.5 font-black text-[1.0625rem] shadow-[0_0_0_2px_var(--sz-line),0_4px_0_2px_var(--sz-card-step)]"
              >
                {luz ? (
                  <Move className="size-5" strokeWidth={2.8} aria-hidden />
                ) : (
                  <Eye className="size-5" strokeWidth={2.8} aria-hidden />
                )}
                {luz ? 'Mexer' : 'Achar'}
              </button>
            </li>
          )
        })}
      </ul>
      <BotaoDoExplorador icone={Archive} className="w-full shrink-0" onClick={onGuardarTudo}>
        Guardar tudo na caixa
      </BotaoDoExplorador>
    </>
  )
}

/** A peça escolhida: as setas em cruz, a altura (parede e teto) e as cores. */
function PainelDaPeca({
  peca,
  c,
}: {
  peca: NonNullable<MoradaRoomControls['peca']>
  c: MoradaRoomControls
}) {
  const seta = (
    rotulo: string,
    Icone: typeof ArrowUp,
    direcao: Parameters<MoradaRoomControls['mover']>[0],
    lugar: string,
  ) => (
    <button
      type="button"
      aria-label={rotulo}
      onClick={() => c.mover(direcao)}
      className={cn(
        'grid min-h-17 place-items-center rounded-[1.125rem] bg-card shadow-[0_0_0_2px_var(--sz-line),0_5px_0_2px_var(--sz-card-step)] active:translate-y-0.5',
        lugar,
      )}
    >
      <Icone className="size-8" strokeWidth={3} aria-hidden />
    </button>
  )
  return (
    <div className="scrollbar-subtle relative -mx-1 flex flex-col gap-5 px-1 py-1 @min-[45rem]/quarto:min-h-0 @min-[45rem]/quarto:flex-1 @min-[45rem]/quarto:overflow-y-auto">
      <div className="flex items-center gap-4">
        <span className="grid size-17 shrink-0 place-items-center rounded-[1.125rem] bg-(--sz-surface-2)">
          <img src={peca.figura} alt="" className="size-14 object-contain" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="sz-display m-0 text-2xl leading-tight @min-[26rem]/painel:text-[1.75rem]">
            {peca.nome}
          </h2>
          <p className="m-0 font-extrabold text-(--sz-ink-muted) text-[1.0625rem]">
            Arraste ou use os botões
          </p>
        </div>
        <ZappyOuvirButton
          textos={['Arraste a peça ou use os botões.', 'Quando acabar, toque em Pronto.']}
          rotulo="Ouvir"
          compacto
          className="fx-ouvir shrink-0"
        />
      </div>
      <div
        role="group"
        aria-label="Mudar de lugar"
        className="mx-auto grid grid-cols-[repeat(3,4.75rem)] gap-2.5"
      >
        {seta('Para trás', ArrowUp, 'tras', 'col-start-2')}
        {seta('Para a esquerda', ArrowLeft, 'esquerda', 'col-start-1')}
        <span aria-hidden className="grid place-items-center text-(--sz-ink-muted)">
          <Move className="size-8.5" strokeWidth={2.4} />
        </span>
        {seta('Para a direita', ArrowRight, 'direita', '')}
        {seta('Para a frente', ArrowDown, 'frente', 'col-start-2')}
      </div>
      {peca.altura || peca.emCima ? (
        <div className="flex flex-wrap justify-center gap-3">
          {peca.altura ? (
            <>
              <BotaoDoExplorador icone={ArrowUp} onClick={c.subir}>
                Mais alto
              </BotaoDoExplorador>
              <BotaoDoExplorador icone={ArrowDown} onClick={c.descer}>
                Mais baixo
              </BotaoDoExplorador>
            </>
          ) : null}
          {peca.emCima ? (
            <BotaoDoExplorador icone={ArrowDownToLine} onClick={c.paraOChao}>
              Pôr no chão
            </BotaoDoExplorador>
          ) : null}
        </div>
      ) : null}
      {peca.trocaCor ? (
        <div className="flex flex-col gap-3">
          <h3 className="sz-display m-0 text-[1.375rem]">A cor</h3>
          <div role="group" aria-label="A cor" className="flex flex-wrap gap-3 p-2">
            {CORES_DA_PECA.map(({ hex, nome }) => (
              <button
                key={hex}
                type="button"
                aria-label={nome}
                aria-pressed={peca.cor?.toLowerCase() === hex}
                onClick={() => c.pintar(hex)}
                style={{ background: hex }}
                className="size-14 rounded-[1.125rem] shadow-[0_0_0_2px_var(--sz-line)] aria-pressed:shadow-[0_0_0_4px_#fff,0_0_0_8px_var(--sz-ink)] @min-[26rem]/painel:size-15.5"
              />
            ))}
            <button
              type="button"
              onClick={() => c.pintar(null)}
              className="min-h-14 rounded-[1.125rem] bg-card px-4 font-black text-base shadow-[0_0_0_2px_var(--sz-line)]"
            >
              A de antes
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

/** "Quer esta peça?": o preço, com quanto a criança fica, e o que falta quando não dá. */
function JanelaDaCompra({
  c,
  wallet,
}: {
  c: MoradaRoomControls
  wallet: MoradaRoomViewProps['wallet']
}) {
  const compra = c.compra
  const saldo = wallet?.balance ?? 0
  const semLimite = wallet?.unlimited === true
  const falta = compra && !semLimite ? Math.max(0, compra.preco - saldo) : 0
  return (
    <JanelaDoExplorador
      aberta={compra !== null}
      onFechar={c.desistir}
      titulo={falta ? 'Ainda não dá.' : 'Quer esta peça?'}
      texto={
        compra
          ? falta
            ? `${falta === 1 ? 'Falta 1 moeda' : `Faltam ${falta} moedas`}. Cada aula feita dá 5.`
            : `${compra.nome} custa ${compra.preco} moedas do jogo.`
          : null
      }
      frases={
        falta
          ? ['Ainda não dá.', 'Faltam moedas. Cada aula feita dá cinco.']
          : ['Quer esta peça?', 'Você troca moedas do jogo por ela.']
      }
      figura={
        <span className="grid size-24 shrink-0 place-items-center rounded-3xl bg-(--sz-surface-2) md:size-30">
          {compra ? (
            <img src={compra.figura} alt="" className="size-20 object-contain md:size-26" />
          ) : null}
        </span>
      }
      acoes={
        falta ? (
          <BotaoDoExplorador cor="azul" icone={Check} className="w-full" onClick={c.desistir}>
            Entendi
          </BotaoDoExplorador>
        ) : (
          <>
            <BotaoDoExplorador
              cor="azul"
              icone={compra?.ocupado ? Loader2 : Check}
              className="flex-1"
              disabled={compra?.ocupado}
              onClick={c.comprar}
            >
              Quero!
            </BotaoDoExplorador>
            <BotaoDoExplorador disabled={compra?.ocupado} onClick={c.desistir}>
              Agora não
            </BotaoDoExplorador>
          </>
        )
      }
    >
      {compra && !semLimite ? <ContaDasMoedas saldo={saldo} preco={compra.preco} /> : null}
    </JanelaDoExplorador>
  )
}

function DuasVersoes({ versoes }: { versoes: NonNullable<MoradaRoomControls['versoes']> }) {
  const [daqui, setDaqui] = useState(false)
  const opcao = (minha: boolean, titulo: string, texto: string, figura: ReactNode) => (
    <button
      type="button"
      aria-pressed={daqui === minha}
      onClick={() => setDaqui(minha)}
      className="flex min-w-0 flex-col gap-3 rounded-[1.75rem] bg-card p-3 text-left shadow-[0_0_0_2px_var(--sz-line)] aria-pressed:bg-[#fffaea] aria-pressed:shadow-[0_0_0_5px_var(--sz-yellow)]"
    >
      <span className="pointer-events-none relative block h-36 w-full overflow-hidden rounded-[1.25rem] bg-[#d9e6fa] md:h-45">
        {figura}
      </span>
      <span className="sz-display text-xl md:text-2xl">{titulo}</span>
      <span className="font-extrabold text-(--sz-ink-muted)">{texto}</span>
    </button>
  )
  return (
    <>
      <div role="group" aria-label="Os dois quartos" className="grid grid-cols-2 gap-3 md:gap-5">
        {opcao(false, 'O mais novo', 'Mudou no outro lugar', versoes.nova)}
        {opcao(true, 'O que está aqui', 'Fica como você deixou', versoes.daqui)}
      </div>
      <BotaoDoExplorador
        cor="azul"
        icone={Check}
        className="w-full"
        onClick={() => versoes.escolher(daqui)}
      >
        Ficar com este
      </BotaoDoExplorador>
    </>
  )
}
