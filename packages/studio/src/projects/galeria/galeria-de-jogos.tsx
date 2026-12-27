import type { AgeBand } from '@sistemazero/core/age-bands'
import { pensaIdeaBoardId } from '@sistemazero/core/pensa/faisca'
import { Botao, desde, Foto, Linha, Lista, Recolhivel, Voltar } from '@sistemazero/ui/kids'
import {
  AltoDaGaleria,
  type ComecoDaGaleria,
  type FiltroDaGaleria,
  Galeria,
  type ItemDaGaleria,
  JanelaDoZappy,
  type OpcaoDaCriacao,
} from '@sistemazero/ui/kids/galeria'
import { useExploradorHost } from '@sistemazero/ui/kids/galeria/host'
import { nomeDaCopia, type TemaDeNome } from '@sistemazero/ui/kids/galeria/nomes'
import {
  Archive,
  Blocks,
  Copy,
  Download,
  Gamepad2,
  Lightbulb,
  Megaphone,
  Monitor,
  Plus,
  Upload,
} from 'lucide-react'
import {
  type JSX,
  lazy,
  type MouseEvent,
  type ReactNode,
  Suspense,
  useEffect,
  useState,
} from 'react'
import { prefetchMode } from '../../modes/lazyModes'
import type { ProjectSummary } from '../../state/projectListStorage'
import { captureProjectStorageScope } from '../../state/projectStorageRuntime'
import { useSettingsStore } from '../../state/settingsStore'
import { useStudioHostChrome } from '../../studio/host-chrome'
import type { useStudioGameMarks } from '../gameMarks'
import type { ProjectListSection } from '../ProjectList'
import { matchesProjectMode } from '../projectSearch'
import type { CriarUmJogo, PassoDeComecar } from './comecar-um-jogo'
import { ArteDoEstudio, arteDoEstudio } from './figuras'
import { baixarGuardado, trazerCopiaGuardada } from './jogo-antigo'
import { type LugarDoJogo, lerLugares } from './lugares'
import { proximoNome } from './nomes'
import { type QuemPodeTrazer, useTrazerUmJogo } from './trazer-um-jogo'

const SoJogar = lazy(async () => ({ default: (await import('./jogar')).SoJogar }))
/** Traz os jogos prontos, que só existem na Faísca e no Explorador. */
const comecar = async () => ({ default: (await import('./comecar-um-jogo')).ComecarUmJogo })
const ComecarUmJogo = lazy(comecar)

const DO_LUGAR: Readonly<Record<LugarDoJogo, { selo: string; arte: string; tema: TemaDeNome }>> = {
  palco: { selo: 'No palco', arte: 'v-palco', tema: 'palco' },
  mesa: { selo: 'Na mesa 3D', arte: 'm-mesa3d', tema: 'mesa' },
  outro: { selo: 'Outro jogo', arte: 'd-fase', tema: 'jogo' },
}

/** Só o JavaScript de blocos roda sem pedir nada à plataforma. */
const jogaAqui = (jogo: ProjectSummary) =>
  jogo.programmingLanguage === 'javascript' && jogo.kind !== 'pro'
/** No celular o jogo abre para jogar; montar blocos pede uma tela maior. */
const noCelular = () => globalThis.matchMedia?.('(width < 40rem)').matches === true

export interface PropsDaGaleriaDeJogos {
  faixa: AgeBand
  jogos: readonly ProjectSummary[] | null
  falhou: boolean
  aoTentar: () => void
  aoAbrir: (id: string) => void
  /** Um jogo mudou neste aparelho: a lista relê só ele. */
  aoMudar: (id?: string) => void
  nomesEmUso: ReadonlySet<string>
  marcas: ReturnType<typeof useStudioGameMarks>
  /** Os jogos tirados que ainda estão neste aparelho. */
  tirados: readonly ProjectSummary[]
  /** De onde os jogos vieram, contado por quem hospeda: os dos planos do Pensa. */
  origens: readonly ProjectListSection[]
  criar: CriarUmJogo
  /** A janela "Novo projeto", do Construtor em diante. */
  aoCriarProjeto: () => void
  /** Na Faísca, a pergunta sai no toque que abre a janela. */
  aoPerguntarOnde?: () => void
  quemPode: QuemPodeTrazer
  /** Existem jogos nas duas linguagens, ou as duas podem ser escolhidas. */
  duasLinguagens: boolean
  apoios?: ReactNode
  /** A vitrine dos exemplos, só da equipe. */
  exemplos?: ReactNode
}

