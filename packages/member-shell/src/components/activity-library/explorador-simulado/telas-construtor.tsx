'use client'

import type { CSSProperties, ReactNode } from 'react'
import { FONTE_BALOO } from '../games/explorador/m1-pecas'
import type { Correcao, Questao } from './modelo'
import { alternativasCompridas, chaveDoTreino, rotuloDaMissao, textoDosPontos } from './modelo'
import { rotuloDoTreino } from './modelo-construtor'
import type { AcaoDaProva } from './outra-prova'
import { DedeEDebinha } from './pecas'
import {
  Bolinha,
  BotaoC,
  C,
  CARTA,
  type EstadoDaQuestao,
  FiguraDaQuestao,
  nomeDaQuestao,
  SOMBRA_BRANCA,
  TecladoDeNumero,
} from './pecas-construtor'
import { rotuloDoJogo } from './treino-computacao'

/**
 * As telas da casca do Construtor (canvas do simulado do Construtor, 17/12/2026): abertura, a
 * questão (escolha ou número), a pausa, o plano da prova em tela cheia (com a entrega), o
 * resultado e a correção. Os botões de baixo da questão e da correção ficam no player.
 */

const titulo = (retrato: boolean, grande: number, pequeno: number): CSSProperties => ({
  fontFamily: FONTE_BALOO,
  fontWeight: 800,
  fontSize: retrato ? pequeno : grande,
  lineHeight: 1.05,
  margin: 0,
})
const cinza = (retrato: boolean, grande: number, pequeno: number): CSSProperties => ({
  fontSize: retrato ? pequeno : grande,
  fontWeight: 700,
  color: C.cinza,
})
const rotulo = (retrato: boolean): CSSProperties => ({
  fontSize: retrato ? 12 : 13,
  fontWeight: 900,
  color: C.acaoEscura,
  textTransform: 'uppercase',
  letterSpacing: retrato ? '.05em' : '.06em',
})
const caixaDeAviso: CSSProperties = {
  background: C.avisoFundo,
  borderRadius: 18,
  padding: '12px 14px',
  boxShadow: `0 0 0 2px ${C.avisoLinha}`,
}

// ── 1 · Abertura ──────────────────────────────────────────────────────────────────────────

export function TelaInicioDoConstrutor({
  retrato,
  subtitulo,
  cartoes,
  relogio,
  acao,
  outraProva,
  mensagem,
}: Readonly<{
  retrato: boolean
  subtitulo: string
  cartoes: readonly (readonly [string, string])[]
  relogio: string
  acao: AcaoDaProva | null
  /** A prova já entregue: refazer, ou a outra forma, ao lado de "Ver o resultado". */
  outraProva?: AcaoDaProva | null
  mensagem?: string | null
}>) {
  const lista = (
    <div
      className="grid"
      style={{
        gridTemplateColumns: retrato ? '1fr' : 'repeat(2, minmax(0, 1fr))',
        gap: retrato ? 10 : 14,
      }}
    >
      {cartoes.map(([a, b]) => (
        <div
          key={a}
          className="flex flex-col"
          style={{ ...CARTA, gap: retrato ? 2 : 4, padding: retrato ? '10px 12px' : '16px 18px' }}
        >
          <b style={{ fontSize: retrato ? 16 : 19 }}>{a}</b>
          <span style={cinza(retrato, 16, 14)}>{b}</span>
        </div>
      ))}
    </div>
  )
  const aviso = mensagem ? (
    <p role="alert" style={{ ...cinza(retrato, 16, 14), color: C.vermelhoEscuro, margin: 0 }}>
      {mensagem}
    </p>
  ) : null
  const botao = acao ? (
    <div className="flex flex-wrap items-center" style={{ gap: 14 }}>
      <BotaoC
        onClick={acao.onClick}
        disabled={acao.disabled}
        altura={64}
        fonte={22}
        largura={retrato ? '100%' : undefined}
      >
        {acao.rotulo}
      </BotaoC>
      {outraProva ? (
        <BotaoC
          tipo="branco"
          onClick={outraProva.onClick}
          disabled={outraProva.disabled}
          altura={64}
          fonte={22}
          largura={retrato ? '100%' : undefined}
        >
          {outraProva.rotulo}
        </BotaoC>
      ) : null}
    </div>
  ) : null
  return (
    <div className="flex flex-1" style={{ gap: 24 }}>
      <div className="flex flex-1 flex-col" style={{ gap: retrato ? 10 : 14 }}>
        <h1 style={titulo(retrato, 40, 28)}>Hoje é dia de simulado</h1>
        {retrato ? null : (
          <span style={{ ...cinza(retrato, 18, 15), maxWidth: 620 }}>{subtitulo}</span>
        )}
        {lista}
        <span style={cinza(retrato, 16, 14)}>{relogio}</span>
        <div className="flex-1" />
        {aviso}
        {botao}
      </div>
      {retrato ? null : (
        <div className="flex shrink-0 items-end justify-center" style={{ width: 220 }}>
          <DedeEDebinha altura={250} />
        </div>
      )}
    </div>
  )
}

