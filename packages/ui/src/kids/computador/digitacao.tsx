'use client'

import type {
  TreinoDeDigitacao as Missao,
  SimConfig,
} from '@sistemazero/core/activity-games/simulador'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { ArrowRight, Keyboard, Play, RotateCcw, Star, TrendingUp } from 'lucide-react'
import {
  Activity,
  type ComponentProps,
  type ComponentType,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react'
import { Botao, BotaoComFigura } from '../botao'
import { Abas } from '../escolha'
import type { Balao } from '../fala'
import { ConfereSozinho } from '../jogo/tela'
import { Ladrilho } from '../ladrilho'
import { desde } from '../regua'
import { Estrelas } from '../selo'
import { avancoDaDigitacao, enterDaDigitacao } from './avanco'
import {
  type Fala,
  juntaALetra,
  noLugarDoPedido,
  pedidoDaRodada,
  pedidoDoTreino,
  rodadaCerta,
  teclasParaTreinar,
  treinoCerto,
  umaFrase,
} from './fala-da-digitacao'
import { carregar, type Historico, precisao, registrar, ritmo } from './historico-digitacao'
import { Programa } from './programa'
import { RodadaDeDigitacao } from './rodada-de-digitacao'
import { coresDaMissao, icones } from './treinos'

/** O balão do app, com a voz e o Zappy dele. */
export type BalaoComVoz = ComponentType<
  Pick<ComponentProps<typeof Balao>, 'largo' | 'apoio' | 'resposta' | 'children'> & {
    pose?: 'happy' | 'celebrating' | 'thinking' | 'speaking'
    ouvir: readonly string[]
  }
>

const ABAS = [
  { id: 'treino', nome: 'Treino', icone: Keyboard },
  { id: 'missoes', nome: 'Missões', icone: Star },
  { id: 'evolucao', nome: 'Evolução', icone: TrendingUp },
] as const
type Aba = (typeof ABAS)[number]['id'] | 'pessoal'

/** As estrelas de cada missão: uma por rodada completa. */
const estrelasDe = (historico: Historico, missao: number) =>
  [0, 1, 2].filter((r) => historico[`${missao}-${r}`]).length
/** A primeira rodada que falta. Com tudo feito, volta à primeira. */
const ondeParou = (historico: Historico, missoes: readonly Missao[]) => {
  const missao = missoes.findIndex((_, m) => estrelasDe(historico, m) < 3)
  return missao < 0 ? ([0, 0] as const) : ([missao, rodadaDe(historico, missao)] as const)
}
const rodadaDe = (historico: Historico, missao: number) =>
  Math.max(
    0,
    [0, 1, 2].findIndex((r) => !historico[`${missao}-${r}`]),
  )

/**
 * A Digitação do Meu Computador: o treino, as doze rodadas e o que a pessoa já fez. A rodada é a mesma
 * da aula e da biblioteca. Com `tarefa`, é o programa de uma missão com mais de um programa: só a
 * frase pedida, sem abas.
 */
export function DigitacaoDoPc({
  janela,
  pessoal,
  faixa,
  missoes,
  tarefa,
  storage,
  ativo,
  som,
  balao: Fala,
}: {
  pessoal?: (voltar: () => void, som: (frequencia: number) => void) => ReactNode
  janela: Omit<ComponentProps<typeof Programa>, 'children'>
  faixa: AgeBand
  missoes: readonly Missao[]
  tarefa?: NonNullable<SimConfig['typing']> & {
    pista?: string
    dica?: string
    feita: boolean
    concluir: (frase: string) => void
    /** Fecha a Digitação e volta ao que a missão pediu. */
    voltar?: () => void
  }
  storage?: string
  ativo: boolean
  som: (frequencia: number) => void
  balao: BalaoComVoz
}) {
  const [historico, guardar] = useState<Historico>(() => carregar(storage, missoes) ?? {})
  const [[missao, rodada], ir] = useState<readonly [number, number]>(() =>
    tarefa ? [tarefa.level - 1, tarefa.round - 1] : ondeParou(historico, missoes),
  )
  useEffect(() => {
    if (!storage) return
    const mudou = (e: StorageEvent) => {
      if (e.key !== storage && e.key !== null) return
      const dados = carregar(storage, missoes)
      if (dados) guardar(dados)
    }
    window.addEventListener('storage', mudou)
    return () => window.removeEventListener('storage', mudou)
  }, [storage, missoes])
  const seguirMissao = useRef(false)
  const [aba, abrir] = useState<Aba>('treino')
  const [vez, recomecar] = useState(0)
  const [acabou, acabar] = useState(tarefa?.feita ?? false)
  const [pedido, pedir] = useState<Fala>(['Digite o texto da folha.'])
  const [troca, trocar] = useState<Fala | null>(null)
  const [dica, ajudar] = useState(false)

  const frase = tarefa?.phrase ?? missoes[missao]?.lines[rodada] ?? ''
  const abrirRodada = (m: number, r: number) => {
    ir([m, r])
    recomecar((n) => n + 1)
    acabar(false)
    trocar(null)
    ajudar(false)
    abrir('treino')
  }
  const doTreino = tarefa
    ? pedidoDaRodada(faixa, frase, tarefa.pista)
    : pedidoDoTreino(faixa, frase)
  const aDica =
    tarefa?.dica ??
    (faixa === 'faisca'
      ? 'A tecla certa é a amarela. Ela tem o mesmo desenho do quadro.'
      : faixa === 'visionario'
        ? 'A tecla de agora está amarela. Volte aos marcos F e J depois de cada palavra.'
        : 'A tecla amarela é a de agora. Se ela pedir Shift, segure as duas juntas.')
  const certo = acabou ? (tarefa ? rodadaCerta : treinoCerto)(faixa, frase) : null

  const treino = (
    <>
      <Fala
        largo
        pose={certo ? 'celebrating' : troca || dica ? 'thinking' : 'speaking'}
        ouvir={[umaFrase(certo ?? (dica ? [aDica] : (troca ?? pedido)))]}
        apoio={certo || !pedido[1] ? undefined : juntaALetra(pedido[1])}
        resposta={
          certo
            ? noLugarDoPedido('certa', certo)
            : dica
              ? { tipo: 'dica', texto: aDica }
              : troca
                ? noLugarDoPedido('quase', troca)
                : null
        }
      >
        {juntaALetra(pedido[0])}
      </Fala>
      <RodadaDeDigitacao
        key={`${missao}-${rodada}-${vez}`}
        faixa={faixa}
        frase={frase}
        nivel={missao + 1}
        pedido={doTreino}
        ativo={ativo}
        feita={vez === 0 && !!tarefa?.feita}
        ajuda={dica}
        noPrograma
        som={som}
        onPedido={pedir}
        onResposta={(fala) => {
          trocar(fala)
          ajudar(false)
        }}
        onFim={(resultado) => {
          acabar(true)
          // O progresso da atividade é dela. As estrelas são do treino livre.
          if (tarefa) tarefa.concluir(frase)
          if (tarefa?.phrase) return
          guardar(registrar(storage, missoes, historico, `${missao}-${rodada}`, resultado).dados)
        }}
      />
      <div className="kz-pe-no-programa">
        <BotaoComFigura
          acao="dica"
          emPeNoCelular
          disabled={acabou}
          aria-pressed={dica}
          onClick={() => ajudar(!dica)}
        />
        {acabou ? (
          <Botao
            papel="outro"
            icone={RotateCcw}
            emPeNoCelular
            onClick={() => abrirRodada(missao, rodada)}
          >
            Fazer de novo
          </Botao>
        ) : (
          <BotaoComFigura
            acao="recomecar"
            emPeNoCelular
            onClick={() => abrirRodada(missao, rodada)}
          />
        )}
        {!acabou ? (
          <ConfereSozinho faixa={faixa} />
        ) : tarefa ? (
          tarefa.voltar && (
            <Botao
              {...avancoDaDigitacao}
              papel="seguir"
              icone={ArrowRight}
              iconeNoFim
              onClick={tarefa.voltar}
            >
              Voltar ao desafio
            </Botao>
          )
        ) : (
          <Botao
            papel="seguir"
            icone={ArrowRight}
            {...avancoDaDigitacao}
            onClick={() => {
              if (rodada < 2) return abrirRodada(missao, rodada + 1)
              seguirMissao.current = missoes.some((_, m) => estrelasDe(historico, m) < 3)
              abrir('missoes')
            }}
          >
            {rodada < 2 ? 'Próxima frase' : 'Outra missão'}
          </Botao>
        )}
      </div>
    </>
  )
  if (tarefa) return <Programa {...janela}>{treino}</Programa>
  return (
    <Programa
      {...janela}
      comandos={
        <Abas
          rotulo="Digitação"
          className="kz-abas-do-programa"
          abas={pessoal ? [...ABAS, { id: 'pessoal', nome: 'Livre', icone: Keyboard }] : ABAS}
          aberta={aba}
          onAbrir={abrir}
        />
      }
    >
      {/* Ao consultar as outras abas, conserva a frase e desliga os ouvintes do treino. */}
      <Activity mode={aba === 'treino' ? 'visible' : 'hidden'}>{treino}</Activity>
      {aba === 'pessoal' && pessoal?.(() => abrir('treino'), som)}
      {aba === 'missoes' ? (
        <Missoes
          faixa={faixa}
          missoes={missoes}
          historico={historico}
          aoMostrar={(botao) => {
            if (botao && seguirMissao.current) {
              seguirMissao.current = false
              botao.focus()
            }
          }}
          atual={ondeParou(historico, missoes)[0]}
          balao={Fala}
          onAbrir={(m) =>
            abrirRodada(m, estrelasDe(historico, m) === 3 ? 0 : rodadaDe(historico, m))
          }
        />
      ) : aba === 'evolucao' ? (
        <Evolucao faixa={faixa} missoes={missoes} historico={historico} balao={Fala} />
      ) : null}
    </Programa>
  )
}

const FalaDaAba = ({
  balao: Fala,
  children: [frase, apoio],
}: {
  balao: BalaoComVoz
  children: Fala
}) => (
  <Fala largo ouvir={[umaFrase([frase, apoio])]} apoio={apoio}>
    {frase}
  </Fala>
)

function Missoes({
  faixa,
  missoes,
  historico,
  atual,
  aoMostrar,
  balao,
  onAbrir,
}: {
  faixa: AgeBand
  missoes: readonly Missao[]
  historico: Historico
  atual: number
  aoMostrar: (botao: HTMLButtonElement | null) => void
  balao: BalaoComVoz
  onAbrir: (missao: number) => void
}) {
  return (
    <>
      <FalaDaAba balao={balao}>
        {['Escolha uma missão.', 'Cada rodada completa vale uma estrela.']}
      </FalaDaAba>
      <ul className="kz-dig-missoes">
        {missoes.map((m, i) => {
          const estrelas = estrelasDe(historico, i)
          return (
            <li className="kz-carta kz-carta--branca" key={m.name}>
              <Ladrilho icone={icones[m.icon]} cor={coresDaMissao[i] ?? 'azul'} />
              <div>
                <b className="kz-nome">{m.name}</b>
                {faixa === 'faisca' ? null : <span className="kz-apoio">{m.skill}</span>}
              </div>
              <Estrelas acesas={estrelas} lado="calc(var(--fx-ladrilho) * 0.7)" />
              <Botao
                {...(i === atual && estrelas < 3 ? { ...enterDaDigitacao, ref: aoMostrar } : {})}
                papel={i === atual && estrelas < 3 ? 'seguir' : 'outro'}
                icone={i === atual && estrelas < 3 ? Play : estrelas === 3 ? RotateCcw : ArrowRight}
                aria-label={`${rotuloDaMissao(estrelas)}: ${m.name}`}
                onClick={() => onAbrir(i)}
              >
                {rotuloDaMissao(estrelas)}
              </Botao>
            </li>
          )
        })}
      </ul>
    </>
  )
}
const rotuloDaMissao = (estrelas: number) =>
  estrelas === 3 ? 'Fazer de novo' : estrelas ? 'Continuar' : 'Começar'

function Evolucao({
  faixa,
  missoes,
  historico,
  balao,
}: {
  faixa: AgeBand
  missoes: readonly Missao[]
  historico: Historico
  balao: BalaoComVoz
}) {
  const feitas = Object.values(historico)
  const total = feitas.length
  const ultima = feitas.at(-1)
  const treinar = teclasParaTreinar(
    feitas.map((r) => r.counts),
    3,
  )
  const maior = desde(faixa, 'construtor')
  return (
    <>
      <FalaDaAba balao={balao}>
        {total
          ? maior
            ? ['Veja o que você já treinou.', 'Cada rodada completa vale uma estrela.']
            : ['Olhe quantas estrelas você já tem!']
          : [
              'Suas estrelas vão aparecer aqui.',
              'Faça uma rodada no Treino para ganhar a primeira.',
            ]}
      </FalaDaAba>
      <div className="kz-dig-evolucao">
        <section className="kz-carta kz-carta--branca">
          <h2>{`${total} de ${missoes.length * 3} estrelas`}</h2>
          <ul>
            {missoes.map((m, i) => (
              <li key={m.name}>
                <b>{m.name}</b>
                <Estrelas
                  acesas={estrelasDe(historico, i)}
                  lado="calc(var(--fx-ladrilho) * 0.62)"
                />
              </li>
            ))}
          </ul>
        </section>
        {total ? (
          <div>
            <section className="kz-carta kz-carta--branca">
              <h2>{maior ? 'Teclas para treinar mais' : 'Teclas para treinar'}</h2>
              {treinar.length ? (
                <p className="kz-dig-teclas">
                  {treinar.map((k) => (
                    <kbd key={k}>{k}</kbd>
                  ))}
                </p>
              ) : (
                <p>Nenhuma tecla trocada até agora.</p>
              )}
            </section>
            {maior && ultima ? (
              <section className="kz-carta kz-carta--branca">
                <h2>Última rodada</h2>
                <dl>
                  <Linha nome="Precisão">{`${precisao(ultima.chars, ultima.errors)}%`}</Linha>
                  <Linha nome="Ritmo">
                    {`${ritmo(ultima.chars, ultima.elapsed) ?? 0} palavras por minuto`}
                  </Linha>
                </dl>
              </section>
            ) : null}
          </div>
        ) : null}
      </div>
    </>
  )
}
const Linha = ({ nome, children }: { nome: string; children: ReactNode }) => (
  <div>
    <dt>{nome}</dt>
    <dd>{children}</dd>
  </div>
)
