import type { AgeBand } from '@sistemazero/core/age-bands'
import { useExploradorHost } from '@sistemazero/ui/creator-gallery-band-host'
import { nomeDaCopia, type TemaDeNome } from '@sistemazero/ui/creator-gallery-band-nomes'
import {
  Botao,
  desde,
  EsperaCurta,
  Fechar,
  Janela,
  Lembrete,
  Linha,
  Lista,
  Recado,
  useChamarAdulto,
  ZappyDaCasa,
} from '@sistemazero/ui/kids'
import {
  type AvisoDaGaleria,
  type ComecoDaGaleria,
  Dizer,
  Galeria,
  type ItemDaGaleria,
} from '@sistemazero/ui/kids/galeria'
import { Blocks, Copy, Download, Gift, Mountain, Palette, Plus, Upload } from 'lucide-react'
import { type JSX, lazy, type ReactNode, Suspense, useEffect, useMemo, useState } from 'react'
import type { MoldaAssetSummary } from '../../core/assetSummary'
import { COPY } from '../../core/copy'
import type { MoldaReadIssue } from '../../core/documentReader'
import { MOLDA_LIMITS } from '../../core/limits'
import type { MoldaAssetKind } from '../../core/model'
import { normalizeAssetName, uniqueAssetName } from '../../core/names'
import type { GalleryPreviews } from '../../state/galleryPreviews'
import type { useMoldaModelMarks } from '../../state/modelMarks'
import { useMoldaApp } from '../appContext'
import { useMoldaHostChrome } from '../hostChrome'
import { naoAbre3D } from './abre-3d'
import { useBaixarTudo } from './baixar-tudo'
import type { PassoDeComecar } from './comecar-um-modelo'
import { CriacoesQueNaoAbriram } from './criacoes-que-nao-abriram'
import { useCriarUmModelo } from './criar-um-modelo'
import { useEnviosDoAdulto } from './envios-do-adulto'
import { ArteDoMolda, arteDoMolda } from './figuras'
import { nomeArrumado, nomeNaTela, nomeQueFalta } from './nomes'
import { ProgressiveThumb } from './ProgressiveThumb'
import { useTrazerUmModelo } from './trazer-um-modelo'

const comecar = async () => ({ default: (await import('./comecar-um-modelo')).ComecarUmModelo })
const ComecarUmModelo = lazy(comecar)

const TEMA: Readonly<Record<MoldaAssetKind, TemaDeNome>> = {
  model: 'modelo',
  texture: 'pintura',
  sky: 'ceu',
}

export interface PropsDaGaleriaDeModelos {
  faixa: AgeBand
  /** As criações à vista, da mais nova à mais antiga. */
  assets: readonly MoldaAssetSummary[]
  /** Todas as deste aparelho, com as tiradas: o nome delas segue em uso. */
  todas: readonly MoldaAssetSummary[]
  previews: GalleryPreviews
  pronta: boolean
  falhou: boolean
  /** Ainda chegam criações da conta. */
  buscando: boolean
  marcas: ReturnType<typeof useMoldaModelMarks>
  /** Criações que este aparelho guarda e não conseguiu abrir. */
  naoAbriram: readonly MoldaReadIssue[]
  apoios?: ReactNode
  onOpen: (id: string) => void
}

/**
 * "Meus modelos" nas sete faixas: a galeria comum com o que é do Molda. Quem lê a lista e aplica as
 * marcas é a `GalleryScreen`; aqui só se diz o que cada toque faz.
 */