// ── 2 · A questão ─────────────────────────────────────────────────────────────────────────

function tamanhoDoEnunciado(texto: string, retrato: boolean) {
  if (retrato) return 18
  const n = texto.length
  return n > 130 ? 21 : n > 95 ? 23 : 25
}

export function Enunciado({ texto, tamanho }: Readonly<{ texto: string; tamanho: number }>) {
  return (
    <p
      style={{
        margin: 0,
        fontFamily: FONTE_BALOO,
        fontWeight: 700,
        fontSize: tamanho,
        lineHeight: tamanho <= 18 ? 1.18 : 1.2,
      }}
    >
      {texto}
    </p>
  )
}

function Letra({ letra, cor, tamanho }: Readonly<{ letra: string; cor: string; tamanho: number }>) {
  return (
    <span
      aria-hidden="true"
      className="grid shrink-0 place-items-center"
      style={{
        width: tamanho,
        height: tamanho,
        borderRadius: '50%',
        background: cor,
        color: '#fff',
        fontWeight: 900,
        fontSize: Math.round(tamanho * 0.46),
      }}
    >
      {letra}
    </span>
  )
}

function TextoDaAlternativa({
  texto,
  fonte,
  compridas,
}: Readonly<{ texto: string; fonte: number; compridas: boolean }>) {
  return (
    <span
      aria-hidden="true"
      style={{
        fontFamily: FONTE_BALOO,
        fontWeight: 800,
        fontSize: compridas ? Math.round(fonte * 0.78) : fonte,
        lineHeight: 1.1,
        color: C.tinta,
        overflowWrap: 'anywhere',
      }}
    >
      {texto}
    </span>
  )
}

export function TelaQuestaoDoConstrutor({
  retrato,
  questao,
  rotuloDaQuestao,
  valor,
  disabled,
  onResponder,
}: Readonly<{
  retrato: boolean
  questao: Questao
  /** "Trecho 1 de 3 · Questão 4 de 15" */
  rotuloDaQuestao: string
  /** A alternativa escolhida ou o número digitado. */
  valor: string | null
  disabled: boolean
  onResponder: (valor: string | null) => void
}>) {
  const numero = questao.tipo === 'numero'
  const topo = (
    <>
      <span style={rotulo(retrato)}>
        {numero ? `${rotuloDaQuestao} · resposta com números` : rotuloDaQuestao}
      </span>
      <Enunciado
        texto={questao.enunciado}
        tamanho={tamanhoDoEnunciado(questao.enunciado, retrato)}
      />
    </>
  )
  const compridas = alternativasCompridas(questao)
  const figura = (
    <FiguraDaQuestao
      key={questao.stepId}
      questao={questao}
      retrato={retrato}
      comRabisco
      largura={retrato ? 520 : 532}
    />
  )
  const resposta = numero ? (
    <TecladoDeNumero
      valor={valor ?? ''}
      unidade={questao.unidade}
      retrato={retrato}
      disabled={disabled}
      onMudar={(novo) => onResponder(novo || null)}
    />
  ) : (
    <div
      role="group"
      aria-label="Alternativas"
      className="flex flex-col justify-center"
      style={{ gap: retrato ? 7 : 12, flex: 1 }}
    >
      {questao.alternativas.map((alternativa) => {
        const sel = valor === alternativa.id
        return (
          <button
            key={alternativa.id}
            type="button"
            aria-label={`${alternativa.letra}: ${alternativa.label}`}
            aria-pressed={sel}
            disabled={disabled}
            onClick={() => onResponder(alternativa.id)}
            className="flex cursor-pointer items-center text-left active:translate-y-[3px] disabled:cursor-default"
            style={{
              minHeight: retrato ? 52 : 76,
              border: 0,
              borderRadius: 16,
              gap: 12,
              padding: '4px 14px 4px 10px',
              background: sel ? C.sobre : '#fff',
              boxShadow: sel ? `0 0 0 3px ${C.acao}, 0 5px 0 3px ${C.acaoEscura}` : SOMBRA_BRANCA,
            }}
          >
            <Letra
              letra={alternativa.letra}
              cor={sel ? C.acao : C.tinta}
              tamanho={retrato ? 32 : 42}
            />
            <TextoDaAlternativa
              texto={alternativa.label}
              fonte={retrato ? 20 : 26}
              compridas={compridas}
            />
          </button>
        )
      })}
    </div>
  )
  if (retrato)
    return (
      <div className="flex flex-col" style={{ gap: 8 }}>
        {topo}
        {figura}
        {resposta}
      </div>
    )
  return (
    <div
      className="grid"
      style={{
        ...CARTA,
        padding: '20px 22px',
        gap: 22,
        gridTemplateColumns: questao.figura
          ? 'minmax(0, 532px) minmax(240px, 1fr)'
          : 'minmax(0, 1fr) minmax(240px, 1fr)',
      }}
    >
      <div className="flex min-w-0 flex-col" style={{ gap: 12 }}>
        {topo}
        {figura}
      </div>
      <div className="flex min-w-0 flex-col">{resposta}</div>
    </div>
  )
}

