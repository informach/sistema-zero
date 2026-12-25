import {
  type PensaBoardDocument,
  PensaBoardDocumentSchema,
  type PensaBoardListSchema,
} from '@sistemazero/core/pensa'
import type { MarcaTirada } from '@sistemazero/ui/creator-gallery-band-caixa'
import {
  Botao,
  CartaoQueLeva,
  corDoExplorador,
  Janela,
  JanelaDoAdulto,
  Ouvir,
  ProntoParaMudar,
  TelaCheia,
  Topo,
} from '@sistemazero/ui/creator-gallery-band-explorador'
import {
  ExploradorGaleria,
  type ItemDaGaleria,
} from '@sistemazero/ui/creator-gallery-band-explorador-galeria'
import { VersaoNova } from '@sistemazero/ui/creator-gallery-band-explorador-passos'
import { useExploradorHost } from '@sistemazero/ui/creator-gallery-band-host'
import {
  Archive,
  Blocks,
  Check,
  Copy,
  Folder,
  HeartHandshake,
  Lightbulb,
  Pencil,
  Plus,
  RefreshCw,
  Upload,
  Users,
} from '@sistemazero/ui/creator-gallery-band-icones'
import { nomeDaCopia, nomeLivre, sugestoesDeNome } from '@sistemazero/ui/creator-gallery-band-nomes'
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePensaHostChrome } from '../../components/hostChrome'
import type { PensaHostAdapter } from '../../core/types'
import { CenaDoQuadro, TiraDeQuadros } from '../galeria/figuras'
import { QUADROS } from '../galeria/nomes-dos-quadros'
import {
  HISTORIAS_DO_EXPLORADOR,
  type HistoriaDoExplorador,
  historiaParaOEstudio,
  ideiaDaHistoria,
  ideiaNova,
  nomesDaIdeia,
  type QuadrosDaIdeia,
  quadroQueFalta,
  quadrosDaIdeia,
} from '../galeria/quadros'

type IdeiaDaLista = ReturnType<typeof PensaBoardListSchema.parse>[number]

/** O teto de quadros da conta (o servidor recusa o seguinte). */
const MAX_IDEIAS = 100
/** O maior arquivo de quadro que o Pensa lê. */
const MAX_ARQUIVO = 2_100_000
const LEITURAS_JUNTAS = 2

const Figura = ({ nome }: { nome: string }) => (
  <img src={`/ilustra/explorador/${nome}.svg`} alt="" />
)

/**
 * "Minhas ideias" do Explorador (24/12/2026): a galeria comum das quatro ferramentas com a ideia
 * contada em três quadros (Começo, Acontece, Final). A que está pronta pergunta o que vem agora;
 * as outras abrem no quadro de sempre. Ler, gravar e as marcas ficam no `PensaBoardApp`.
 */
