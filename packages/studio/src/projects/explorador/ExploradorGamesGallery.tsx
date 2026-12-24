import { isStudioCreationRefusal } from '@sistemazero/core/studio/creation-refusal'
import type { MarcaTirada } from '@sistemazero/ui/creator-gallery-band-caixa'
import {
  Botao,
  CartaoQueLeva,
  type EscolhaComFigura,
  Escolhas,
  Janela,
  JanelaDoAdulto,
  LinhaDaJanela,
  ProntoParaMudar,
  Recado,
  TelaCheia,
  Topo,
} from '@sistemazero/ui/creator-gallery-band-explorador'
import {
  ExploradorGaleria,
  type ItemDaGaleria,
  type OpcaoDoItem,
} from '@sistemazero/ui/creator-gallery-band-explorador-galeria'
import { JanelaDoNome } from '@sistemazero/ui/creator-gallery-band-explorador-nome'
import { useExploradorHost } from '@sistemazero/ui/creator-gallery-band-host'
import {
  Archive,
  Blocks,
  BookOpen,
  Copy,
  Download,
  Folder,
  Gamepad2,
  HeartHandshake,
  Lightbulb,
  Megaphone,
  Monitor,
  Play,
  Plus,
  RefreshCw,
  Upload,
} from '@sistemazero/ui/creator-gallery-band-icones'
import { nomeDaCopia, type TemaDeNome } from '@sistemazero/ui/creator-gallery-band-nomes'
import {
  type JSX,
  lazy,
  type ReactNode,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  ImportButton,
  type ImportButtonHandle,
  type ImportButtonProps,
  type ImportButtonResult,
} from '../../components/projects/ImportButton'
import { prefetchMode } from '../../modes/lazyModes'
import type { ProjectSummary } from '../../state/projectListStorage'
import { captureProjectStorageScope } from '../../state/projectStorageRuntime'
import { useStudioHostChrome } from '../../studio/host-chrome'
import { type FaiscaGamePlace, readFaiscaPlaces } from '../faisca/faiscaPlace'
import { type ExploradorModel, exploradorModelsAvailable } from './exploradorModels'

const LazyVerPronto = lazy(async () => ({ default: (await import('./ExploradorPlay')).VerPronto }))
const LazySoJogar = lazy(async () => ({ default: (await import('./ExploradorPlay')).SoJogar }))

const FIGURAS = '/ilustra/explorador'
const Figura = ({ nome }: { nome: string }): JSX.Element => (
  <img src={`${FIGURAS}/${nome}.svg`} alt="" />
)

/** Um jogo novo da Cena Viva, de outro motor ou a partir de um pronto. */
type JogoNovo =
  | { tipo: 'cena'; palco: '2d' | '3d' }
  | { tipo: 'motor'; extensao: string }
  | { tipo: 'pronto'; model: ExploradorModel }

type Pagina = 'onde' | 'prontos' | 'tipos' | null

/** No celular o jogo abre para jogar; montar blocos pede uma tela maior. */
const noCelular = () => globalThis.matchMedia?.('(width < 40rem)').matches === true

export interface ExploradorGamesGalleryProps {
  projects: ProjectSummary[] | null
  failed: boolean
  onRetry: () => void
  onOpenProject: (projectId: string) => void
  /** A Cena Viva pode nascer aqui (palco, mesa e prontos). */
  stageChoice: boolean
  grantedBlockIds: readonly string[] | undefined
  /** Os motores que a criança já pode escolher em "Outros tipos de jogo". */
  engines: readonly string[]
  onCreateStage: (palco: '2d' | '3d', name: string) => Promise<void>
  onCreateEngine: (extensionId: string, name: string) => Promise<void>
  onCreateFromModel: (model: ExploradorModel, name: string) => Promise<void>
  /** O que mais a criança tem liberado (Python, projetos prontos): a janela de sempre. */
  onMoreWays: (() => void) | null
  takenNames: ReadonlySet<string>
  onChanged: (id?: string) => void
  onRemove: ((id: string, name: string) => Promise<void>) | null
  removed: readonly MarcaTirada[]
  /** Os jogos tirados que ainda estão neste aparelho. */
  removedProjects: readonly ProjectSummary[]
  onRestore: ((id: string) => Promise<void>) | null
  importing: Omit<ImportButtonProps, 'ref' | 'hidden' | 'onImported' | 'onResult'>
  apoios?: ReactNode
}