/**
 * "Meus jogos" nas sete faixas: a galeria comum com o que é do Estúdio. Quem lê, grava e confere o
 * direito de criar é a `ProjectList`; aqui só se diz o que cada toque faz.
 */
export function GaleriaDeJogos({
  faixa,
  jogos,
  falhou,
  aoTentar,
  aoAbrir,
  aoMudar,
  nomesEmUso,
  marcas,
  tirados,
  origens,
  criar,
  aoCriarProjeto,
  aoPerguntarOnde,
  quemPode,
  duasLinguagens,
  apoios,
  exemplos,
}: PropsDaGaleriaDeJogos): JSX.Element {
  const alto = useStudioHostChrome()
  const { mural } = useExploradorHost()
  const ordem = useSettingsStore((estado) => estado.projectSort)
  const guardarOrdem = useSettingsStore((estado) => estado.setProjectSort)
  const jovem = desde(faixa, 'construtor')
  const faisca = faixa === 'faisca'
  const [comecando, setComecando] = useState<PassoDeComecar | null>(null)
  const [jogando, setJogando] = useState<ProjectSummary | null>(null)
  /** O jogo aberto no celular, antes de jogar ou de mudar os blocos. */
  const [noAparelho, setNoAparelho] = useState<ProjectSummary | null>(null)
  const [copia, setCopia] = useState<{
    jogo: ProjectSummary
    scope: ReturnType<typeof captureProjectStorageScope>
    fase: 'pergunta' | 'baixando' | 'falhou'
  } | null>(null)
  // A janela de começar fica pronta antes do primeiro toque.
  useEffect(() => {
    if (!jovem) void comecar().catch(() => undefined)
  }, [jovem])

  // Onde cada jogo acontece mora na partição dos blocos, que o resumo da lista não traz.
  const chave = jovem ? '' : (jogos ?? []).map((j) => `${j.id}:${j.updatedAt}`).join('|')
  const [lugares, setLugares] = useState<ReadonlyMap<string, LugarDoJogo>>(new Map())
  // biome-ignore lint/correctness/useExhaustiveDependencies: a chave resume `jogos`.
  useEffect(() => {
    if (!chave || !jogos) return
    let vale = true
    void lerLugares(jogos, captureProjectStorageScope()).then((achados) => {
      if (vale) setLugares(achados)
    })
    return () => {
      vale = false
    }
  }, [chave])

  const porId = new Map((jogos ?? []).map((jogo) => [jogo.id, jogo]))
  const figuraDe = (jogo: ProjectSummary) =>
    jogo.thumbDataUrl ? (
      <img src={jogo.thumbDataUrl} alt="" width={640} height={480} loading="lazy" />
    ) : jovem ? (
      <Foto src={null} icone={Blocks} />
    ) : (
      <ArteDoEstudio nome={DO_LUGAR[lugares.get(jogo.id) ?? 'palco'].arte} />
    )
  const { trazer, janelas } = useTrazerUmJogo({
    crianca: !jovem,
    quemPode,
    aoChegar: aoMudar,
    fotoDoJogo:
      faixa === 'explorador'
        ? (id) => {
            const jogo = porId.get(id)
            return jogo && figuraDe(jogo)
          }
        : undefined,
    aoAbrir,
  })

  const guardado = (jogo: ProjectSummary): OpcaoDaCriacao => ({
    id: 'guardado',
    icone: Download,
    cor: 'teal',
    nome: 'Baixar o que está guardado',
    frase: 'Vira um arquivo no aparelho',
    aoEscolher: () => baixarGuardado(jogo.id),
  })
  const item = (jogo: ProjectSummary): ItemDaGaleria => {
    const lugar = lugares.get(jogo.id)
    const veio = origens.find((origem) => origem.includes(jogo))
    const de = jogo.originProjectId ? porId.get(jogo.originProjectId)?.name : undefined
    const precisaDeAjuda =
      jogo.migrationPending || (!jovem && (jogo.hasPreservedEdit || jogo.hasRetainedLegacySource))
    return {
      id: jogo.id,
      nome: jogo.name,
      updatedAt: jogo.updatedAt,
      figura: figuraDe(jogo),
      selo: pensaIdeaBoardId(jogo.id) !== null ? 'Minha ideia' : lugar && DO_LUGAR[lugar].selo,
      tipo:
        jogo.programmingLanguage === 'unknown'
          ? undefined
          : `${jogo.programmingLanguage === 'python' ? 'Python' : 'JavaScript'}, ${jogo.mode === 'code' ? 'com código' : 'com blocos'}`,
      versoes: desde(faixa, 'visionario') ? jogo.blockVersionCount : undefined,
      grupo: veio
        ? { id: veio.key, nome: veio.title, icone: Lightbulb, cor: 'laranja' }
        : undefined,
      passo: !jovem
        ? undefined
        : de
          ? `Feito a partir de ${de}`
          : jogo.hasPreservedEdit
            ? 'Há uma edição anterior guardada'
            : undefined,
      tema: DO_LUGAR[lugar ?? 'palco'].tema,
      aoPreparar: () => prefetchMode(jogo.mode, jogo.programmingLanguage),
      ...(precisaDeAjuda
        ? {
            antiga: {
              frase: jovem
                ? 'Jogo antigo, guardado inteiro. Peça ajuda para abrir.'
                : 'Este jogo é antigo.',
              titulo: 'Este jogo é antigo e não abriu',
              opcoes: [
                {
                  id: 'copia',
                  icone: Archive,
                  cor: 'azul',
                  nome: 'Trazer uma cópia guardada',
                  frase: 'Ela entra em Meus jogos',
                  aoEscolher: () => trazerCopiaGuardada(jogo.id, aoMudar),
                },
                guardado(jogo),
              ],
            },
          }
        : {}),
    }
  }

  const opcoes = (alvo: ItemDaGaleria) => {
    const jogo = porId.get(alvo.id)
    if (!jogo || faisca) return {}
    const antes: OpcaoDaCriacao[] = []
    const depois: OpcaoDaCriacao[] = []
    if (!jovem && jogaAqui(jogo))
      antes.push({
        id: 'jogar',
        icone: Gamepad2,
        cor: 'azul',
        nome: 'Só jogar',
        frase: 'Abre sem os blocos',
        aoEscolher: () => setJogando(jogo),
      })
    if (!jovem && mural)
      depois.push({
        id: 'mural',
        icone: Megaphone,
        cor: 'rosa',
        nome: 'Mostrar no Mural',
        frase: 'Um adulto libera',
        aoEscolher: () => window.location.assign(mural.href),
      })
    depois.push({
      id: 'baixar',
      icone: Download,
      cor: 'teal',
      nome: 'Baixar',
      frase: 'Com um adulto',
      aoEscolher: () => {
        const scope = captureProjectStorageScope()
        if (faixa !== 'explorador') return baixarJogo(jogo.id, scope)
        setCopia({ jogo, scope, fase: 'pergunta' })
      },
    })
    if (jogo.hasRetainedLegacySource) depois.push(guardado(jogo))
    return { antes, depois }
  }

  const confirmarCopia = async () => {
    if (!copia || copia.fase === 'baixando') return
    setCopia({ ...copia, fase: 'baixando' })
    try {
      await baixarJogo(copia.jogo.id, copia.scope)
      setCopia(null)
    } catch {
      setCopia({ ...copia, fase: 'falhou' })
    }
  }

  const doModo = (modo: 'blocks' | 'code') => (id: string) =>
    matchesProjectMode(porId.get(id)?.mode ?? 'blocks', modo)
  const daLinguagem = (linguagem: 'javascript' | 'python') => (id: string) =>
    porId.get(id)?.programmingLanguage === linguagem
  const filtros: FiltroDaGaleria[] = jovem
    ? [
        {
          id: 'modo',
          rotulo: 'Jeito de criar',
          opcoes: [
            { id: '', nome: 'Todos' },
            { id: 'blocks', nome: 'Blocos', mostra: doModo('blocks') },
            { id: 'code', nome: 'Código', mostra: doModo('code') },
          ],
        },
        ...(duasLinguagens
          ? [
              {
                id: 'linguagem',
                rotulo: 'Linguagem',
                opcoes: [
                  { id: '', nome: 'Todas as linguagens' },
                  { id: 'javascript', nome: 'JavaScript', mostra: daLinguagem('javascript') },
                  { id: 'python', nome: 'Python', mostra: daLinguagem('python') },
                ],
              },
            ]
          : []),
      ]
    : []

  const comecarDoZero = () => {
    if (jovem || (faisca && !criar.cenaViva)) return aoCriarProjeto()
    if (criar.cenaViva) {
      aoPerguntarOnde?.()
      setComecando('onde')
    } else if (criar.motores.length) setComecando('tipos')
    else aoCriarProjeto()
  }
  const comecos: ComecoDaGaleria[] = jovem
    ? []
    : [
        {
          id: 'zero',
          icone: Plus,
          nome: faisca ? 'Criar um jogo' : 'Começar do zero',
          frase: faisca ? 'No palco ou na mesa' : 'Palco vazio, você monta',
          arte: <ArteDoEstudio nome="v-palco" />,
          aoEscolher: comecarDoZero,
        },
        ...(criar.cenaViva
          ? [
              {
                id: 'pronto',
                icone: Copy,
                nome: faisca ? 'Começar de um modelo' : 'Mudar um pronto',
                frase: faisca ? 'Um jogo pronto para mudar' : 'Já funciona. Troque uma parte',
                arte: ['v-luz', 'c-sinos', 'c-estrelas'].map((nome) => (
                  <img key={nome} src={arteDoEstudio(nome)} alt="" />
                )),
                claro: true,
                aoEscolher: () => setComecando('prontos'),
              },
            ]
          : []),
      ]
  const arquivo = (grande = false) => (
    <Botao papel="outro" icone={Upload} grande={grande} onClick={trazer}>
      Trazer um arquivo
    </Botao>
  )
  // Os jogos dos planos seguem as missões abertos pelo plano.
  const comAtalho = origens.filter(
    ({ action, includes }) => action && jogos?.some((jogo) => includes(jogo)),
  )
  const fim = jovem ? (
    <>
      {comAtalho.length ? (
        <Lista>
          {comAtalho.map(({ key, description, action }) =>
            action ? (
              <Linha
                key={key}
                como="a"
                icone={Lightbulb}
                cor="laranja"
                nome={action.label}
                frase={description}
                href={action.href}
                onClick={(evento: MouseEvent) => {
                  if (!action.onNavigate || evento.button !== 0) return
                  if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return
                  evento.preventDefault()
                  action.onNavigate()
                }}
              />
            ) : null,
          )}
        </Lista>
      ) : null}
      {exemplos ? (
        <Recolhivel
          titulo="Exemplos do Estúdio"
          icone={Gamepad2}
          cor="roxo"
          aberto={jogos?.length === 0}
        >
          {exemplos}
        </Recolhivel>
      ) : null}
    </>
  ) : faisca ? null : (
    <Lista>
      <Linha
        como="button"
        icone={Upload}
        cor="cinza"
        nome="Tem um jogo num arquivo?"
        frase="Trazer um jogo, com um adulto"
        onClick={trazer}
      />
    </Lista>
  )

  return (
    <>
      <Galeria
        ferramenta="estudio"
        faixa={faixa}
        alto={alto}
        apoios={apoios}
        itens={jogos?.map(item) ?? null}
        falhou={falhou}
        aoTentar={aoTentar}
        comecos={comecos}
        aoComecar={comecarDoZero}
        trazer={jovem ? arquivo() : null}
        outroCaminho={desde(faixa, 'inventor') ? arquivo(true) : undefined}
        arte={<ArteDoEstudio nome={faixa === 'inventor' ? 'm-carro' : 'c-sapo'} />}
        aoContinuar={(alvo) => {
          const jogo = porId.get(alvo.id)
          return jogo && jogaAqui(jogo) ? (
            <Botao papel="outro" icone={Gamepad2} grande onClick={() => setJogando(jogo)}>
              Só jogar
            </Botao>
          ) : null
        }}
        opcoes={opcoes}
        filtros={jogos?.length ? filtros : []}
        ordem={
          jovem
            ? {
                atual: ordem === 'name' ? 'nome' : 'recentes',
                aoMudar: (nova) => void guardarOrdem(nova === 'nome' ? 'name' : 'recent'),
              }
            : undefined
        }
        aoAbrir={(id) => {
          const jogo = porId.get(id)
          if (faixa === 'explorador' && jogo && jogaAqui(jogo) && noCelular()) {
            setNoAparelho(jogo)
            // Não é uma espera: a tela de jogar já está aqui.
            return Promise.resolve()
          }
          aoAbrir(id)
        }}
        aoRenomear={async (id, nome) => {
          const { useProjectStore } = await import('../../state/projectStore')
          await useProjectStore.getState().renameProject(id, nome)
          aoMudar(id)
        }}
        aoCopiar={async (id) => {
          const nome = porId.get(id)?.name
          if (nome === undefined) return null
          const { useProjectStore } = await import('../../state/projectStore')
          const copia = await useProjectStore
            .getState()
            .duplicateProject(
              id,
              jovem
                ? undefined
                : { name: faisca ? proximoNome(nome, nomesEmUso) : nomeDaCopia(nome, nomesEmUso) },
            )
          aoMudar(copia?.id)
          return copia?.id ?? null
        }}
        aoTirar={async (id, nome) => {
          if (marcas.remove) return marcas.remove(id, nome)
          const { useProjectStore } = await import('../../state/projectStore')
          await useProjectStore.getState().deleteProject(id)
          aoMudar(id)
        }}
        caixa={
          marcas.restore
            ? { marcas: marcas.tirados, itens: tirados.map(item), aoTrazer: marcas.restore }
            : null
        }
        nomesEmUso={nomesEmUso}
        fim={fim}
        pagina={
          noAparelho ? (
            <>
              <AltoDaGaleria
                ferramenta="estudio"
                faixa={faixa}
                titulo={noAparelho.name}
                daCrianca
                frases={[
                  'Toque em Jogar.',
                  'Para mudar os blocos, abra no computador ou no tablet.',
                ]}
                voltar={
                  <Voltar como="button" para="Meus jogos" onClick={() => setNoAparelho(null)} />
                }
                focar
              />
              <Foto src={null} figura={figuraDe(noAparelho)} />
              <Botao
                papel="seguir"
                grande
                cheio
                icone={Gamepad2}
                onClick={() => setJogando(noAparelho)}
              >
                Jogar
              </Botao>
              <Lista>
                <Linha
                  icone={Monitor}
                  cor="azul"
                  nome="Para mudar os blocos, abra no computador ou no tablet."
                />
              </Lista>
              <Botao papel="outro" cheio icone={Blocks} onClick={() => aoAbrir(noAparelho.id)}>
                Abrir aqui mesmo
              </Botao>
            </>
          ) : undefined
        }
      />
      {janelas}
      {copia ? (
        <JanelaDoZappy
          titulo={
            copia.fase === 'falhou' ? 'Não deu para baixar agora' : `Baixar “${copia.jogo.name}”`
          }
          frase={
            copia.fase === 'falhou'
              ? 'Seu jogo continua guardado. Peça para um adulto ajudar.'
              : 'O arquivo vai para este aparelho. Peça para um adulto ficar junto.'
          }
          foto={figuraDe(copia.jogo)}
          somenteFoto
          alerta={copia.fase === 'falhou'}
          presa={copia.fase === 'baixando'}
          onFechar={() => setCopia(null)}
          acoes={(fechar) => (
            <>
              <Botao
                papel="seguir"
                grande
                icone={Download}
                ocupado={copia.fase === 'baixando' && 'Baixando'}
                onClick={confirmarCopia}
              >
                {copia.fase === 'falhou' ? 'Tentar de novo' : 'Baixar'}
              </Botao>
              <Botao papel="outro" grande disabled={copia.fase === 'baixando'} onClick={fechar}>
                Agora não
              </Botao>
            </>
          )}
        />
      ) : null}
      {comecando && !jovem ? (
        <Suspense fallback={null}>
          <ComecarUmJogo
            key={comecando}
            faixa={faisca ? 'faisca' : 'explorador'}
            passo={comecando}
            aoTrocar={setComecando}
            criar={{
              ...criar,
              outros: criar.outros
                ? () => {
                    setComecando(null)
                    criar.outros?.()
                  }
                : null,
            }}
            nomesEmUso={nomesEmUso}
            onFechar={() => setComecando(null)}
          />
        </Suspense>
      ) : null}
      {jogando ? (
        <Suspense fallback={null}>
          <SoJogar
            id={jogando.id}
            nome={jogando.name}
            onFechar={() => setJogando(null)}
            aoMudarOsBlocos={() => {
              setJogando(null)
              aoAbrir(jogando.id)
            }}
          />
        </Suspense>
      ) : null}
    </>
  )
}

async function baixarJogo(id: string, scope: ReturnType<typeof captureProjectStorageScope>) {
  const [{ loadSanitizedProjectById }, { downloadProjectAsJSON }] = await Promise.all([
    import('../../state/projectStore'),
    import('../../export/download'),
  ])
  if (scope !== captureProjectStorageScope()) return
  const projeto = await loadSanitizedProjectById(id, scope)
  if (scope !== captureProjectStorageScope()) return
  if (!projeto) throw new Error('O jogo não foi lido.')
  downloadProjectAsJSON(projeto)
}