export function ExploradorIdeasGallery({
  items,
  allItems,
  loading,
  failed,
  onRetry,
  openError,
  onDismissError,
  missing,
  onForgetMissing,
  onRead,
  onOpen,
  onCreate,
  onRename,
  onCopy,
  onRemove,
  removed,
  onRestore,
  inStudio,
  onOpenStudio,
  onOpenPlanner,
}: {
  items: readonly IdeiaDaLista[]
  /** Com as tiradas: o nome delas segue em uso, e elas contam no teto. */
  allItems: readonly IdeiaDaLista[]
  loading: boolean
  failed: boolean
  onRetry: () => void
  /** Uma ideia não abriu (a lista está boa). */
  openError: boolean
  onDismissError: () => void
  missing: boolean
  onForgetMissing: () => void
  onRead: (id: string) => Promise<PensaBoardDocument>
  onOpen: (id: string) => Promise<void>
  /** Grava a ideia nova e abre. `false` = não deu. */
  onCreate: (document: PensaBoardDocument) => Promise<boolean>
  onRename: (id: string, title: string) => Promise<boolean>
  /** Devolve o id da cópia; `null` = não deu. */
  onCopy: (id: string, title: string) => Promise<string | null>
  onRemove: (id: string, title: string) => Promise<boolean>
  removed: readonly MarcaTirada[]
  onRestore: ((id: string) => Promise<void>) | null
  inStudio: ReadonlySet<string>
  onOpenStudio: PensaHostAdapter['onOpenStudio']
  onOpenPlanner?: (() => void) | undefined
}) {
  const chrome = usePensaHostChrome()
  const { pinta } = useExploradorHost()
  const [tela, setTela] = useState<{ nome: 'prontas' } | { nome: 'pronta'; id: string } | null>(
    null,
  )
  const [criando, setCriando] = useState<string | null>(null)
  const [falha, setFalha] = useState<{ doc: PensaBoardDocument; arte: string } | null>(null)
  const [cheio, setCheio] = useState(false)
  const [arquivo, setArquivo] = useState<'trazer' | 'nao' | null>(null)
  const [falta, setFalta] = useState<string | null>(null)
  const [indo, setIndo] = useState<string | null>(null)
  const [estudioNao, setEstudioNao] = useState<string | null>(null)
  const [adulto, setAdulto] = useState<string | null>(null)
  const [versaoNova, setVersaoNova] = useState(false)
  const montada = useRef(true)
  useEffect(() => {
    montada.current = true
    return () => {
      montada.current = false
    }
  }, [])

  // Os três quadros de cada ideia, lidos do próprio quadro, dois por vez e uma vez por revisão.
  const [lidas, setLidas] = useState<ReadonlyMap<string, QuadrosDaIdeia | null>>(new Map())
  const pedidas = useRef(new Set<string>())
  const fila = useRef<{ id: string; chave: string }[]>([])
  const lendo = useRef(0)
  const lerRef = useRef(onRead)
  lerRef.current = onRead
  const andar = useCallback(() => {
    while (lendo.current < LEITURAS_JUNTAS && fila.current.length) {
      const vez = fila.current.shift()
      if (!vez) return
      lendo.current++
      lerRef
        .current(vez.id)
        .then((doc) => {
          if (montada.current)
            setLidas((antes) => new Map(antes).set(vez.chave, quadrosDaIdeia(doc)))
        })
        .catch((cause: unknown) => {
          pedidas.current.delete(vez.chave)
          // O quadro veio num formato que esta página ainda não conhece.
          if (montada.current && cause instanceof Error && cause.name === 'ZodError')
            setVersaoNova(true)
        })
        .finally(() => {
          lendo.current--
          if (montada.current) andar()
        })
    }
  }, [])
  const chaveDe = (ideia: IdeiaDaLista) => `${ideia.id}:${ideia.revision}`
  const pedir = useCallback(
    (ideia: IdeiaDaLista) => {
      const chave = `${ideia.id}:${ideia.revision}`
      if (pedidas.current.has(chave)) return
      pedidas.current.add(chave)
      fila.current.push({ id: ideia.id, chave })
      andar()
    },
    [andar],
  )
  const ultima = items.reduce<IdeiaDaLista | null>(
    (maior, ideia) =>
      !maior || Date.parse(ideia.updatedAt) > Date.parse(maior.updatedAt) ? ideia : maior,
    null,
  )
  useEffect(() => {
    if (ultima) pedir(ultima)
  }, [ultima, pedir])

  const porId = useMemo(() => new Map(allItems.map((ideia) => [ideia.id, ideia])), [allItems])
  const nomesEmUso = useMemo(() => new Set(allItems.map((ideia) => ideia.title)), [allItems])
  const quadrosDe = (id: string) => {
    const ideia = porId.get(id)
    return ideia ? lidas.get(chaveDe(ideia)) : undefined
  }

  const item = (ideia: IdeiaDaLista): ItemDaGaleria => {
    const quadros = lidas.get(chaveDe(ideia))
    const cheio = quadros?.find((quadro) => quadro.coisas.length)
    return {
      id: ideia.id,
      nome: ideia.title,
      updatedAt: Date.parse(ideia.updatedAt),
      tema: 'ideia',
      sugestoes: nomesDaIdeia(quadros ?? null),
      figura: cheio ? (
        <CenaDoQuadro quadro={cheio} />
      ) : ideia.thumb ? (
        <img src={ideia.thumb} alt="" />
      ) : (
        <span className="xg-cena">
          <Lightbulb className="size-12" strokeWidth={2.2} />
        </span>
      ),
      // `null` = quadro sem os três grupos: o cartão fica com a miniatura dele.
      ...(quadros === null
        ? {}
        : { tira: <TiraDeQuadros quadros={quadros} aoAparecer={() => pedir(ideia)} /> }),
      ...(inStudio.has(ideia.id)
        ? {
            passo: (
              <span className="xg-pilula" data-tom="ok">
                <Check className="size-4" strokeWidth={3} aria-hidden /> Já virou jogo
              </span>
            ),
          }
        : {}),
    }
  }

  const criar = async (doc: PensaBoardDocument, arte: string) => {
    setFalha(null)
    if (allItems.length >= MAX_IDEIAS) {
      setCheio(true)
      return
    }
    setCriando(arte)
    const deu = await onCreate(doc).catch(() => false)
    if (!montada.current) return
    setCriando(null)
    if (!deu) setFalha({ doc, arte })
  }
  const novaIdeia = () =>
    void criar(ideiaNova(sugestoesDeNome('ideia', nomesEmUso)[0] ?? 'Minha ideia'), 'p-foguete')
  const usarHistoria = (historia: HistoriaDoExplorador) =>
    void criar(ideiaDaHistoria(historia, nomeLivre(historia.titulo, nomesEmUso)), historia.arte)

  const trazer = async (escolhido: File | null | undefined) => {
    if (!escolhido) return
    try {
      if (escolhido.size > MAX_ARQUIVO) throw new Error('grande')
      const doc = PensaBoardDocumentSchema.parse(JSON.parse(await escolhido.text()))
      if (!montada.current) return
      setArquivo(null)
      void criar({ ...doc, title: nomeLivre(doc.title, nomesEmUso, 120) }, 'p-sapo')
    } catch {
      if (montada.current) setArquivo('nao')
    }
  }

  const fazerNoEstudio = async (id: string) => {
    if (!onOpenStudio) return
    setEstudioNao(null)
    setIndo(id)
    try {
      const story = historiaParaOEstudio(await onRead(id))
      if (!story) throw new Error('A ideia não tem os três quadros.')
      await onOpenStudio({ story, boardId: id })
    } catch (cause) {
      console.warn('[pensa] a ideia não abriu no Estúdio', cause)
      if (montada.current) {
        setIndo(null)
        setEstudioNao(id)
      }
    }
  }

  const abrir = async (id: string) => {
    const quadros = quadrosDe(id)
    if (quadros && quadroQueFalta(quadros) === null) {
      setTela({ nome: 'pronta', id })
      return
    }
    await onOpen(id)
  }

  const comecos = [
    {
      id: 'zero',
      cor: 'roxo',
      icone: Plus,
      titulo: 'Do começo',
      frase: 'Três quadros: começo, meio e fim',
      arte: <Figura nome="p-foguete" />,
      aoEscolher: novaIdeia,
    },
    {
      id: 'pronta',
      cor: 'verde',
      icone: Copy,
      titulo: 'Mudar uma pronta',
      frase: 'A história já tem começo',
      arte: <Figura nome="p-sapo" />,
      aoEscolher: () => setTela({ nome: 'prontas' }),
    },
  ] as const
  const paraAsIdeias = {
    rotulo: 'Voltar para Minhas ideias',
    aoVoltar: () => setTela(null),
  }

  function pagina(): ReactNode {
    if (tela?.nome === 'prontas') {
      const titulo = 'Qual história você continua?'
      return (
        <>
          <Topo
            titulo={titulo}
            fala={[titulo, ...HISTORIAS_DO_EXPLORADOR.map((h) => `${h.titulo}. ${h.pergunta}`)]}
            voltar={paraAsIdeias}
            focar
          />
          <ul className="xg-grade" data-colunas={2}>
            {HISTORIAS_DO_EXPLORADOR.map((historia) => (
              <ProntoParaMudar
                key={historia.id}
                titulo={historia.titulo}
                frase={historia.pergunta}
                arte={<Figura nome={historia.arte} />}
                cor="laranja"
                botao="Usar esta"
                aoUsar={() => usarHistoria(historia)}
              />
            ))}
          </ul>
        </>
      )
    }
    if (tela?.nome === 'pronta') {
      const ideia = porId.get(tela.id)
      const quadros = quadrosDe(tela.id)
      if (!ideia || !quadros) return null
      const pergunta = 'Sua ideia está pronta! O que vem agora?'
      return (
        <>
          <Topo titulo={ideia.title} fala={[pergunta]} voltar={paraAsIdeias} focar />
          <section
            className="fx-hero xg-historia"
            aria-labelledby="xg-pronta"
            style={corDoExplorador('verde')}
          >
            <div className="xg-historia__topo">
              <img src="/zappy/celebrating.webp" alt="" width={120} height={120} />
              <h2 id="xg-pronta" className="sz-display">
                {pergunta}
              </h2>
            </div>
            <OsTresQuadros quadros={quadros} />
          </section>
          <div className="xg-tres-botoes">
            {onOpenStudio ? (
              <Botao
                cor="amarelo"
                grande
                cheio
                icone={Blocks}
                disabled={indo !== null}
                onClick={() => void fazerNoEstudio(ideia.id)}
              >
                Fazer no Estúdio
              </Botao>
            ) : null}
            {pinta ? (
              <Botao
                cor="branco"
                grande
                cheio
                icone={Pencil}
                onClick={() => window.location.assign(pinta.href)}
              >
                Desenhar no Pinta
              </Botao>
            ) : null}
            <Botao
              cor={onOpenStudio ? 'branco' : 'amarelo'}
              grande
              cheio
              icone={Lightbulb}
              onClick={() => void onOpen(ideia.id)}
            >
              Mudar a ideia
            </Botao>
          </div>
        </>
      )
    }
    return null
  }

  const faltaNa = falta ? porId.get(falta) : undefined
  const quadrosDaFalta = falta ? quadrosDe(falta) : undefined
  const vazioDaFalta = quadrosDaFalta ? quadroQueFalta(quadrosDaFalta) : null

  return (
    <>
      <ExploradorGaleria
        ferramenta="pensa"
        chrome={chrome}
        itens={loading || failed ? null : items.map(item)}
        falhou={failed}
        aoTentar={onRetry}
        comecos={comecos}
        aoFazerNovo={novaIdeia}
        primeiraVez={{
          fala: 'Todo jogo começa com uma ideia. A gente pensa em três quadros!',
          miolo: (
            <section className="fx-carta xg-historia" aria-label="Os três quadros de uma ideia">
              <OsTresQuadros quadros={null} />
              <div className="xg-linha">
                <Botao cor="amarelo" grande icone={Lightbulb} onClick={novaIdeia}>
                  Pensar a minha ideia
                </Botao>
                <Botao
                  cor="branco"
                  grande
                  icone={Copy}
                  onClick={() => setTela({ nome: 'prontas' })}
                >
                  Mudar uma pronta
                </Botao>
                <Ouvir
                  textos={QUADROS.map((quadro) => `${quadro.nome}: ${quadro.pergunta}`)}
                  rotulo="Ouvir os três quadros"
                  redondo
                />
              </div>
            </section>
          ),
        }}
        heroi={(alvo) => {
          const quadros = quadrosDe(alvo.id)
          if (!quadros) return {}
          const vazio = quadroQueFalta(quadros)
          const proximo = vazio === null ? 'Pronta para virar jogo' : QUADROS[vazio]?.falta
          return {
            miolo: (continuar) => (
              <section className="fx-hero xg-historia" aria-labelledby="xg-continuar">
                <div className="xg-historia__topo">
                  <div>
                    <h2 id="xg-continuar" className="sz-display">
                      {alvo.nome}
                    </h2>
                    <p>
                      {vazio === null ? (
                        <Check className="size-7" strokeWidth={3} aria-hidden />
                      ) : (
                        <Pencil className="size-7" strokeWidth={2.8} aria-hidden />
                      )}
                      {proximo}
                    </p>
                  </div>
                  <Ouvir
                    textos={[alvo.nome, proximo]}
                    rotulo={`Ouvir ${alvo.nome}`}
                    textoLivre
                    redondo
                  />
                  {continuar}
                </div>
                <OsTresQuadros quadros={quadros} />
              </section>
            ),
          }
        }}
        opcoes={(alvo) => {
          const quadros = quadrosDe(alvo.id)
          return {
            antes:
              onOpenStudio && quadros
                ? [
                    {
                      id: 'estudio',
                      icone: Blocks,
                      cor: 'azul',
                      titulo: 'Fazer no Estúdio',
                      frase:
                        quadroQueFalta(quadros) === null
                          ? 'Sua ideia vira um jogo'
                          : 'Quando os 3 quadros estiverem prontos',
                      aoEscolher: () =>
                        quadroQueFalta(quadros) === null
                          ? void fazerNoEstudio(alvo.id)
                          : setFalta(alvo.id),
                    },
                  ]
                : [],
          }
        }}
        aoAbrir={abrir}
        aoRenomear={async (id, nome) => {
          if (!(await onRename(id, nome))) throw new Error('nome')
        }}
        aoCopiar={async (id) => {
          const original = porId.get(id)
          if (!original) return null
          return onCopy(id, nomeDaCopia(original.title, nomesEmUso, 120))
        }}
        aoTirar={async (id, nome) => {
          if (!(await onRemove(id, nome))) throw new Error('tirar')
        }}
        caixa={
          onRestore
            ? {
                marcas: removed,
                itens: removed.flatMap(({ itemId }) => {
                  const ideia = porId.get(itemId)
                  return ideia ? [item(ideia)] : []
                }),
                aoTrazer: onRestore,
              }
            : null
        }
        nomesEmUso={nomesEmUso}
        colunas={2}
        pagina={pagina()}
        sumiu={missing ? { aoEsquecer: onForgetMissing } : null}
        avisos={
          versaoNova ? (
            <VersaoNova ferramenta="pensa" />
          ) : openError ? (
            <div className="fx-carta xg-aviso-fixo" role="alert">
              <p>Esta ideia não abriu agora. Ela continua guardada.</p>
              <Botao cor="branco" onClick={onDismissError}>
                Entendi
              </Botao>
            </div>
          ) : null
        }
        fim={
          <div className="xg-dois">
            {onOpenPlanner ? (
              <CartaoQueLeva
                icone={Users}
                cor="rosa"
                titulo="Meus planos de jogos"
                frase="Passo a passo, com um amigo também"
                aoTocar={onOpenPlanner}
              />
            ) : null}
            <CartaoQueLeva
              icone={Upload}
              cor="cinza"
              titulo="Tem uma ideia num arquivo?"
              frase="Trazer, com um adulto"
              aoTocar={() => setArquivo('trazer')}
            />
          </div>
        }
      />

      {criando ? (
        <TelaCheia
          titulo="Preparando os seus quadros"
          cor="laranja"
          figura={<Figura nome={criando} />}
        />
      ) : null}
      {indo ? (
        <TelaCheia
          titulo="Levando a ideia para o Estúdio"
          cor="azul"
          figura={porId.has(indo) ? item(porId.get(indo) as IdeiaDaLista).figura : null}
          aoVoltar={() => setIndo(null)}
        />
      ) : null}
      {estudioNao ? (
        <Janela
          pose="thinking"
          titulo="O Estúdio não abriu agora."
          frase="Sua ideia continua guardada. Confira a internet e tente de novo."
          aoFechar={() => setEstudioNao(null)}
          acoes={
            <>
              <Botao cor="azul" icone={RefreshCw} onClick={() => void fazerNoEstudio(estudioNao)}>
                Tentar de novo
              </Botao>
              <Botao cor="branco" onClick={() => setEstudioNao(null)}>
                Agora não
              </Botao>
            </>
          }
        />
      ) : null}
      {falha ? (
        <Janela
          pose="thinking"
          titulo="Não deu para criar a ideia agora."
          frase="Confira a internet e tente de novo."
          aoFechar={() => setFalha(null)}
          acoes={
            <>
              <Botao
                cor="laranja"
                icone={RefreshCw}
                onClick={() => void criar(falha.doc, falha.arte)}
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
          titulo="Você já tem muitas ideias."
          frase={
            removed.length
              ? 'As que você tirou ainda ocupam lugar por 30 dias. Peça ajuda para um adulto.'
              : 'Tire uma ideia que você não usa mais. Ela espera 30 dias na caixa.'
          }
          aoFechar={() => setCheio(false)}
          acoes={
            <Botao
              cor="laranja"
              icone={Archive}
              onClick={() => {
                setCheio(false)
                setTela(null)
              }}
            >
              Ver minhas ideias
            </Botao>
          }
        />
      ) : null}
      {faltaNa ? (
        <Janela
          figura={item(faltaNa).figura}
          titulo={vazioDaFalta === null ? 'Falta um quadro.' : `${QUADROS[vazioDaFalta]?.falta}.`}
          frase="Com os três quadros prontos, a ideia vira jogo no Estúdio."
          aoFechar={() => setFalta(null)}
          acoes={
            <Botao
              cor="laranja"
              icone={Pencil}
              onClick={() => {
                setFalta(null)
                void onOpen(faltaNa.id)
              }}
            >
              Continuar a ideia
            </Botao>
          }
        />
      ) : null}
      {arquivo === 'trazer' ? (
        <JanelaDeTrazer
          aoFechar={() => setArquivo(null)}
          aoEscolher={(file) => void trazer(file)}
        />
      ) : null}
      {arquivo === 'nao' ? (
        <Janela
          pose="thinking"
          titulo="Este arquivo não é uma ideia do Pensa."
          frase="Suas ideias continuam iguais. Chame um adulto para achar o arquivo certo."
          aoFechar={() => setArquivo(null)}
          acoes={
            <>
              <Botao cor="laranja" icone={Folder} onClick={() => setArquivo('trazer')}>
                Escolher outro
              </Botao>
              <Botao
                cor="branco"
                icone={HeartHandshake}
                onClick={() => {
                  setArquivo(null)
                  setAdulto('Preciso de ajuda para achar o arquivo da minha ideia do Pensa.')
                }}
              >
                Chamar um adulto
              </Botao>
            </>
          }
        />
      ) : null}
      {adulto ? <JanelaDoAdulto motivo={adulto} aoFechar={() => setAdulto(null)} /> : null}
    </>
  )
}

/** Os três quadros grandes. `null` = a apresentação da primeira vez, com os exemplos. */
function OsTresQuadros({ quadros }: { quadros: QuadrosDaIdeia | null }) {
  const vazio = quadros ? quadroQueFalta(quadros) : null
  const exemplos = ['c-sapo2', 'c-sapo', 'v-peixes'] as const
  return (
    <ol className="xg-quadros">
      {QUADROS.map((nome, i) => {
        const quadro = quadros?.[i]
        const cheio = !quadros || Boolean(quadro?.coisas.length)
        return (
          <li key={nome.id} data-vez={vazio === i ? '' : undefined}>
            <span className="xg-quadros__cena" data-vazio={cheio ? undefined : ''} aria-hidden>
              {!quadros ? <Figura nome={exemplos[i] ?? 'c-sapo'} /> : null}
              {quadro && cheio ? <CenaDoQuadro quadro={quadro} /> : null}
              {cheio ? null : <Pencil className="size-14" strokeWidth={2} />}
            </span>
            <span className="xg-quadros__pe">
              <span
                className="xg-quadros__numero sz-display"
                data-feito={quadros && cheio ? '' : undefined}
              >
                {quadros && cheio ? <Check className="size-6" strokeWidth={3.6} /> : i + 1}
              </span>
              <span>
                <span className="sz-display">{nome.nome}</span>
                <span className="xg-mudo">{nome.pergunta}</span>
              </span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function JanelaDeTrazer({
  aoFechar,
  aoEscolher,
}: {
  aoFechar: () => void
  aoEscolher: (arquivo: File | undefined) => void
}) {
  const campo = useRef<HTMLInputElement>(null)
  const [porCima, setPorCima] = useState(false)
  return (
    <Janela
      icone={Upload}
      cor="laranja"
      titulo="Trazer uma ideia"
      frase="Ela precisa ser uma cópia feita no Pensa. Peça para um adulto ficar junto."
      aoFechar={aoFechar}
      acoes={
        <Botao cor="branco" cheio onClick={aoFechar}>
          Agora não
        </Botao>
      }
    >
      <fieldset
        className="xg-soltar"
        data-por-cima={porCima ? '' : undefined}
        aria-label="Trazer o arquivo"
        onDragOver={(event) => {
          event.preventDefault()
          setPorCima(true)
        }}
        onDragLeave={() => setPorCima(false)}
        onDrop={(event) => {
          event.preventDefault()
          setPorCima(false)
          aoEscolher(event.dataTransfer.files[0])
        }}
      >
        <Upload className="size-12" strokeWidth={2.4} aria-hidden />
        <p>Solte o arquivo aqui</p>
        <input
          ref={campo}
          type="file"
          accept="application/json,.json"
          aria-label="Arquivo da ideia"
          hidden
          onChange={(event) => {
            const escolhido = event.target.files?.[0]
            event.target.value = ''
            aoEscolher(escolhido)
          }}
        />
        <Botao cor="laranja" icone={Folder} onClick={() => campo.current?.click()}>
          Escolher o arquivo
        </Botao>
      </fieldset>
    </Janela>
  )
}