// ── 3 · A pausa ───────────────────────────────────────────────────────────────────────────

export function TelaPausaDoConstrutor({
  retrato,
  titulo: texto,
  feitas,
  respire,
  marcadas,
  onContinuar,
  onPlano,
}: Readonly<{
  retrato: boolean
  titulo: string
  feitas: string
  respire: string
  marcadas: string
  onContinuar: () => void
  onPlano: () => void
}>) {
  const textos = (
    <>
      <h1 style={titulo(retrato, 40, 28)}>{texto}</h1>
      <span style={{ fontWeight: 800, fontSize: retrato ? 17 : 21, color: C.acaoEscura }}>
        {feitas}
      </span>
      <span style={cinza(retrato, 18, 15)}>{respire}</span>
      <span style={{ fontSize: retrato ? 15 : 17, fontWeight: 800, color: C.tinta }}>
        {marcadas}
      </span>
    </>
  )
  const botoes = (
    <>
      <BotaoC onClick={onContinuar} altura={60} fonte={21} largura={retrato ? '100%' : undefined}>
        Continuar
      </BotaoC>
      <BotaoC
        tipo="branco"
        onClick={onPlano}
        altura={60}
        fonte={19}
        largura={retrato ? '100%' : undefined}
      >
        Ver o plano da prova
      </BotaoC>
    </>
  )
  if (retrato)
    return (
      <div className="flex flex-1 flex-col items-center text-center" style={{ gap: 12 }}>
        <DedeEDebinha altura={120} />
        {textos}
        <div className="flex-1" />
        <div className="flex w-full flex-col" style={{ gap: 12 }}>
          {botoes}
        </div>
      </div>
    )
  return (
    <div className="grid flex-1 place-items-center">
      <div
        className="flex items-center"
        style={{ ...CARTA, width: '100%', maxWidth: 760, padding: 30, gap: 28 }}
      >
        <div className="shrink-0">
          <DedeEDebinha altura={220} />
        </div>
        <div className="flex flex-col" style={{ gap: 12 }}>
          {textos}
          <div className="flex flex-wrap" style={{ gap: 12, marginTop: 6 }}>
            {botoes}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── 4 · O plano da prova em tela cheia (e a entrega) ──────────────────────────────────────

const CURTO = { respondida: 'ok', pulada: 'pulou', 'sem resposta': 'falta' } as const

export function TelaPlanoDoConstrutor({
  retrato,
  estados,
  explicacao,
  confirmar,
  aviso,
  entrega,
  onAbrir,
  onEntregar,
  onEntregarAssim,
  onVoltar,
}: Readonly<{
  retrato: boolean
  estados: readonly EstadoDaQuestao[]
  explicacao: string
  confirmar: boolean
  /** "Faltam 3 questões e 2 marcadas para revisar. Quer entregar mesmo assim?" */
  aviso: string
  entrega: Readonly<{ enviando: boolean; erro: string | null }>
  onAbrir: (i: number) => void
  onEntregar: () => void
  onEntregarAssim: () => void
  onVoltar: () => void
}>) {
  return (
    <div className="flex flex-1 flex-col" style={{ gap: retrato ? 10 : 16 }}>
      <h1 style={titulo(retrato, 34, 26)}>O plano da prova</h1>
      <span style={cinza(retrato, 17, 15)}>{explicacao}</span>
      <div
        className="grid"
        style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: retrato ? 8 : 12 }}
      >
        {estados.map((e, i) => {
          const estado =
            e.estado === 'respondida' || e.estado === 'pulada' ? e.estado : 'sem resposta'
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: a questão é a posição
              key={i}
              type="button"
              aria-label={nomeDaQuestao(i, e)}
              onClick={() => onAbrir(i)}
              disabled={entrega.enviando}
              className="relative flex cursor-pointer flex-col items-center justify-center active:translate-y-[3px]"
              style={{
                minHeight: retrato ? 58 : 74,
                border: 0,
                borderRadius: 16,
                padding: 4,
                gap: 2,
                background: estado === 'respondida' ? C.sobre : '#fff',
                boxShadow: e.marcada
                  ? `0 0 0 3px ${C.sol}, 0 5px 0 3px ${C.solEscuro}`
                  : SOMBRA_BRANCA,
              }}
            >
              <span
                style={{
                  fontFamily: FONTE_BALOO,
                  fontWeight: 800,
                  fontSize: retrato ? 22 : 30,
                  lineHeight: 1,
                  color: C.tinta,
                }}
              >
                {i + 1}
              </span>
              <span
                aria-hidden="true"
                style={{
                  fontSize: retrato ? 11 : 14,
                  fontWeight: 900,
                  color:
                    estado === 'respondida'
                      ? C.acaoEscura
                      : estado === 'pulada'
                        ? C.laranja
                        : C.cinza,
                }}
              >
                {retrato ? CURTO[estado] : estado}
              </span>
              {e.marcada ? <Bolinha tamanho={14} lugar={{ right: 6, top: 6 }} /> : null}
            </button>
          )
        })}
      </div>
      <div className="flex-1" />
      {entrega.erro ? (
        <div role="alert" className="flex flex-col" style={{ ...caixaDeAviso, gap: 10 }}>
          <b style={{ fontSize: retrato ? 15 : 18 }}>{entrega.erro}</b>
          <div className="flex">
            <BotaoC onClick={onEntregarAssim} altura={52} fonte={16}>
              Tentar de novo
            </BotaoC>
          </div>
        </div>
      ) : confirmar ? (
        <div className="flex flex-col" style={{ ...caixaDeAviso, gap: 10 }}>
          <b role="status" style={{ fontSize: retrato ? 15 : 18 }}>
            {aviso}
          </b>
          <div className="flex flex-wrap" style={{ gap: 10 }}>
            <BotaoC tipo="branco" onClick={onVoltar} altura={52} fonte={16}>
              Voltar às questões
            </BotaoC>
            <BotaoC onClick={onEntregarAssim} altura={52} fonte={16}>
              Entregar assim
            </BotaoC>
          </div>
        </div>
      ) : (
        <div className="flex">
          <BotaoC
            tipo="verde"
            onClick={onEntregar}
            disabled={entrega.enviando}
            altura={60}
            fonte={20}
            largura={retrato ? '100%' : undefined}
          >
            {entrega.enviando ? 'Entregando…' : 'Entregar o simulado'}
          </BotaoC>
        </div>
      )}
    </div>
  )
}

