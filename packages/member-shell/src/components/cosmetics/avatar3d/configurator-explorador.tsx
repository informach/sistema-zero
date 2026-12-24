'use client'

import type { MoldeDoVestuario } from '@sistemazero/arquipelago-contracts'
import { type AvatarFilter, avatarFileUrl } from '@sistemazero/core/avatar'
import {
  Ban,
  Camera,
  Check,
  Coins,
  Crown,
  Eye,
  Footprints,
  Hand,
  Loader2,
  type LucideIcon,
  PersonStanding,
  RefreshCw,
  Shield,
  Shirt,
  Smile,
  Sparkles,
  Undo2,
  User,
  Zap,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  AVATAR_FILTERS,
  type AvatarShopItem,
  avatarPoses,
  isAvatarItemWorn,
} from '../../../lib/avatar-pack'
import type { AvatarReturnPath } from '../../../lib/avatar-return'
import { cn } from '../../../lib/cn'
import {
  FUNDOS_DA_FOTO,
  GRUPOS_DO_PERSONAGEM,
  type GrupoDoPersonagem,
  grupoDaParte,
  PARTES_DO_PERSONAGEM,
} from '../../../lib/personagem-explorador'
import { EsperaDaFaixa } from '../../estados/estados-da-faixa'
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
  SeloDoGuardado,
  TopoDoPalco,
} from '../explorador/pecas'
import type { AvatarMessages } from '../skin'
import { AvatarScene } from './avatar-scene'
import type { PhotoFraming } from './photo-framing'
import { SeasonalAvatarChoices } from './seasonal-choices'
import { type AvatarEditor, useAvatarEditor } from './use-avatar-editor'

const ICONE_DO_GRUPO: Record<GrupoDoPersonagem, LucideIcon> = {
  rosto: Smile,
  cabelo: User,
  roupa: Shirt,
  sapato: Footprints,
  enfeite: Crown,
}
const GRUPOS = GRUPOS_DO_PERSONAGEM.map((g) => ({
  id: g.id,
  nome: g.nome,
  icone: ICONE_DO_GRUPO[g.id],
}))
/** As poses que o esqueleto tem de verdade, com a figura de cada uma. */
const ICONE_DA_POSE: Record<string, LucideIcon> = {
  parado_relaxado: PersonStanding,
  parado_olhando: Eye,
  soco: Hand,
  chute: Zap,
  defender_com_as_maos: Shield,
}

const RECADOS: AvatarMessages = {
  notEnoughCoins: 'Ainda faltam moedas para esta peça.',
  buyRefused: 'Não deu agora. Suas moedas continuam com você.',
  bought: 'Agora é seu!',
  buyFailed: 'Não deu agora. Suas moedas continuam com você.',
  photoNotUpdated: 'A foto não saiu. Tente de novo.',
  photoTaken: 'Ficou ótima! A foto já mudou.',
  savedAndLeaving: 'Guardado.',
  saved: 'Guardado.',
  saveFailed: 'Não guardou agora. Tente de novo.',
  exitUnsaved: 'Não guardou agora. Tente de novo.',
}

/**
 * O "Meu personagem" do Explorador (7–8 anos, proposta de 24/12/2026): o personagem 3D à esquerda e
 * o painel de peças grandes à direita. A lógica é a do `use-avatar-editor` (as regras do pack, a
 * prévia, o salvar sozinho e a foto); só o desenho e as janelas são da faixa. A compra sempre passa
 * pela pergunta: tocar de novo na peça experimentada não gasta moeda.
 */
