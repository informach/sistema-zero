import { clsx } from 'clsx'
import { Check, Flag, Minus, RotateCcw } from 'lucide-react'
import {
  type ComponentPropsWithoutRef,
  type ComponentPropsWithRef,
  type CSSProperties,
  Fragment,
  type ReactNode,
  useId,
} from 'react'
import { Desenho } from '../icone'
import { Ladrilho } from '../ladrilho'
import { Progresso } from '../progresso'
import type { CorDeFuncao } from '../regua'
import { type Icone, tinta } from '../tipos'

/**
 * As peças da prova (o simulado, a segunda fase, o diagnóstico), dentro da `TelaDoJogo`: as folhas
 * brancas em cima do `Palco`, as alternativas, o plano com as questões, as notas e a correção.
 */

/** Como as folhas dividem a linha no computador. No tablet e no celular elas se empilham. */
export type DivisaoDasFolhas = 'uma' | 'iguais' | 'abertura' | 'plano' | 'resultado' | 'fila'

export function Folhas({
  divisao = 'iguais',
  className,
  children,
}: {
  divisao?: DivisaoDasFolhas
  className?: string
  children: ReactNode
}) {
  return (
    <div className={clsx('kz-folhas', className)} data-divisao={divisao}>
      {children}
    </div>
  )
}

/** Uma coluna de folhas: a figura e a estimativa, o convite e os cartões da abertura. */
export function Pilha({
  noMeio = false,
  cresce = false,
  children,
  ...resto
}: {
  noMeio?: boolean
  cresce?: boolean
  children: ReactNode
} & Omit<ComponentPropsWithoutRef<'section'>, 'children'>) {
  const Etiqueta = resto['aria-label'] ? 'section' : 'div'
  return (
    <Etiqueta
      {...resto}
      className={clsx(
        'kz-folhas__pilha',
        noMeio && 'kz-folha--no-meio',
        cresce && 'kz-folha--cresce',
      )}
    >
      {children}
    </Etiqueta>
  )
}

/** Uma folha com a turma ao lado, no chão do palco: a pausa. */
export function ComATurma({ turma, children }: { turma: ReactNode; children: ReactNode }) {
  return (
    <div className="kz-com-a-turma">
      {children}
      {turma}
    </div>
  )
}

/** Uma folha branca sobre o palco. Com título, ela é uma parte da tela que tem nome. */
export function Folha({
  titulo,
  noMeio = false,
  noAlto = false,
  cresce = false,
  conversa = false,
  className,
  children,
  ...resto
}: {
  titulo?: ReactNode
  /** Só a altura do que tem dentro, no alto da linha: a questão ao lado de uma correção comprida. */
  noAlto?: boolean
  /** O conteúdo no meio da folha: as alternativas, a pausa. */
  noMeio?: boolean
  /** Fica com a altura que sobra na pilha: a folha da figura. */
  cresce?: boolean
  /** Uma folha só, com a conversa no meio dela: a pausa, a segunda volta, o plano inteiro. */
  conversa?: boolean
  children: ReactNode
} & Omit<ComponentPropsWithoutRef<'section'>, 'children'>) {
  const id = useId()
  const Etiqueta = titulo || resto['aria-label'] ? 'section' : 'div'
  return (
    <Etiqueta
      aria-labelledby={titulo ? id : undefined}
      {...resto}
      className={clsx(
        'kz-carta kz-folha',
        noMeio && 'kz-folha--no-meio',
        noAlto && 'kz-folha--no-alto',
        cresce && 'kz-folha--cresce',
        conversa && 'kz-folha--conversa',
        className,
      )}
    >
      {titulo ? (
        <h2 id={id} className="kz-nome">
          {titulo}
        </h2>
      ) : null}
      {children}
    </Etiqueta>
  )
}

export type AlternativaDaProva = {
  id: string
  /** Nos jogos sem React, o evento é delegado ao palco. */
  acao?: string
  /** Sem letra é a "Deixar em branco": cinza e no meio. */
  letra?: string
  /** "A: 542": o que o leitor de tela diz e o que os testes procuram. */
  rotulo: string
  conteudo: ReactNode
  escolhida?: boolean
  riscada?: boolean
  /** Na correção: a certa, e a que a pessoa marcou quando não é ela. */
  resposta?: 'certa' | 'quase'
}