const TEMA: Readonly<Record<FaiscaGamePlace, TemaDeNome>> = {
  palco: 'palco',
  mesa: 'mesa',
  outro: 'jogo',
}

const ONDE = 'Onde vai ser o seu jogo?'
const NOME_DO_LUGAR = { '2d': 'No palco', '3d': 'Na mesa 3D' } as const

const RECUSAS: Readonly<Record<string, { titulo: string; frase: string }>> = {
  'projects.importNotJson': {
    titulo: 'Este arquivo não é um jogo do Estúdio.',
    frase: 'Nada mudou nos seus jogos. Peça para um adulto procurar o arquivo certo.',
  },
  'projects.importRefused.newer': {
    titulo: 'Este jogo foi feito numa versão mais nova.',
    frase: 'Atualize a página e tente trazer de novo.',
  },
  'projects.importRefused.tooBig': {
    titulo: 'Este arquivo é grande demais.',
    frase: 'Nada mudou nos seus jogos. Chame um adulto para ajudar.',
  },
  'projects.importRefused.blocks': {
    titulo: 'Falta uma parte deste arquivo.',
    frase: 'Nada mudou nos seus jogos. Peça para um adulto baixar o jogo de novo.',
  },
  'projects.importRefused.parts': {
    titulo: 'Falta uma parte deste arquivo.',
    frase: 'Nada mudou nos seus jogos. Peça para um adulto baixar o jogo de novo.',
  },
}
const RECUSA_GERAL = {
  titulo: 'Não deu para trazer o jogo agora.',
  frase: 'Nada mudou nos seus jogos. Confira a internet e tente de novo.',
}

/** Só o JavaScript de blocos roda sem pedir nada à plataforma. */
const jogaAqui = (summary: ProjectSummary) =>
  summary.programmingLanguage === 'javascript' && summary.kind !== 'pro'
const precisaDeAjuda = (summary: ProjectSummary) =>
  Boolean(summary.migrationPending || summary.hasPreservedEdit || summary.hasRetainedLegacySource)

/**
 * "Meus jogos" do Explorador (7 e 8 anos, proposta de 24/12/2026): a galeria comum das quatro
 * ferramentas com os começos do Estúdio, os prontos para mudar, "Só jogar" e o trazer de um
 * arquivo. A gravação continua nos caminhos de sempre da `ProjectList`.
 */
