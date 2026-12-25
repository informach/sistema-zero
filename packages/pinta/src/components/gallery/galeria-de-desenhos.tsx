import type { AgeBand } from '@sistemazero/core/age-bands'
import { CONSTRUTOR_FORMATO } from '@sistemazero/core/creations/named-versions'
import { nomeDaCopia } from '@sistemazero/ui/creator-gallery-band-nomes'
import {
  Botao,
  desde,
  EsperaCurta,
  Fechar,
  Foto,
  Janela,
  Lembrete,
  Linha,
  Lista,
} from '@sistemazero/ui/kids'
import {
  type AvisoDaGaleria,
  type ComecoDaGaleria,
  Dizer,
  EsperaCheia,
  Galeria,
  type ItemDaGaleria,
  JanelaDoZappy,
  useEscolherArquivo,
  VersaoNova,
} from '@sistemazero/ui/kids/galeria'
import {
  ArrowRight,
  Blocks,
  Brush,
  Copy,
  Download,
  FolderOpen,
  Gamepad2,
  Gift,
  Grid3x3,
  Image as ImageIcon,
  Map as MapIcon,
  Palette,
  Upload,
  User,
} from 'lucide-react'
import {
  type JSX,
  lazy,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { PintaWorkshopAsset } from '../../core/assetMemory'
import { COPY } from '../../core/copy'
import { matchesRoleFilter, matchesStyleFilter } from '../../core/filtros-da-galeria'
import { DRAWING_TITLE_MAX, drawingTitle } from '../../core/freeName'
import {
  assetStyle,
  isTilesetKind,
  normalizeAssetName,
  PINTA_LIMITS,
  pintaAssetDependencyIds,
} from '../../core/project'
import type { PintaInitialIntent } from '../../core/types'
import { decodeImageFile, IMPORT_ACCEPT, MAX_IMAGE_FILE_BYTES } from '../../import/decodeImage'
import type { RGBAImage } from '../../import/quantize'
import type { usePintaDrawingMarks } from '../../state/drawingMarks'
import { isRegionalGalleryCard, type PintaGalleryEntry } from '../../state/regionGalleryIndex'
import { usePintaApp, usePintaGallery } from '../appContext'
import { usePintaHostChrome } from '../hostChrome'
import { useBaixarDesenhos } from './baixar-desenhos'
import type { ComecoDoDesenho } from './comecar-um-desenho'
import { useCriarUmDesenho } from './criar-um-desenho'
import { DesenhoParaOJogo } from './desenho-para-o-jogo'
import { useEnviosDoAdulto } from './envios-do-adulto'
import { ArteDoPinta } from './figuras'
import { FotoDoDesenho } from './miniatura'
import { MudancasGuardadas } from './mudancas-guardadas'
import { nomeArrumado, nomeQueFalta } from './nomes'
import { PAPEL_DO_PEDIDO, papelDoDesenho } from './o-que-desenhar'
import { useTrazerUmDesenho } from './trazer-um-desenho'
import { useTrazerUmMapa } from './trazer-um-mapa'
import { useUsarNumJogo } from './usar-num-jogo'

const comecar = async () => ({ default: (await import('./comecar-um-desenho')).ComecarUmDesenho })
const ComecarUmDesenho = lazy(comecar)
// O conversor de cores só desce quando alguém traz uma foto.
const TrazerUmaFoto = lazy(async () => ({
  default: (await import('./trazer-uma-foto')).TrazerUmaFoto,
}))

const PAPEIS = ['sprite', 'background', 'tileset', 'tilemap'] as const
const ESTILOS = ['pixel', 'vector'] as const
const AVULSOS = { id: '', nome: COPY.gallery.looseSection, icone: Palette, cor: 'cinza' } as const

export interface PropsDaGaleriaDeDesenhos {
  faixa: AgeBand
  /** Os desenhos à vista, do mais novo ao mais antigo. */
  assets: readonly PintaGalleryEntry[]
  /** Todos os deste aparelho, com os tirados: o nome deles segue em uso. */
  todos: readonly PintaGalleryEntry[]
  pronta: boolean
  falhou: boolean
  /** Ainda chegam desenhos da conta. */
  buscando: boolean
  marcas: ReturnType<typeof usePintaDrawingMarks>
  /** Um desenho da conta foi feito num Pinta mais novo que este. */
  formatoNovo: boolean
  /** Há mudanças guardadas neste aparelho que não entraram na conta. */
  temMudancas: boolean
  /** O pedido do jogo do plano, consumido uma vez. */
  pedido: PintaInitialIntent | null
  aoTerminarOPedido: () => void
  apoios?: ReactNode
}

/**
 * "Meus desenhos" nas sete faixas: a galeria comum com o que é do Pinta. Quem lê a lista e aplica as
 * marcas é a `GalleryScreen`; aqui só se diz o que cada toque faz.
 */
export function GaleriaDeDesenhos({
  faixa,
  assets,
  todos,
  pronta,
  falhou,
  buscando,
  marcas,
  formatoNovo,
  temMudancas,
  pedido,
  aoTerminarOPedido,
  apoios,
}: PropsDaGaleriaDeDesenhos): JSX.Element {
  const { adapter, gallery, persistence, openAsset, missingDrawing, forgetMissingDrawing } =
    usePintaApp()
  const alto = usePintaHostChrome()
  const ultimoEstilo = usePintaGallery((state) => state.lastStyle)
  const recuperou = usePintaGallery((state) => state.recoveryNotice)
  const jovem = desde(faixa, 'construtor')
  const faisca = faixa === 'faisca'
  // Até o Construtor, trazer arquivo de fora é com o responsável, na área dele.
  const traz = desde(faixa, 'inventor') || (jovem && !CONSTRUTOR_FORMATO.grava)
  const [comecando, setComecando] = useState<ComecoDoDesenho | null>(null)
  const [foto, setFoto] = useState<RGBAImage | null>(null)
  const [fotoNao, setFotoNao] = useState<'grande' | 'outra' | null>(null)
  const [aviso, setAviso] = useState<AvisoDaGaleria | null>(null)
  const { chegada, esquecer } = useEnviosDoAdulto(pronta)
  const desenho = useTrazerUmDesenho({ faixa, avisar: setAviso })
  const mapa = useTrazerUmMapa(setAviso)
  const { baixarTudo, baixarVarios } = useBaixarDesenhos(setAviso)

  const porId = useMemo(() => new Map(todos.map((entry) => [entry.id, entry])), [todos])
  const inteiros = useMemo(
    () => new Map(todos.flatMap((e) => (isRegionalGalleryCard(e) ? [] : [[e.id, e] as const]))),
    [todos],
  )
  const findAsset = useCallback(
    (id: string): PintaWorkshopAsset | null => inteiros.get(id) ?? null,
    [inteiros],
  )
  const nomesEmUso = useMemo(
    () => new Set(todos.map((entry) => (jovem ? entry.name : drawingTitle(entry)))),
    [todos, jovem],
  )
  const { pode, usar, janelas: janelasDoJogo } = useUsarNumJogo(findAsset)
  const usarNumJogo = (id: string) => faixa === 'explorador' && pode(id)

  /** No Explorador, a tela do pedido continua embaixo da janela. */
  const terminar = () => {
    setComecando(null)
    if (pedido && jovem) aoTerminarOPedido()
  }
  const abrir = (id: string) => {
    if (pedido) aoTerminarOPedido()
    openAsset(id)
  }
  const { criar, janelas: janelasDeCriar } = useCriarUmDesenho({
    faixa,
    jogo: pedido?.projectRef,
    aoAbrir: abrir,
    aoTerminar: terminar,
  })
  useEffect(() => {
    // A janela de começar fica pronta antes do primeiro toque.
    void comecar().catch(() => undefined)
  }, [])
  useEffect(() => {
    if (!recuperou) return
    setAviso({ texto: recuperou, fala: recuperou })
    gallery.getState().acknowledgeRecovery()
  }, [gallery, recuperou])

  // O pedido do jogo. No Explorador ele tem a tela dele; do Construtor em diante, a janela de começar
  // já abre com o papel e o jeito marcados. O plano que não disse o papel pergunta como sempre.
  const papel = pedido?.artKind ? PAPEL_DO_PEDIDO[pedido.artKind] : undefined
  const estilo = pedido?.style && pedido.style !== 'either' ? pedido.style : undefined
  useEffect(() => {
    if (pedido && jovem) setComecando({ passo: 'jeito', papel, estilo })
  }, [pedido, jovem, papel, estilo])
  const daCrianca = papel ?? 'personagem'
  const fazerParaOJogo = () =>
    setComecando({
      passo: daCrianca === 'fase' ? 'pecas' : estilo ? 'tamanho' : 'jeito',
      papel: daCrianca,
      estilo,
    })

  const comecarDoZero = () => setComecando({ passo: jovem ? 'jeito' : 'oque' })
  const comecos: ComecoDaGaleria[] = jovem
    ? []
    : faisca
      ? [
          {
            id: 'zero',
            icone: Brush,
            nome: 'Desenhar',
            frase: 'Um personagem ou um cenário',
            arte: <ArteDoPinta nome="d-gato" />,
            aoEscolher: comecarDoZero,
          },
          {
            id: 'pronto',
            icone: Copy,
            nome: 'Começar de um modelo',
            frase: 'Um desenho pronto para mudar',
            arte: artes('d-dragao', 'd-peixe', 'd-castelo'),
            claro: true,
            aoEscolher: () => setComecando({ passo: 'prontos' }),
          },
        ]
      : [
          {
            id: 'personagem',
            icone: User,
            nome: 'Um personagem',
            frase: 'Para andar no seu jogo',
            arte: <ArteDoPinta nome="d-gatoheroi" />,
            aoEscolher: () => setComecando({ passo: 'jeito', papel: 'personagem' }),
          },
          {
            id: 'lugar',
            icone: ImageIcon,
            nome: 'Um lugar',
            frase: 'O fundo do seu jogo',
            arte: <ArteDoPinta nome="d-castelo" />,
            aoEscolher: () => setComecando({ passo: 'jeito', papel: 'lugar' }),
          },
          {
            id: 'pronto',
            icone: Copy,
            nome: 'Mudar um pronto',
            frase: 'Troque cores e partes',
            arte: artes('d-monstro', 'd-slime', 'd-nave'),
            claro: true,
            aoEscolher: () => setComecando({ passo: 'prontos' }),
          },
        ]

  const temJogos = assets.some((entry) => entry.projectRef)
  const item = (entry: PintaGalleryEntry): ItemDaGaleria => {
    const tipo = COPY.kinds[entry.kind].title
    const jeito = entry.kind === 'tilemap' ? 'pixel' : (assetStyle(entry.kind) ?? 'pixel')
    const papelDele = papelDoDesenho(entry.kind)
    return {
      id: entry.id,
      nome: jovem ? entry.name : drawingTitle(entry),
      updatedAt: entry.updatedAt,
      figura: <FotoDoDesenho asset={entry} findAsset={findAsset} />,
      selo: faisca ? (SELO[papelDele] ?? 'Outro desenho') : undefined,
      tipo: `${tipo}, ${COPY.styles[jeito].title.toLocaleLowerCase('pt-BR')}`,
      palavras: [tipo, entry.projectRef?.name].filter(Boolean).join(' '),
      ...(temJogos
        ? {
            grupo: entry.projectRef
              ? {
                  id: entry.projectRef.id,
                  nome: `Do jogo “${entry.projectRef.name}”`,
                  icone: Gamepad2,
                  cor: 'azul' as const,
                }
              : AVULSOS,
          }
        : {}),
      tema: papelDele,
    }
  }
  /** Os mapas e os conjuntos que usam este desenho: sem ele, eles quebram. */
  const quemUsa = (id: string): PintaGalleryEntry[] =>
    assets.filter((entry) =>
      isRegionalGalleryCard(entry)
        ? entry.dependencies.includes(id)
        : entry.id !== id && pintaAssetDependencyIds(entry).includes(id),
    )

  const { escolher: escolherFoto, campo: campoDaFoto } = useEscolherArquivo({
    nome: 'pinta-foto',
    rotulo: COPY.gallery.importImage,
    aceita: IMPORT_ACCEPT,
    onArquivo: async (arquivo) => {
      if (arquivo.size > MAX_IMAGE_FILE_BYTES) return setFotoNao('grande')
      const lida = await decodeImageFile(arquivo).catch(() => null)
      if (lida) setFoto(lida)
      else setFotoNao('outra')
    },
  })
  const trazerArquivo = (grande = false) =>
    traz ? (
      <Botao
        papel="outro"
        icone={Upload}
        grande={grande}
        ocupado={desenho.trazendo && 'Trazendo'}
        onClick={desenho.trazer}
      >
        Trazer um arquivo
      </Botao>
    ) : null

  const deQuem = jovem ? 'do seu responsável' : 'que um adulto mandou para você'
  const quantosChegaram =
    chegada?.quantos === 1
      ? `Chegou um desenho ${deQuem}.`
      : `Chegaram ${chegada?.quantos} desenhos ${deQuem}.`

  return (
    <>
      <Galeria
        ferramenta="pinta"
        faixa={faixa}
        alto={alto}
        apoios={apoios}
        itens={pronta || falhou ? assets.map(item) : null}
        falhou={falhou && !pronta}
        aoTentar={() => void gallery.getState().load()}
        comecos={comecos}
        aoComecar={comecarDoZero}
        trazer={
          traz ? (
            <Botao papel="outro" icone={ImageIcon} onClick={escolherFoto}>
              {COPY.gallery.importImage}
            </Botao>
          ) : null
        }
        arte={<ArteDoPinta nome="d-gatoheroi" />}
        aoContinuar={({ id }) =>
          usarNumJogo(id) ? (
            <Botao papel="outro" grande icone={Blocks} onClick={() => void usar(id)}>
              Usar num jogo
            </Botao>
          ) : null
        }
        opcoes={({ id }) =>
          usarNumJogo(id)
            ? {
                antes: [
                  {
                    id: 'jogo',
                    icone: Blocks,
                    cor: 'azul',
                    nome: 'Usar num jogo',
                    frase: 'Ele entra no Estúdio',
                    aoEscolher: () => usar(id),
                  },
                ],
              }
            : {}
        }
        presa={({ id }) => quemUsa(id).length > 0}
        janelaDaPresa={({ id, figura }, { fechar, copiar }) => (
          <DesenhoPreso
            jovem={jovem}
            figura={figura}
            usos={quemUsa(id)}
            findAsset={findAsset}
            onFechar={fechar}
            onCopiar={copiar}
          />
        )}
        filtros={
          jovem && assets.length
            ? [
                {
                  id: 'estilo',
                  rotulo: COPY.gallery.filterStyle,
                  opcoes: [
                    { id: '', nome: 'Todos os estilos' },
                    ...ESTILOS.map((qual) => ({
                      id: qual,
                      nome: COPY.styles[qual].title,
                      mostra: (id: string) => {
                        const entry = porId.get(id)
                        return entry ? matchesStyleFilter(entry, qual) : false
                      },
                    })),
                  ],
                },
                {
                  id: 'tipo',
                  rotulo: COPY.gallery.filterRole,
                  opcoes: [
                    { id: '', nome: COPY.gallery.filterAll },
                    ...PAPEIS.map((qual) => ({
                      id: qual,
                      nome: COPY.gallery.filterRoles[qual],
                      mostra: (id: string) => {
                        const entry = porId.get(id)
                        return entry ? matchesRoleFilter(entry, qual) : false
                      },
                    })),
                  ],
                },
              ]
            : []
        }
        aoAbrir={openAsset}
        aoRenomear={async (id, nome) => {
          const store = gallery.getState()
          const mudou = jovem
            ? await store.rename(id, normalizeAssetName(nome) ?? nome)
            : await store.retitle(id, nome)
          if (!mudou) throw new Error('O nome não mudou.')
        }}
        aoCopiar={async (id) => {
          const original = porId.get(id)
          if (!original) return null
          const copia = await gallery
            .getState()
            .duplicate(
              id,
              jovem
                ? undefined
                : nomeDaCopia(drawingTitle(original), nomesEmUso, DRAWING_TITLE_MAX),
            )
          return copia?.id ?? null
        }}
        aoTirar={async (id) => {
          const nome = porId.get(id)?.name ?? id
          if (marcas.remove) await marcas.remove(id, nome)
          else if (!(await gallery.getState().remove(id))) throw new Error('O desenho não saiu.')
        }}
        caixa={
          marcas.restore
            ? {
                marcas: marcas.tirados,
                itens: marcas.tirados.flatMap(({ itemId }) => {
                  const entry = porId.get(itemId)
                  return entry ? [item(entry)] : []
                }),
                aoTrazer: marcas.restore,
              }
            : null
        }
        nomesEmUso={nomesEmUso}
        nomeMax={jovem ? PINTA_LIMITS.maxNameChars : DRAWING_TITLE_MAX}
        arrumarNome={jovem ? nomeArrumado : undefined}
        conferirNome={jovem ? nomeQueFalta : undefined}
        aviso={aviso}
        baixarVarias={baixarVarios}
        arquivos={
          <>
            {assets.length ? (
              <Botao papel="outro" icone={Download} onClick={() => void baixarTudo()}>
                {COPY.gallery.downloadAll}
              </Botao>
            ) : null}
            {trazerArquivo()}
            {traz ? (
              <Botao
                papel="outro"
                icone={MapIcon}
                ocupado={mapa.trazendo && 'Trazendo'}
                onClick={mapa.trazer}
              >
                {COPY.scene.trazerMapa}
              </Botao>
            ) : null}
          </>
        }
        outroCaminho={trazerArquivo(true) ?? undefined}
        sumiu={missingDrawing ? { aoEsquecer: () => forgetMissingDrawing?.() } : null}
        avisos={
          <>
            {formatoNovo ? <VersaoNova ferramenta="pinta" crianca={!jovem} /> : null}
            {temMudancas ? (
              <MudancasGuardadas
                crianca={!jovem}
                assets={assets}
                findAsset={findAsset}
                avisar={setAviso}
              />
            ) : null}
            {chegada ? (
              <Lembrete
                icone={Gift}
                tom="mudou"
                ouvir={<Dizer frases={[quantosChegaram]} />}
                acoes={
                  <>
                    {chegada.abrir ? (
                      <Botao papel="outro" onClick={() => openAsset(chegada.abrir as string)}>
                        Ver
                      </Botao>
                    ) : null}
                    <Fechar rotulo="Fechar o aviso" onClick={esquecer} />
                  </>
                }
              >
                {quantosChegaram}
              </Lembrete>
            ) : null}
            {buscando && !alto?.status ? (
              <EsperaCurta cor="roxo">Buscando os desenhos da sua conta</EsperaCurta>
            ) : null}
          </>
        }
        fim={
          faixa === 'explorador' ? (
            <Lista>
              <Linha
                como="button"
                icone={Grid3x3}
                cor="verde"
                nome="Quer fazer o chão ou uma fase?"
                frase="Peças de grama e pedra para montar o caminho"
                onClick={comecarDoZero}
              />
            </Lista>
          ) : null
        }
        pagina={
          pedido && faixa === 'explorador' ? (
            <DesenhoParaOJogo
              faixa={faixa}
              jogo={pedido.projectRef.name}
              papel={daCrianca}
              meus={assets.filter(
                (entry): entry is PintaWorkshopAsset =>
                  !isRegionalGalleryCard(entry) && papelDoDesenho(entry.kind) === daCrianca,
              )}
              apoios={apoios}
              findAsset={findAsset}
              aoJogo={adapter.taskSession?.onReturnToPlan ?? adapter.onOpenStudio}
              aoDesenhar={fazerParaOJogo}
              aoMudarUmPronto={() => setComecando({ passo: 'prontos', papel: daCrianca })}
              // Na missão, o painel ao lado liga o desenho aberto ao plano.
              aoUsar={(id) => (adapter.taskSession || !pode(id) ? abrir(id) : void usar(id))}
              aoVoltar={aoTerminarOPedido}
            />
          ) : undefined
        }
      />
      {traz ? campoDaFoto : null}
      {desenho.janelas}
      {mapa.janelas}
      {janelasDoJogo}
      {janelasDeCriar ??
        (comecando ? (
          <Suspense fallback={null}>
            <ComecarUmDesenho
              key={`${comecando.passo}-${comecando.papel}`}
              faixa={faixa}
              comeco={comecando}
              jogo={pedido?.projectRef.name ?? null}
              conjuntos={todos.filter(
                (entry) => !isRegionalGalleryCard(entry) && isTilesetKind(entry),
              )}
              ultimoEstilo={ultimoEstilo}
              // O cenário grande só existe no armazenamento da oficina, e fora do pedido do jogo.
              mundos={
                !persistence.workshopReader || pedido
                  ? 'nenhum'
                  : (persistence.nativeWriterVersion ?? 0) >= 9
                    ? 'todos'
                    : 'gigante'
              }
              folha={adapter.newDrawingSize}
              nomesNaTela={nomesEmUso}
              aoCriar={(novo, nome) => void criar(novo, nome)}
              onFechar={terminar}
            />
          </Suspense>
        ) : null)}
      {foto ? (
        <Suspense
          fallback={
            <EsperaCheia titulo="Preparando a sua foto" cor="roxo" aoVoltar={() => setFoto(null)} />
          }
        >
          <TrazerUmaFoto
            faixa={faixa}
            foto={foto}
            nomesNaTela={nomesEmUso}
            avisar={setAviso}
            onFechar={() => setFoto(null)}
          />
        </Suspense>
      ) : null}
      {fotoNao ? (
        <JanelaDoZappy
          titulo={
            fotoNao === 'grande' ? 'Esta imagem é grande demais' : 'Não deu para abrir esta imagem'
          }
          frase={
            fotoNao === 'grande'
              ? `Escolha uma imagem de até ${MAX_IMAGE_FILE_BYTES / (1024 * 1024)} MB.`
              : 'Escolha uma imagem PNG ou JPG.'
          }
          alerta
          onFechar={() => setFotoNao(null)}
          acoes={(fechar) => (
            <>
              <Botao
                papel="denovo"
                grande
                icone={FolderOpen}
                onClick={() => {
                  setFotoNao(null)
                  escolherFoto()
                }}
              >
                Escolher outra
              </Botao>
              <Botao papel="outro" grande onClick={fechar}>
                Agora não
              </Botao>
            </>
          )}
        />
      ) : null}
    </>
  )
}

const TIRE_ANTES =
  'Antes de tirar este conjunto, tire os mapas abaixo ou crie versões deles com outras peças.'
const SELO: Partial<Record<ReturnType<typeof papelDoDesenho>, string>> = {
  personagem: 'Personagem',
  lugar: 'Cenário',
}
const artes = (...nomes: readonly string[]) =>
  nomes.map((nome) => <ArteDoPinta key={nome} nome={nome} />)

/** Tirar este desenho deixaria um mapa sem as peças dele: a janela mostra qual. */
function DesenhoPreso({
  jovem,
  figura,
  usos,
  findAsset,
  onFechar,
  onCopiar,
}: {
  jovem: boolean
  figura: ReactNode
  usos: readonly PintaGalleryEntry[]
  findAsset: (id: string) => PintaWorkshopAsset | null
  onFechar: () => void
  onCopiar: () => void
}): JSX.Element {
  const uso = usos[0]
  if (jovem)
    return (
      <Janela
        titulo={COPY.gallery.removeTilesetTitle}
        frase={TIRE_ANTES}
        ouvir={<Dizer frases={[COPY.gallery.removeTilesetTitle, TIRE_ANTES]} />}
        onFechar={onFechar}
        acoes={(fechar) => (
          <Botao papel="outro" grande onClick={fechar}>
            Entendi
          </Botao>
        )}
      >
        <ul className="pin-usos">
          {usos.map((entry) => (
            <li key={entry.id} className="kz-carta kz-item">
              <Foto src={null} figura={<FotoDoDesenho asset={entry} findAsset={findAsset} />} />
              <span className="kz-item__texto">
                <b className="kz-nome">{entry.name}</b>
                <span className="kz-apoio">{COPY.kinds[entry.kind].title}</span>
              </span>
            </li>
          ))}
        </ul>
      </Janela>
    )
  return (
    <Janela
      titulo="Este desenho está numa fase sua"
      frase={
        uso
          ? `A fase “${drawingTitle(uso)}” usa este desenho. Ele fica aqui para ela não quebrar.`
          : undefined
      }
      figura={
        <span className="pin-preso">
          <span className="kz-janela__foto">{figura}</span>
          {uso ? (
            <>
              <ArrowRight aria-hidden />
              <span className="kz-janela__foto">
                <FotoDoDesenho asset={uso} findAsset={findAsset} />
              </span>
            </>
          ) : null}
        </span>
      }
      figuraEhZappy={false}
      ouvir={
        <Dizer
          frases={['Este desenho está numa fase sua.', 'Ele fica aqui para ela não quebrar.']}
        />
      }
      onFechar={onFechar}
      acoes={(fechar) => (
        <>
          <Botao papel="outro" grande icone={Copy} onClick={onCopiar}>
            Fazer uma cópia
          </Botao>
          <Botao papel="outro" grande onClick={fechar}>
            Entendi
          </Botao>
        </>
      )}
    />
  )
}