export function AvatarConfiguratorExplorador({
  returnTo,
  onReturn,
  festa,
  rostos,
}: {
  returnTo: AvatarReturnPath
  onReturn?: (saved: boolean) => void
  festa?: MoldeDoVestuario['festa']
  rostos?: { menina: string; menino: string }
}) {
  const editor = useAvatarEditor({ messages: RECADOS })
  const { state, mode, status, pending } = editor
  const [fundo, setFundo] = useState<string>(FUNDOS_DA_FOTO[0].hex)
  const [comprar, setComprar] = useState(false)
  const [naoGuardou, setNaoGuardou] = useState(false)
  const [quaisPecas, setQuaisPecas] = useState(false)
  const [saindo, setSaindo] = useState(false)
  const naFoto = mode === 'photo'
  const experimentando = status === 'preview'

  // A gravação falhou: a janela abre uma vez por falha (o selo a reabre).
  const antes = useRef(status)
  useEffect(() => {
    if (status === 'error' && antes.current !== 'error') setNaoGuardou(true)
    if (status === 'saved') setNaoGuardou(false)
    if (status !== 'saving' && status !== 'waiting') antes.current = status
  }, [status])
  useEffect(() => {
    if (!pending) setComprar(false)
  }, [pending])

  const ir = (gravou: boolean) => {
    if (onReturn) onReturn(gravou)
    // Navegação dura: a foto nova aparece no menu, que mora no layout e não é relido na navegação
    // do app.
    else window.location.assign(returnTo)
  }
  const sair = async () => {
    if (editor.busy || editor.photoBusy || saindo) return
    setSaindo(true)
    const fim = await editor.finishBeforeExit()
    if (fim.ok) return ir(fim.saved)
    setSaindo(false)
    setNaoGuardou(true)
  }
  const voltar = () => {
    if (naFoto) editor.setMode('customize')
    else void sair()
  }
  const rotuloDaVolta = naFoto
    ? 'Voltar para as roupas'
    : onReturn
      ? 'Voltar ao jogo'
      : returnTo === '/'
        ? 'Voltar para o Início'
        : 'Voltar para Meu espaço'
  const tela =
    'fixed inset-0 z-50 flex flex-col bg-card text-(--sz-ink) md:static md:z-auto md:h-full md:min-h-0 md:flex-1'
  const teclas = (evento: React.KeyboardEvent) => {
    if (evento.key !== 'Escape' || !onReturn || evento.defaultPrevented) return
    evento.preventDefault()
    void sair()
  }

  if (editor.loadState === 'error')
    return (
      <div className={tela} onKeyDown={teclas}>
        <div className="relative grid flex-1 place-items-center p-6">
          <TopoDoPalco
            titulo="Meu personagem"
            voltar={rotuloDaVolta}
            onVoltar={() => ir(false)}
            frases={['Meu personagem']}
          />
          <div className="flex flex-col items-center gap-4 text-center">
            <ZappyStill expression="thinking" className="size-32" />
            <p className="sz-display m-0 text-3xl">Seu personagem não abriu.</p>
            <BotaoDoExplorador cor="laranja" icone={RefreshCw} onClick={editor.retry}>
              Tentar de novo
            </BotaoDoExplorador>
          </div>
        </div>
      </div>
    )
  if (!state)
    return (
      <div className={cn(tela, 'items-center justify-center')} onKeyDown={teclas}>
        <EsperaDaFaixa ferramenta="personagem" />
      </div>
    )

  return (
    <div className={tela} onKeyDown={teclas} data-personagem="explorador">
      <div className="@container/personagem flex min-h-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1 flex-col @min-[45rem]/personagem:grid @min-[45rem]/personagem:grid-cols-[minmax(0,1fr)_23rem] @min-[68rem]/personagem:grid-cols-[minmax(0,1fr)_38.75rem]">
          <div
            className="relative h-[42dvh] min-h-64 shrink-0 overflow-hidden @min-[45rem]/personagem:h-auto @min-[45rem]/personagem:min-h-0"
            style={{ background: fundo }}
          >
            <div className="absolute inset-0" role="img" aria-label="O seu personagem">
              <AvatarScene
                slots={editor.slots}
                onReady={editor.onReady}
                dark={false}
                mode={mode}
                pose={naFoto ? editor.pose : undefined}
                framing={naFoto ? editor.photoFraming : undefined}
                poseTake={editor.poseTake}
                background={fundo}
              />
            </div>
            {naFoto ? <MolduraDaFoto /> : null}
            <TopoDoPalco
              titulo="Meu personagem"
              voltar={rotuloDaVolta}
              onVoltar={voltar}
              fundo={naFoto}
              frases={
                naFoto
                  ? ['Faça uma pose!', 'Depois, toque em Tirar a foto.']
                  : ['Meu personagem', 'Escolha o rosto, o cabelo e a roupa.']
              }
            />
            {naFoto ? null : experimentando ? (
              <div
                role="status"
                className="absolute inset-x-3 bottom-3 z-10 flex items-center gap-3 rounded-3xl bg-card px-4 py-3 md:inset-x-7 md:bottom-7"
              >
                <LadrilhoDaCor icone={Eye} cor="laranja" className="size-11 md:size-12.5" />
                <p className="sz-display m-0 min-w-0 flex-1 text-lg leading-tight md:text-2xl">
                  {pending?.tier === 'festa'
                    ? 'Esta peça vem na festa do Arquipélago'
                    : 'Você está experimentando'}
                </p>
                <ZappyOuvirButton
                  textos={['Você está experimentando. Toque em Quero ou em Tirar.']}
                  rotulo="Ouvir"
                  compacto
                  className="fx-ouvir shrink-0"
                />
              </div>
            ) : (
              <div className="absolute inset-x-3 bottom-3 z-10 flex flex-wrap gap-2.5 md:inset-x-7 md:bottom-7 max-md:[&_.fx-botao]:min-h-12 max-md:[&_.fx-botao]:px-4 max-md:[&_.fx-botao]:text-base">
                <BotaoDoExplorador
                  cor="roxo"
                  icone={Sparkles}
                  disabled={Boolean(editor.busy)}
                  onClick={editor.randomize}
                >
                  Surpresa!
                </BotaoDoExplorador>
                <BotaoDoExplorador icone={Camera} onClick={() => editor.setMode('photo')}>
                  Tirar foto
                </BotaoDoExplorador>
              </div>
            )}
          </div>
          <section
            aria-label="Escolhas do personagem"
            className="scrollbar-subtle flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-y-auto bg-card p-4 @min-[45rem]/personagem:overflow-visible @min-[68rem]/personagem:px-6.5 @min-[68rem]/personagem:py-6"
          >
            <div className="flex shrink-0 items-center gap-3">
              <MoedasDoPainel saldo={editor.balance} semLimite={editor.coinsUnlimited} />
              {experimentando ? (
                <span className="ml-auto inline-flex min-h-12 items-center gap-2 font-black text-[#5b3a00] text-lg">
                  <Eye className="size-6" strokeWidth={2.6} aria-hidden /> Experimentando
                </span>
              ) : (
                <SeloDoGuardado
                  estado={status === 'waiting' ? 'saving' : status === 'preview' ? 'idle' : status}
                  onTentar={() => setNaoGuardou(true)}
                />
              )}
            </div>
            {festa && !naFoto ? (
              <SeasonalAvatarChoices
                festa={festa}
                owned={editor.owned}
                disabled={Boolean(editor.busy)}
                onSelect={editor.chooseById}
              />
            ) : null}
            {naFoto ? (
              <Foto editor={editor} fundo={fundo} onFundo={setFundo} />
            ) : (
              <Pecas
                editor={editor}
                onQuais={() => setQuaisPecas(true)}
                onComprar={() => setComprar(true)}
                saindo={saindo}
                onPronto={() => void sair()}
              />
            )}
          </section>
        </div>
      </div>

      <QuaisPecas
        aberta={editor.filter === null || quaisPecas}
        agora={editor.filter ?? 'all'}
        rostos={rostos}
        onEscolher={(filtro) => {
          editor.chooseFilter(filtro)
          setQuaisPecas(false)
        }}
      />
      <Compra editor={editor} aberta={comprar} onFechar={() => setComprar(false)} />
      <JanelaDoExplorador
        aberta={naoGuardou}
        onFechar={() => setNaoGuardou(false)}
        titulo="Não guardou agora."
        texto="Seu personagem continua assim nesta tela. Tente de novo antes de sair."
        pose="thinking"
        acoes={
          <>
            <BotaoDoExplorador
              cor="laranja"
              icone={RefreshCw}
              className="flex-1"
              onClick={() => {
                setNaoGuardou(false)
                antes.current = 'saved'
                editor.retrySave()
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
    </div>
  )
}

/** O círculo do que sai na foto redonda: o quadrado do meio do palco, como a foto é recortada. */
function MolduraDaFoto() {
  return (
    <div
      aria-hidden
      className="@container-size pointer-events-none absolute inset-0 grid place-items-center overflow-hidden"
    >
      <div className="size-[calc(100cqmin-1.25rem)] rounded-full shadow-[0_0_0_8px_var(--sz-yellow),0_0_0_100vmax_rgb(15_26_51/0.42)]" />
    </div>
  )
}

function Pecas({
  editor,
  onQuais,
  onComprar,
  onPronto,
  saindo,
}: {
  editor: AvatarEditor
  onQuais: () => void
  onComprar: () => void
  onPronto: () => void
  saindo: boolean
}) {
  const { tab, kinds, kind, items, pending, notice, catalog } = editor
  const grupo = grupoDaParte(tab.id)
  const partes = GRUPOS_DO_PERSONAGEM.find((g) => g.id === grupo)?.partes ?? []
  const escolher = (item: AvatarShopItem) => {
    // Tocar de novo na peça experimentada pergunta antes (no editor, o segundo toque compra).
    if (!item.owned && pending?.id === item.id) {
      if (item.tier !== 'festa') onComprar()
      return
    }
    editor.choose(item)
  }
  const chip =
    'min-h-12 shrink-0 rounded-[0.875rem] bg-card px-3.5 font-black text-base shadow-[0_0_0_2px_var(--sz-line)] aria-pressed:bg-(--sz-ink) aria-pressed:text-white'
  return (
    <>
      <div className="shrink-0">
        <CategoriasDoPainel
          rotulo="Partes do personagem"
          itens={GRUPOS}
          escolhido={grupo}
          onEscolher={(id) => {
            const primeira = GRUPOS_DO_PERSONAGEM.find((g) => g.id === id)?.partes[0]
            if (primeira && id !== grupo) editor.chooseTab(primeira)
          }}
          cor="laranja"
          colunas={5}
        />
      </div>
      {partes.length > 1 ? (
        <div role="group" aria-label="Qual parte" className="flex shrink-0 flex-wrap gap-2.5 p-0.5">
          {partes.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === tab.id}
              onClick={() => editor.chooseTab(id)}
              className={chip}
            >
              {PARTES_DO_PERSONAGEM[id].nome}
            </button>
          ))}
        </div>
      ) : null}
      <div className="flex shrink-0 items-center gap-3">
        <h2 className="sz-display m-0 min-w-0 flex-1 text-[1.375rem] leading-tight @min-[68rem]/personagem:text-[1.5625rem]">
          {PARTES_DO_PERSONAGEM[tab.id].convite}
        </h2>
        <button
          type="button"
          onClick={onQuais}
          className={cn(chip, 'inline-flex items-center gap-2')}
        >
          <Shirt className="size-5" strokeWidth={2.6} aria-hidden />
          <span className="sr-only">Quais roupas aparecem: </span>
          {AVATAR_FILTERS.find((f) => f.id === (editor.filter ?? 'all'))?.label}
        </button>
      </div>
      {kinds.length > 1 ? (
        <div
          role="group"
          aria-label="Tipos"
          className="scrollbar-subtle -mx-1 flex shrink-0 gap-2.5 overflow-x-auto px-1 py-1"
        >
          {kinds.map((k) => (
            <button
              key={k.id}
              type="button"
              aria-pressed={k.id === kind?.id}
              onClick={() => editor.chooseKind(k.id)}
              className={cn(chip, 'aria-pressed:bg-[#fff3c4] aria-pressed:text-[#5b3a00]')}
            >
              {k.label}
            </button>
          ))}
        </div>
      ) : null}
      {notice ? (
        <div
          role="status"
          className="flex shrink-0 items-center gap-3 rounded-2xl bg-(--sz-surface-2) px-4 py-2.5"
        >
          <p className="m-0 min-w-0 flex-1 font-extrabold text-base">
            {notice.removed.length > 2
              ? `Saíram ${notice.removed.length} peças que não combinam.`
              : `Saiu: ${notice.removed.join(' e ')}.`}
          </p>
          <button
            type="button"
            onClick={editor.undoNotice}
            className={cn(chip, 'inline-flex items-center gap-2')}
          >
            <Undo2 className="size-5" strokeWidth={2.8} aria-hidden /> Desfazer
          </button>
        </div>
      ) : null}
      <ul className="scrollbar-subtle relative m-0 -mx-1 grid list-none auto-rows-max grid-cols-3 content-start gap-3 px-1 py-1 @min-[45rem]/personagem:min-h-0 @min-[45rem]/personagem:flex-1 @min-[45rem]/personagem:overflow-y-auto @min-[68rem]/personagem:gap-3.5">
        {items.map((item) => {
          const usando = isAvatarItemWorn(catalog, item, tab, editor.slots)
          const daFesta = !item.owned && item.tier === 'festa'
          return (
            <li key={item.id}>
              <PecaDoPainel
                nome={item.label.replace(/^Corpo /, 'Cor ')}
                marcada={usando}
                preco={item.owned || daFesta ? null : item.price}
                situacao={daFesta ? 'Na festa' : usando ? 'Usando' : 'É seu'}
                desligada={Boolean(editor.busy)}
                onClick={() => escolher(item)}
              >
                {item.swatch ? (
                  <span
                    className="block size-18 rounded-full shadow-[inset_0_0_0_3px_rgb(15_26_51/0.14)]"
                    style={{ background: item.swatch }}
                  />
                ) : item.thumb ? (
                  <img
                    src={avatarFileUrl(item.thumb)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="h-24 w-full object-contain"
                  />
                ) : item.kind === 'none' ? (
                  <span className="flex flex-col items-center gap-1 font-black text-(--sz-ink-muted)">
                    <Ban className="size-12" strokeWidth={2} aria-hidden /> Nenhum
                  </span>
                ) : (
                  <span className="line-clamp-3 font-black">{item.label}</span>
                )}
              </PecaDoPainel>
            </li>
          )
        })}
      </ul>
      <div className="sticky bottom-0 mt-auto flex shrink-0 flex-wrap gap-3 bg-card pt-1 pb-1.5">
        {pending ? (
          <>
            {pending.tier === 'festa' ? null : (
              <BotaoDoExplorador
                cor="verde"
                icone={Coins}
                className="fx-botao--g flex-1"
                disabled={Boolean(editor.busy)}
                onClick={onComprar}
              >
                Quero por {pending.price}
              </BotaoDoExplorador>
            )}
            <BotaoDoExplorador
              icone={Undo2}
              className={cn('fx-botao--g', pending.tier === 'festa' && 'flex-1')}
              disabled={Boolean(editor.busy)}
              onClick={editor.cancelBuy}
            >
              Tirar
            </BotaoDoExplorador>
          </>
        ) : (
          <BotaoDoExplorador
            cor="verde"
            icone={saindo ? Loader2 : Check}
            className="fx-botao--g w-full"
            disabled={saindo || Boolean(editor.busy)}
            onClick={onPronto}
          >
            {saindo ? 'Guardando' : 'Pronto'}
          </BotaoDoExplorador>
        )}
      </div>
    </>
  )
}

/** A cabine: a pose, o que aparece, o fundo e a foto (do personagem, nunca da criança). */
function Foto({
  editor,
  fundo,
  onFundo,
}: {
  editor: AvatarEditor
  fundo: string
  onFundo: (hex: string) => void
}) {
  const enquadres: readonly { id: PhotoFraming; nome: string }[] = [
    { id: 'face', nome: 'O rosto' },
    { id: 'body', nome: 'O corpo todo' },
  ]
  return (
    <>
      <div className="shrink-0">
        <h2 className="sz-display m-0 text-3xl @min-[68rem]/personagem:text-[2.125rem]">
          Faça uma pose!
        </h2>
        <p className="m-0 mt-1.5 font-extrabold text-lg @min-[68rem]/personagem:text-xl">
          A foto aparece no menu, no Mural e na liga.
        </p>
      </div>
      <div className="scrollbar-subtle relative -mx-1 flex flex-col gap-4 px-1 py-1 @min-[45rem]/personagem:min-h-0 @min-[45rem]/personagem:flex-1 @min-[45rem]/personagem:overflow-y-auto">
        <ul className="m-0 grid list-none grid-cols-2 gap-3.5 p-0.5 @min-[68rem]/personagem:grid-cols-3">
          {avatarPoses(editor.catalog).map((pose) => {
            const Icone = ICONE_DA_POSE[pose.id] ?? PersonStanding
            const esta = editor.pose === pose.id
            return (
              <li key={pose.id}>
                <PecaDoPainel
                  nome={pose.label}
                  mostrarNome
                  marcada={esta}
                  situacao={esta ? 'Esta' : 'Ver'}
                  onClick={() => editor.setPose(pose.id)}
                >
                  <Icone className="size-14" strokeWidth={2} aria-hidden />
                </PecaDoPainel>
              </li>
            )
          })}
        </ul>
        <h3 className="sz-display m-0 text-[1.4375rem]">O que aparece</h3>
        <div role="group" aria-label="O que aparece" className="grid grid-cols-2 gap-3.5 p-0.5">
          {enquadres.map(({ id, nome }) => (
            <button
              key={id}
              type="button"
              aria-pressed={editor.photoFraming === id}
              onClick={() => editor.choosePhotoFraming(id)}
              className="min-h-14 rounded-[1.125rem] bg-card px-3 font-black text-lg shadow-[0_0_0_2px_var(--sz-line)] aria-pressed:bg-[#fffaea] aria-pressed:shadow-[0_0_0_4px_var(--sz-yellow)]"
            >
              {nome}
            </button>
          ))}
        </div>
        <h3 className="sz-display m-0 text-[1.4375rem]">O fundo</h3>
        <div role="group" aria-label="O fundo" className="flex flex-wrap gap-3 p-1">
          {FUNDOS_DA_FOTO.map(({ hex, nome }) => (
            <button
              key={hex}
              type="button"
              aria-label={nome}
              aria-pressed={fundo === hex}
              onClick={() => onFundo(hex)}
              style={{ background: hex }}
              className="size-15 rounded-[1.125rem] shadow-[0_0_0_2px_var(--sz-line)] aria-pressed:shadow-[0_0_0_4px_var(--sz-yellow)]"
            />
          ))}
        </div>
      </div>
      <div className="sticky bottom-0 mt-auto shrink-0 bg-card pt-1 pb-1.5">
        <BotaoDoExplorador
          cor="laranja"
          icone={editor.photoBusy ? Loader2 : Camera}
          className="fx-botao--g w-full"
          disabled={editor.photoBusy || editor.status === 'preview'}
          onClick={() => void editor.takePhoto({ framing: editor.photoFraming })}
        >
          {editor.photoBusy ? 'Tirando a foto' : 'Tirar a foto'}
        </BotaoDoExplorador>
      </div>
    </>
  )
}

/** "Quais roupas você quer ver?": "Todas" já vem marcada na primeira vez. */
function QuaisPecas({
  aberta,
  agora,
  rostos,
  onEscolher,
}: {
  aberta: boolean
  agora: AvatarFilter
  rostos: { menina: string; menino: string } | undefined
  onEscolher: (filtro: AvatarFilter) => void
}) {
  const [escolha, setEscolha] = useState(agora)
  // biome-ignore lint/correctness/useExhaustiveDependencies: reabrir recomeça da escolha guardada.
  useEffect(() => setEscolha(agora), [aberta, agora])
  const rosto = (src: string, className: string) => (
    <img src={src} alt="" className={cn('rounded-full bg-[#bfe0ff] object-cover', className)} />
  )
  const figura: Record<AvatarFilter, React.ReactNode> = {
    girl: rostos ? rosto(rostos.menina, 'size-16 sm:size-30') : null,
    boy: rostos ? rosto(rostos.menino, 'size-16 sm:size-30') : null,
    all: rostos ? (
      <span className="flex items-center sm:h-30">
        {rosto(rostos.menina, 'size-13 sm:-mr-7 sm:size-23 -mr-5 ring-4 ring-white')}
        {rosto(rostos.menino, 'size-13 sm:size-23 ring-4 ring-white')}
      </span>
    ) : null,
  }
  return (
    <JanelaDoExplorador
      aberta={aberta}
      onFechar={() => onEscolher(agora)}
      titulo="Quais roupas você quer ver?"
      texto="Dá para trocar quando quiser."
      largura="max-w-[51rem]"
      figura={<LadrilhoDaCor icone={Shirt} cor="laranja" className="size-20 md:size-24" />}
      acoes={
        <BotaoDoExplorador
          cor="laranja"
          icone={Check}
          className="w-full"
          onClick={() => onEscolher(escolha)}
        >
          Pronto
        </BotaoDoExplorador>
      }
    >
      <div role="group" aria-label="Quais roupas" className="grid gap-3 sm:grid-cols-3 md:gap-5">
        {AVATAR_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={escolha === f.id}
            onClick={() => setEscolha(f.id)}
            className="flex min-h-18 items-center gap-4 rounded-[1.75rem] bg-card px-4 py-2 shadow-[0_0_0_2px_var(--sz-line),0_6px_0_2px_var(--sz-card-step)] aria-pressed:shadow-[0_0_0_5px_var(--sz-yellow),0_8px_0_5px_#b98100] sm:flex-col sm:px-3 sm:py-5"
          >
            {figura[f.id]}
            <span className="sz-display text-2xl md:text-[1.6875rem]">{f.label}</span>
          </button>
        ))}
      </div>
    </JanelaDoExplorador>
  )
}