export function GaleriaDeModelos({
  faixa,
  assets,
  todas,
  previews,
  pronta,
  falhou,
  buscando,
  marcas,
  naoAbriram,
  apoios,
  onOpen,
}: PropsDaGaleriaDeModelos): JSX.Element {
  const { adapter, gallery, persistence, missingModel, forgetMissingModel } = useMoldaApp()
  const alto = useMoldaHostChrome()
  const { pinta } = useExploradorHost()
  const chamarAdulto = useChamarAdulto()
  const jovem = desde(faixa, 'construtor')
  const faisca = faixa === 'faisca'
  const [comecando, setComecando] = useState<PassoDeComecar | null>(null)
  const [noJogo, setNoJogo] = useState<ItemDaGaleria | null>(null)
  const [aviso, setAviso] = useState<AvisoDaGaleria | null>(null)
  const [sem3D, setSem3D] = useState(false)
  const { chegada, esquecer } = useEnviosDoAdulto()
  const {
    trazer,
    trazendo,
    janelas: janelasDeTrazer,
  } = useTrazerUmModelo({
    faixa,
    avisar: setAviso,
  })
  const { baixar, andamento } = useBaixarTudo(assets, setAviso)
  const { criar, janelas: janelasDeCriar } = useCriarUmModelo({
    faixa,
    aoAbrir: onOpen,
    aoTerminar: () => setComecando(null),
  })
  useEffect(() => {
    setSem3D(naoAbre3D())
    // A janela de começar fica pronta antes do primeiro toque.
    void comecar().catch(() => undefined)
  }, [])

  const lido = jovem ? (nome: string) => nome : nomeNaTela
  const nomesEmUso = useMemo(
    () => new Set(todas.map((asset) => (jovem ? asset.name : nomeNaTela(asset.name)))),
    [todas, jovem],
  )
  const arquivos = useMemo(() => new Set(todas.map((asset) => asset.name)), [todas])
  const porId = useMemo(() => new Map(todas.map((asset) => [asset.id, asset])), [todas])
  const item = (asset: MoldaAssetSummary): ItemDaGaleria => ({
    id: asset.id,
    nome: lido(asset.name),
    updatedAt: asset.updatedAt,
    figura: (
      <span className="mld-na-mesa">
        <ProgressiveThumb summary={asset} previews={previews} fit="contain" />
      </span>
    ),
    selo: faisca ? (asset.kind === 'model' ? 'Modelo' : 'Outra criação') : undefined,
    tipo: COPY.kinds[asset.kind].title,
    palavras: COPY.kinds[asset.kind].title,
    tema: TEMA[asset.kind],
  })

  const renomear = async (id: string, nome: string) => {
    const name = uniqueAssetName(
      normalizeAssetName(nome) ?? 'meu-modelo',
      new Set(
        gallery
          .getState()
          .assets.filter((asset) => asset.id !== id)
          .map((asset) => asset.name),
      ),
    )
    if (!name || (await gallery.getState().rename(id, name)) !== 'ok')
      throw new Error('O nome não mudou.')
  }
  const abrirEstudio = adapter.studioOwned ? adapter.onOpenStudio : undefined
  const usarNumJogo = (alvo: ItemDaGaleria) =>
    faixa === 'explorador' && abrirEstudio && porId.get(alvo.id)?.kind === 'model'

  const comecarDoZero = () => {
    if (faisca) {
      setComecando(null)
      void criar({ tipo: 'modelo' }, 'meu-modelo')
    } else setComecando('oque')
  }
  const comecos: ComecoDaGaleria[] = jovem
    ? []
    : [
        {
          id: 'zero',
          icone: Plus,
          nome: faisca ? 'Montar' : 'Começar do zero',
          frase: faisca ? 'Junte peças e faça um modelo novo' : 'Você junta as formas',
          arte: <ArteDoMolda nome="m-mesa3d" />,
          aoEscolher: comecarDoZero,
        },
        {
          id: 'pronto',
          icone: Copy,
          nome: faisca ? 'Começar de um modelo' : 'Mudar um pronto',
          frase: faisca ? 'Um modelo pronto para mudar' : 'Troque peças e cores',
          arte: ['m-castelo', 'm-carro', 'm-arvore'].map((nome) => (
            <img key={nome} src={arteDoMolda(nome)} alt="" />
          )),
          claro: true,
          aoEscolher: () => setComecando('prontos'),
        },
      ]
  const arquivo = (grande = false) =>
    desde(faixa, 'inventor') ? (
      <Botao
        papel="outro"
        icone={Upload}
        grande={grande}
        ocupado={trazendo && 'Trazendo'}
        onClick={trazer}
      >
        {COPY.gallery.importJson}
      </Botao>
    ) : null
  const quantosChegaram = chegada
    ? jovem
      ? chegada.quantos === 1
        ? 'Chegou uma criação do seu responsável.'
        : `Chegaram ${chegada.quantos} criações do seu responsável.`
      : chegada.quantos === 1
        ? 'Chegou um modelo que um adulto mandou para você.'
        : `Chegaram ${chegada.quantos} modelos que um adulto mandou para você.`
    : ''

  return (
    <>
      <Galeria
        ferramenta="molda"
        faixa={faixa}
        alto={alto}
        apoios={apoios}
        itens={pronta || falhou ? assets.map(item) : null}
        falhou={falhou && !pronta}
        aoTentar={() => void gallery.getState().load()}
        comecos={comecos}
        aoComecar={comecarDoZero}
        trazer={
          <>
            {adapter.onOpenCenarios ? (
              <Botao
                papel="outro"
                icone={Mountain}
                title={COPY.gallery.cenariosHint}
                onClick={adapter.onOpenCenarios}
              >
                {COPY.gallery.openCenarios}
              </Botao>
            ) : null}
            {abrirEstudio ? (
              <Botao
                papel="outro"
                icone={Blocks}
                title={COPY.gallery.studioHint}
                onClick={abrirEstudio}
              >
                {COPY.gallery.openStudio}
              </Botao>
            ) : null}
          </>
        }
        arte={<ArteDoMolda nome="m-castelo" />}
        aoContinuar={(alvo) =>
          usarNumJogo(alvo) ? (
            <Botao papel="outro" grande icone={Blocks} onClick={() => setNoJogo(alvo)}>
              Usar num jogo
            </Botao>
          ) : null
        }
        opcoes={(alvo) =>
          usarNumJogo(alvo)
            ? {
                antes: [
                  {
                    id: 'jogo',
                    icone: Blocks,
                    cor: 'azul',
                    nome: 'Usar num jogo',
                    frase: 'Ele entra no Estúdio',
                    aoEscolher: () => setNoJogo(alvo),
                  },
                ],
              }
            : {}
        }
        filtros={
          jovem && assets.length
            ? [
                {
                  id: 'tipo',
                  rotulo: COPY.gallery.filterKind,
                  opcoes: [
                    { id: '', nome: COPY.gallery.filterAll },
                    ...(['model', 'texture', 'sky'] as const).map((tipo) => ({
                      id: tipo,
                      nome: COPY.kinds[tipo].plural,
                      mostra: (id: string) => porId.get(id)?.kind === tipo,
                    })),
                  ],
                },
              ]
            : []
        }
        aoAbrir={onOpen}
        aoRenomear={renomear}
        aoCopiar={async (id) => {
          const original = porId.get(id)
          const copia = original ? await gallery.getState().duplicate(id) : null
          if (!original || !copia) return null
          // A cópia ganha um nome técnico; até o Explorador ela é "Carro azul 2".
          if (!jovem)
            await renomear(
              copia.id,
              nomeDaCopia(nomeNaTela(original.name), nomesEmUso, MOLDA_LIMITS.maxNameChars),
            ).catch(() => undefined)
          return copia.id
        }}
        aoTirar={async (id) => {
          if (marcas.remove) await marcas.remove(id, porId.get(id)?.name ?? id)
          else if (!(await gallery.getState().remove(id)).ok) throw new Error('O modelo não saiu.')
        }}
        caixa={
          marcas.restore
            ? {
                marcas: marcas.tirados,
                itens: marcas.tirados.flatMap(({ itemId }) => {
                  const asset = porId.get(itemId)
                  return asset ? [item(asset)] : []
                }),
                aoTrazer: marcas.restore,
              }
            : null
        }
        nomesEmUso={nomesEmUso}
        nomeMax={MOLDA_LIMITS.maxNameChars}
        arrumarNome={jovem ? nomeArrumado : undefined}
        conferirNome={jovem ? nomeQueFalta : undefined}
        aviso={aviso}
        pe={andamento}
        arquivos={
          <>
            {assets.length ? (
              <Botao papel="outro" icone={Download} onClick={() => void baixar()}>
                {COPY.gallery.downloadAll}
              </Botao>
            ) : null}
            {arquivo()}
          </>
        }
        outroCaminho={arquivo(true) ?? undefined}
        sumiu={missingModel ? { aoEsquecer: () => forgetMissingModel?.() } : null}
        avisos={
          <>
            {chegada ? (
              <Lembrete
                icone={Gift}
                tom="mudou"
                ouvir={<Dizer frases={[quantosChegaram]} />}
                acoes={
                  <>
                    {chegada.abrir ? (
                      <Botao papel="outro" onClick={() => onOpen(chegada.abrir as string)}>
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
              <EsperaCurta cor="teal">Buscando as criações da sua conta</EsperaCurta>
            ) : null}
          </>
        }
        naoAbriram={
          naoAbriram.length ? (
            <CriacoesQueNaoAbriram
              issues={naoAbriram}
              persistence={persistence}
              crianca={!jovem}
              nomeDe={lido}
            />
          ) : null
        }
        fim={
          !jovem && adapter.onOpenCenarios ? (
            <Lista>
              <Linha
                como="button"
                icone={Mountain}
                cor="cinza"
                nome={COPY.gallery.openCenarios}
                frase="Monte um lugar inteiro com os seus modelos"
                onClick={adapter.onOpenCenarios}
              />
            </Lista>
          ) : null
        }
        pagina={
          sem3D && pronta && faixa === 'explorador' ? (
            <Recado
              daPagina
              falha
              titulo="Este computador não abre o 3D"
              figura={<ZappyDaCasa jeito="thinking" />}
              ouvir={
                <Dizer
                  frases={['Este computador não abre o 3D.', 'Seus modelos estão guardados.']}
                  rotulo="Ouvir o recado"
                />
              }
              acoes={
                <>
                  {chamarAdulto?.({})}
                  {pinta ? (
                    <Botao como="a" papel="outro" grande icone={Palette} href={pinta.href}>
                      Desenhar no Pinta
                    </Botao>
                  ) : null}
                </>
              }
            >
              Seus modelos estão guardados. Chame um adulto para tentar em outro computador.
            </Recado>
          ) : undefined
        }
      />
      {janelasDeTrazer}
      {janelasDeCriar ??
        (comecando ? (
          <Suspense fallback={null}>
            <ComecarUmModelo
              key={comecando}
              faixa={faixa}
              inicio={comecando}
              nomesNaTela={nomesEmUso}
              arquivos={arquivos}
              aoCriar={(nova, nome) => void criar(nova, nome)}
              onFechar={() => setComecando(null)}
            />
          </Suspense>
        ) : null)}
      {noJogo ? (
        <Janela
          titulo="Ele já está esperando no Estúdio"
          frase="No jogo da mesa 3D, toque no + de Personagens e escolha Molda."
          figura={<span className="kz-janela__foto">{noJogo.figura}</span>}
          figuraEhZappy={false}
          ouvir={
            <Dizer
              frases={[
                'Ele já está esperando no Estúdio.',
                'No jogo da mesa 3D, toque no mais de Personagens e escolha Molda.',
              ]}
            />
          }
          onFechar={() => setNoJogo(null)}
          acoes={(fechar) => (
            <>
              <Botao papel="seguir" grande icone={Blocks} onClick={() => abrirEstudio?.()}>
                {COPY.gallery.openStudio}
              </Botao>
              <Botao papel="outro" grande onClick={fechar}>
                Ficar no Molda
              </Botao>
            </>
          )}
        />
      ) : null}
    </>
  )
}
