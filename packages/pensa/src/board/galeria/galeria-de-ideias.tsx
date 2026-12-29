import type { AgeBand } from '@sistemazero/core/age-bands'
import { Botao, desde, Grade, Lembrete, Linha, Progresso } from '@sistemazero/ui/kids'
import {
  type AvisoDaGaleria,
  type ComecoDaGaleria,
  Dizer,
  Galeria,
  type ItemDaGaleria,
  JanelaDoZappy,
  VersaoNova,
} from '@sistemazero/ui/kids/galeria'
import { useExploradorHost } from '@sistemazero/ui/kids/galeria/host'
import { nomeDaCopia, nomeLivre, sugestoesDeNome } from '@sistemazero/ui/kids/galeria/nomes'
import {
  Blocks,
  Copy,
  Info,
  Lightbulb,
  ListChecks,
  Palette,
  Plus,
  Upload,
  Users,
} from 'lucide-react'
import { type JSX, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { usePensaHostChrome } from '../../components/hostChrome'
import type { PensaHostAdapter } from '../../core/types'
import type { usePensaIdeaMarks } from '../faisca/ideaMarks'
import { LISTA_PARADA, type usePensaBoard } from '../usePensaBoard'
import { ComecarDeUmaPronta } from './comecar-de-uma-pronta'
import { useCriarUmaIdeia } from './criar-uma-ideia'
import { DuvidasAbertas } from './duvidas-abertas'
import { useFazerNoEstudio } from './fazer-no-estudio'
import {
  CapaDaHistoria,
  FotoDaFaisca,
  HISTORIAS_DE_MOSTRA,
  type IdeiaDaLista,
  MiniaturaDoQuadro,
  TRES_VAZIOS,
  TresQuadros,
} from './figuras'
import { HISTORIAS_DO_EXPLORADOR, ideiaNova, nomesDaIdeia, quadroQueFalta } from './quadros'
import { useQuadrosLidos } from './quadros-lidos'
import { useTrazerUmaIdeia } from './trazer-uma-ideia'

const SO_CONSULTA = 'A sessão de suporte permite somente consultar.'

export interface PropsDaGaleriaDeIdeias {
  faixa: AgeBand
  adapter: PensaHostAdapter
  /** Os quadros da conta: a lista e o que cada toque grava. */
  quadros: ReturnType<typeof usePensaBoard>
  marcas: ReturnType<typeof usePensaIdeaMarks>
  /** As ideias que já têm um jogo no Estúdio. */
  viraramJogo: ReadonlySet<string>
  /** O que acabou de acontecer dentro de um quadro: ele foi tirado. */
  aviso?: AvisoDaGaleria | null
  apoios?: ReactNode
  aoAbrirPlanos?: () => void
}

/**
 * "Minhas ideias" nas sete faixas: a galeria comum com o que é do Pensa. No Explorador a ideia é
 * contada em três quadros, lidos do próprio quadro, e a que está pronta pergunta o que vem agora.
 */
export function GaleriaDeIdeias({
  faixa,
  adapter,
  quadros,
  marcas,
  viraramJogo,
  aviso: avisoDoQuadro = null,
  apoios,
  aoAbrirPlanos,
}: PropsDaGaleriaDeIdeias): JSX.Element {
  const alto = usePensaHostChrome()
  const { pinta } = useExploradorHost()
  const jovem = desde(faixa, 'construtor')
  const faisca = faixa === 'faisca'
  const explorador = faixa === 'explorador'
  const { items, listed, loading, error, missing } = quadros
  const ideias = useMemo(
    () => (marcas.hidden.size ? items.filter(({ id }) => !marcas.hidden.has(id)) : items),
    [items, marcas.hidden],
  )
  const porId = useMemo(() => new Map(items.map((ideia) => [ideia.id, ideia])), [items])
  // As tiradas entram: o nome delas segue em uso.
  const nomesEmUso = useMemo(() => new Set(items.map((ideia) => ideia.title)), [items])
  const [aviso, setAviso] = useState(avisoDoQuadro)
  useEffect(() => {
    if (avisoDoQuadro) setAviso(avisoDoQuadro)
  }, [avisoDoQuadro])
  const [escolhendo, setEscolhendo] = useState(false)
  const [pronta, setPronta] = useState<string | null>(null)
  const { quadrosDe, pedir, versaoNova } = useQuadrosLidos(quadros.read)

  const abrindo = useRef<string | null>(null)
  const abrirNoQuadro = (id: string) => {
    abrindo.current = id
    return quadros.open(id)
  }
  // O que falhou com a lista na tela vira o aviso do pé; sem a lista, a galeria toda conta.
  const { clearError } = quadros
  const tentarRef = useRef(() => {})
  tentarRef.current = () =>
    void (error !== LISTA_PARADA && abrindo.current
      ? abrirNoQuadro(abrindo.current)
      : quadros.back())
  useEffect(() => {
    if (!error || !listed || missing) return
    const texto =
      error === LISTA_PARADA
        ? 'Não deu para atualizar as suas ideias agora.'
        : 'Esta ideia não abriu agora. Ela continua guardada.'
    const tentar = tentarRef.current
    setAviso({
      texto,
      fala: texto,
      falha: true,
      acao: { nome: 'Tentar de novo', aoTocar: () => tentar() },
    })
    clearError()
  }, [error, listed, missing, clearError])

  const { criar, janelas: janelasDeCriar } = useCriarUmaIdeia({
    faixa,
    quadros,
    haTiradas: marcas.tirados.length > 0,
    consultar: () => {
      if (adapter.readOnly) setAviso({ texto: SO_CONSULTA, fala: SO_CONSULTA, falha: true })
      return adapter.readOnly === true
    },
  })
  const novaIdeia = () =>
    criar(
      explorador ? ideiaNova(sugestoesDeNome('ideia', nomesEmUso)[0] ?? 'Minha ideia') : undefined,
    )
  const { trazer, janelas: janelasDeTrazer } = useTrazerUmaIdeia({
    crianca: !jovem,
    aoTrazer: (quadro) =>
      criar(jovem ? quadro : { ...quadro, title: nomeLivre(quadro.title, nomesEmUso, 120) }),
  })
  const { fazer, janelas: janelasDoEstudio } = useFazerNoEstudio({
    ler: quadros.read,
    abrirEstudio: explorador ? adapter.onOpenStudio : undefined,
    aoContinuar: (id) => void abrirNoQuadro(id),
  })

  const figura = (ideia: IdeiaDaLista): ReactNode => {
    if (faisca) return <FotoDaFaisca ideia={ideia} />
    const lidos = explorador ? quadrosDe(ideia) : null
    return lidos === null ? (
      <MiniaturaDoQuadro thumb={ideia.thumb} />
    ) : (
      <TresQuadros quadros={lidos} aoAparecer={() => pedir(ideia)} />
    )
  }
  const passo = (ideia: IdeiaDaLista): ReactNode => {
    if (explorador) return viraramJogo.has(ideia.id) ? 'Já virou jogo' : undefined
    if (!faisca || !ideia.faisca) return undefined
    const partes = ideia.faisca.filled.length
    return (
      <Progresso
        feito={partes}
        total={5}
        rotulo={partes === 5 ? 'História pronta' : `${partes} de 5 partes da história prontas`}
        cor={partes === 5 ? 'verde' : 'laranja'}
      />
    )
  }
  const item = (ideia: IdeiaDaLista): ItemDaGaleria => ({
    id: ideia.id,
    nome: ideia.title,
    updatedAt: Date.parse(ideia.updatedAt),
    figura: figura(ideia),
    selo: faisca && viraramJogo.has(ideia.id) ? 'No Estúdio' : undefined,
    versoes: desde(faixa, 'visionario') ? ideia.revision : undefined,
    passo: passo(ideia),
    tema: 'ideia',
    sugestoes: explorador ? nomesDaIdeia(quadrosDe(ideia) ?? null) : undefined,
  })

  const abrir = async (id: string) => {
    const lidos = explorador ? quadrosDe(porId.get(id)) : null
    if (lidos && quadroQueFalta(lidos) === null) setPronta(id)
    else await abrirNoQuadro(id)
  }
  const levarAoEstudio = (id: string) => {
    const ideia = porId.get(id)
    const lidos = quadrosDe(ideia)
    if (ideia && lidos) fazer?.({ id, quadros: lidos, figura: figura(ideia) })
  }

  const comecos: ComecoDaGaleria[] = jovem
    ? []
    : [
        {
          id: 'zero',
          icone: Plus,
          nome: faisca ? 'Nova ideia' : 'Do começo',
          frase: faisca ? 'Conte uma história em cinco partes' : 'Três quadros: começo, meio e fim',
          arte:
            explorador && adapter.galleryArt ? (
              <img className="pz-inicio-vazio" src={adapter.galleryArt.blank} alt="" />
            ) : (
              <TresQuadros quadros={TRES_VAZIOS} />
            ),
          aoEscolher: novaIdeia,
        },
        {
          id: 'pronta',
          icone: Copy,
          nome: faisca ? 'Começar de uma história' : 'Mudar uma pronta',
          frase: faisca ? 'Uma história pronta para mudar' : 'A história já tem começo',
          arte: adapter.galleryArt
            ? adapter.galleryArt[faisca ? 'faisca' : 'explorador'].map((src) => (
                <img key={src} src={src} alt="" />
              ))
            : HISTORIAS_DE_MOSTRA.map((mostra, i) => {
                const { id, quem, onde } = HISTORIAS_DO_EXPLORADOR[i] ?? {
                  id: i,
                  quem: null,
                  onde: null,
                }
                return faisca ? (
                  <CapaDaHistoria key={id} quem={quem} onde={onde} />
                ) : (
                  <TresQuadros key={id} quadros={mostra} />
                )
              }),
          claro: true,
          aoEscolher: () => setEscolhendo(true),
        },
      ]
  const abrirCopia = (
    <Botao papel="outro" icone={Upload} onClick={trazer}>
      Abrir cópia de um quadro
    </Botao>
  )
  const ideiaPronta = pronta ? porId.get(pronta) : undefined

  return (
    <>
      <Galeria
        ferramenta="pensa"
        faixa={faixa}
        alto={alto}
        apoios={apoios}
        // Com o endereço de um quadro, a espera segue até ele abrir.
        itens={listed && !(loading && !abrindo.current) ? ideias.map(item) : null}
        falhou={Boolean(error) && !listed && !loading}
        aoTentar={quadros.back}
        comecos={comecos}
        aoComecar={novaIdeia}
        trazer={
          aoAbrirPlanos ? (
            <Botao papel="outro" icone={ListChecks} onClick={aoAbrirPlanos}>
              Meus planos de jogos
            </Botao>
          ) : null
        }
        arte={<TresQuadros quadros={HISTORIAS_DE_MOSTRA[0]} />}
        opcoes={({ id }) => {
          const lidos = quadrosDe(porId.get(id))
          if (!fazer || !lidos) return {}
          return {
            antes: [
              {
                id: 'estudio',
                icone: Blocks,
                cor: 'azul',
                nome: 'Fazer no Estúdio',
                frase:
                  quadroQueFalta(lidos) === null
                    ? 'Sua ideia vira um jogo'
                    : 'Quando os três quadros estiverem prontos',
                aoEscolher: () => levarAoEstudio(id),
              },
            ],
          }
        }}
        aoAbrir={abrir}
        aoRenomear={async (id, title) => {
          if (!(await quadros.writeById(id, (quadro) => ({ ...quadro, title }))))
            throw new Error('O nome não mudou.')
        }}
        aoCopiar={async (id) => {
          const copia = crypto.randomUUID()
          const deu = await quadros.writeById(
            id,
            (quadro) => ({ ...quadro, title: nomeDaCopia(quadro.title, nomesEmUso, 120) }),
            copia,
          )
          return deu ? copia : null
        }}
        aoTirar={async (id, nome) => {
          if (marcas.remove) await marcas.remove(id, nome)
          else if (!(await quadros.removeById(id))) throw new Error('A ideia não saiu.')
        }}
        caixa={
          marcas.remove && marcas.restore
            ? {
                marcas: marcas.tirados,
                itens: marcas.tirados.flatMap(({ itemId }) => {
                  const ideia = porId.get(itemId)
                  return ideia ? [item(ideia)] : []
                }),
                aoTrazer: marcas.restore,
              }
            : null
        }
        nomesEmUso={nomesEmUso}
        aviso={aviso}
        aoLado={jovem ? abrirCopia : null}
        sumiu={missing ? { aoEsquecer: quadros.forgetMissing } : null}
        avisos={
          <>
            {adapter.readOnly ? (
              <Lembrete icone={Info} ouvir={<Dizer frases={[SO_CONSULTA]} />}>
                {SO_CONSULTA}
              </Lembrete>
            ) : null}
            {versaoNova ? <VersaoNova ferramenta="pensa" crianca={!jovem} /> : null}
          </>
        }
        fim={
          explorador ? (
            <Grade colunas={2} noTablet={2}>
              {aoAbrirPlanos ? (
                <Linha
                  como="button"
                  icone={Users}
                  cor="rosa"
                  nome="Meus planos de jogos"
                  frase="Passo a passo, com um amigo também"
                  onClick={aoAbrirPlanos}
                />
              ) : null}
              <Linha
                como="button"
                icone={Upload}
                cor="cinza"
                nome="Tem uma ideia num arquivo?"
                frase="Trazer, com um adulto"
                onClick={trazer}
              />
            </Grade>
          ) : faixa === 'arquiteto' ? (
            <DuvidasAbertas
              transport={adapter.transport}
              aoAbrir={(id) => void abrirNoQuadro(id)}
            />
          ) : null
        }
      />
      {janelasDeCriar}
      {janelasDeTrazer}
      {janelasDoEstudio}
      {escolhendo ? (
        <ComecarDeUmaPronta
          faisca={faisca}
          nomesEmUso={nomesEmUso}
          aoUsar={(quadro) => {
            setEscolhendo(false)
            criar(quadro)
          }}
          onFechar={() => setEscolhendo(false)}
        />
      ) : null}
      {ideiaPronta ? (
        <JanelaDoZappy
          titulo="Sua ideia está pronta!"
          frase="O que vem agora?"
          jeito="celebrating"
          foto={figura(ideiaPronta)}
          onFechar={() => setPronta(null)}
          acoes={
            <>
              {fazer ? (
                <Botao
                  papel="seguir"
                  grande
                  icone={Blocks}
                  onClick={() => {
                    setPronta(null)
                    levarAoEstudio(ideiaPronta.id)
                  }}
                >
                  Fazer no Estúdio
                </Botao>
              ) : null}
              {pinta ? (
                <Botao como="a" papel="outro" grande icone={Palette} href={pinta.href}>
                  Desenhar no Pinta
                </Botao>
              ) : null}
              <Botao
                papel={fazer ? 'outro' : 'seguir'}
                grande
                icone={Lightbulb}
                onClick={() => {
                  setPronta(null)
                  void abrirNoQuadro(ideiaPronta.id)
                }}
              >
                Mudar a ideia
              </Botao>
            </>
          }
        />
      ) : null}
    </>
  )
}