export function ExploradorGamesGallery({
  projects,
  failed,
  onRetry,
  onOpenProject,
  stageChoice,
  grantedBlockIds,
  engines,
  onCreateStage,
  onCreateEngine,
  onCreateFromModel,
  onMoreWays,
  takenNames,
  onChanged,
  onRemove,
  removed,
  removedProjects,
  onRestore,
  importing,
  apoios,
}: ExploradorGamesGalleryProps): JSX.Element {
  const chrome = useStudioHostChrome()
  const { mural, cursos } = useExploradorHost()
  const [pagina, setPagina] = useState<Pagina>(null)
  const [nomeando, setNomeando] = useState<JogoNovo | null>(null)
  const [criando, setCriando] = useState<JogoNovo | null>(null)
  const [falha, setFalha] = useState<{ jogo: JogoNovo; nome: string; recusado: boolean } | null>(
    null,
  )
  const [vendo, setVendo] = useState<ExploradorModel | null>(null)
  const [jogando, setJogando] = useState<ProjectSummary | null>(null)
  /** O jogo aberto no celular, antes de jogar ou de mudar os blocos. */
  const [aberto, setAberto] = useState<ProjectSummary | null>(null)
  const [antigo, setAntigo] = useState<ProjectSummary | null>(null)
  const [adulto, setAdulto] = useState<string | null>(null)
  const [trazendo, setTrazendo] = useState(false)
  const [chegada, setChegada] = useState<ImportButtonResult | null>(null)
  const importador = useRef<ImportButtonHandle | null>(null)
  const montada = useRef(true)
  useEffect(() => {
    montada.current = true
    return () => {
      montada.current = false
    }
  }, [])
  const prontos = useMemo(
    () => (stageChoice ? exploradorModelsAvailable(grantedBlockIds) : []),
    [stageChoice, grantedBlockIds],
  )

  // O lugar de cada jogo (o tema das sugestões de nome), só da partição de blocos.
  const chaveDosLugares = (projects ?? []).map((p) => `${p.id}:${p.updatedAt}`).join('|')
  const [lugares, setLugares] = useState<ReadonlyMap<string, FaiscaGamePlace>>(new Map())
  // biome-ignore lint/correctness/useExhaustiveDependencies: a chave resume `projects`.
  useEffect(() => {
    if (!projects?.length) return
    let viva = true
    void readFaiscaPlaces(projects, captureProjectStorageScope()).then((achados) => {
      if (viva) setLugares(achados)
    })
    return () => {
      viva = false
    }
  }, [chaveDosLugares])

  const figuraDe = (summary: ProjectSummary) => {
    if (summary.thumbDataUrl)
      return <img src={summary.thumbDataUrl} alt="" width={640} height={400} loading="lazy" />
    const lugar = lugares.get(summary.id)
    return (
      <Figura nome={lugar === 'mesa' ? 'm-mesa3d' : lugar === 'outro' ? 'd-fase' : 'v-palco'} />
    )
  }
  const item = (summary: ProjectSummary): ItemDaGaleria => {
    const figura = figuraDe(summary)
    return {
      id: summary.id,
      nome: summary.name,
      updatedAt: summary.updatedAt,
      figura,
      tema: TEMA[lugares.get(summary.id) ?? 'palco'],
      aoPreparar: () => prefetchMode(summary.mode, summary.programmingLanguage),
      ...(precisaDeAjuda(summary)
        ? {
            cartao: (
              <>
                <span className="xg-figura" aria-hidden>
                  {figura}
                </span>
                <div className="xg-cartao__linha">
                  <h3 className="sz-display">{summary.name}</h3>
                </div>
                <p className="xg-cartao__passo">Este jogo é antigo.</p>
                <Botao cor="branco" cheio onClick={() => setAntigo(summary)}>
                  Ver o que fazer
                </Botao>
              </>
            ),
          }
        : {}),
    }
  }
  const porId = new Map((projects ?? []).map((summary) => [summary.id, summary]))
  const abrir = (id: string) => {
    const summary = porId.get(id)
    if (summary && jogaAqui(summary) && noCelular()) setAberto(summary)
    else onOpenProject(id)
  }

  const figuraDoNovo = (jogo: JogoNovo) =>
    jogo.tipo === 'pronto' ? (
      <img src={jogo.model.figura} alt="" />
    ) : (
      <Figura
        nome={jogo.tipo === 'motor' ? 'd-fase' : jogo.palco === '3d' ? 'm-mesa3d' : 'v-palco'}
      />
    )
  const temaDoNovo = (jogo: JogoNovo): TemaDeNome =>
    jogo.tipo === 'motor' ? 'jogo' : jogo.tipo === 'cena' && jogo.palco === '3d' ? 'mesa' : 'palco'

  const criar = async (jogo: JogoNovo, nome: string) => {
    setNomeando(null)
    setFalha(null)
    setCriando(jogo)
    try {
      if (jogo.tipo === 'cena') await onCreateStage(jogo.palco, nome)
      else if (jogo.tipo === 'motor') await onCreateEngine(jogo.extensao, nome)
      else await onCreateFromModel(jogo.model, nome)
      // O jogo criado abre: a tela cheia fica até o editor entrar no lugar da galeria.
    } catch (error) {
      if (!montada.current) return
      setCriando(null)
      setFalha({ jogo, nome, recusado: isStudioCreationRefusal(error) })
    }
  }

  const comecarDoZero = () => {
    if (stageChoice) setPagina('onde')
    else if (engines.length) setPagina('tipos')
    else onMoreWays?.()
  }
  const doZero = {
    id: 'zero',
    cor: 'roxo',
    icone: Plus,
    titulo: 'Começar do zero',
    frase: 'Palco vazio, você monta',
    arte: <Figura nome="v-palco" />,
    aoEscolher: comecarDoZero,
  } as const
  const umPronto = {
    id: 'pronto',
    cor: 'verde',
    icone: Copy,
    titulo: 'Mudar um pronto',
    frase: 'Já funciona. Troque uma parte',
    arte: <Figura nome="v-luz" />,
    aoEscolher: () => setPagina('prontos'),
  } as const

  const baixar = async (id: string) => {
    const [{ loadSanitizedProjectById }, { downloadProjectAsJSON }] = await Promise.all([
      import('../../state/projectStore'),
      import('../../export/download'),
    ])
    const projeto = await loadSanitizedProjectById(id)
    if (projeto) downloadProjectAsJSON(projeto)
  }

  const doAntigo = async (acao: 'copia' | 'arquivo', summary: ProjectSummary) => {
    setAntigo(null)
    try {
      const copias = await import('../../project-migrations/localBackups')
      if (acao === 'copia') {
        const copia = await copias.restorePreservedProject(summary.id)
        if (!copia) {
          setAdulto(
            'Este jogo antigo não tem uma cópia guardada para trazer. Ele continua guardado inteiro.',
          )
          return
        }
        onChanged(copia.id)
        return
      }
      const { triggerDownload } = await import('../../export/download')
      const texto = await copias.exportPreservedProjectRecords(summary.id)
      triggerDownload(
        new Blob([texto], { type: 'application/json' }),
        `${summary.id.replace(/[^\w-]+/g, '_')}.preservado.json`,
      )
    } catch (error) {
      console.error('[studio] jogo antigo', error)
      setAdulto('Não deu para abrir o jogo antigo agora. Ele continua guardado inteiro.')
    }
  }

  const voltarParaJogos = { rotulo: 'Voltar para Meus jogos', aoVoltar: () => setPagina(null) }
  const lugaresDoJogo: EscolhaComFigura[] = [
    {
      id: '2d',
      cor: 'azul',
      titulo: 'No palco',
      frase: 'Os personagens andam na tela',
      arte: <Figura nome="v-palco" />,
    },
    {
      id: '3d',
      cor: 'teal',
      titulo: 'Na mesa 3D',
      frase: 'Eles sobem, descem e voam',
      arte: <Figura nome="m-mesa3d" />,
    },
    {
      id: 'outro',
      cor: 'roxo',
      titulo: 'Outro jogo',
      frase: 'Pular, correr e juntar',
      arte: <Figura nome="d-fase" />,
    },
  ]
  const tipos: EscolhaComFigura[] = (
    [
      ['game-2d', 'Jogo 2D', 'Pular, correr e juntar moedas.', 'd-fase', 'roxo', 'do Jogo 2D'],
      ['game-3d', 'Jogo 3D', 'Correr, dirigir e voar em 3D.', 'm-carro', 'teal', 'do 3D'],
      ['world-3d', 'Mundo 3D', 'Um mundo inteiro para andar.', 'm-castelo', 'verde', 'do mundo'],
    ] as const
  ).map(([id, titulo, frase, figura, cor, blocos]) => {
    const fechada = !engines.includes(id)
    return {
      id,
      cor,
      titulo,
      frase: fechada ? `Abre quando você ganhar os blocos ${blocos}.` : frase,
      arte: <Figura nome={figura} />,
      fechada,
    }
  })

  const telaDosPassos =
    pagina === 'onde' ? (
      <>
        <Topo
          titulo={ONDE}
          fala={[ONDE, ...lugaresDoJogo.flatMap((l) => [`${l.titulo}.`, l.frase])]}
          voltar={voltarParaJogos}
          focar
        />
        <Escolhas
          rotulo={ONDE}
          itens={lugaresDoJogo}
          aoEscolher={(id) => {
            if (id === 'outro') setPagina('tipos')
            else setNomeando({ tipo: 'cena', palco: id as '2d' | '3d' })
          }}
        />
      </>
    ) : pagina === 'tipos' ? (
      <>
        <Topo
          titulo="Outros tipos de jogo"
          fala={['Outros tipos de jogo', ...tipos.flatMap((l) => [`${l.titulo}.`, l.frase])]}
          voltar={{ rotulo: 'Voltar', aoVoltar: () => setPagina(stageChoice ? 'onde' : null) }}
          focar
        />
        <Escolhas
          rotulo="Outros tipos de jogo"
          itens={tipos}
          aoEscolher={(extensao) => setNomeando({ tipo: 'motor', extensao })}
        />
        {cursos && tipos.some((tipo) => tipo.fechada) ? (
          <CartaoQueLeva
            icone={BookOpen}
            cor="verde"
            titulo="Ver os cursos"
            frase="É lá que os blocos novos chegam"
            aoTocar={() => window.location.assign(cursos.href)}
          />
        ) : null}
        {onMoreWays ? (
          <CartaoQueLeva
            icone={Blocks}
            cor="cinza"
            titulo="Tem mais jeitos de fazer"
            frase="O que você já ganhou nos cursos"
            aoTocar={onMoreWays}
          />
        ) : null}
      </>
    ) : aberto ? (
      <>
        <Topo
          titulo={aberto.name}
          fala={['Toque em Jogar.', 'Para mudar os blocos, abra no computador ou no tablet.']}
          voltar={{ rotulo: 'Voltar para Meus jogos', aoVoltar: () => setAberto(null) }}
          focar
        />
        <span className="xg-figura" aria-hidden>
          {figuraDe(aberto)}
        </span>
        <Botao cor="amarelo" icone={Gamepad2} cheio onClick={() => setJogando(aberto)}>
          Jogar
        </Botao>
        <CartaoQueLeva
          icone={Monitor}
          cor="azul"
          titulo="Para mudar os blocos, abra no computador ou no tablet."
          frase="Ou toque para abrir aqui mesmo"
          aoTocar={() => onOpenProject(aberto.id)}
        />
      </>
    ) : pagina === 'prontos' ? (
      <>
        <Topo
          titulo="Qual você quer mudar?"
          fala={['Qual você quer mudar?', ...prontos.map((model) => `${model.name}.`)]}
          voltar={voltarParaJogos}
          focar
        />
        {prontos.length ? (
          <ul className="xg-grade" data-colunas={3}>
            {prontos.map((model) => (
              <ProntoParaMudar
                key={model.name}
                titulo={model.name}
                frase={model.frase}
                mudanca={model.mudanca}
                arte={<img src={model.figura} alt="" />}
                cor="azul"
                aoUsar={() => setNomeando({ tipo: 'pronto', model })}
                extra={
                  <Botao
                    cor="branco"
                    icone={Play}
                    cheio
                    aria-label={`Ver rodando: ${model.name}`}
                    onClick={() => setVendo(model)}
                  >
                    Ver rodando
                  </Botao>
                }
              />
            ))}
          </ul>
        ) : (
          <Recado
            titulo="Os jogos prontos chegam com os seus blocos."
            frase="Quando você ganhar blocos novos nos cursos, eles aparecem aqui."
            pose="happy"
          >
            <Botao cor="azul" icone={Plus} onClick={comecarDoZero}>
              Começar do zero
            </Botao>
          </Recado>
        )}
      </>
    ) : null

  const opcoes = (alvo: ItemDaGaleria) => {
    const summary = porId.get(alvo.id)
    const antes: OpcaoDoItem[] = []
    const depois: OpcaoDoItem[] = []
    if (summary && jogaAqui(summary))
      antes.push({
        id: 'jogar',
        icone: Gamepad2,
        cor: 'azul',
        titulo: 'Só jogar',
        frase: 'Abre sem os blocos',
        aoEscolher: () => setJogando(summary),
      })
    if (mural)
      depois.push({
        id: 'mural',
        icone: Megaphone,
        cor: 'rosa',
        titulo: 'Mostrar no Mural',
        frase: 'Um adulto libera',
        aoEscolher: () => {
          window.location.assign(mural.href)
        },
      })
    depois.push({
      id: 'baixar',
      icone: Download,
      cor: 'teal',
      titulo: 'Baixar',
      frase: 'Com um adulto',
      aoEscolher: () => void baixar(alvo.id),
    })
    return { antes, depois }
  }

  const avisosDaChegada =
    chegada && 'projectId' in chegada
      ? chegada.warnings.map((aviso) => (
          <LinhaDaJanela key={aviso} icone={Lightbulb} cor="amarelo" titulo={aviso} />
        ))
      : []
  const recusa = chegada && 'refused' in chegada ? (RECUSAS[chegada.refused] ?? RECUSA_GERAL) : null

  return (
    <>
      <ImportButton
        {...importing}
        ref={importador}
        hidden
        onImported={() => {}}
        onResult={(result) => {
          setTrazendo(false)
          if ('projectId' in result) onChanged(result.projectId)
          setChegada(result)
        }}
      />
      <ExploradorGaleria
        ferramenta="estudio"
        chrome={chrome}
        apoios={apoios}
        itens={projects?.map(item) ?? null}
        falhou={failed}
        aoTentar={onRetry}
        aoFazerNovo={comecarDoZero}
        comecos={stageChoice ? [doZero, umPronto] : [doZero]}
        primeiraVez={{
          fala: 'Vamos fazer o seu primeiro jogo? Você monta blocos e o jogo acontece no palco.',
          itens: [
            ...(stageChoice
              ? [
                  {
                    ...umPronto,
                    frase: 'Já funciona. Troque uma parte e teste.',
                    botao: 'Escolher um',
                    principal: true,
                  },
                ]
              : []),
            {
              ...doZero,
              frase: 'Palco vazio, você monta tudo.',
              botao: 'Começar',
              principal: !stageChoice,
            },
          ],
        }}
        heroi={(alvo) => {
          const summary = porId.get(alvo.id)
          return {
            fala: 'Seu jogo está esperando!',
            extra:
              summary && jogaAqui(summary) ? (
                <Botao cor="branco" icone={Gamepad2} onClick={() => setJogando(summary)}>
                  Só jogar
                </Botao>
              ) : null,
          }
        }}
        opcoes={opcoes}
        aoAbrir={abrir}
        aoRenomear={async (id, nome) => {
          const { useProjectStore } = await import('../../state/projectStore')
          await useProjectStore.getState().renameProject(id, nome)
          onChanged(id)
        }}
        aoCopiar={async (id) => {
          const summary = porId.get(id)
          if (!summary) return null
          const { useProjectStore } = await import('../../state/projectStore')
          const copia = await useProjectStore
            .getState()
            .duplicateProject(id, { name: nomeDaCopia(summary.name, takenNames) })
          onChanged(copia?.id)
          return copia?.id ?? null
        }}
        aoTirar={async (id, nome) => {
          if (onRemove) {
            await onRemove(id, nome)
            return
          }
          const { useProjectStore } = await import('../../state/projectStore')
          await useProjectStore.getState().deleteProject(id)
          onChanged(id)
        }}
        caixa={
          onRestore
            ? { marcas: removed, itens: removedProjects.map(item), aoTrazer: onRestore }
            : null
        }
        nomesEmUso={takenNames}
        pagina={telaDosPassos}
        fim={
          <CartaoQueLeva
            icone={Upload}
            cor="cinza"
            titulo="Tem um jogo num arquivo?"
            frase="Trazer um jogo, com um adulto"
            aoTocar={() => setTrazendo(true)}
          />
        }
      />

      {nomeando ? (
        <JanelaDoNome
          ferramenta="estudio"
          titulo="Seu jogo novo"
          figura={figuraDoNovo(nomeando)}
          tema={temaDoNovo(nomeando)}
          primeiros={nomeando.tipo === 'pronto' ? [nomeando.model.name] : undefined}
          usados={takenNames}
          botao="Criar e abrir"
          icone={Play}
          largura="g"
          aoFechar={() => setNomeando(null)}
          aoGuardar={(nome) => void criar(nomeando, nome)}
        >
          {nomeando.tipo === 'cena' ? (
            <div className="xg-item">
              <span className="xg-item__texto">
                <span className="sz-display">Onde vai ser: {NOME_DO_LUGAR[nomeando.palco]}</span>
              </span>
              <Botao
                cor="branco"
                onClick={() =>
                  setNomeando({ tipo: 'cena', palco: nomeando.palco === '2d' ? '3d' : '2d' })
                }
              >
                Trocar
              </Botao>
            </div>
          ) : null}
        </JanelaDoNome>
      ) : null}
      {criando ? (
        <TelaCheia
          titulo="Criando o seu jogo"
          cor="azul"
          figura={figuraDoNovo(criando)}
          aoVoltar={() => setCriando(null)}
        />
      ) : null}
      {falha?.recusado ? (
        <Janela
          pose="thinking"
          titulo="Este jogo ainda não está liberado para você."
          frase="Chame um adulto para ajudar."
          aoFechar={() => setFalha(null)}
          acoes={
            <>
              <Botao
                cor="azul"
                icone={HeartHandshake}
                onClick={() => {
                  setFalha(null)
                  setAdulto('Este jogo usa blocos que ainda não abriram para mim.')
                }}
              >
                Chamar um adulto
              </Botao>
              <Botao cor="branco" onClick={() => setFalha(null)}>
                Escolher outro
              </Botao>
            </>
          }
        />
      ) : falha ? (
        <Janela
          pose="thinking"
          titulo="Não deu para criar o jogo agora."
          frase="Confira a internet e tente de novo. O nome que você escolheu ficou guardado."
          aoFechar={() => setFalha(null)}
          acoes={
            <>
              <Botao
                cor="azul"
                icone={RefreshCw}
                onClick={() => void criar(falha.jogo, falha.nome)}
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
      {trazendo ? (
        <Janela
          icone={Upload}
          titulo="Trazer um jogo"
          frase="Ele precisa ser um arquivo do Estúdio. Peça para um adulto ficar junto."
          aoFechar={() => setTrazendo(false)}
          acoes={
            <Botao cor="branco" cheio onClick={() => setTrazendo(false)}>
              Agora não
            </Botao>
          }
        >
          {/* biome-ignore lint/a11y/noStaticElementInteractions: soltar é um atalho; o botão faz o mesmo. */}
          <div
            className="xg-solte"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              const arquivo = event.dataTransfer.files[0]
              if (arquivo) importador.current?.receive(arquivo)
            }}
          >
            <p>Solte o arquivo aqui</p>
            <Botao cor="azul" icone={Folder} onClick={() => importador.current?.open()}>
              Escolher o arquivo
            </Botao>
          </div>
        </Janela>
      ) : null}
      {chegada && 'projectId' in chegada ? (
        <Janela
          pose="happy"
          titulo="O jogo chegou!"
          frase={
            chegada.warnings.length
              ? 'Ele está nos seus jogos. Veja o que ficou de fora:'
              : 'Ele está nos seus jogos.'
          }
          fala={['O jogo chegou!', 'Ele está nos seus jogos.']}
          aoFechar={() => setChegada(null)}
          acoes={
            <>
              <Botao
                cor="azul"
                icone={Play}
                onClick={() => {
                  setChegada(null)
                  onOpenProject(chegada.projectId)
                }}
              >
                Abrir o jogo
              </Botao>
              <Botao cor="branco" onClick={() => setChegada(null)}>
                Ver depois
              </Botao>
            </>
          }
        >
          {avisosDaChegada.length ? <ul className="xg-lista">{avisosDaChegada}</ul> : null}
        </Janela>
      ) : null}
      {recusa ? (
        <Janela
          pose="thinking"
          {...recusa}
          aoFechar={() => setChegada(null)}
          acoes={
            <>
              <Botao
                cor="azul"
                icone={Folder}
                onClick={() => {
                  setChegada(null)
                  setTrazendo(true)
                }}
              >
                Escolher outro
              </Botao>
              <Botao cor="branco" onClick={() => setChegada(null)}>
                Voltar aos jogos
              </Botao>
            </>
          }
        />
      ) : null}
      {antigo ? (
        <Janela
          figura={figuraDe(antigo)}
          titulo="Este jogo é antigo e não abriu."
          frase="Ele está guardado inteiro. Escolha o que fazer:"
          aoFechar={() => setAntigo(null)}
        >
          <ul className="xg-lista">
            <LinhaDaJanela
              icone={Archive}
              cor="azul"
              titulo="Trazer uma cópia guardada"
              aoTocar={() => void doAntigo('copia', antigo)}
            />
            <LinhaDaJanela
              icone={Download}
              cor="teal"
              titulo="Baixar o que está guardado"
              aoTocar={() => void doAntigo('arquivo', antigo)}
            />
            <LinhaDaJanela
              icone={HeartHandshake}
              cor="roxo"
              titulo="Preciso de ajuda"
              aoTocar={() => {
                setAntigo(null)
                setAdulto('Tenho um jogo antigo que não abre. Ele está guardado inteiro.')
              }}
            />
          </ul>
        </Janela>
      ) : null}
      {adulto ? <JanelaDoAdulto motivo={adulto} aoFechar={() => setAdulto(null)} /> : null}
      <Suspense fallback={null}>
        {vendo ? (
          <LazyVerPronto
            model={vendo}
            onClose={() => setVendo(null)}
            onUse={() => {
              setVendo(null)
              setNomeando({ tipo: 'pronto', model: vendo })
            }}
            onNext={
              prontos.length > 1
                ? () => setVendo(prontos[(prontos.indexOf(vendo) + 1) % prontos.length] ?? vendo)
                : null
            }
          />
        ) : null}
        {jogando ? (
          <LazySoJogar
            id={jogando.id}
            name={jogando.name}
            onClose={() => setJogando(null)}
            onEdit={() => {
              setJogando(null)
              onOpenProject(jogando.id)
            }}
          />
        ) : null}
      </Suspense>
    </>
  )
}
