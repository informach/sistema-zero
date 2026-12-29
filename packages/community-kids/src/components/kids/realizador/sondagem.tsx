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
import { CalculadoraDaProva } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/prova/consulta'
import { useTamanhoDaTela } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/prova/tela'
import {
  Botao,
  BotaoComFigura,
  Cartao,
  type CorDeFuncao,
  Escolhas,
  Figura,
  Grade,
  Janela,
  Ladrilho,
  Placa,
  Selo,
  Voltar,
  Zappy,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  Alternativas,
  BarraDoJogo,
  Folha,
  Folhas,
  OndeEsta,
  PeDoJogo,
  Pilha,
  TelaDoJogo,
} from '@sistemazero/ui/kids/jogo'
import {
  ArrowLeft,
  Calculator,
  Check,
  Flag,
  GraduationCap,
  House,
  Lock,
  type LucideIcon,
  Medal,
  RotateCcw,
  Sparkles,
  Star,
  Target,
} from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'

/**
 * A sondagem do Realizador: antes de escolher a prova, o objetivo da pessoa e seis perguntas curtas
 * (cinco iguais para todos e a sexta ligada ao objetivo), com "Não sei ainda", a calculadora ao lado
 * (no tablet e no celular, numa gaveta), o Ouvir e o Voltar. Sugere um dos três percursos pela régua
 * do core e deixa escolher outro. Não é nota: grava só o objetivo, a sugestão e a escolha
 * (`sondagem.gravar`), e leva à prova escolhida.
 */

type Tela = 'objetivo' | 'item' | 'fim'
type Desenhado = readonly [LucideIcon, CorDeFuncao]

const NAO_SEI = REALIZADOR_PLACEMENT_UNSURE
const SEM_CERTO_OU_ERRADO =
  'Sem tempo e sem certo ou errado na tela: a sondagem só sugere por onde começar.'

const OBJETIVO: Readonly<Record<RealizadorObjective, Desenhado>> = {
  base: [House, 'verde'],
  dia: [Calculator, 'azul'],
  prova: [GraduationCap, 'roxo'],
  interesse: [Sparkles, 'laranja'],
}
const PERCURSO: Readonly<Record<RealizadorTrack, Desenhado>> = {
  base: [House, 'verde'],
  intermediaria: [Target, 'azul'],
  olimpica: [Medal, 'roxo'],
}
const maiuscula = (t: string) => t.replace(/^./, (m) => m.toUpperCase())

/** O alto de cada tela: o Zappy diz o título e a frase, com o Ouvir. */
function Alto({
  pose,
  titulo,
  frase,
  ouvir,
}: Readonly<{ pose: 'speaking' | 'happy'; titulo: string; frase: string; ouvir: string }>) {
  return (
    <header className="kz-linha">
      <Figura>
        <Zappy pose={pose} />
      </Figura>
      <div className="min-w-0 flex-1">
        <h1 className="kz-titulo">{titulo}</h1>
        <p className="kz-apoio">{frase}</p>
      </div>
      <ZappyOuvirButton textos={[ouvir]} compacto />
    </header>
  )
}

