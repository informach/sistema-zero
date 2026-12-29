'use client'

import { clsx } from 'clsx'
import { Check } from 'lucide-react'
import type { KeyboardEvent, ReactNode } from 'react'
import { Desenho } from './icone'
import { Ladrilho } from './ladrilho'
import { Numero } from './passos'
import type { CorDeFuncao } from './regua'
import type { Icone } from './tipos'

export interface OpcaoDaEscolha<T extends string> {
  id: T
  texto: ReactNode
  /** Embaixo do nome: o que é aquilo, em poucas palavras. */
  frase?: ReactNode
  /** Figura colorida (até o Explorador e onde ajuda) ou a letra da alternativa. */
  figura?: { icone: Icone; cor: CorDeFuncao } | ReactNode
  letra?: string
  /** A `Foto` da criação, no lugar da figura: a escolhida ganha também o desenho de certo. */
  foto?: ReactNode
  /** Depois de conferir. */
  resposta?: 'certa' | 'quase'
  desligada?: boolean
  /** Um botão da própria opção, embaixo dela: "Ver rodando". */
  acao?: ReactNode
}

function ehFigura(valor: unknown): valor is { icone: Icone; cor: CorDeFuncao } {
  return typeof valor === 'object' && valor !== null && 'icone' in valor && 'cor' in valor
}

/**
 * As opções que a pessoa toca para escolher ou responder. A escolhida ganha contorno azul e fundo
 * claro. Uma só (`escolhidas` com um item) ou várias: quem decide é quem chama.
 */
export function Escolhas<T extends string>({
  rotulo,
  opcoes,
  escolhidas,
  onEscolher,
  desligada = false,
  emLinha = false,
  ladoALado = false,
  colunas = 3,
  marcarFoto = true,
  className,
}: {
  rotulo: string
  opcoes: readonly OpcaoDaEscolha<T>[]
  escolhidas: readonly T[]
  onEscolher: (id: T) => void
  desligada?: boolean
  /** A figura ao lado da frase também na Faísca e no Explorador, onde ela costuma ir em cima. */
  emLinha?: boolean
  /** Perguntas de preferência: as opções na mesma linha, com a marca do escolhido. */
  ladoALado?: boolean
  /** Use false para deixar a prévia da cor ou da grade inteira, sem o ícone sobre ela. */
  marcarFoto?: boolean
  /** Com `foto`, quantas por linha quando cabe. */
  colunas?: 1 | 2 | 3 | 4 | 5
  className?: string
}) {
  const comFigura = opcoes.some((o) => o.figura)
  const comFoto = opcoes.some((o) => o.foto)
  return (
    <fieldset
      aria-label={rotulo}
      data-colunas={comFoto ? colunas : undefined}
      className={clsx(
        'kz-escolhas',
        comFigura && 'kz-escolhas--figura',
        comFigura && emLinha && 'kz-escolhas--linha',
        comFoto && 'kz-escolhas--foto',
        ladoALado && 'kz-escolhas--lado',
        className,
      )}
    >
      {opcoes.map((opcao) => {
        const botao = (
          <button
            key={opcao.id}
            type="button"
            aria-pressed={escolhidas.includes(opcao.id)}
            disabled={desligada || opcao.desligada}
            data-resposta={opcao.resposta}
            onClick={() => onEscolher(opcao.id)}
            className="kz-carta kz-escolha"
          >
            {ladoALado ? (
              <span className="kz-escolha__marca" aria-hidden>
                {escolhidas.includes(opcao.id) ? <Desenho icone={Check} traco={3.6} /> : null}
              </span>
            ) : null}
            {ehFigura(opcao.figura) ? (
              <Ladrilho icone={opcao.figura.icone} cor={opcao.figura.cor} />
            ) : (
              opcao.figura
            )}
            {opcao.foto}
            {opcao.letra ? <b className="kz-nome kz-escolha__letra">{opcao.letra}</b> : null}
            {opcao.frase ? (
              <span className="kz-escolha__texto">
                <span className="kz-nome">{opcao.texto}</span>
                <span className="kz-apoio">{opcao.frase}</span>
              </span>
            ) : (
              <span className={opcao.foto ? 'kz-nome' : undefined}>{opcao.texto}</span>
            )}
            {marcarFoto && opcao.foto && escolhidas.includes(opcao.id) ? (
              <Ladrilho icone={Check} cor="azul" />
            ) : null}
          </button>
        )
        return opcao.acao ? (
          <div key={opcao.id} className="kz-escolha-e-acao">
            {botao}
            {opcao.acao}
          </div>
        ) : (
          botao
        )
      })}
    </fieldset>
  )
}

/** As opções separadas em grupos que têm ordem, um ao lado do outro: os níveis dos modelos prontos. */
export function EscolhasPorNivel<T extends string>({
  niveis,
  escolhida,
  onEscolher,
}: {
  niveis: readonly { nome: string; opcoes: readonly OpcaoDaEscolha<T>[] }[]
  escolhida: T
  onEscolher: (id: T) => void
}) {
  return (
    <div className="kz-niveis">
      {niveis.map(({ nome, opcoes }, i) => (
        <section key={nome}>
          <h3 className="kz-linha kz-nome">
            <Numero numero={i + 1} suave />
            {nome}
          </h3>
          <Escolhas
            rotulo={nome}
            opcoes={opcoes}
            escolhidas={[escolhida]}
            onEscolher={onEscolher}
            colunas={1}
          />
        </section>
      ))}
    </div>
  )
}