// ── 5 · O resultado ───────────────────────────────────────────────────────────────────────

export function TelaResultadoDoConstrutor({
  retrato,
  total,
  acertos,
  correcao,
  treinos,
  onVer,
  outraProva,
}: Readonly<{
  retrato: boolean
  total: number
  acertos: number
  correcao: readonly Correcao[]
  /** As linhas do "Vale treinar". */
  treinos: readonly string[]
  onVer: (i?: number) => void
  outraProva?: AcaoDaProva | null
}>) {
  const pontosDaProva = textoDosPontos(correcao)
  return (
    <div className="flex flex-1 flex-col" style={{ gap: retrato ? 10 : 16 }}>
      <h1 style={titulo(retrato, 36, 26)}>Você entregou o simulado</h1>
      <span style={{ fontWeight: 900, fontSize: retrato ? 22 : 28, color: C.acaoEscura }}>
        {`Acertou ${acertos} de ${total}`}
        {pontosDaProva && <span> · {pontosDaProva}</span>}
      </span>
      <span style={cinza(retrato, 16, 14)}>
        Verde é a que você acertou. Toque numa questão para ver a correção.
      </span>
      <div
        role="group"
        aria-label={`As ${total} questões`}
        className={retrato ? 'grid' : 'flex flex-wrap'}
        style={retrato ? { gridTemplateColumns: 'repeat(5, minmax(0, 54px))', gap: 8 } : { gap: 8 }}
      >
        {correcao.map((c, i) => (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: a questão é a posição
            key={i}
            type="button"
            aria-label={`Questão ${i + 1}, ${c.acertou ? 'acertou' : 'vale treinar'}`}
            onClick={() => onVer(i)}
            className="cursor-pointer active:translate-y-[3px]"
            style={{
              width: retrato ? '100%' : 54,
              height: retrato ? 'auto' : 54,
              aspectRatio: 1,
              border: 0,
              borderRadius: 14,
              padding: 0,
              fontWeight: 900,
              fontSize: retrato ? 20 : 22,
              background: c.acertou ? C.verde : '#fff',
              color: c.acertou ? '#fff' : C.tinta,
              boxShadow: c.acertou ? `0 5px 0 ${C.verdeEscuro}` : SOMBRA_BRANCA,
            }}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div
        className="flex flex-col"
        style={{ ...CARTA, gap: 6, padding: retrato ? '10px 12px' : '16px 18px' }}
      >
        <b style={{ fontSize: retrato ? 17 : 20, color: C.laranja }}>Vale treinar</b>
        {treinos.map((linha) => (
          <span
            key={linha}
            style={{ fontSize: retrato ? 14 : 16, fontWeight: 800, lineHeight: 1.3 }}
          >
            {linha}
          </span>
        ))}
      </div>
      <div className="flex-1" />
      <div className="flex flex-wrap items-center" style={{ gap: 14 }}>
        <BotaoC
          onClick={() => onVer()}
          altura={60}
          fonte={20}
          largura={retrato ? '100%' : undefined}
        >
          Ver a correção
        </BotaoC>
        {outraProva ? (
          <BotaoC
            tipo="branco"
            onClick={outraProva.onClick}
            disabled={outraProva.disabled}
            altura={60}
            fonte={20}
            largura={retrato ? '100%' : undefined}
          >
            {outraProva.rotulo}
          </BotaoC>
        ) : null}
      </div>
    </div>
  )
}

// ── 6 · A correção ────────────────────────────────────────────────────────────────────────

export function AlternativasCorrigidas({
  questao,
  correcao,
  retrato,
}: Readonly<{ questao: Questao; correcao: Correcao; retrato: boolean }>) {
  const compridas = alternativasCompridas(questao)
  return (
    <ul
      aria-label="Alternativas"
      className="m-0 flex list-none flex-col p-0"
      style={{ gap: retrato ? 5 : 8 }}
    >
      {questao.alternativas.map((alternativa) => {
        const certa = alternativa.id === correcao.certa
        const minha = alternativa.id === correcao.escolha
        const tag = certa ? (minha ? 'sua · certa' : 'certa') : minha ? 'sua' : ''
        return (
          <li
            key={alternativa.id}
            aria-label={`${alternativa.letra}: ${alternativa.label}${tag ? ` (${tag})` : ''}`}
            className="flex items-center"
            style={{
              minHeight: retrato ? 42 : 54,
              borderRadius: 14,
              gap: 10,
              padding: '4px 12px 4px 8px',
              background: certa ? C.verdeClaro : minha ? C.vermelhoClaro : '#fff',
              boxShadow: certa
                ? `0 0 0 3px ${C.verde}`
                : minha
                  ? `0 0 0 3px ${C.vermelho}`
                  : `0 0 0 2px ${C.linha}`,
            }}
          >
            <Letra letra={alternativa.letra} cor={C.tinta} tamanho={retrato ? 28 : 34} />
            <TextoDaAlternativa
              texto={alternativa.label}
              fonte={retrato ? 18 : 22}
              compridas={compridas}
            />
            <span className="flex-1" />
            <span
              aria-hidden="true"
              style={{
                fontSize: retrato ? 12 : 14,
                fontWeight: 900,
                whiteSpace: 'nowrap',
                color: certa ? C.verdeEscuro : C.vermelhoEscuro,
              }}
            >
              {tag}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/** Na questão de número: a resposta certa (de `answerText`), num cartão verde. */
export function ARespostaCerta({ texto, retrato }: Readonly<{ texto: string; retrato: boolean }>) {
  return (
    <div
      className="flex items-center"
      style={{
        minHeight: retrato ? 52 : 64,
        borderRadius: 14,
        gap: 12,
        padding: '6px 16px',
        background: C.verdeClaro,
        boxShadow: `0 0 0 3px ${C.verde}`,
      }}
    >
      <span style={{ fontWeight: 900, fontSize: retrato ? 15 : 17, color: C.verdeEscuro }}>
        A resposta:
      </span>
      <span
        style={{
          fontFamily: FONTE_BALOO,
          fontWeight: 800,
          fontSize: retrato ? 26 : 32,
          lineHeight: 1,
          color: C.tinta,
        }}
      >
        {texto}
      </span>
    </div>
  )
}

export function TelaCorrecaoDoConstrutor({
  retrato,
  questao,
  total,
  correcao,
  suaResposta,
  treino,
  onTreinar,
}: Readonly<{
  retrato: boolean
  questao: Questao
  total: number
  correcao: Correcao
  suaResposta: string
  /** O endereço do jogo da mesma aula (sem ele, o botão some). */
  treino: string | null
  onTreinar: (href: string) => void
}>) {
  const branco = !correcao.escolha
  const corDaSua = branco ? C.cinza : correcao.acertou ? C.verdeEscuro : C.vermelhoEscuro
  const fonte = retrato ? 14 : 17
  const caixa = (
    <div
      className="flex flex-col"
      style={{ ...CARTA, gap: 6, padding: retrato ? '10px 12px' : '14px 18px' }}
    >
      <span style={{ fontSize: fonte, fontWeight: 700, lineHeight: 1.3 }}>
        <b style={{ color: corDaSua, marginRight: 5 }}>Sua resposta:</b>
        {suaResposta}
      </span>
      {correcao.comoPensar ? (
        <span style={{ fontSize: fonte, fontWeight: 700, lineHeight: 1.3 }}>
          <b style={{ color: C.acaoEscura, marginRight: 5 }}>Como pensar:</b>
          {correcao.comoPensar}
        </span>
      ) : null}
      {treino && chaveDoTreino(correcao) ? (
        <button
          type="button"
          onClick={() => onTreinar(treino)}
          className="cursor-pointer text-left active:translate-y-[3px]"
          style={{
            alignSelf: 'flex-start',
            minHeight: 48,
            border: 0,
            borderRadius: 14,
            padding: '0 14px',
            fontWeight: 900,
            fontSize: retrato ? 14 : 16,
            background: C.sobre,
            color: C.acaoEscura,
          }}
        >
          {correcao.jogo
            ? rotuloDoJogo(correcao.jogo)
            : correcao.missao
              ? rotuloDaMissao(correcao.missao)
              : rotuloDoTreino(correcao.aula as number)}
        </button>
      ) : null}
    </div>
  )
  const resposta: ReactNode =
    questao.tipo === 'numero' ? (
      correcao.certaTexto ? (
        <ARespostaCerta texto={correcao.certaTexto} retrato={retrato} />
      ) : null
    ) : (
      <AlternativasCorrigidas questao={questao} correcao={correcao} retrato={retrato} />
    )
  const topo = (
    <>
      <span style={rotulo(retrato)}>{`Correção · Questão ${questao.numero} de ${total}`}</span>
      <Enunciado texto={questao.enunciado} tamanho={retrato ? 15 : 21} />
    </>
  )
  const figura = (
    <FiguraDaQuestao
      questao={questao}
      retrato={retrato}
      comRabisco={false}
      largura={retrato ? 360 : 440}
    />
  )
  if (retrato)
    return (
      <div className="flex flex-col" style={{ gap: 7 }}>
        {topo}
        {figura}
        {resposta}
        {caixa}
      </div>
    )
  return (
    <div
      className="grid"
      style={{
        ...CARTA,
        padding: '18px 22px',
        gap: 22,
        gridTemplateColumns: 'minmax(0, 440px) minmax(260px, 1fr)',
      }}
    >
      <div className="flex min-w-0 flex-col" style={{ gap: 10 }}>
        {topo}
        {figura}
      </div>
      <div className="flex min-w-0 flex-col" style={{ gap: 8 }}>
        {resposta}
        {caixa}
      </div>
    </div>
  )
}
