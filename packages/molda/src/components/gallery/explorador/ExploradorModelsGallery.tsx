import type { MarcaTirada } from '@sistemazero/ui/creator-gallery-band-caixa'
import {
  Botao,
  CartaoQueLeva,
  type EscolhaComFigura,
  Escolhas,
  Janela,
  JanelaDoAdulto,
  ProntoParaMudar,
  Recado,
  TelaCheia,
  Topo,
} from '@sistemazero/ui/creator-gallery-band-explorador'
import {
  ExploradorGaleria,
  type ItemDaGaleria,
} from '@sistemazero/ui/creator-gallery-band-explorador-galeria'
import { JanelaDoNome } from '@sistemazero/ui/creator-gallery-band-explorador-nome'
import {
  PeDoPasso,
  Tamanhos,
  VersaoNova,
} from '@sistemazero/ui/creator-gallery-band-explorador-passos'
import { useExploradorHost } from '@sistemazero/ui/creator-gallery-band-host'
import {
  Archive,
  ArrowRight,
  Blocks,
  Box,
  Copy,
  HeartHandshake,
  Pencil,
  Plus,
  RefreshCw,
} from '@sistemazero/ui/creator-gallery-band-icones'
import { nomeDaCopia, type TemaDeNome } from '@sistemazero/ui/creator-gallery-band-nomes'
import { type JSX, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import type { MoldaAssetSummary } from '../../../core/assetSummary'
import { COPY } from '../../../core/copy'
import type { MoldaReadIssue } from '../../../core/documentReader'
import { MOLDA_LIMITS, NEW_MODEL_TEXELS_PER_UNIT, type TextureSize } from '../../../core/limits'
import type { MoldaAssetKind, NewAssetInput } from '../../../core/model'
import { normalizeAssetName, uniqueAssetName } from '../../../core/names'
import type { SkyPresetId } from '../../../sky/params'
import type { GalleryPreviews } from '../../../state/galleryPreviews'
import { newModelIntent } from '../../../state/newModelIntent'
import type { MoldaTemplateId } from '../../../templates/catalog'
import { useMoldaApp } from '../../appContext'
import { FaiscaApoios } from '../../editor/scene/faisca/FaiscaApoios'
import { useMoldaHostChrome } from '../../hostChrome'
import { ProgressiveThumb } from '../ProgressiveThumb'
import { nomeNaTela } from './nomes'

/**
 * A galeria do Molda no Explorador (24/12/2026): a galeria comum das quatro ferramentas com os
 * começos do Molda (um modelo, uma pintura, um céu ou um pronto), o nome antes de abrir e as
 * janelas de quando algo não deu. Só o desenho e os passos moram aqui; ler, gravar e as marcas
 * ficam na `GalleryScreen`.
 */
const Figura = ({ nome }: { nome: string }): JSX.Element => (
  <img src={`/ilustra/explorador/${nome}.svg`} alt="" />
)

const TIJOLOS = {
  backgroundColor: '#c9703f',
  backgroundImage:
    'linear-gradient(#e9b48f 6px, transparent 6px), linear-gradient(90deg, #e9b48f 6px, transparent 6px)',
  backgroundSize: '84px 44px',
}
const quadradinhos = (lado: number) => ({
  backgroundColor: '#c9703f',
  backgroundImage:
    'linear-gradient(rgb(255 255 255 / 0.35) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.35) 1px, transparent 1px)',
  backgroundSize: `${lado}px ${lado}px`,
})
const Fundo = ({ estilo }: { estilo: Record<string, string> }): JSX.Element => (
  <span className="xg-desenho" style={estilo} />
)

type ModeloNovo =
  | { tipo: 'modelo' }
  | { tipo: 'pintura'; tamanho: TextureSize }
  | { tipo: 'ceu'; ceu: CeuDaTela }
  | { tipo: 'pronto'; pronto: ProntoDoMolda }

type Pagina = { tela: 'oque' | 'pintura' | 'ceu' | 'prontos' }

const TAMANHOS = [
  { valor: 16, titulo: 'Pequena', lado: 26 },
  { valor: 32, titulo: 'Média', lado: 13 },
  { valor: 64, titulo: 'Grande', lado: 7 },
] as const satisfies readonly { valor: TextureSize; titulo: string; lado: number }[]

interface CeuDaTela {
  id: string
  /** "Do meu jeito" nasce no céu de dia, e a criança muda tudo no editor. */
  preset: SkyPresetId
  titulo: string
  cor: EscolhaComFigura['cor']
  fundo: string
}
const CEUS: readonly CeuDaTela[] = [
  { id: 'dia', preset: 'dia', titulo: 'Dia', cor: 'azul', fundo: '#4da3ff, #cfeaff' },
  {
    id: 'tarde',
    preset: 'entardecer',
    titulo: 'Fim da tarde',
    cor: 'laranja',
    fundo: '#5b2a86, #ff7a59 65%, #ffd07a',
  },
  { id: 'noite', preset: 'noite', titulo: 'Noite', cor: 'cinza', fundo: '#070d2b, #27348b' },
  { id: 'nublado', preset: 'nublado', titulo: 'Nublado', cor: 'teal', fundo: '#8593a8, #dfe5ec' },
  {
    id: 'planeta',
    preset: 'alienigena',
    titulo: 'De outro planeta',
    cor: 'verde',
    fundo: '#103b2e, #7bd389 60%, #f6f1a0',
  },
  {
    id: 'meu',
    preset: 'dia',
    titulo: 'Do meu jeito',
    cor: 'roxo',
    fundo: '#c8246f, #6d3bf5, #1b5cf3',
  },
]
const CeuFigura = ({ ceu }: { ceu: CeuDaTela }): JSX.Element => (
  <Fundo estilo={{ background: `linear-gradient(${ceu.fundo})` }} />
)

export interface ProntoDoMolda {
  id: MoldaTemplateId
  titulo: string
  /** O nome que nasce marcado. */
  nome: string
  mudanca: string
  arte: string
}
/** Os seis modelos prontos, cada um com a primeira mudança para tentar. */
export const PRONTOS_DO_MOLDA: readonly ProntoDoMolda[] = [
  {
    id: 'personagem',
    titulo: 'Personagem',
    nome: 'Meu personagem',
    mudanca: 'Mude a cor da roupa.',
    arte: 'm-pessoa',
  },
  { id: 'carro', titulo: 'Carro', nome: 'Meu carro', mudanca: 'Troque as rodas.', arte: 'm-carro' },
  {
    id: 'arvore',
    titulo: 'Árvore',
    nome: 'Minha árvore',
    mudanca: 'Ponha frutas.',
    arte: 'm-arvore',
  },
  {
    id: 'casa',
    titulo: 'Casa',
    nome: 'Minha casa',
    mudanca: 'Faça mais uma janela.',
    arte: 'm-casa',
  },
  {
    id: 'nave',
    titulo: 'Nave espacial',
    nome: 'Minha nave',
    mudanca: 'Aumente a ponta.',
    arte: 'm-foguete',
  },
  {
    id: 'cristal',
    titulo: 'Cristais',
    nome: 'Meus cristais',
    mudanca: 'Troque a cor.',
    arte: 'm-cristais',
  },
]

const TEMA: Readonly<Record<MoldaAssetKind, TemaDeNome>> = {
  model: 'modelo',
  texture: 'pintura',
  sky: 'ceu',
}
const temaDoNovo = (novo: ModeloNovo): TemaDeNome =>
  novo.tipo === 'pintura' ? 'pintura' : novo.tipo === 'ceu' ? 'ceu' : 'modelo'

const O_QUE = 'O que você quer fazer?'
const QUAL_PRONTO = 'Qual você quer mudar?'
const TAMANHO = 'Que tamanho vai ter a pintura?'
const QUE_CEU = 'Como vai ser o céu?'

/** `true` só quando o navegador diz, de verdade, que não abre o 3D. */
function naoAbre3D(): boolean {
  if (typeof WebGL2RenderingContext === 'undefined') return false
  try {
    const contexto = document.createElement('canvas').getContext('webgl2')
    contexto?.getExtension('WEBGL_lose_context')?.loseContext()
    return contexto === null
  } catch {
    return true
  }
}

export interface ExploradorModelsGalleryProps {
  /** As criações à vista, da mais nova à mais antiga. */
  assets: readonly MoldaAssetSummary[]
  /** Todas as deste aparelho, com as tiradas: o nome delas segue em uso. */
  allAssets: readonly MoldaAssetSummary[]
  previews: GalleryPreviews
  ready: boolean
  failed: boolean
  onRetry: () => void
  onOpen: (id: string) => void
  removed: readonly MarcaTirada[]
  onRestore: ((id: string) => Promise<void>) | null
  /** `false` = não deu (o modelo volta). */
  onRemove: (id: string, name: string) => Promise<boolean>
  /** Criações que este aparelho guarda e não conseguiu abrir. */
  issues: readonly MoldaReadIssue[]
}

export function ExploradorModelsGallery({
  assets,
  allAssets,
  previews,
  ready,
  failed,
  onRetry,
  onOpen,
  removed,
  onRestore,
  onRemove,
  issues,
}: ExploradorModelsGalleryProps): JSX.Element {
  const { adapter, gallery, missingModel, forgetMissingModel } = useMoldaApp()
  const chrome = useMoldaHostChrome()
  const { pinta } = useExploradorHost()
  const [pagina, setPagina] = useState<Pagina | null>(null)
  const [tamanho, setTamanho] = useState<TextureSize>(32)
  const [ceu, setCeu] = useState<CeuDaTela>(CEUS[0] as CeuDaTela)
  const [nomeando, setNomeando] = useState<ModeloNovo | null>(null)
  const [criando, setCriando] = useState<ModeloNovo | null>(null)
  const [falha, setFalha] = useState<{ novo: ModeloNovo; nome: string } | null>(null)
  const [cheio, setCheio] = useState(false)
  const [noJogo, setNoJogo] = useState<string | null>(null)
  const [adulto, setAdulto] = useState<string | null>(null)
  const [recuperarFechada, setRecuperarFechada] = useState(false)
  const [sem3D, setSem3D] = useState(false)
  const montada = useRef(true)
  useEffect(() => {
    montada.current = true
    setSem3D(naoAbre3D())
    return () => {
      montada.current = false
    }
  }, [])

  const nomesEmUso = useMemo(
    () => new Set(allAssets.map((asset) => nomeNaTela(asset.name))),
    [allAssets],
  )
  const porId = useMemo(() => new Map(allAssets.map((asset) => [asset.id, asset])), [allAssets])
  const item = (asset: MoldaAssetSummary): ItemDaGaleria => ({
    id: asset.id,
    nome: nomeNaTela(asset.name),
    updatedAt: asset.updatedAt,
    figura: (
      <span className="xg-desenho xg-desenho--mesa">
        <ProgressiveThumb summary={asset} previews={previews} fit="contain" />
      </span>
    ),
    tema: TEMA[asset.kind],
  })
  const arquivoLivre = (nome: string, menos?: string): string | null => {
    const base = normalizeAssetName(nome) ?? 'meu-modelo'
    const usados = new Set(
      gallery
        .getState()
        .assets.filter((asset) => asset.id !== menos)
        .map((asset) => asset.name),
    )
    return uniqueAssetName(base, usados)
  }

  const criar = async (novo: ModeloNovo, nome: string) => {
    setNomeando(null)
    setFalha(null)
    setCriando(novo)
    let motivo: string | undefined
    try {
      const name = arquivoLivre(nome)
      if (name) {
        const store = gallery.getState()
        const input: NewAssetInput | null =
          novo.tipo === 'modelo'
            ? { kind: 'model', name, texelsPerUnit: NEW_MODEL_TEXELS_PER_UNIT }
            : novo.tipo === 'pintura'
              ? { kind: 'texture', name, size: novo.tamanho }
              : novo.tipo === 'ceu'
                ? { kind: 'sky', name, preset: novo.ceu.preset }
                : null
        const result = input
          ? await store.create(input)
          : await store.createFromTemplate({
              templateId: novo.tipo === 'pronto' ? novo.pronto.id : '',
              name,
            })
        if (!montada.current) return
        if (result.ok) {
          if (result.asset.kind === 'model') newModelIntent.mark(result.asset.id)
          onOpen(result.asset.id)
          return
        }
        motivo = result.reason
      }
    } catch (error) {
      console.warn('[molda] o modelo novo não entrou', error)
    }
    if (!montada.current) return
    setCriando(null)
    if (motivo === 'storage-budget') setCheio(true)
    else setFalha({ novo, nome })
  }

  const figuraDoNovo = (novo: ModeloNovo): ReactNode =>
    novo.tipo === 'pintura' ? (
      <Fundo estilo={TIJOLOS} />
    ) : novo.tipo === 'ceu' ? (
      <CeuFigura ceu={novo.ceu} />
    ) : (
      <Figura nome={novo.tipo === 'pronto' ? novo.pronto.arte : 'm-mesa3d'} />
    )

  const paraOsModelos = {
    rotulo: 'Voltar para Meus modelos',
    aoVoltar: () => setPagina(null),
  }
  const paraOQue = { rotulo: 'Voltar', aoVoltar: () => setPagina({ tela: 'oque' }) }

  const escolhas: readonly EscolhaComFigura[] = [
    {
      id: 'modelo',
      cor: 'teal',
      titulo: 'Um modelo',
      frase: 'Junte formas e faça uma coisa em 3D',
      arte: <Figura nome="m-casa" />,
    },
    {
      id: 'pintura',
      cor: 'laranja',
      titulo: 'Uma pintura',
      frase: 'Tijolo, madeira ou o que quiser, para cobrir o modelo',
      arte: <Fundo estilo={TIJOLOS} />,
    },
    {
      id: 'ceu',
      cor: 'azul',
      titulo: 'Um céu',
      frase: 'Dia, noite ou do seu jeito',
      arte: <Fundo estilo={{ background: 'linear-gradient(#27348b, #c8246f 62%, #ffb35c)' }} />,
    },
  ]

  function telaDoPasso(): ReactNode {
    if (sem3D && ready)
      return (
        <>
          <Topo
            titulo="Meus modelos"
            fala={['Este computador não abre o 3D.', 'Seus modelos estão guardados.']}
            voltar={
              chrome?.back
                ? {
                    rotulo: chrome.back.label,
                    href: chrome.back.href,
                    aoVoltar: chrome.back.onNavigate,
                  }
                : null
            }
            apoios={<FaiscaApoios />}
          />
          <Recado
            titulo="Este computador não abre o 3D."
            frase="Seus modelos estão guardados. Chame um adulto para tentar em outro computador."
            pose="speaking"
            alerta
          >
            <Botao
              cor="teal"
              grande
              icone={HeartHandshake}
              onClick={() => setAdulto('Este computador não abre o 3D do Molda.')}
            >
              Chamar um adulto
            </Botao>
            {pinta ? (
              <Botao
                cor="branco"
                grande
                icone={Pencil}
                onClick={() => window.location.assign(pinta.href)}
              >
                Desenhar no Pinta
              </Botao>
            ) : null}
          </Recado>
        </>
      )
    if (!pagina) return null
    if (pagina.tela === 'oque')
      return (
        <>
          <Topo
            titulo={O_QUE}
            fala={[O_QUE, ...escolhas.flatMap((e) => [`${e.titulo}.`, e.frase])]}
            voltar={paraOsModelos}
            focar
          />
          <Escolhas
            rotulo={O_QUE}
            itens={escolhas}
            escolhido="modelo"
            aoEscolher={(id) => {
              if (id === 'pintura') setPagina({ tela: 'pintura' })
              else if (id === 'ceu') setPagina({ tela: 'ceu' })
              else setNomeando({ tipo: 'modelo' })
            }}
          />
          <CartaoQueLeva
            icone={Copy}
            cor="verde"
            titulo="Mudar um pronto"
            frase="Personagem, carro, árvore, casa, nave e cristais"
            aoTocar={() => setPagina({ tela: 'prontos' })}
          />
        </>
      )
    if (pagina.tela === 'pintura')
      return (
        <>
          <Topo
            titulo={TAMANHO}
            fala={[TAMANHO, 'Pequena, média ou grande.', 'A Média é um bom começo.']}
            voltar={paraOQue}
            focar
          />
          <Tamanhos
            rotulo={TAMANHO}
            escolhido={String(tamanho)}
            aoEscolher={(id) => setTamanho(Number(id) as TextureSize)}
            itens={TAMANHOS.map(({ valor, titulo, lado }) => ({
              id: String(valor),
              titulo,
              frase: `${valor} quadradinhos`,
              arte: <Fundo estilo={quadradinhos(lado)} />,
            }))}
          />
          <PeDoPasso dica="A Média é um bom começo.">
            <Botao
              cor="teal"
              grande
              icone={ArrowRight}
              onClick={() => setNomeando({ tipo: 'pintura', tamanho })}
            >
              Continuar
            </Botao>
          </PeDoPasso>
        </>
      )
    if (pagina.tela === 'ceu')
      return (
        <>
          <Topo
            titulo={QUE_CEU}
            fala={[QUE_CEU, ...CEUS.map((c) => `${c.titulo}.`)]}
            voltar={paraOQue}
            focar
          />
          <Escolhas
            rotulo={QUE_CEU}
            escolhido={ceu.id}
            aoEscolher={(id) => setCeu(CEUS.find((c) => c.id === id) ?? ceu)}
            itens={CEUS.map((c) => ({
              id: c.id,
              cor: c.cor,
              titulo: c.titulo,
              arte: <CeuFigura ceu={c} />,
            }))}
          />
          <PeDoPasso>
            <Botao
              cor="teal"
              grande
              icone={ArrowRight}
              onClick={() => setNomeando({ tipo: 'ceu', ceu })}
            >
              Continuar
            </Botao>
          </PeDoPasso>
        </>
      )
    return (
      <>
        <Topo
          titulo={QUAL_PRONTO}
          fala={[QUAL_PRONTO, ...PRONTOS_DO_MOLDA.map((p) => `${p.titulo}. ${p.mudanca}`)]}
          voltar={paraOsModelos}
          focar
        />
        <ul className="xg-grade" data-colunas={3}>
          {PRONTOS_DO_MOLDA.map((pronto) => (
            <ProntoParaMudar
              key={pronto.id}
              titulo={pronto.titulo}
              mudanca={pronto.mudanca}
              arte={<Figura nome={pronto.arte} />}
              cor="teal"
              aoUsar={() => setNomeando({ tipo: 'pronto', pronto })}
            />
          ))}
        </ul>
      </>
    )
  }

  const comecos = [
    {
      id: 'zero',
      cor: 'roxo',
      icone: Plus,
      titulo: 'Começar do zero',
      frase: 'Você junta as formas',
      arte: <Figura nome="m-mesa3d" />,
      aoEscolher: () => setPagina({ tela: 'oque' }),
    },
    {
      id: 'pronto',
      cor: 'verde',
      icone: Copy,
      titulo: 'Mudar um pronto',
      frase: 'Troque peças e cores',
      arte: <Figura nome="m-castelo" />,
      aoEscolher: () => setPagina({ tela: 'prontos' }),
    },
  ] as const
  const [doZero, umPronto] = comecos
  const vaiParaOJogo = (id: string) =>
    porId.get(id)?.kind === 'model' && Boolean(adapter.studioOwned && adapter.onOpenStudio)
  const versaoNova = issues.some((issue) => issue.status === 'unsupported')
  const naoAbriram = versaoNova ? [] : issues
  const noJogoItem = noJogo ? porId.get(noJogo) : undefined

  return (
    <>
      <ExploradorGaleria
        ferramenta="molda"
        chrome={chrome}
        apoios={<FaiscaApoios />}
        itens={ready || failed ? assets.map(item) : null}
        falhou={failed && !ready}
        aoTentar={onRetry}
        comecos={comecos}
        aoFazerNovo={() => setPagina({ tela: 'oque' })}
        primeiraVez={{
          fala: 'Aqui você junta formas e faz coisas em 3D. Dá para girar e ver atrás!',
          itens: [
            { ...umPronto, frase: 'Troque peças e cores.', botao: 'Escolher um', principal: true },
            { ...doZero, frase: 'Uma mesa vazia e muitas formas.', botao: 'Começar' },
          ],
        }}
        opcoes={(alvo) => ({
          antes: vaiParaOJogo(alvo.id)
            ? [
                {
                  id: 'jogo',
                  icone: Blocks,
                  cor: 'azul',
                  titulo: 'Usar num jogo',
                  frase: 'Ele entra no Estúdio',
                  aoEscolher: () => setNoJogo(alvo.id),
                },
              ]
            : [],
        })}
        aoAbrir={onOpen}
        aoRenomear={async (id, nome) => {
          const name = arquivoLivre(nome, id)
          if (!name || (await gallery.getState().rename(id, name)) !== 'ok') throw new Error('nome')
        }}
        aoCopiar={async (id) => {
          const original = porId.get(id)
          const copia = original ? await gallery.getState().duplicate(id) : null
          if (!original || !copia) return null
          // A cópia do Molda ganha um nome técnico; na tela ela é "Carro azul 2".
          const name = arquivoLivre(
            nomeDaCopia(nomeNaTela(original.name), nomesEmUso, MOLDA_LIMITS.maxNameChars),
            copia.id,
          )
          if (name && name !== copia.name) await gallery.getState().rename(copia.id, name)
          return copia.id
        }}
        aoTirar={async (id) => {
          if (!(await onRemove(id, porId.get(id)?.name ?? id))) throw new Error('tirar')
        }}
        caixa={
          onRestore
            ? {
                marcas: removed,
                itens: removed.flatMap(({ itemId }) => {
                  const asset = porId.get(itemId)
                  return asset ? [item(asset)] : []
                }),
                aoTrazer: onRestore,
              }
            : null
        }
        nomesEmUso={nomesEmUso}
        nomeMax={MOLDA_LIMITS.maxNameChars}
        pagina={telaDoPasso()}
        sumiu={missingModel ? { aoEsquecer: () => forgetMissingModel?.() } : null}
        avisos={
          versaoNova ? (
            <VersaoNova ferramenta="molda" />
          ) : naoAbriram.length > 0 && recuperarFechada ? (
            <div className="fx-carta xg-aviso-fixo" role="status">
              <p>Tem criação guardada neste computador que ainda não abriu.</p>
              <Botao cor="branco" onClick={() => setRecuperarFechada(false)}>
                Ver quais
              </Botao>
            </div>
          ) : null
        }
        fim={
          adapter.onOpenCenarios ? (
            <CartaoQueLeva
              icone={Box}
              cor="cinza"
              titulo={COPY.gallery.openCenarios}
              frase="Monte um lugar inteiro com os seus modelos"
              aoTocar={adapter.onOpenCenarios}
            />
          ) : null
        }
      />

      {nomeando ? (
        <JanelaDoNome
          ferramenta="molda"
          titulo="Que nome vai ter?"
          figura={figuraDoNovo(nomeando)}
          tema={temaDoNovo(nomeando)}
          primeiros={nomeando.tipo === 'pronto' ? [nomeando.pronto.nome] : undefined}
          usados={nomesEmUso}
          botao={
            nomeando.tipo === 'pintura'
              ? 'Começar a pintar'
              : nomeando.tipo === 'ceu'
                ? 'Fazer o céu'
                : 'Começar a montar'
          }
          icone={Box}
          max={MOLDA_LIMITS.maxNameChars}
          largura="g"
          aoFechar={() => setNomeando(null)}
          aoGuardar={(nome) => void criar(nomeando, nome)}
        />
      ) : null}
      {criando ? (
        <TelaCheia
          titulo="Preparando a sua mesa"
          cor="teal"
          figura={figuraDoNovo(criando)}
          aoVoltar={() => setCriando(null)}
        />
      ) : null}
      {falha ? (
        <Janela
          pose="thinking"
          titulo="Não deu para criar o modelo agora."
          frase="Confira a internet e tente de novo. O nome que você escolheu ficou guardado."
          aoFechar={() => setFalha(null)}
          acoes={
            <>
              <Botao
                cor="teal"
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
          frase="Tire um modelo que você não usa mais. Ele espera 30 dias na caixa."
          aoFechar={() => setCheio(false)}
          acoes={
            <>
              <Botao
                cor="teal"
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
      {noJogoItem ? (
        <Janela
          figura={item(noJogoItem).figura}
          titulo="Ele já está esperando no Estúdio."
          frase="No jogo da mesa 3D, toque no + de Personagens e escolha Molda."
          aoFechar={() => setNoJogo(null)}
          acoes={
            <>
              <Botao cor="azul" icone={Blocks} onClick={() => adapter.onOpenStudio?.()}>
                Abrir o Estúdio
              </Botao>
              <Botao cor="branco" onClick={() => setNoJogo(null)}>
                Ficar no Molda
              </Botao>
            </>
          }
        />
      ) : null}
      {ready && naoAbriram.length > 0 && !recuperarFechada && !adulto ? (
        <Janela
          pose="speaking"
          titulo="Estas criações continuam guardadas."
          frase="Elas estão neste computador, mas não abriram agora. Um adulto pode ajudar."
          aoFechar={() => setRecuperarFechada(true)}
          acoes={
            <>
              <Botao
                cor="teal"
                icone={HeartHandshake}
                onClick={() => {
                  setRecuperarFechada(true)
                  setAdulto('Uma criação do Molda está guardada neste computador e não abriu.')
                }}
              >
                Chamar um adulto
              </Botao>
              <Botao cor="branco" onClick={() => setRecuperarFechada(true)}>
                Agora não
              </Botao>
            </>
          }
        >
          <ul className="xg-lista">
            {naoAbriram.map((issue) => (
              <li key={issue.id} className="xg-item">
                <span className="xg-figura xg-item__figura" aria-hidden>
                  <Figura nome="m-mesa3d" />
                </span>
                <span className="xg-item__texto">
                  <span className="sz-display">{nomeNaTela(issue.name)}</span>
                </span>
                <span className="xg-pilula" data-tom="aviso">
                  Só aqui
                </span>
              </li>
            ))}
          </ul>
        </Janela>
      ) : null}
      {adulto ? <JanelaDoAdulto motivo={adulto} aoFechar={() => setAdulto(null)} /> : null}
    </>
  )
}