/**
 * As alternativas, uma embaixo da outra. Sem `onEscolher` nem ação delegada é a correção: a mesma lista, sem botões,
 * com o contorno e a bolinha da resposta.
 */
export function Alternativas({
  itens,
  onEscolher,
  onRiscar,
  desligada = false,
  rotulo = 'Alternativas',
  className,
}: {
  className?: string
  itens: readonly AlternativaDaProva[]
  onEscolher?: (id: string) => void
  /** Do Arquiteto em diante: riscar a que já descartou. */
  onRiscar?: (id: string) => void
  desligada?: boolean
  rotulo?: string
}) {
  const classe = (a: AlternativaDaProva) =>
    clsx(
      'kz-carta kz-escolha kz-escolha--resposta kz-alternativa',
      !a.letra && 'kz-alternativa--branco',
    )
  const dentro = (a: AlternativaDaProva) => (
    <>
      {a.letra ? (
        <span className="kz-alternativa__letra" aria-hidden>
          {a.letra}
        </span>
      ) : null}
      <span className="kz-alternativa__texto">{a.conteudo}</span>
    </>
  )
  if (!onEscolher && !itens.some((a) => a.acao))
    return (
      <ul className="kz-alternativas" aria-label={rotulo}>
        {itens.map((a) => (
          <li key={a.id} aria-label={a.rotulo} className={classe(a)} data-resposta={a.resposta}>
            {dentro(a)}
            {a.resposta ? (
              <span className="kz-alternativa__marca" aria-hidden>
                <Desenho icone={a.resposta === 'certa' ? Check : RotateCcw} traco={3.4} />
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    )
  return (
    // biome-ignore lint/a11y/useSemanticElements: um grupo de botões que ligam e desligam
    <div role="group" className={clsx('kz-alternativas', className)} aria-label={rotulo}>
      {itens.map((a) => {
        const botao = (
          <button
            type="button"
            aria-label={`${a.rotulo}${a.riscada ? ', riscada' : ''}`}
            aria-pressed={a.escolhida === true}
            data-riscada={a.riscada ? '' : undefined}
            disabled={desligada}
            className={classe(a)}
            data-do={a.acao}
            onClick={onEscolher ? () => onEscolher(a.id) : undefined}
          >
            {dentro(a)}
          </button>
        )
        if (!onRiscar || !a.letra) return <Fragment key={a.id}>{botao}</Fragment>
        return (
          <div key={a.id} className="kz-alternativas__linha">
            {botao}
            <button
              type="button"
              aria-label={a.riscada ? `Desfazer o risco da ${a.letra}` : `Riscar a ${a.letra}`}
              aria-pressed={a.riscada === true}
              disabled={desligada}
              className="kz-carta kz-quadrado kz-alternativa__risco"
              onClick={() => onRiscar(a.id)}
            >
              <Desenho icone={Minus} traco={3.4} />
            </button>
          </div>
        )
      })}
    </div>
  )
}

export type Pilula<T extends string | number | null> = {
  id: T
  nome: ReactNode
  /** Quando o nome curto não basta para quem ouve. */
  rotulo?: string
}

/** Uma escolha curta com título: "Conferi por", "Estratégia", a meta de tempo. */
export function Pilulas<T extends string | number | null>({
  titulo,
  apoio,
  rotulo,
  itens,
  valor,
  onEscolher,
  desligada = false,
  className,
  children,
  ...resto
}: {
  titulo?: ReactNode
  /** Ao lado do título, em cinza: "(opcional)". */
  apoio?: ReactNode
  /** O nome do grupo quando o título não é o texto dele. */
  rotulo?: string
  itens: readonly Pilula<T>[]
  valor?: T
  onEscolher: (id: T) => void
  desligada?: boolean
  /** Embaixo das opções: o que a escolhida quer dizer. */
  children?: ReactNode
} & Omit<ComponentPropsWithoutRef<'div'>, 'children'>) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: um grupo de botões que ligam e desligam
    <div
      {...resto}
      role="group"
      aria-label={rotulo ?? (typeof titulo === 'string' ? titulo : undefined)}
      className={clsx('kz-pilulas', className)}
    >
      {titulo ? (
        <p className="kz-pilulas__titulo">
          {titulo}
          {apoio ? <span className="kz-apoio"> {apoio}</span> : null}
        </p>
      ) : null}
      <div className="kz-pilulas__fila">
        {itens.map((item) => (
          <button
            key={String(item.id)}
            type="button"
            aria-label={item.rotulo}
            aria-pressed={item.id === valor}
            disabled={desligada}
            className="kz-carta kz-escolha kz-pilula"
            onClick={() => onEscolher(item.id)}
          >
            {item.nome}
          </button>
        ))}
      </div>
      {children}
    </div>
  )
}

export type EstadoNoPlano = 'respondida' | 'conferida' | 'marcada' | 'pulada' | 'livre'

export type QuestaoNoPlano = {
  /** Na segunda volta pode ser o item: "4b". */
  numero: number | string
  estado: EstadoNoPlano
  atual?: boolean
  /** "Questão 3, respondida". */
  rotulo: string
  /** Quando a lista mostra só algumas (as que faltam): a posição desta na prova, contando de 0. */
  posicao?: number
}

export type TrechoNoPlano = {
  /** "Trecho 2"; sem nome quando a prova é um trecho só. */
  nome?: string
  /** No fim da linha do nome: o tempo da meta. */
  lado?: ReactNode
  questoes: readonly QuestaoNoPlano[]
}

const FIGURA_DO_ESTADO = { conferida: Check, marcada: Flag } as const

function FiguraDoEstado({ estado }: { estado: EstadoNoPlano }) {
  const icone = estado === 'conferida' || estado === 'marcada' ? FIGURA_DO_ESTADO[estado] : null
  return icone ? <Desenho icone={icone} traco={3.4} /> : null
}

/** As questões da prova, por trecho. Tocar numa leva a ela. */
export function PlanoDaProva({
  trechos,
  abrir,
  grande = false,
  rotulo,
}: {
  trechos: readonly TrechoNoPlano[]
  /** Recebe a posição da questão na prova, contando de 0. */
  abrir?: (indice: number) => void
  /** Na tela do plano e na segunda volta. */
  grande?: boolean
  /** O nome do grupo: "As 15 questões". */
  rotulo?: string
}) {
  let conta = 0
  return (
    // biome-ignore lint/a11y/useSemanticElements: um grupo de botões
    <div role="group" aria-label={rotulo} className="kz-plano" data-grande={grande || undefined}>
      {trechos.map((trecho, t) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: posição fixa do trecho
        <div key={t} className="kz-plano__trecho">
          {trecho.nome || trecho.lado ? (
            <p className="kz-plano__nome">
              <span>{trecho.nome}</span>
              {trecho.lado ? <span>{trecho.lado}</span> : null}
            </p>
          ) : null}
          <div className="kz-plano__fila">
            {trecho.questoes.map((questao) => {
              const indice = questao.posicao ?? conta
              conta++
              return (
                <button
                  key={questao.numero}
                  type="button"
                  aria-label={questao.rotulo}
                  aria-current={questao.atual ? 'step' : undefined}
                  data-estado={questao.estado}
                  disabled={!abrir}
                  className="kz-questao"
                  onClick={() => abrir?.(indice)}
                >
                  <span>{questao.numero}</span>
                  <FiguraDoEstado estado={questao.estado} />
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

/** O palco com o plano da prova ao lado, do Construtor em diante, só no computador. */
export function ComPlano({
  titulo = 'Plano da prova',
  plano,
  children,
}: {
  titulo?: string
  /** O `PlanoDaProva` e a legenda. Sem plano, o palco fica com a linha toda. */
  plano?: ReactNode
  children: ReactNode
}) {
  if (!plano) return children
  return (
    <div className="kz-com-plano">
      {children}
      <aside className="kz-carta kz-plano-ao-lado" aria-label={titulo}>
        <h2 className="kz-nome">{titulo}</h2>
        {plano}
      </aside>
    </div>
  )
}

/** No meio da barra: a questão aberta. Fora do computador a barrinha entra no lugar do plano. */
export function OndeEsta({
  children,
  feito,
  total,
  barrinha = false,
}: {
  /** "Trecho 2 de 3 · Questão 7 de 15". */
  children: string
  feito: number
  total: number
  barrinha?: boolean
}) {
  return (
    <span className="kz-linha kz-onde">
      <b>{children}</b>
      {barrinha ? <Progresso feito={feito} total={total} rotulo={children} cor="azul" /> : null}
    </span>
  )
}

/** O que cada cor do plano quer dizer, só com os estados que a faixa tem. */
export function LegendaDoPlano({
  itens,
  noMeio = false,
}: {
  itens: readonly { estado: EstadoNoPlano; nome: string }[]
  noMeio?: boolean
}) {
  return (
    <ul className={clsx('kz-legenda', noMeio && 'kz-legenda--no-meio')}>
      {itens.map(({ estado, nome }) => (
        <li key={estado}>
          <i className="kz-questao" data-estado={estado} aria-hidden>
            <FiguraDoEstado estado={estado} />
          </i>
          {nome}
        </li>
      ))}
    </ul>
  )
}

export type NotaDaQuestao = {
  /** Na segunda fase é o item: "2a". */
  numero: number | string
  /** `null`: ainda sem nota (o item explicado, antes da revisão). */
  certa: boolean | null
  rotulo: string
}

/** No resultado: verde a que acertou, laranja a que vale rever. Tocar abre a correção. */
export function NotasDaProva({
  notas,
  abrir,
  colunas = 5,
  rotulo,
}: {
  notas: readonly NotaDaQuestao[]
  abrir?: (indice: number) => void
  colunas?: 5 | 10
  rotulo?: string
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: um grupo de botões
    <div role="group" aria-label={rotulo} className="kz-notas" data-colunas={colunas}>
      {notas.map((nota, i) => (
        <button
          key={nota.numero}
          type="button"
          aria-label={nota.rotulo}
          data-resposta={nota.certa === null ? undefined : nota.certa ? 'certa' : 'quase'}
          disabled={!abrir}
          className="kz-questao kz-nota"
          onClick={() => abrir?.(i)}
        >
          <span>{nota.numero}</span>
          {nota.certa === null ? null : (
            <Desenho icone={nota.certa ? Check : RotateCcw} traco={3.4} />
          )}
        </button>
      ))}
    </div>
  )
}

/** A festa de quem entregou, em cima do palco: a cena, o título e a conta dos acertos. */
export function FestaDaProva({
  cena,
  titulo,
  ouvir,
  conta,
  children,
}: {
  cena: ReactNode
  titulo: ReactNode
  ouvir?: ReactNode
  /** "Acertou 9 de 15". */
  conta: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="kz-festa-da-prova">
      {cena}
      <span className="kz-linha">
        <h2 className="kz-secao">{titulo}</h2>
        {ouvir}
      </span>
      <p className="kz-festa-da-prova__conta">{conta}</p>
      {children}
    </div>
  )
}

/** Um assunto da correção: "Sua resposta", "Como pensar", "Em símbolos". */
export function Topico({
  icone,
  cor,
  titulo,
  className,
  children,
  ...resto
}: {
  icone: Icone
  cor: CorDeFuncao
  titulo: ReactNode
  children?: ReactNode
} & Omit<ComponentPropsWithRef<'div'>, 'children' | 'title'>) {
  return (
    <div {...resto} className={clsx('kz-topico', className)}>
      <Ladrilho icone={icone} cor={cor} />
      <div className="kz-topico__texto">
        <b className="kz-nome">{titulo}</b>
        {children}
      </div>
    </div>
  )
}

/** Por onde a prova já passou, nas pausas: os trechos feitos com o desenho de certo. */
export function TrechosFeitos({ feitos, total }: { feitos: number; total: number }) {
  return (
    <ol className="kz-trechos">
      {Array.from({ length: total }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: posição fixa do trecho
        <li key={i} data-feito={i < feitos || undefined}>
          <i aria-hidden>{i < feitos ? <Desenho icone={Check} traco={3.6} /> : i + 1}</i>
          Trecho {i + 1}
          {i < feitos ? <span className="kz-so-leitor"> feito</span> : null}
        </li>
      ))}
    </ol>
  )
}

/**
 * As notas de uma resposta explicada, cada uma com o que ela pede. Com `onEscolher`, a pessoa toca na
 * linha que combina com a resposta dela.
 */
export function NotasPeloCriterio({
  itens,
  escolhida,
  onEscolher,
  rotulo,
}: {
  itens: readonly { id: string; nota: ReactNode; texto: ReactNode; rotulo?: string }[]
  escolhida?: string | null
  onEscolher?: (id: string) => void
  /** "A sua nota para o item c". */
  rotulo?: string
}) {
  if (!onEscolher)
    return (
      <ul className="kz-criterios">
        {itens.map(({ id, nota, texto }) => (
          <li key={id} className="kz-criterio">
            <b className="kz-nome">{nota}</b>
            <span>{texto}</span>
          </li>
        ))}
      </ul>
    )
  return (
    // biome-ignore lint/a11y/useSemanticElements: um grupo de botões que ligam e desligam
    <div role="group" aria-label={rotulo} className="kz-criterios">
      {itens.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-label={item.rotulo}
          aria-pressed={item.id === escolhida}
          className="kz-carta kz-escolha kz-criterio"
          onClick={() => onEscolher(item.id)}
        >
          <b className="kz-nome">{item.nota}</b>
          <span>{item.texto}</span>
        </button>
      ))}
    </div>
  )
}

/** Um valor para mexer e ver o resto mudar: o nome, o valor de agora e a barra que desliza. */
export function ValorParaMexer({
  rotulo,
  valor,
  de,
  ate,
  onMexer,
  ...resto
}: {
  rotulo: string
  valor: number
  de: number
  ate: number
  onMexer: (valor: number) => void
} & Omit<ComponentPropsWithoutRef<'b'>, 'children'>) {
  return (
    <label className="kz-valor-para-mexer">
      <span>{rotulo}:</span>
      <b {...resto}>{valor}</b>
      <input
        type="range"
        aria-label={rotulo}
        min={de}
        max={ate}
        step={1}
        value={valor}
        onChange={(e) => {
          const novo = Number(e.currentTarget.value)
          if (Number.isFinite(novo)) onMexer(novo)
        }}
      />
    </label>
  )
}

/** Valores lado a lado, em barras: o nome, a barra e quanto dá. */
export function BarrasDeValor({
  itens,
}: {
  itens: readonly {
    nome: string
    valor: ReactNode
    /** De 0 a 1. */
    parte: number
    cor: CorDeFuncao
  }[]
}) {
  return (
    <ul className="kz-barras">
      {itens.map((item) => (
        <li key={item.nome} data-barra="">
          <span>{item.nome}</span>
          <i
            aria-hidden
            style={{ ...tinta(item.cor), width: `${Math.round(item.parte * 100)}%` }}
          />
          <b>{item.valor}</b>
        </li>
      ))}
    </ul>
  )
}

/** Frases curtas, cada uma na sua caixinha: o tempo dos trechos, o que vale treinar. */
export function Frases({ itens }: { itens: readonly ReactNode[] }) {
  return (
    <ul className="kz-frases">
      {itens.map((frase, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: lista fixa, só de leitura
        <li key={i}>{frase}</li>
      ))}
    </ul>
  )
}

/** Onde aparece o que foi teclado: a resposta em número e a conta da calculadora. */
export function Visor({
  aDireita = false,
  unidade,
  className,
  children,
  ...resto
}: {
  /** Como numa calculadora. */
  aDireita?: boolean
  unidade?: ReactNode
  children: ReactNode
} & Omit<ComponentPropsWithoutRef<'div'>, 'children'>) {
  return (
    <div {...resto} className={clsx('kz-visor', aDireita && 'kz-visor--a-direita', className)}>
      <b>{children}</b>
      {unidade ? <span>{unidade}</span> : null}
    </div>
  )
}

export type Tecla = {
  id: string
  /** O nome falado: "Apagar o último número". */
  rotulo: string
  conteudo: ReactNode
  /** `sinal` azul (as contas); `palavra` com letra menor (Limpar, Apagar). */
  tipo?: 'sinal' | 'palavra'
  /** Na linha inteira: o "=" da calculadora. */
  larga?: boolean
  desligada?: boolean
}

/** O teclado da tela: os números da resposta e a calculadora do Realizador. */
export function Teclas({
  teclas,
  onTecla,
  colunas,
  rotulo,
}: {
  teclas: readonly Tecla[]
  onTecla: (id: string) => void
  colunas: number
  rotulo: string
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: um grupo de botões
    <div
      role="group"
      aria-label={rotulo}
      className="kz-teclas"
      style={{ '--kz-colunas': colunas } as CSSProperties}
    >
      {teclas.map((tecla) => (
        <button
          key={tecla.id}
          type="button"
          aria-label={tecla.rotulo}
          data-tipo={tecla.tipo}
          data-tecla={tecla.id}
          data-larga={tecla.larga ? '' : undefined}
          disabled={tecla.desligada}
          className="kz-carta kz-tecla"
          onClick={() => onTecla(tecla.id)}
        >
          {tecla.conteudo}
        </button>
      ))}
    </div>
  )
}
