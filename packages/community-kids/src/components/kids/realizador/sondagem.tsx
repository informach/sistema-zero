'use client'

import {
  REALIZADOR_OBJECTIVE_LABELS,
  REALIZADOR_OBJECTIVES,
  REALIZADOR_PLACEMENT_UNSURE,
  REALIZADOR_TRACK_TEXTS,
  REALIZADOR_TRACKS,
  type RealizadorObjective,
  type RealizadorTrack,
  realizadorPlacementItems,
  realizadorPlacementSuggestion,
} from '@sistemazero/core/activity-learning/realizador-placement'
import type { SondagemDoRealizador } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/api-do-realizador'
import { CalculadoraDoRealizador } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/calculadora-realizador'
import {
  BotaoC,
  C,
  CARTA,
  SOMBRA_BRANCA,
} from '@sistemazero/member-shell/components/activity-library/explorador-simulado/pecas-construtor'
import { ZappyGrande } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/pecas-inventor'
import { useRetrato } from '@sistemazero/member-shell/components/activity-library/games/explorador/m1-pecas'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'

/**
 * A sondagem do Realizador (canvas do simulado do Realizador, `gen-real/sondagem.py`): antes de
 * escolher a prova, o objetivo da pessoa e seis perguntas curtas (cinco iguais para todos e a
 * sexta ligada ao objetivo), com "Não sei ainda", a calculadora ao lado (no celular, por cima), o
 * Ouvir e o Voltar. Sugere um dos três percursos pela régua do core e deixa escolher outro. Não é
 * nota: grava só o objetivo, a sugestão e a escolha (`sondagem.gravar`), e leva à prova escolhida.
 */

type Tela = 'objetivo' | 'item' | 'fim'
const NAO_SEI = REALIZADOR_PLACEMENT_UNSURE
const NAO_VAI = 'Não é nota e não vai para ninguém.'

const sel = (on: boolean): CSSProperties => ({
  background: on ? C.sobre : '#fff',
  color: on ? C.acaoEscura : C.tinta,
  boxShadow: on ? `inset 0 0 0 2px ${C.acao}` : SOMBRA_BRANCA,
})
const chip = (retrato: boolean): CSSProperties => ({
  minHeight: retrato ? 50 : 46,
  border: 0,
  borderRadius: 14,
  padding: '0 14px',
  fontWeight: 900,
  fontSize: 16,
  cursor: 'pointer',
  textAlign: 'left',
})
const maiuscula = (t: string) => t.replace(/^./, (m) => m.toUpperCase())

function Calculadora({ retrato }: Readonly<{ retrato: boolean }>) {
  const [visor, setVisor] = useState('')
  return (
    <div className="flex flex-col" style={{ ...CARTA, padding: 12, gap: 8 }}>
      <div className="flex items-center justify-between" style={{ gap: 8 }}>
        <b style={{ fontSize: 16 }}>Calculadora</b>
        <span style={{ fontSize: 13, fontWeight: 700, color: C.cinza }}>usar é à vontade</span>
      </div>
      <CalculadoraDoRealizador visor={visor} onVisor={setVisor} retrato={retrato} grande />
    </div>
  )
}

