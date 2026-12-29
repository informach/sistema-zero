'use client'

import { Abas, Caixinha } from '@sistemazero/ui/kids'
import {
  FiguraParaRiscar,
  Folha,
  Folhas,
  type LugarDoPalco,
  NotasPeloCriterio,
  Palco,
  Pilha,
  Pilulas,
  Topico,
} from '@sistemazero/ui/kids/jogo'
import { Check, ClipboardCheck, Lightbulb, Minus, RotateCcw } from 'lucide-react'
import type { ReactNode, Ref } from 'react'
import { FiguraDaProva } from '../figuras/ilustracao'
import type { MidiaDaExplicacao } from '../midia-da-explicacao'
import {
  type Correcao,
  type Explicacao,
  explicacaoFeita,
  type LetraDoItem,
  NOTAS_DO_ITEM,
  type NotaDoItem,
  type Questao,
} from '../modelo'
import { CRITERIOS_DO_ITEM_C, textoDaNotaSugerida } from '../modelo-arquiteto-telas'
import { PONTOS_DO_ITEM, rubricaEmNiveis } from '../modelo-inventor-telas'
import { BotaoDoTreino, type TreinoDaCorrecao } from './correcao'
import { SuaExplicacao } from './explicacao'
import { BalaoDaProva, FolhaDaFigura, PalcoDaQuestao } from './questao'
import type { Leitura } from './tela'

/** A questão da 2ª fase: uma história com três perguntas (a, b e c). A c é para explicar. */

// ── Responder ─────────────────────────────────────────────────────────────────────────────

export type ItemNaAba = Readonly<{
  letra: LetraDoItem
  /** "falta", "conferi", "verificar", "em parte", "revisado" ou "feito". */
  estado: string
  /** O índice do passo na prova. */
  passo: number
}>

const VALEM = `O item a vale ${PONTOS_DO_ITEM.a} pontos, o b vale ${PONTOS_DO_ITEM.b} e o c vale ${PONTOS_DO_ITEM.c}.`

export function QuestaoEmItens({
  leitura,
  aviso,
  dica,
  lugar,
  plano,
  questao,
  itens,
  aberto,
  onAbrir,
  children,
}: Readonly<{
  leitura: Leitura
  aviso?: string | null
  dica?: string | null
  lugar: LugarDoPalco
  plano?: ReactNode
  /** O item aberto. */
  questao: Questao
  itens: readonly ItemNaAba[]
  /** O passo do item aberto. */
  aberto: number
  onAbrir: (passo: number) => void
  /** A resposta do item. */
  children: ReactNode
}>) {
  const { item } = questao
  if (!item) return null
  return (
    <>
      <BalaoDaProva leitura={leitura} aviso={aviso} dica={dica}>
        {item.contexto}
      </BalaoDaProva>
      <PalcoDaQuestao
        lugar={lugar}
        plano={plano}
        esquerda={
          <>
            <FolhaDaFigura key={item.primeiro} questao={questao} rabisco />
            <Folha>
              <p className="kz-apoio">{VALEM}</p>
            </Folha>
          </>
        }
      >
        <Abas
          rotulo="Itens"
          abas={itens.map(({ letra, estado, passo }) => ({
            id: String(passo),
            nome: `Item ${letra}`,
            icone: estado === 'falta' || estado === 'em parte' ? undefined : Check,
            dito: `Item ${letra}: ${estado}`,
          }))}
          aberta={String(aberto)}
          onAbrir={(passo) => {
            if (Number(passo) !== aberto) onAbrir(Number(passo))
          }}
        />
        <Pilha role="tabpanel" aria-label={`Item ${item.letra}`}>
          <h2 className="kz-nome">{`${item.letra}) ${item.pergunta}`}</h2>
          {children}
        </Pilha>
      </PalcoDaQuestao>
    </>
  )
}

