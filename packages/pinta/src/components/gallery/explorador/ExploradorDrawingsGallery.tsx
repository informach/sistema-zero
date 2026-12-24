/**
 * "Meus desenhos" do Explorador (7 e 8 anos, proposta de 24/12/2026): a galeria comum das quatro
 * ferramentas com os começos do Pinta. A criança escolhe o QUE quer desenhar, depois COMO, e só o
 * que precisa do tamanho. O nome é livre ("Gato herói"); o do arquivo sai dele sozinho.
 *
 * A leitura, a nuvem e as marcas dos tirados ficam na `GalleryScreen`, que carrega este pedaço sob
 * demanda.
 */
import type { MarcaTirada } from '@sistemazero/ui/creator-gallery-band-caixa'
import {
  Aviso,
  Botao,
  CartaoQueLeva,
  corDoExplorador,
  type EscolhaComFigura,
  Escolhas,
  Janela,
  Ladrilho,
  Ouvir,
  ProntoParaMudar,
  Secao,
  TelaCheia,
  Topo,
} from '@sistemazero/ui/creator-gallery-band-explorador'
import {
  ExploradorGaleria,
  type ItemDaGaleria,
} from '@sistemazero/ui/creator-gallery-band-explorador-galeria'
import { JanelaDoNome } from '@sistemazero/ui/creator-gallery-band-explorador-nome'
import {
  JanelaDaMedida,
  PeDoPasso,
  Tamanhos,
  VersaoNova,
} from '@sistemazero/ui/creator-gallery-band-explorador-passos'
import { nomeDaCopia } from '@sistemazero/ui/creator-gallery-band-nomes'
import {
  Archive,
  ArrowRight,
  Blocks,
  Check,
  Copy,
  Grid3x3,
  Image as ImageIcon,
  Pencil,
  RefreshCw,
  Settings2,
  Undo2,
  User,
} from 'lucide-react'
import { type JSX, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import type { PintaWorkshopAsset } from '../../../core/assetMemory'
import { COPY } from '../../../core/copy'
import { DRAWING_TITLE_MAX, drawingTitle, fileNameOfTitle } from '../../../core/freeName'
import type { PintaAsset, PintaAssetKind, PintaAssetStyle } from '../../../core/project'
import type { PintaInitialIntent } from '../../../core/types'
import { isRegionalGalleryCard, type PintaGalleryEntry } from '../../../state/regionGalleryIndex'
import { usePintaApp } from '../../appContext'
import { FaiscaApoios } from '../../editor/faisca/FaiscaZappy'
import { usePintaHostChrome } from '../../hostChrome'
import { GalleryEntryThumb } from '../AssetCard'
import { customSizeSpecFor } from '../customSize'
import { buildInput } from '../NewAssetDialog'
import { TemplateThumb } from '../TemplatePicker'
import {
  type Papel,
  PRONTOS_DO_PINTA,
  type ProntoDoPinta,
  papelDoDesenho,
  TEMA_DO_PAPEL,
  tamanhoDasFormas,
  tamanhoInicial,
  tamanhosDe,
  tipoDoDesenho,
} from './comecos'
import { MudancaGuardada } from './MudancaGuardada'

const Figura = ({ nome, inteira }: { nome: string; inteira?: boolean }): JSX.Element => (
  <img
    src={`/ilustra/explorador/${nome}.svg`}
    alt=""
    className={inteira ? 'xg-inteira' : undefined}
  />
)

/** Um desenho novo: em branco ou a partir de um pronto. */
type DesenhoNovo =
  | { tipo: 'branco'; papel: Papel; kind: PintaAssetKind; tamanho: string; pecas: string }
  | { tipo: 'pronto'; pronto: ProntoDoPinta }

type Pagina =
  | { tela: 'oque' }
  | { tela: 'jeito'; papel: Papel }
  | { tela: 'tamanho'; papel: Papel; kind: PintaAssetKind; pecas: string }
  | { tela: 'pecas' }
  | { tela: 'prontos'; papel: Papel | null }
  | { tela: 'missao' }
  | { tela: 'meus'; papel: Papel }

export interface ExploradorDrawingsGalleryProps {
  /** Os desenhos à vista, do mais novo ao mais antigo. */
  assets: readonly PintaGalleryEntry[]
  /** Todos os deste aparelho, com os tirados: o nome deles segue em uso. */
  allAssets: readonly PintaGalleryEntry[]
  findAsset: (id: string) => PintaWorkshopAsset | null
  ready: boolean
  failed: boolean
  onRetry: () => void
  onOpen: (id: string) => void
  tilesets: readonly PintaAsset[]
  /** O pedido do jogo ("Desenho para o jogo"), consumido uma vez. */
  intent: PintaInitialIntent | null
  onIntentDone: () => void
  removed: readonly MarcaTirada[]
  onRestore: ((id: string) => Promise<void>) | null
  /** `false` = não deu (o desenho volta). */
  onRemove: (id: string, name: string) => Promise<boolean>
  /** A fase (ou o conjunto) que usa este desenho. */
  usedBy: (id: string) => PintaGalleryEntry | null
  /** Um desenho da conta foi feito num Pinta mais novo que este. */
  newerFormat: boolean
  /** Há mudanças guardadas que não entraram na conta. */
  recovery: boolean
}

const O_QUE = 'O que você quer desenhar?'
const COMO = 'Como você quer desenhar?'
const MISSAO: Readonly<Record<Papel, string>> = {
  personagem: 'Quem vai entrar no jogo?',
  lugar: 'Que lugar vai entrar no jogo?',
  pecas: 'Que peças vão entrar no jogo?',
  fase: 'Que fase vai entrar no jogo?',
}
const TAMANHO: Readonly<Record<Papel, string>> = {
  personagem: 'Que tamanho ele vai ter?',
  lugar: 'Que tamanho ele vai ter?',
  pecas: 'Que tamanho cada peça vai ter?',
  fase: 'Que tamanho a fase vai ter?',
}
const PAPEL_DO_PEDIDO: Readonly<Record<string, Papel>> = {
  sprite: 'personagem',
  background: 'lugar',
  tileset: 'pecas',
  tilemap: 'fase',
}

export function ExploradorDrawingsGallery({
  assets,
  allAssets,
  findAsset,
  ready,
  failed,
  onRetry,
  onOpen,
  tilesets,
  intent,
  onIntentDone,
  removed,
  onRestore,
  onRemove,
  usedBy,
  newerFormat,
  recovery,
}: ExploradorDrawingsGalleryProps): JSX.Element {
  const { adapter, gallery, missingDrawing, forgetMissingDrawing } = usePintaApp()
  const chrome = usePintaHostChrome()
  const [pagina, setPagina] = useState<Pagina | null>(null)
  const [tamanho, setTamanho] = useState('')
  const [pecas, setPecas] = useState('')
  const [medindo, setMedindo] = useState(false)
  const [nomeando, setNomeando] = useState<DesenhoNovo | null>(null)
  const [criando, setCriando] = useState<DesenhoNovo | null>(null)
  const [falha, setFalha] = useState<{ novo: DesenhoNovo; nome: string } | null>(null)
  const [cheio, setCheio] = useState(false)
  const [levando, setLevando] = useState<{
    id: string
    estado: 'indo' | 'foi' | 'nao'
    erro?: string
  } | null>(null)
  const [recado, setRecado] = useState<string | null>(null)
  const montada = useRef(true)
  useEffect(() => {
    montada.current = true
    return () => {
      montada.current = false
    }
  }, [])
  useEffect(() => {
    if (!recado) return
    const relogio = setTimeout(() => setRecado(null), 5000)
    return () => clearTimeout(relogio)
  }, [recado])

  // O pedido do jogo abre a tela dele por cima da galeria.
  const papelDoPedido = intent
    ? (PAPEL_DO_PEDIDO[intent.artKind ?? 'sprite'] ?? 'personagem')
    : null
  useEffect(() => {
    if (intent) setPagina({ tela: 'missao' })
  }, [intent])

  const nomesEmUso = useMemo(() => new Set(allAssets.map(drawingTitle)), [allAssets])
  const figuraDe = (entry: PintaGalleryEntry) => (
    <GalleryEntryThumb
      asset={entry}
      findAsset={findAsset}
      className="xg-desenho"
      // O lugar é um fundo: enche a caixa. O personagem aparece inteiro.
      fit={papelDoDesenho(entry.kind) === 'lugar' ? 'cover' : 'contain'}
    />
  )
  const item = (entry: PintaGalleryEntry): ItemDaGaleria => ({
    id: entry.id,
    nome: drawingTitle(entry),
    updatedAt: entry.updatedAt,
    figura: figuraDe(entry),
    tema: TEMA_DO_PAPEL[papelDoDesenho(entry.kind)],
  })
  const porId = useMemo(() => new Map(allAssets.map((entry) => [entry.id, entry])), [allAssets])
  const naoDeu = () => {
    if (gallery.getState().mutateError === COPY.gallery.storageBudget) {
      setCheio(true)
      return true
    }
    return false
  }

  const voltarAosDesenhos = {
    rotulo: 'Voltar para Meus desenhos',
    aoVoltar: () => {
      setPagina(null)
      if (intent) onIntentDone()
    },
  }
  const voltar = (aonde: Pagina | null) =>
    aonde
      ? { rotulo: 'Voltar', aoVoltar: () => setPagina(aonde) }
      : intent
        ? { rotulo: 'Voltar', aoVoltar: () => setPagina({ tela: 'missao' }) }
        : voltarAosDesenhos

  const comecar = (papel: Papel) => {
    if (papel === 'fase') setPagina({ tela: 'pecas' })
    else setPagina({ tela: 'jeito', papel })
  }
  /** Depois do jeito: pergunta o tamanho quando ele muda alguma coisa, senão vai direto ao nome. */
  const seguir = (papel: Papel, estilo: PintaAssetStyle, tilesetId = '') => {
    const kind = tipoDoDesenho(papel, estilo)
    const tamanhos = tamanhosDe(kind)
    if (tamanhos) {
      setTamanho(tamanhoInicial(tamanhos))
      setPagina({ tela: 'tamanho', papel, kind, pecas: tilesetId })
      return
    }
    setNomeando({ tipo: 'branco', papel, kind, tamanho: tamanhoDasFormas(kind), pecas: '' })
  }

  const criar = async (novo: DesenhoNovo, nome: string) => {
    setNomeando(null)
    setFalha(null)
    setCriando(novo)
    const store = gallery.getState()
    const arquivo = fileNameOfTitle(nome)
    const projectRef = intent?.projectRef
    let asset: PintaAsset | null = null
    try {
      if (novo.tipo === 'branco') {
        const input = buildInput(novo.kind, novo.tamanho, arquivo, novo.pecas)
        asset = await store.create(projectRef ? { ...input, projectRef } : input, {
          autoName: true,
          title: nome,
        })
      } else if (novo.pronto.modelo) {
        asset = await store.createFromTemplate({
          templateId: novo.pronto.modelo,
          name: arquivo,
          title: nome,
          ...(projectRef ? { projectRef } : {}),
        })
      } else {
        const { assets: prontos, primaryIndex } = novo.pronto.montar()
        const base = prontos[primaryIndex]
        asset = base
          ? await store.createPrepared({
              ...base,
              name: arquivo,
              title: nome,
              ...(projectRef ? { projectRef } : {}),
            })
          : null
      }
    } catch (error) {
      console.warn('[pinta] o desenho novo não entrou', error)
    }
    if (!montada.current) return
    if (asset) {
      if (intent) onIntentDone()
      onOpen(asset.id)
      return
    }
    setCriando(null)
    if (!naoDeu()) setFalha({ novo, nome })
  }

  /** "Usar num jogo": o desenho entra na biblioteca que o Estúdio lê. */
  const levarAoJogo = async (id: string) => {
    const enviar = adapter.sendToStudio
    const asset = findAsset(id)
    if (!enviar || !asset) return
    setLevando({ id, estado: 'indo' })
    try {
      const { buildStudioMapBundle } = await import('../../../export/studioMapBundle')
      const pacote = await buildStudioMapBundle(asset, gallery.getState().assets)
      const resultado = pacote ? await enviar(pacote) : { ok: false, error: undefined }
      if (!montada.current) return
      setLevando({
        id,
        estado: resultado.ok ? 'foi' : 'nao',
        ...(resultado.error ? { erro: resultado.error } : {}),
      })
    } catch (error) {
      if (!montada.current) return
      setLevando({
        id,
        estado: 'nao',
        ...(error instanceof Error && error.name === 'StudioMapBundleError'
          ? { erro: error.message }
          : {}),
      })
    }
  }
  const podeLevar = (id: string) =>
    Boolean(adapter.sendToStudio && adapter.studioOwned && findAsset(id))

  const escolhasDoQue: EscolhaComFigura[] = [
    {
      id: 'personagem',
      cor: 'laranja',
      titulo: 'Um personagem',
      frase: 'Ele anda e pula no seu jogo',
      arte: <Figura nome="d-gatoheroi" inteira />,
    },
    {
      id: 'lugar',
      cor: 'verde',
      titulo: 'Um lugar',
      frase: 'O fundo que fica atrás de tudo',
      arte: <Figura nome="d-castelo" />,
    },
    {
      id: 'pecas',
      cor: 'azul',
      titulo: 'Peças do chão',
      frase: 'Quadradinhos de grama, pedra e água',
      arte: <Figura nome="d-fase" />,
    },
    {
      id: 'fase',
      cor: 'roxo',
      titulo: 'Uma fase',
      frase: tilesets.length
        ? 'O caminho do seu jogo, com as suas peças'
        : 'Primeiro, faça as suas peças do chão',
      arte: <Figura nome="d-fase" />,
      fechada: tilesets.length === 0,
    },
  ]
  const jeitos = [
    {
      id: 'vector',
      titulo: 'Com formas',
      frase: 'Círculos, linhas e pincel. Dá para mexer cada parte.',
      arte: 'd-gato',
      botao: 'Escolher',
    },
    {
      id: 'pixel',
      titulo: 'Com quadradinhos',
      frase: 'Você pinta um quadradinho por vez.',
      arte: 'd-heroi',
      botao: 'Escolher',
    },
    {
      id: 'pronto',
      titulo: 'Mudar um pronto',
      frase: 'Já vem desenhado. Troque cores e partes.',
      arte: 'd-monstro',
      botao: 'Ver os prontos',
    },
  ] as const

  const daMissao = papelDoPedido
    ? assets.filter(
        (entry) => papelDoDesenho(entry.kind) === papelDoPedido && !isRegionalGalleryCard(entry),
      )
    : []

  function telaDoPasso(): ReactNode {
    if (!pagina) return null
    if (pagina.tela === 'oque')
      return (
        <>
          <Topo
            titulo={O_QUE}
            fala={[O_QUE, ...escolhasDoQue.flatMap((e) => [`${e.titulo}.`, e.frase])]}
            voltar={voltarAosDesenhos}
            focar
          />
          <Escolhas
            rotulo={O_QUE}
            colunas={2}
            itens={escolhasDoQue}
            aoEscolher={(id) => comecar(id as Papel)}
          />
        </>
      )
    if (pagina.tela === 'jeito') {
      const { papel } = pagina
      return (
        <>
          <Topo
            titulo={COMO}
            fala={[COMO, ...jeitos.flatMap((j) => [`${j.titulo}.`, j.frase])]}
            voltar={voltar(null)}
            focar
          />
          <ul className="xg-grade" data-colunas={3}>
            {jeitos.map((jeito) => (
              <ProntoParaMudar
                key={jeito.id}
                titulo={jeito.titulo}
                frase={jeito.frase}
                arte={<Figura nome={jeito.arte} />}
                cor={jeito.id === 'vector' ? 'amarelo' : 'roxo'}
                botao={jeito.botao}
                aoUsar={() => {
                  if (jeito.id === 'pronto') setPagina({ tela: 'prontos', papel })
                  else seguir(papel, jeito.id)
                }}
              />
            ))}
          </ul>
          <PeDoPasso dica="Na dúvida, comece com formas." />
        </>
      )
    }
    if (pagina.tela === 'pecas') {
      const atual = tilesets.find((t) => t.id === pecas)?.id ?? tilesets[0]?.id ?? ''
      const cores = ['verde', 'azul', 'laranja'] as const
      return (
        <>
          <Topo
            titulo="Quais peças a fase vai usar?"
            fala={['Quais peças a fase vai usar?']}
            voltar={voltar(intent ? null : { tela: 'oque' })}
            focar
          />
          {tilesets.length ? (
            <>
              <Escolhas
                rotulo="Quais peças a fase vai usar?"
                itens={tilesets.map((t, i) => ({
                  id: t.id,
                  cor: cores[i % cores.length] ?? 'verde',
                  titulo: drawingTitle(t),
                  frase: 'tiles' in t ? `${t.tiles.length} peças` : undefined,
                  arte: figuraDe(t),
                }))}
                escolhido={atual}
                aoEscolher={setPecas}
              />
              <PeDoPasso>
                <Botao
                  cor="roxo"
                  grande
                  icone={ArrowRight}
                  onClick={() => seguir('fase', 'pixel', atual)}
                >
                  Continuar
                </Botao>
              </PeDoPasso>
            </>
          ) : (
            <PeDoPasso dica="Primeiro, faça as suas peças do chão.">
              <Botao
                cor="roxo"
                grande
                icone={Grid3x3}
                onClick={() => setPagina({ tela: 'jeito', papel: 'pecas' })}
              >
                Fazer as peças
              </Botao>
            </PeDoPasso>
          )}
        </>
      )
    }
    if (pagina.tela === 'tamanho') {
      const { papel, kind, pecas: tilesetId } = pagina
      const tamanhos = tamanhosDe(kind) ?? []
      const maior = Math.max(...tamanhos.map((t) => Math.max(t.largura, t.altura)))
      const meio = tamanhos[1]?.titulo
      const medida = customSizeSpecFor(kind)
      const dele = tamanhos.some((t) => t.id === tamanho)
      return (
        <>
          <Topo
            titulo={TAMANHO[papel]}
            fala={[TAMANHO[papel], ...tamanhos.map((t) => `${t.titulo}, ${t.frase}.`)]}
            voltar={voltar(papel === 'fase' ? { tela: 'pecas' } : { tela: 'jeito', papel })}
            focar
          />
          <Tamanhos
            rotulo={TAMANHO[papel]}
            escolhido={tamanho}
            aoEscolher={setTamanho}
            itens={tamanhos.map((t) => ({
              id: t.id,
              titulo: t.titulo,
              frase: t.frase,
              arte: (
                <span
                  className="xg-folha"
                  style={{
                    width: `${Math.max(18, (t.largura / maior) * 84)}%`,
                    aspectRatio: `${t.largura} / ${t.altura}`,
                  }}
                >
                  <Figura
                    nome={
                      papel === 'personagem' ? 'd-heroi' : papel === 'lugar' ? 'd-ceu' : 'd-fase'
                    }
                  />
                </span>
              ),
            }))}
          />
          {medida ? (
            <CartaoQueLeva
              icone={Settings2}
              cor="cinza"
              titulo="Do meu tamanho"
              frase={
                dele
                  ? 'Você escolhe a largura e a altura'
                  : `Está em ${tamanho.replace('x', ' por ')}`
              }
              aoTocar={() => setMedindo(true)}
            />
          ) : null}
          <PeDoPasso
            dica={
              meio
                ? `${papel === 'pecas' || papel === 'fase' ? 'A' : 'O'} ${meio} é o melhor para começar.`
                : undefined
            }
          >
            <Botao
              cor="roxo"
              grande
              icone={ArrowRight}
              onClick={() =>
                setNomeando({ tipo: 'branco', papel, kind, tamanho, pecas: tilesetId })
              }
            >
              Continuar
            </Botao>
          </PeDoPasso>
          {medindo && medida
            ? (() => {
                const [largura = medida.min, altura = largura] = tamanho.split('x').map(Number)
                const cap = (valor: number) => Math.min(medida.max, Math.max(medida.min, valor))
                return (
                  <JanelaDaMedida
                    lados={[
                      { rotulo: 'Largura', valor: cap(largura) },
                      { rotulo: 'Altura', valor: cap(altura) },
                    ]}
                    min={medida.min}
                    max={medida.max}
                    passo={kind === 'tilemap' ? 4 : kind === 'pixel-background' ? 20 : 8}
                    frase={kind === 'tilemap' ? 'Conte em peças.' : undefined}
                    aoFechar={() => setMedindo(false)}
                    aoUsar={(l, a) => {
                      setMedindo(false)
                      setTamanho(`${l}x${a}`)
                    }}
                  />
                )
              })()
            : null}
        </>
      )
    }
    if (pagina.tela === 'prontos')
      return (
        <Prontos
          papel={pagina.papel}
          voltar={voltar(pagina.papel ? { tela: 'jeito', papel: pagina.papel } : null)}
          aoUsar={(pronto) => setNomeando({ tipo: 'pronto', pronto })}
        />
      )
    if (pagina.tela === 'meus')
      return (
        <>
          <Topo
            titulo="Qual vai entrar no jogo?"
            fala={['Qual vai entrar no jogo?']}
            voltar={voltar(null)}
            focar
          />
          <ul className="xg-grade" data-colunas={3}>
            {daMissao.map((entry) => (
              <li key={entry.id} className="fx-carta xg-tirado xg-tirado--viva">
                <span className="xg-figura" aria-hidden>
                  {figuraDe(entry)}
                </span>
                <h2 className="sz-display">{drawingTitle(entry)}</h2>
                <Botao
                  cor="roxo"
                  cheio
                  icone={Check}
                  aria-label={`Usar ${drawingTitle(entry)}`}
                  onClick={() => {
                    // Na missão, o painel ao lado liga o desenho aberto ao plano.
                    if (adapter.taskSession || !podeLevar(entry.id)) {
                      onIntentDone()
                      onOpen(entry.id)
                    } else void levarAoJogo(entry.id)
                  }}
                >
                  Usar este
                </Botao>
              </li>
            ))}
          </ul>
        </>
      )
    if (!intent || !papelDoPedido) return null
    const pergunta = MISSAO[papelDoPedido]
    const aoJogo = adapter.taskSession?.onReturnToPlan ?? adapter.onOpenStudio
    return (
      <>
        <section className="fx-bloco xg-missao" style={corDoExplorador('azul')}>
          <Ladrilho icone={Blocks} cor="branco" tamanho="g" />
          <div>
            <p>Desenho para o jogo</p>
            <h2 className="sz-display">{intent.projectRef.name}</h2>
          </div>
          {aoJogo ? (
            <Botao cor="branco" icone={Undo2} onClick={() => void aoJogo()}>
              Voltar ao jogo
            </Botao>
          ) : null}
        </section>
        <Topo
          titulo={pergunta}
          fala={['Desenho para o jogo.', pergunta]}
          focar
          voltar={voltarAosDesenhos}
        />
        <Escolhas
          rotulo={pergunta}
          itens={[
            {
              id: 'novo',
              cor: 'laranja',
              titulo: 'Desenhar um novo',
              frase: 'Do zero, do seu jeito',
              arte: <Figura nome="d-gatoheroi" inteira />,
            },
            ...(daMissao.length
              ? [
                  {
                    id: 'meu',
                    cor: 'verde',
                    titulo: 'Usar um que já fiz',
                    frase:
                      daMissao.length === 1 ? '1 desenho seu' : `${daMissao.length} desenhos seus`,
                    arte: <Figura nome="d-dragao" inteira />,
                  } as const,
                ]
              : []),
            {
              id: 'pronto',
              cor: 'azul',
              titulo: 'Mudar um pronto',
              frase: 'Troque cores e partes',
              arte: <Figura nome="d-monstro" inteira />,
            },
          ]}
          aoEscolher={(id) => {
            if (id === 'meu') setPagina({ tela: 'meus', papel: papelDoPedido })
            else if (id === 'pronto') setPagina({ tela: 'prontos', papel: papelDoPedido })
            else if (intent.style && intent.style !== 'either' && papelDoPedido !== 'fase')
              seguir(papelDoPedido, intent.style)
            else comecar(papelDoPedido)
          }}
        />
      </>
    )
  }

  const comecos = [
    {
      id: 'personagem',
      cor: 'laranja',
      icone: User,
      titulo: 'Um personagem',
      frase: 'Para andar no seu jogo',
      arte: <Figura nome="d-gatoheroi" />,
      aoEscolher: () => comecar('personagem'),
    },
    {
      id: 'lugar',
      cor: 'verde',
      icone: ImageIcon,
      titulo: 'Um lugar',
      frase: 'O fundo do seu jogo',
      arte: <Figura nome="d-castelo" />,
      aoEscolher: () => comecar('lugar'),
    },
    {
      id: 'pronto',
      cor: 'azul',
      icone: Copy,
      titulo: 'Mudar um pronto',
      frase: 'Troque cores e partes',
      arte: <Figura nome="d-monstro" />,
      aoEscolher: () => setPagina({ tela: 'prontos', papel: null }),
    },
  ] as const
  const figuraDoNovo = (novo: DesenhoNovo) =>
    novo.tipo === 'pronto' ? (
      <FiguraDoPronto pronto={novo.pronto} />
    ) : (
      <Figura
        nome={
          novo.papel === 'personagem'
            ? novo.kind === 'pixel-sprite'
              ? 'd-heroi'
              : 'd-gatoheroi'
            : novo.papel === 'lugar'
              ? 'd-castelo'
              : 'd-fase'
        }
      />
    )
  const entryLevada = levando ? porId.get(levando.id) : undefined

  return (
    <>
      <ExploradorGaleria
        ferramenta="pinta"
        chrome={chrome}
        apoios={<FaiscaApoios />}
        itens={ready || failed ? assets.map(item) : null}
        falhou={failed && !ready}
        aoTentar={onRetry}
        comecos={comecos}
        aoFazerNovo={() => setPagina({ tela: 'oque' })}
        primeiraVez={{
          fala: 'O que você quer desenhar primeiro? Depois ele pode entrar no seu jogo!',
          itens: comecos.map((c) => ({
            ...c,
            frase: '',
            arte:
              c.id === 'lugar' ? (
                c.arte
              ) : (
                <Figura nome={c.id === 'pronto' ? 'd-monstro' : 'd-gatoheroi'} inteira />
              ),
            icone: c.id === 'pronto' ? Copy : Pencil,
            botao: c.id === 'pronto' ? 'Escolher um' : 'Desenhar',
            principal: c.id === 'pronto',
          })),
        }}
        heroi={(alvo) => ({
          extra: podeLevar(alvo.id) ? (
            <Botao cor="branco" icone={Blocks} onClick={() => void levarAoJogo(alvo.id)}>
              Usar num jogo
            </Botao>
          ) : null,
        })}
        opcoes={(alvo) => ({
          antes: podeLevar(alvo.id)
            ? [
                {
                  id: 'jogo',
                  icone: Blocks,
                  cor: 'azul',
                  titulo: 'Usar num jogo',
                  frase: 'Ele entra no Estúdio',
                  aoEscolher: () => void levarAoJogo(alvo.id),
                },
              ]
            : [],
        })}
        aoAbrir={onOpen}
        aoRenomear={async (id, nome) => {
          if (!(await gallery.getState().retitle(id, nome))) throw new Error('nome')
        }}
        aoCopiar={async (id) => {
          const entry = porId.get(id)
          if (!entry) return null
          const copia = await gallery
            .getState()
            .duplicate(id, nomeDaCopia(drawingTitle(entry), nomesEmUso, DRAWING_TITLE_MAX))
          if (!copia) naoDeu()
          return copia?.id ?? null
        }}
        aoTirar={async (id, nome) => {
          if (!(await onRemove(id, nome))) throw new Error('tirar')
        }}
        presa={(alvo, { fechar, copiar }) => {
          const fase = usedBy(alvo.id)
          if (!fase) return null
          return (
            <Janela
              figura={alvo.figura}
              titulo="Este desenho está numa fase sua."
              fala={['Este desenho está numa fase sua.', 'Ele fica aqui para ela não quebrar.']}
              aoFechar={fechar}
              acoes={
                <>
                  <Botao cor="roxo" icone={Check} onClick={fechar}>
                    Entendi
                  </Botao>
                  <Botao cor="branco" icone={Copy} onClick={copiar}>
                    Fazer uma cópia
                  </Botao>
                </>
              }
            >
              <div className="xg-item">
                <span className="xg-figura xg-item__figura" aria-hidden>
                  {figuraDe(fase)}
                </span>
                <span className="xg-item__texto">
                  {`A fase “${drawingTitle(fase)}” usa este desenho. Ele fica aqui para ela não quebrar.`}
                </span>
              </div>
            </Janela>
          )
        }}
        caixa={
          onRestore
            ? {
                marcas: removed,
                itens: removed.flatMap(({ itemId }) => {
                  const entry = porId.get(itemId)
                  return entry ? [item(entry)] : []
                }),
                aoTrazer: onRestore,
              }
            : null
        }
        nomesEmUso={nomesEmUso}
        nomeMax={DRAWING_TITLE_MAX}
        pagina={telaDoPasso()}
        sumiu={missingDrawing ? { aoEsquecer: () => forgetMissingDrawing?.() } : null}
        avisos={
          <>
            {newerFormat ? <VersaoNova ferramenta="pinta" /> : null}
            {recovery && !newerFormat ? (
              <MudancaGuardada
                assets={allAssets}
                findAsset={findAsset}
                aoEscolher={(mudou) =>
                  setRecado(
                    mudou ? 'A sua mudança virou um desenho novo.' : 'O desenho ficou como estava.',
                  )
                }
              />
            ) : null}
          </>
        }
        fim={
          <CartaoQueLeva
            icone={Grid3x3}
            cor="cinza"
            titulo="Quer fazer o chão ou uma fase?"
            frase="Peças de grama e pedra para montar o caminho"
            aoTocar={() => setPagina({ tela: 'oque' })}
          />
        }
      />

      {nomeando ? (
        <JanelaDoNome
          ferramenta="pinta"
          titulo="Qual vai ser o nome?"
          figura={figuraDoNovo(nomeando)}
          tema={TEMA_DO_PAPEL[nomeando.tipo === 'pronto' ? nomeando.pronto.papel : nomeando.papel]}
          primeiros={nomeando.tipo === 'pronto' ? [nomeando.pronto.nome] : undefined}
          usados={nomesEmUso}
          botao="Começar a desenhar"
          icone={Pencil}
          max={DRAWING_TITLE_MAX}
          largura="g"
          aoFechar={() => setNomeando(null)}
          aoGuardar={(nome) => void criar(nomeando, nome)}
        />
      ) : null}
      {criando ? (
        <TelaCheia
          titulo="Preparando a sua folha"
          cor="roxo"
          figura={figuraDoNovo(criando)}
          aoVoltar={() => setCriando(null)}
        />
      ) : null}
      {falha ? (
        <Janela
          pose="thinking"
          titulo="Não deu para criar o desenho agora."
          frase="Confira a internet e tente de novo. O nome que você escolheu ficou guardado."
          aoFechar={() => setFalha(null)}
          acoes={
            <>
              <Botao
                cor="roxo"
                icone={RefreshCw}
                onClick={() => void criar(falha.novo, falha.nome)}
              >
                Tentar de novo
              </Botao>
              <Botao cor="branco" onClick={() => setFalha(null)}>
                Agora não
              </Botao>
            </>
          }
        />
      ) : null}
      {cheio ? (
        <Janela
          icone={Archive}
          cor="amarelo"
          titulo="Seu espaço está cheio."
          frase="Tire um desenho que você não usa mais. Ele espera 30 dias na caixa."
          aoFechar={() => setCheio(false)}
          acoes={
            <>
              <Botao
                cor="roxo"
                icone={Archive}
                onClick={() => {
                  setCheio(false)
                  setPagina(null)
                }}
              >
                Escolher o que tirar
              </Botao>
              <Botao cor="branco" onClick={() => setCheio(false)}>
                Agora não
              </Botao>
            </>
          }
        >
          <div className="xg-barra-cheia" role="img" aria-label="Espaço cheio">
            <span />
          </div>
        </Janela>
      ) : null}
      {levando?.estado === 'indo' ? (
        <TelaCheia
          titulo="Levando para o Estúdio"
          cor="azul"
          figura={entryLevada ? figuraDe(entryLevada) : null}
          aoVoltar={() => setLevando(null)}
        />
      ) : levando?.estado === 'foi' ? (
        <Janela
          pose="celebrating"
          titulo="Pronto! Ele já está no Estúdio."
          frase={
            entryLevada && papelDoDesenho(entryLevada.kind) === 'fase'
              ? 'No jogo, procure o bloco “Criar mapa do meu desenho”.'
              : 'No jogo, procure em “Meus desenhos”.'
          }
          aoFechar={() => setLevando(null)}
          acoes={
            <>
              {adapter.onOpenStudio ? (
                <Botao cor="azul" icone={Blocks} onClick={() => adapter.onOpenStudio?.()}>
                  Abrir o Estúdio
                </Botao>
              ) : null}
              <Botao cor="branco" onClick={() => setLevando(null)}>
                Ficar no Pinta
              </Botao>
            </>
          }
        />
      ) : levando ? (
        <Janela
          pose="thinking"
          titulo="Não deu para levar o desenho agora."
          frase={levando.erro ?? 'Ele continua guardado aqui.'}
          fala={['Não deu para levar o desenho agora.', 'Ele continua guardado aqui.']}
          aoFechar={() => setLevando(null)}
          acoes={
            <>
              <Botao cor="roxo" icone={RefreshCw} onClick={() => void levarAoJogo(levando.id)}>
                Tentar de novo
              </Botao>
              <Botao cor="branco" onClick={() => setLevando(null)}>
                Agora não
              </Botao>
            </>
          }
        />
      ) : null}
      {recado ? <Aviso texto={recado} fala={recado} aoFechar={() => setRecado(null)} /> : null}
    </>
  )
}

function FiguraDoPronto({ pronto }: { pronto: ProntoDoPinta }): JSX.Element {
  const montado = useMemo(() => pronto.montar(), [pronto])
  return (
    <span className="xg-desenho">
      <TemplateThumb assets={montado.assets} primaryIndex={montado.primaryIndex} />
    </span>
  )
}

function Prontos({
  papel,
  voltar,
  aoUsar,
}: {
  papel: Papel | null
  voltar: { rotulo: string; aoVoltar: () => void }
  aoUsar: (pronto: ProntoDoPinta) => void
}): JSX.Element {
  const lista = papel ? PRONTOS_DO_PINTA.filter((p) => p.papel === papel) : PRONTOS_DO_PINTA
  const grupos = [...new Set(lista.map((p) => p.grupo))]
  return (
    <>
      <Topo
        titulo="Qual você quer mudar?"
        fala={['Qual você quer mudar?', ...lista.map((p) => `${p.nome}.`)]}
        voltar={voltar}
        focar
      />
      {grupos.map((grupo) => (
        <Secao key={grupo} titulo={grupo}>
          <ul className="xg-grade" data-colunas={4}>
            {lista
              .filter((pronto) => pronto.grupo === grupo)
              .map((pronto) => (
                <li key={pronto.id} className="fx-carta xg-pronto xg-pronto--curto">
                  <span className="xg-figura xg-figura--quadrada" aria-hidden>
                    <FiguraDoPronto pronto={pronto} />
                  </span>
                  <div className="xg-linha xg-linha--junta">
                    <h3 className="sz-display">{pronto.nome}</h3>
                    <Ouvir textos={[pronto.nome]} rotulo={`Ouvir ${pronto.nome}`} redondo />
                  </div>
                  <Botao
                    cor="roxo"
                    cheio
                    aria-label={`Usar este: ${pronto.nome}`}
                    onClick={() => aoUsar(pronto)}
                  >
                    Usar este
                  </Botao>
                </li>
              ))}
          </ul>
        </Secao>
      ))}
    </>
  )
}