export function SondagemDoRealizadorTela({
  sondagem,
  abrirProva,
  onSair,
}: Readonly<{
  /** A sondagem no servidor (sem ela, nada se grava). */
  sondagem?: SondagemDoRealizador
  /** Leva à ficha da prova escolhida (o host acha o endereço). */
  abrirProva: (percurso: RealizadorTrack) => void | Promise<void>
  onSair: () => void
}>) {
  const [ref, retrato] = useRetrato(900)
  const [tela, setTela] = useState<Tela>('objetivo')
  const [objetivo, setObjetivo] = useState<RealizadorObjective | null>(null)
  const [i, setI] = useState(0)
  const [respostas, setRespostas] = useState<number[]>([])
  const [semPerguntas, setSemPerguntas] = useState(false)
  const [escolha, setEscolha] = useState<RealizadorTrack | null>(null)
  const [indo, setIndo] = useState(false)
  const [calcAberta, setCalcAberta] = useState(false)
  const mexeu = useRef(false)
  // O objetivo de antes, se já fez: só sugere (dá para trocar).
  useEffect(() => {
    if (!sondagem) return
    let vivo = true
    sondagem
      .ler()
      .then((lida) => {
        if (vivo && lida?.objective && !mexeu.current) setObjetivo(lida.objective)
      })
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [sondagem])

  const itens = realizadorPlacementItems(objetivo)
  const item = itens[i] ?? itens[0]!
  const sugerida =
    tela === 'fim' && !semPerguntas ? realizadorPlacementSuggestion(objetivo, respostas) : null
  const responder = (k: number) => {
    const proximas = [...respostas]
    proximas[i] = k
    setRespostas(proximas)
    setCalcAberta(false)
    if (i + 1 < itens.length) setI(i + 1)
    else setTela('fim')
  }
  async function escolher(percurso: RealizadorTrack) {
    if (indo) return
    setEscolha(percurso)
    setIndo(true)
    // A escolha é só um registro: com a rede caída, a pessoa segue para a prova assim mesmo.
    await sondagem
      ?.gravar({ objective: objetivo, suggested: sugerida, chosen: percurso })
      .catch(() => undefined)
    await abrirProva(percurso)
    setIndo(false)
  }

  const ouvir: string[] =
    tela === 'item'
      ? [`${item.question} ${item.options.join('. ')}. Ou: não sei ainda.`]
      : tela === 'fim'
        ? [
            `Sugestão: ${sugerida ? REALIZADOR_TRACK_TEXTS[sugerida].title : 'escolha pela descrição'}. Você escolhe.`,
          ]
        : [
            `O que você quer com a Matemática agora? ${REALIZADOR_OBJECTIVES.map((o) => REALIZADOR_OBJECTIVE_LABELS[o]).join('. ')}.`,
          ]
  const botaoOuvir = (
    <ZappyOuvirButton key={`${tela}:${i}`} textos={ouvir} compacto={retrato} rotulo="Ouvir" />
  )
  const naoVai = (
    <span style={{ fontSize: retrato ? 13 : 14, fontWeight: 800, color: C.cinza }}>{NAO_VAI}</span>
  )
  const titulo = (texto: string, grande: number, pequeno: number): ReactNode => (
    <h1
      style={{
        fontFamily: "var(--font-baloo, 'Baloo 2'), sans-serif",
        fontSize: retrato ? pequeno : grande,
        lineHeight: 1.05,
        margin: 0,
      }}
    >
      {texto}
    </h1>
  )

  let corpo: ReactNode
  if (tela === 'objetivo')
    corpo = (
      <div className="flex flex-1" style={{ gap: 40 }}>
        <div className="flex min-w-0 flex-1 flex-col" style={{ gap: retrato ? 12 : 16 }}>
          {titulo('O que você quer com a Matemática agora?', 36, 28)}
          <span style={{ fontSize: retrato ? 16 : 18, fontWeight: 700, color: C.cinza }}>
            A resposta ajuda a sugerir a prova. Dá para mudar depois.
          </span>
          <div
            role="group"
            aria-label="Objetivo"
            className="flex flex-col"
            style={{ gap: 10, maxWidth: 560 }}
          >
            {REALIZADOR_OBJECTIVES.map((o) => (
              <button
                key={o}
                type="button"
                aria-pressed={objetivo === o}
                onClick={() => {
                  mexeu.current = true
                  setObjetivo(o)
                }}
                className="active:translate-y-[3px]"
                style={{ ...chip(retrato), ...sel(objetivo === o) }}
              >
                {REALIZADOR_OBJECTIVE_LABELS[o]}
              </button>
            ))}
          </div>
          <div
            className="flex flex-col"
            style={{ ...CARTA, padding: '14px 18px', maxWidth: 720, gap: 4 }}
          >
            <b style={{ fontSize: 17 }}>Depois, seis perguntas curtas</b>
            <span style={{ fontSize: 15, fontWeight: 700, color: C.cinza, lineHeight: 1.4 }}>
              Cinco iguais para todos e uma do seu objetivo. A calculadora fica ao lado e o Ouvir lê
              a pergunta. "Não sei ainda" é uma resposta válida: só diz por onde começar.
            </span>
          </div>
          {retrato ? naoVai : null}
          <div className="flex-1" />
          <div className={retrato ? 'flex flex-col' : 'flex'} style={{ gap: 12 }}>
            <BotaoC
              onClick={() => {
                setRespostas([])
                setI(0)
                setSemPerguntas(false)
                setTela('item')
              }}
              altura={56}
              fonte={19}
            >
              Começar as perguntas
            </BotaoC>
            <BotaoC
              tipo="branco"
              onClick={() => {
                setRespostas([])
                setSemPerguntas(true)
                setTela('fim')
              }}
              altura={retrato ? 52 : 56}
              fonte={17}
            >
              Escolher a prova sem as perguntas
            </BotaoC>
          </div>
        </div>
        {retrato ? null : (
          <div className="flex shrink-0 items-end justify-center" style={{ width: 220 }}>
            <ZappyGrande tamanho={170} />
          </div>
        )}
      </div>
    )
  else if (tela === 'item')
    corpo = (
      <div className="flex flex-1" style={{ gap: 36 }}>
        <div className="flex min-w-0 flex-1 flex-col" style={{ gap: retrato ? 12 : 16 }}>
          <div className="flex items-center" style={{ gap: 6 }}>
            {itens.map((x, k) => (
              <span
                key={x.question}
                aria-hidden="true"
                style={{
                  width: retrato ? 30 : 44,
                  height: 10,
                  borderRadius: 999,
                  background: k < i ? C.acao : k === i ? C.tinta : C.vazio,
                }}
              />
            ))}
            <span data-contador="" style={{ marginLeft: 8, fontWeight: 900, color: C.cinza }}>
              {`${i + 1} de ${itens.length}`}
            </span>
          </div>
          <span
            style={{
              fontSize: 14,
              fontWeight: 900,
              color: C.acaoEscura,
              textTransform: 'uppercase',
              letterSpacing: '.06em',
            }}
          >
            {i === itens.length - 1 ? `Do seu objetivo: ${item.topic.toLowerCase()}` : item.topic}
          </span>
          {titulo(item.question, 34, 24)}
          <div
            role="group"
            aria-label="Alternativas"
            className="flex flex-col"
            style={{ gap: 10, maxWidth: 520 }}
          >
            {[
              ...item.options.map((nome, k) => [k, nome] as const),
              [NAO_SEI, 'Não sei ainda'] as const,
            ].map(([k, nome]) => (
              <button
                key={nome}
                type="button"
                aria-pressed={respostas[i] === k}
                onClick={() => responder(k)}
                className="active:translate-y-[3px]"
                style={{
                  ...chip(retrato),
                  minHeight: retrato ? 52 : 54,
                  fontSize: retrato ? 17 : 20,
                  ...sel(respostas[i] === k),
                  ...(k === NAO_SEI && respostas[i] !== k ? { color: C.cinza } : {}),
                }}
              >
                {nome}
              </button>
            ))}
          </div>
          <span
            style={{
              fontSize: retrato ? 14 : 15,
              fontWeight: 700,
              color: C.cinza,
              lineHeight: 1.4,
            }}
          >
            Sem tempo e sem certo ou errado na tela: a sondagem só sugere por onde começar.
          </span>
          <div className="flex-1" />
          <div className="flex items-center" style={{ gap: 10 }}>
            <BotaoC
              tipo="branco"
              altura={50}
              fonte={17}
              onClick={() => {
                setCalcAberta(false)
                if (i === 0) setTela('objetivo')
                else setI(i - 1)
              }}
            >
              Voltar
            </BotaoC>
            {retrato ? (
              <BotaoC
                tipo="branco"
                altura={50}
                fonte={17}
                pressed={calcAberta}
                onClick={() => setCalcAberta(!calcAberta)}
                style={{ flex: 1 }}
              >
                {calcAberta ? 'Fechar a calculadora' : 'Calculadora'}
              </BotaoC>
            ) : (
              botaoOuvir
            )}
          </div>
        </div>
        {retrato ? null : (
          <div className="flex shrink-0 flex-col" style={{ width: 320, gap: 12 }}>
            <Calculadora retrato={false} />
            <span style={{ fontSize: 14, fontWeight: 700, color: C.cinza, lineHeight: 1.4 }}>
              Vale fazer a conta, estimar ou usar a calculadora: do jeito que você faria fora daqui.
            </span>
          </div>
        )}
        {retrato && calcAberta ? (
          <div
            data-calculadora-por-cima=""
            style={{
              position: 'fixed',
              left: 10,
              right: 10,
              bottom: 76,
              zIndex: 20,
              borderRadius: 22,
              boxShadow: '0 10px 30px rgba(15,26,51,.25)',
            }}
          >
            <Calculadora retrato />
          </div>
        ) : null}
      </div>
    )
  else {
    const objetivoNome = objetivo ? REALIZADOR_OBJECTIVE_LABELS[objetivo] : null
    corpo = (
      <div className="flex flex-1 flex-col" style={{ gap: retrato ? 10 : 14 }}>
        {titulo(sugerida ? 'Uma sugestão para começar' : 'Escolha por onde começar', 34, 26)}
        <span
          style={{
            fontSize: retrato ? 15 : 17,
            fontWeight: 700,
            color: C.cinza,
            maxWidth: 900,
            lineHeight: 1.4,
          }}
        >
          {sugerida
            ? `Pelas suas respostas${objetivoNome ? ` e pelo seu objetivo (${objetivoNome.toLowerCase()})` : ''}, a sugestão está marcada. Você escolhe: dá para começar por outra e trocar depois.`
            : 'Sem as perguntas, escolha pela descrição. Dá para trocar depois.'}
        </span>
        <div
          className="grid"
          style={{
            gridTemplateColumns: retrato ? '1fr' : 'repeat(3, minmax(0, 1fr))',
            gap: retrato ? 10 : 14,
          }}
        >
          {REALIZADOR_TRACKS.map((p) => {
            const on = p === (escolha ?? sugerida)
            const eSugerida = p === sugerida
            return (
              <section
                key={p}
                aria-label={REALIZADOR_TRACK_TEXTS[p].title}
                data-percurso={p}
                data-sugerida={eSugerida ? '' : undefined}
                className="flex flex-col"
                style={{
                  ...CARTA,
                  padding: retrato ? '12px 14px' : '16px 18px',
                  gap: retrato ? 6 : 8,
                  boxShadow: eSugerida
                    ? `0 0 0 3px ${C.verde}, 0 5px 0 3px ${C.verdeEscuro}`
                    : CARTA.boxShadow,
                }}
              >
                <div className="flex flex-wrap items-center" style={{ gap: 8 }}>
                  <b
                    style={{
                      fontFamily: "var(--font-baloo, 'Baloo 2'), sans-serif",
                      fontSize: retrato ? 21 : 24,
                    }}
                  >
                    {REALIZADOR_TRACK_TEXTS[p].title}
                  </b>
                  {eSugerida ? (
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 900,
                        color: C.verdeEscuro,
                        background: C.verdeClaro,
                        borderRadius: 999,
                        padding: '3px 10px',
                      }}
                    >
                      Sugerida
                    </span>
                  ) : null}
                </div>
                <span
                  style={{
                    fontSize: retrato ? 14 : 15,
                    fontWeight: 700,
                    color: C.cinza,
                    lineHeight: 1.4,
                  }}
                >
                  {REALIZADOR_TRACK_TEXTS[p].text}
                </span>
                <div className="flex-1" />
                <BotaoC
                  tipo={on ? 'acao' : 'branco'}
                  altura={48}
                  fonte={16}
                  pressed={escolha === p}
                  disabled={indo}
                  aria={`${escolha === p ? 'Escolhida' : 'Começar por esta'}: ${REALIZADOR_TRACK_TEXTS[p].title}`}
                  onClick={() => void escolher(p)}
                >
                  {escolha === p ? 'Escolhida' : 'Começar por esta'}
                </BotaoC>
              </section>
            )
          })}
        </div>
        <div className="flex flex-col" style={{ ...CARTA, padding: '12px 16px', gap: 6 }}>
          <b style={{ fontSize: 16 }}>O que as suas respostas mostraram</b>
          <div className="flex flex-wrap" style={{ gap: 8 }} data-areas="">
            {semPerguntas || !respostas.length ? (
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 800,
                  borderRadius: 999,
                  padding: '5px 12px',
                  background: C.trechoFundo,
                  color: C.cinza,
                }}
              >
                Sem as perguntas
              </span>
            ) : (
              itens.map((x, k) => {
                const certa = respostas[k] === x.answer
                return (
                  <span
                    key={x.question}
                    style={{
                      fontSize: 14,
                      fontWeight: 800,
                      borderRadius: 999,
                      padding: '5px 12px',
                      background: certa ? C.verdeClaro : '#fff1dc',
                      color: certa ? C.verdeEscuro : '#8a4b00',
                    }}
                  >
                    {`${maiuscula(x.topic)}${certa ? ': acertou esta' : respostas[k] === NAO_SEI ? ': começar por aqui' : ': vale ver de novo'}`}
                  </span>
                )
              })
            )}
          </div>
          <span style={{ fontSize: 13, fontWeight: 700, color: C.cinza, lineHeight: 1.4 }}>
            Fica só com você. O objetivo também ajuda o seu resumo a sugerir onde usar o que você
            treinou.
          </span>
        </div>
        {indo ? (
          <EsperaDaFaixa ferramenta="atividade" lugar="linha" frase="Abrindo a prova" />
        ) : null}
      </div>
    )
  }

  return (
    <div
      ref={ref}
      data-sondagem-do-realizador={tela}
      data-retrato={retrato ? '' : undefined}
      className="flex w-full flex-col"
      style={{ minHeight: '100dvh', background: C.chao, color: C.tinta }}
    >
      <header
        className="flex items-center"
        style={{
          minHeight: retrato ? 64 : 72,
          background: '#fff',
          boxShadow: `0 2px 0 ${C.linha}`,
          gap: retrato ? 8 : 14,
          padding: retrato ? '0 10px' : '0 22px',
        }}
      >
        <button
          type="button"
          aria-label="Sair"
          onClick={onSair}
          className="grid cursor-pointer place-items-center"
          style={{
            width: 46,
            height: 46,
            border: 0,
            borderRadius: 14,
            background: 'transparent',
            color: C.cinza,
            fontSize: 26,
            fontWeight: 900,
          }}
        >
          ×
        </button>
        <div className="flex min-w-0 flex-col" style={{ gap: 1 }}>
          <span
            style={{
              fontWeight: 900,
              fontSize: 12,
              letterSpacing: '.08em',
              textTransform: 'uppercase',
              color: C.cinza,
            }}
          >
            Simulado do Realizador
          </span>
          <b style={{ fontSize: retrato ? 16 : 18, whiteSpace: 'nowrap' }}>
            Antes de escolher a prova
          </b>
        </div>
        <div className="flex-1" />
        {retrato || tela !== 'item' ? (retrato ? botaoOuvir : naoVai) : naoVai}
      </header>
      <main
        className="flex flex-1 flex-col"
        style={{ padding: retrato ? '16px 16px 16px' : '36px 60px 40px' }}
      >
        {corpo}
      </main>
    </div>
  )
}