/** Do Arquiteto em diante, antes de guardar o item c: os três critérios e a nota que a pessoa se dá. */
export function RevisaoComCriterios({
  criterios = CRITERIOS_DO_ITEM_C,
  marcados,
  onCriterio,
  vazias,
  nota,
  onNota,
  desligada,
  ref,
}: Readonly<{
  criterios?: readonly string[]
  marcados: readonly boolean[]
  onCriterio: (qual: number) => void
  /** "Ainda em branco: …": as partes vazias. */
  vazias?: string | null
  nota: NotaDoItem | null
  onNota: (nota: NotaDoItem) => void
  desligada: boolean
  ref?: Ref<HTMLDivElement>
}>) {
  return (
    <Topico
      ref={ref}
      role="region"
      aria-label="Revise com os critérios"
      icone={ClipboardCheck}
      cor="amarelo"
      titulo="Revise com os critérios antes de guardar"
    >
      {criterios.map((criterio, i) => (
        <Caixinha
          key={criterio}
          checked={marcados[i] === true}
          onChange={() => onCriterio(i)}
          disabled={desligada}
        >
          {criterio}
        </Caixinha>
      ))}
      {vazias ? <p data-vazias="">{vazias}</p> : null}
      <p data-nota-sugerida="">{textoDaNotaSugerida(marcados.filter(Boolean).length)}</p>
      <Pilulas
        titulo="Quanto você acha que vale"
        itens={NOTAS_DO_ITEM.map((n) => ({ id: n, nome: n, rotulo: `Me dou ${n}` }))}
        valor={nota ?? undefined}
        onEscolher={onNota}
        desligada={desligada}
      />
    </Topico>
  )
}

// ── Conferir ──────────────────────────────────────────────────────────────────────────────

export type ItemCorrigido = Readonly<{
  questao: Questao
  correcao: Correcao
  suaResposta: string
  comoPensar: string
  explicacao: Explicacao | null
}>

/** O que a tela (e o Ouvir) diz em cima da rubrica. */
export const compararComASua = (emBranco: boolean) =>
  emBranco
    ? 'Em branco, o item c vale 0. Leia “Um jeito de resolver” e tente dizer o porquê com as suas palavras.'
    : 'Leia “Um jeito de resolver”. Qual linha combina com a sua explicação? Toque nela para se dar a nota.'

const rotuladas = (linhas: readonly (readonly [string, string | null | undefined])[]) =>
  linhas.map(([rotulo, texto]) =>
    texto ? (
      <p key={rotulo}>
        <b>{rotulo}</b> {texto}
      </p>
    ) : null,
  )

/** Os três itens de um lado; do outro, a figura e a nota que a própria pessoa se dá no item c. */
export function CorrecaoDosItens({
  leitura,
  lugar,
  titulo,
  itens,
  caminhos,
  children,
  nota,
  midia,
  treino,
  onTreinar,
}: Readonly<{
  leitura: Leitura
  lugar: LugarDoPalco
  /** "Um jeito de resolver"; do Arquiteto em diante, "Dois jeitos de resolver". */
  titulo: string
  itens: readonly ItemCorrigido[]
  /** Depois do primeiro caminho de cada item: "Em símbolos:" ou "Outro caminho, pela tabela:". */
  caminhos: (item: ItemCorrigido) => readonly (readonly [string, string])[]
  /** O Investigue, a comparação e o "E se…?". */
  children?: ReactNode
  /** O `NotaDoItemC`. */
  nota: ReactNode
  midia?: MidiaDaExplicacao
  treino: TreinoDaCorrecao | null
  onTreinar: (href: string) => void
}>) {
  const primeiro = itens[0]?.questao
  if (!primeiro) return null
  return (
    <>
      <BalaoDaProva leitura={leitura}>{primeiro.item?.contexto ?? primeiro.enunciado}</BalaoDaProva>
      <Palco lugar={lugar}>
        <Folhas>
          <Folha titulo={titulo}>
            {itens.map((item) => (
              <ItemComACorrecao
                key={item.questao.stepId}
                item={item}
                caminhos={caminhos(item)}
                midia={midia}
              />
            ))}
            {children}
          </Folha>
          <Pilha>
            {primeiro.figura ? (
              <Folha>
                <FiguraParaRiscar menor>
                  <FiguraDaProva figure={primeiro.figura} />
                </FiguraParaRiscar>
              </Folha>
            ) : null}
            {nota}
            {treino ? (
              <Folha>
                <BotaoDoTreino treino={treino} onTreinar={onTreinar} />
              </Folha>
            ) : null}
          </Pilha>
        </Folhas>
      </Palco>
    </>
  )
}