/** O que cada resposta mostrou: acertou, vale ver de novo ou é por onde começar. */
function oQueMostrou(resposta: number | undefined, certa: number): readonly [string, ...Desenhado] {
  if (resposta === certa) return ['acertou esta', Check, 'verde']
  if (resposta === NAO_SEI) return ['começar por aqui', Flag, 'cinza']
  return ['vale ver de novo', RotateCcw, 'laranja']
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
  const [ref, tamanho] = useTamanhoDaTela()
  const [tela, setTela] = useState<Tela>('objetivo')
  const [objetivo, setObjetivo] = useState<RealizadorObjective | null>(null)
  const [i, setI] = useState(0)
  const [respostas, setRespostas] = useState<readonly (number | undefined)[]>([])
  const [semPerguntas, setSemPerguntas] = useState(false)
  const [indo, setIndo] = useState<RealizadorTrack | null>(null)
  const [visor, setVisor] = useState('')
  const [calculadora, setCalculadora] = useState(false)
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
  // Cada tela e cada pergunta começam pelo alto.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a troca é o que manda voltar ao alto
  useEffect(() => {
    window.scrollTo?.({ top: 0 })
  }, [tela, i])

  const itens = realizadorPlacementItems(objetivo)
  const item = itens[i] ?? itens[0]!
  const sugerida =
    tela === 'fim' && !semPerguntas
      ? realizadorPlacementSuggestion(
          objetivo,
          respostas.map((resposta) => resposta ?? NAO_SEI),
        )
      : null

  function comecar(comPerguntas: boolean) {
    setRespostas([])
    setI(0)
    setSemPerguntas(!comPerguntas)
    setTela(comPerguntas ? 'item' : 'fim')
  }
  function marcar(resposta: number) {
    setRespostas((antes) => itens.map((_, k) => (k === i ? resposta : antes[k])))
  }
  function seguir() {
    setVisor('')
    if (i + 1 < itens.length) setI(i + 1)
    else setTela('fim')
  }
  function voltar() {
    setVisor('')
    if (i === 0) setTela('objetivo')
    else setI(i - 1)
  }
  async function escolher(percurso: RealizadorTrack) {
    if (indo) return
    setIndo(percurso)
    // A escolha é só um registro: com a rede caída, a pessoa segue para a prova assim mesmo.
    await sondagem
      ?.gravar({ objective: objetivo, suggested: sugerida, chosen: percurso })
      .catch(() => undefined)
    await abrirProva(percurso)
    setIndo(null)
  }

  const contas = (
    <CalculadoraDaProva key={item.question} sondagem visor={visor} onVisor={setVisor} />
  )

  let corpo: ReactNode
  let pe: ReactNode = null
  if (tela === 'objetivo') {
    const pergunta = 'O que você quer com a Matemática agora?'
    corpo = (
      <Pilha>
        <Alto
          key="objetivo"
          pose="speaking"
          titulo={pergunta}
          frase="A resposta ajuda a sugerir a prova. Dá para mudar depois."
          ouvir={`${pergunta} ${REALIZADOR_OBJECTIVES.map((o) => REALIZADOR_OBJECTIVE_LABELS[o]).join('. ')}.`}
        />
        <Escolhas
          className="kz-sondagem__objetivos"
          rotulo="Objetivo"
          opcoes={REALIZADOR_OBJECTIVES.map((o) => {
            const [icone, cor] = OBJETIVO[o]
            return { id: o, texto: REALIZADOR_OBJECTIVE_LABELS[o], figura: { icone, cor } }
          })}
          escolhidas={objetivo ? [objetivo] : []}
          onEscolher={(o) => {
            mexeu.current = true
            setObjetivo(o)
          }}
        />
        <Folha titulo="Depois, seis perguntas curtas">
          <p>
            Cinco iguais para todos e uma do seu objetivo. A calculadora fica{' '}
            {tamanho === 'grande' ? 'ao lado' : 'à mão'}. “Não sei ainda” é uma resposta válida: só
            diz por onde começar.
          </p>
          <span className="kz-linha flex-wrap">
            <Botao papel="seguir" onClick={() => comecar(true)}>
              Começar as perguntas
            </Botao>
            <Botao papel="outro" onClick={() => comecar(false)}>
              Escolher a prova sem as perguntas
            </Botao>
          </span>
        </Folha>
      </Pilha>
    )
  } else if (tela === 'item') {
    const resposta = respostas[i]
    corpo = (
      <Pilha>
        <Folhas
          className="kz-sondagem__pergunta"
          divisao={tamanho === 'grande' ? 'abertura' : 'uma'}
        >
          <Folha noAlto>
            <Selo className="self-start">
              {i === itens.length - 1
                ? `Do seu objetivo: ${item.topic.toLowerCase()}`
                : maiuscula(item.topic)}
            </Selo>
            <span className="kz-linha">
              <h2 className="kz-secao min-w-0 flex-1">{item.question}</h2>
              <ZappyOuvirButton
                key={item.question}
                textos={[`${item.question} ${item.options.join('. ')}. Ou: não sei ainda.`]}
                compacto
              />
            </span>
            <Alternativas
              itens={[
                ...item.options.map((nome, k) => ({
                  id: String(k),
                  letra: 'ABCDE'[k],
                  rotulo: nome,
                  conteudo: nome,
                  escolhida: resposta === k,
                })),
                {
                  id: String(NAO_SEI),
                  letra: '?',
                  rotulo: 'Não sei ainda',
                  conteudo: 'Não sei ainda',
                  escolhida: resposta === NAO_SEI,
                },
              ]}
              onEscolher={(id) => marcar(Number(id))}
            />
            <p className="kz-apoio">
              Vale fazer a conta, estimar ou usar a calculadora, do jeito que você faria fora daqui.
            </p>
          </Folha>
          {tamanho === 'grande' ? (
            <Folha noAlto>
              <div className="kz-linha flex-wrap justify-between">
                <h2 className="kz-nome">Calculadora</h2>
                <span className="kz-apoio">usar é à vontade</span>
              </div>
              {contas}
            </Folha>
          ) : null}
        </Folhas>
        <p className="kz-apoio">{SEM_CERTO_OU_ERRADO}</p>
      </Pilha>
    )
    pe = (
      <PeDoJogo
        acao={
          <Botao papel="seguir" iconeNoFim disabled={resposta === undefined} onClick={seguir}>
            Próxima
          </Botao>
        }
      >
        <Botao papel="outro" icone={ArrowLeft} onClick={voltar}>
          Voltar
        </Botao>
        {tamanho === 'grande' ? null : (
          <BotaoComFigura icone={Calculator} cor="laranja" onClick={() => setCalculadora(true)}>
            Calculadora
          </BotaoComFigura>
        )}
      </PeDoJogo>
    )
  } else {
    const titulo = sugerida ? 'Uma sugestão para começar' : 'Escolha por onde começar'
    corpo = (
      <Pilha>
        <Alto
          key="fim"
          pose="happy"
          titulo={titulo}
          frase={
            sugerida
              ? 'A escolha é sua, e dá para trocar depois.'
              : 'Sem as perguntas, escolha pela descrição. Dá para trocar depois.'
          }
          ouvir={`Sugestão: ${sugerida ? REALIZADOR_TRACK_TEXTS[sugerida].title : 'escolha pela descrição'}. Você escolhe.`}
        />
        <Grade noTablet={1}>
          {REALIZADOR_TRACKS.map((percurso) => {
            const { title, text } = REALIZADOR_TRACK_TEXTS[percurso]
            const [icone, cor] = PERCURSO[percurso]
            const eSugerida = percurso === sugerida
            return (
              <li key={percurso}>
                <Cartao
                  como="section"
                  aria-label={title}
                  data-percurso={percurso}
                  data-sugerida={eSugerida ? '' : undefined}
                  className="flex h-full flex-col gap-[calc(var(--fx-vao)*0.6)]"
                >
                  <span className="kz-linha">
                    <Ladrilho icone={icone} cor={cor} />
                    {eSugerida ? (
                      <Selo tipo="agora" icone={Star} className="ms-auto">
                        Sugerida
                      </Selo>
                    ) : null}
                  </span>
                  <h2 className="kz-secao">{title}</h2>
                  <p className="flex-1">{text}</p>
                  <Botao
                    papel={eSugerida ? 'seguir' : 'outro'}
                    className="self-start"
                    disabled={indo !== null && indo !== percurso}
                    ocupado={indo === percurso ? 'Abrindo a prova' : false}
                    aria-label={`${eSugerida || !sugerida ? 'Começar por esta' : 'Escolher esta'}: ${title}`}
                    onClick={() => void escolher(percurso)}
                  >
                    {eSugerida || !sugerida ? 'Começar por esta' : 'Escolher esta'}
                  </Botao>
                </Cartao>
              </li>
            )
          })}
        </Grade>
        {semPerguntas ? null : (
          <Folha aria-label="O que as suas respostas mostraram">
            <h2 className="kz-secao">O que as suas respostas mostraram</h2>
            <Grade>
              {itens.map((x, k) => {
                const [frase, icone, cor] = oQueMostrou(respostas[k], x.answer)
                return (
                  <li key={x.question}>
                    <div className="kz-linha">
                      <Ladrilho icone={icone} cor={cor} />
                      <div className="min-w-0">
                        <strong>{maiuscula(x.topic)}</strong>
                        <p className="kz-apoio">{frase}</p>
                      </div>
                    </div>
                  </li>
                )
              })}
            </Grade>
            <p className="kz-apoio">Fica só com você.</p>
          </Folha>
        )}
      </Pilha>
    )
  }

  return (
    <>
      <TelaDoJogo
        ref={ref}
        data-sondagem-do-realizador={tela}
        barra={
          <BarraDoJogo
            rotulo="A sondagem"
            voltar={<Voltar como="button" rotulo="Sair" onClick={onSair} />}
            placa={
              <Placa nome="Simulado de Matemática" lugar="Antes de escolher a prova" cor="azul" />
            }
            rodadas={
              tela === 'item' ? (
                <OndeEsta feito={i + 1} total={itens.length} barrinha={tamanho !== 'grande'}>
                  {`Pergunta ${i + 1} de ${itens.length}`}
                </OndeEsta>
              ) : null
            }
          >
            {tamanho === 'grande' ? (
              <Selo icone={Lock}>Não é nota e não vai para ninguém</Selo>
            ) : null}
          </BarraDoJogo>
        }
        pe={pe}
      >
        {tamanho === 'grande' ? null : (
          <Selo icone={Lock} className="self-start">
            Não é nota e não vai para ninguém
          </Selo>
        )}
        {corpo}
      </TelaDoJogo>
      {calculadora && tela === 'item' ? (
        <Janela
          largura="gaveta"
          titulo="Calculadora"
          frase="Usar é à vontade."
          ouvir={['Calculadora.', 'Use à vontade e depois volte à pergunta.']}
          figura={<Ladrilho icone={Calculator} cor="laranja" />}
          onFechar={() => setCalculadora(false)}
          acoes={(fechar) => (
            <Botao papel="outro" icone={ArrowLeft} cheio onClick={fechar}>
              Voltar à pergunta
            </Botao>
          )}
        >
          {contas}
        </Janela>
      ) : null}
    </>
  )
}