/** Um pedaço de uma janela de criar: a pergunta e, embaixo, as opções dela. */
export function Pergunta({ titulo, children }: { titulo: ReactNode; children: ReactNode }) {
  return (
    <section className="kz-pergunta">
      <h3 className="kz-nome">{titulo}</h3>
      {children}
    </section>
  )
}

/** Em um grupo de botões em linha, as setas do teclado levam para o vizinho e já escolhem. */
function andarComAsSetas(evento: KeyboardEvent<HTMLElement>) {
  const botoes = [...evento.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled')]
  const atual = botoes.indexOf(evento.target as HTMLButtonElement)
  const vai = {
    ArrowRight: atual + 1,
    ArrowDown: atual + 1,
    ArrowLeft: atual - 1,
    ArrowUp: atual - 1,
    Home: 0,
    End: -1,
  }[evento.key]
  if (vai === undefined) return
  evento.preventDefault()
  const vizinho = botoes[(vai + botoes.length) % botoes.length]
  vizinho?.focus()
  vizinho?.click()
}

/**
 * Uma escolha de poucas palavras numa janela de criar: "Em que linguagem?", JavaScript ou Python. Tem
 * o desenho das `Abas`, mas responde uma pergunta em vez de trocar a lista. Pode começar sem resposta.
 */
export function EscolhaCurta<T extends string>({
  titulo,
  opcoes,
  escolhida,
  onEscolher,
  desligada = false,
  children,
}: {
  titulo: string
  opcoes: readonly { id: T; nome: string; icone?: Icone; desligada?: boolean }[]
  escolhida: T | null
  onEscolher: (id: T) => void
  desligada?: boolean
  /** Um aviso embaixo das opções: "Procurando o Python". */
  children?: ReactNode
}) {
  const doTeclado = opcoes.some(({ id }) => id === escolhida)
    ? escolhida
    : opcoes.find((opcao) => !opcao.desligada)?.id
  return (
    <Pergunta titulo={titulo}>
      <div role="radiogroup" aria-label={titulo} className="kz-abas" onKeyDown={andarComAsSetas}>
        {opcoes.map(({ id, nome, icone, desligada: fechada }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={id === escolhida}
            tabIndex={id === doTeclado ? 0 : -1}
            disabled={desligada || fechada}
            onClick={() => onEscolher(id)}
          >
            {icone ? <Desenho icone={icone} /> : null}
            {nome}
          </button>
        ))}
      </div>
      {children}
    </Pergunta>
  )
}

/**
 * Troca a lista que aparece, sem sair da página: Caminho e Lista, os níveis, liga e mês. De duas a
 * quatro opções. As setas do teclado andam entre elas. Onde nenhum ícone diz o que é (blusa, calça),
 * `figura` leva a foto pequena de uma peça.
 */
export function Abas<T extends string>({
  rotulo,
  abas,
  aberta,
  onAbrir,
  className,
}: {
  rotulo: string
  abas: readonly {
    id: T
    nome: string
    icone?: Icone
    figura?: ReactNode
    /** O nome falado, quando o desenho da aba diz alguma coisa: "Item a: falta". */
    dito?: string
  }[]
  aberta: T
  onAbrir: (id: T) => void
  className?: string
}) {
  return (
    <div
      role="tablist"
      aria-label={rotulo}
      className={clsx('kz-abas', className)}
      onKeyDown={andarComAsSetas}
    >
      {abas.map((aba) => (
        <button
          key={aba.id}
          type="button"
          role="tab"
          aria-label={aba.dito}
          aria-selected={aba.id === aberta}
          tabIndex={aba.id === aberta ? 0 : -1}
          onClick={() => onAbrir(aba.id)}
        >
          {aba.icone ? <Desenho icone={aba.icone} /> : aba.figura}
          {aba.nome}
        </button>
      ))}
    </div>
  )
}

/**
 * Tela menor: as partes de uma ferramenta que no computador ficam lado a lado (Blocos e Jogo, no
 * Estúdio) viram abas da largura toda. Cada parte tem desenho e palavra; do Arquiteto em diante a
 * peça mostra só a palavra. Na Faísca e no Explorador, `aoLado` leva o Ouvir, que diz onde fica cada
 * parte pelo desenho dela. `ids` liga cada aba ao seu painel; sem ele, quando a parte mora em mais de
 * um lugar da tela, são botões que dizem qual está ligado.
 */
export function AbasDaTela<T extends string>({
  rotulo,
  abas,
  aberta,
  onAbrir,
  ids,
  aoLado,
}: {
  rotulo: string
  abas: readonly { id: T; nome: ReactNode; icone?: Icone }[]
  aberta: T
  onAbrir: (id: T) => void
  ids?: (id: T) => { aba: string; painel: string }
  aoLado?: ReactNode
}) {
  const botoes = abas.map(({ id, nome, icone }) => (
    <button
      key={id}
      type="button"
      {...(ids
        ? {
            id: ids(id).aba,
            role: 'tab',
            'aria-selected': id === aberta,
            'aria-controls': ids(id).painel,
            tabIndex: id === aberta ? 0 : -1,
          }
        : { 'aria-pressed': id === aberta })}
      onClick={() => onAbrir(id)}
    >
      {icone ? <Desenho icone={icone} /> : null}
      {nome}
    </button>
  ))
  return (
    <div className="kz-abas-da-tela">
      {ids ? (
        <div role="tablist" aria-label={rotulo} className="kz-abas" onKeyDown={andarComAsSetas}>
          {botoes}
        </div>
      ) : (
        <nav aria-label={rotulo} className="kz-abas">
          {botoes}
        </nav>
      )}
      {aoLado}
    </div>
  )
}