function ItemComACorrecao({
  item: { questao, correcao, suaResposta, comoPensar, explicacao },
  caminhos,
  midia,
}: Readonly<{
  item: ItemCorrigido
  caminhos: readonly (readonly [string, string])[]
  midia?: MidiaDaExplicacao
}>) {
  const letra = questao.item?.letra ?? ''
  const pergunta = `${letra}) ${questao.item?.pergunta ?? ''}`
  if (questao.tipo === 'explicacao')
    return (
      <Topico
        role="region"
        aria-label={`Item ${letra}, você confere`}
        icone={Lightbulb}
        cor="amarelo"
        titulo={pergunta}
      >
        <SuaExplicacao stepId={questao.stepId} explicacao={explicacao} midia={midia} />
        {rotuladas([['Um jeito de resolver:', correcao.respostaModelo ?? comoPensar], ...caminhos])}
      </Topico>
    )
  const [estado, icone, cor] = correcao.acertou
    ? (['certa', Check, 'verde'] as const)
    : correcao.escolha
      ? (['vale treinar', RotateCcw, 'laranja'] as const)
      : (['em branco', Minus, 'cinza'] as const)
  return (
    <Topico
      role="region"
      aria-label={`Item ${letra}, ${estado}`}
      icone={icone}
      cor={cor}
      titulo={pergunta}
    >
      {rotuladas([
        ['A resposta:', correcao.certaTexto],
        ['Sua resposta:', suaResposta],
        ['Como pensar:', comoPensar],
        ...caminhos,
      ])}
    </Topico>
  )
}

/**
 * A nota do item c, que é da própria pessoa: com o jeito de resolver à vista, ela toca na linha que
 * combina com a explicação dela. Em branco vale 0; no Realizador a nota já veio com a prova.
 */
export function NotaDoItemC({
  titulo,
  item,
  nota,
  onNota,
  children,
}: Readonly<{
  titulo: string
  item: ItemCorrigido
  nota: NotaDoItem | null
  onNota?: (nota: NotaDoItem) => void
  /** Embaixo: como a nota conta. */
  children?: ReactNode
}>) {
  const emBranco = !explicacaoFeita(item.explicacao)
  const niveis = rubricaEmNiveis(item.correcao.rubrica ?? []).map(({ pontos, texto }, k) => ({
    id: String(NOTAS_DO_ITEM[k] ?? texto),
    nota: pontos,
    texto,
    rotulo: `Me dou ${NOTAS_DO_ITEM[k]}: ${texto}`,
  }))
  return (
    <Folha titulo={titulo}>
      {onNota || emBranco ? <p>{compararComASua(emBranco)}</p> : null}
      <NotasPeloCriterio
        rotulo="A sua nota para o item c"
        itens={niveis}
        escolhida={nota === null ? null : String(nota)}
        onEscolher={
          onNota && !emBranco
            ? (id) => {
                const escolhida = NOTAS_DO_ITEM.find((n) => String(n) === id)
                if (escolhida !== undefined) onNota(escolhida)
              }
            : undefined
        }
      />
      <b data-sua-nota="">
        {emBranco
          ? 'Item c: 0 de 10.'
          : nota === null
            ? 'Falta a sua nota.'
            : `Você se deu ${nota} de 10.${onNota ? ' Dá para mudar quando quiser.' : ''}`}
      </b>
      {children}
    </Folha>
  )
}