function Compra({
  editor,
  aberta,
  onFechar,
}: {
  editor: AvatarEditor
  aberta: boolean
  onFechar: () => void
}) {
  const peca = editor.pending
  const falta = peca && !editor.coinsUnlimited ? Math.max(0, peca.price - editor.balance) : 0
  const ocupado = Boolean(editor.busy)
  return (
    <JanelaDoExplorador
      aberta={aberta && peca !== null}
      onFechar={onFechar}
      titulo={falta ? 'Ainda não dá.' : 'Quer esta peça?'}
      texto={
        peca
          ? falta
            ? `${falta === 1 ? 'Falta 1 moeda' : `Faltam ${falta} moedas`}. Cada aula feita dá 5.`
            : `Ela custa ${peca.price} moedas do jogo.`
          : null
      }
      frases={
        falta
          ? ['Ainda não dá.', 'Faltam moedas. Cada aula feita dá cinco.']
          : ['Quer esta peça?', 'Você troca moedas do jogo por ela.']
      }
      figura={
        peca?.thumb ? (
          <span className="grid size-24 shrink-0 place-items-center rounded-3xl bg-(--sz-surface-2) md:size-30">
            <img
              src={avatarFileUrl(peca.thumb)}
              alt=""
              className="size-20 object-contain md:size-26"
            />
          </span>
        ) : (
          <LadrilhoDaCor icone={Shirt} cor="verde" className="size-24 md:size-30" />
        )
      }
      acoes={
        falta ? (
          <BotaoDoExplorador cor="verde" icone={Check} className="w-full" onClick={onFechar}>
            Entendi
          </BotaoDoExplorador>
        ) : (
          <>
            <BotaoDoExplorador
              cor="verde"
              icone={ocupado ? Loader2 : Check}
              className="flex-1"
              disabled={ocupado}
              onClick={() => peca && editor.choose(peca)}
            >
              Quero!
            </BotaoDoExplorador>
            <BotaoDoExplorador disabled={ocupado} onClick={onFechar}>
              Agora não
            </BotaoDoExplorador>
          </>
        )
      }
    >
      {peca && !editor.coinsUnlimited ? (
        <ContaDasMoedas saldo={editor.balance} preco={peca.price} />
      ) : null}
    </JanelaDoExplorador>
  )
}
