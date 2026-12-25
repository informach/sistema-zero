'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { EXAM_VOICE_MIN_SECONDS, examVoiceFormatOf } from '@sistemazero/core/activity-interactions'
import { type ReactNode, type Ref, useEffect, useMemo, useRef, useState } from 'react'
import { FONTE_NUNITO, useRetrato } from '../games/explorador/m1-pecas'
import { type FalasDoSimulado, type PropsDoSimulado, useSimulado } from './estado'
import {
  type EnvioDoItem,
  ESTILO_DO_ITEM,
  GravadorDaFala,
  type ModoDaExplicacao,
  ModosDaExplicacao,
  QuadroDeDesenho,
  type QuadroDoItem,
  TextoDaExplicacao,
  useTocarFala,
} from './explicacao-inventor'
import { type MidiaDaExplicacao, pngDoQuadro, type TracoDoQuadro } from './midia-da-explicacao'
import {
  type Correcao,
  EXPLICACAO_VAZIA,
  type Explicacao,
  explicacaoFeita,
  lerSimulado,
  type Questao,
  rotuloDaMissao,
  type Simulado,
  textoDosPontos,
} from './modelo'
import { ehSegundaFase, resumoDosItensC, valeTreinarNoArquiteto } from './modelo-arquiteto-telas'
import { rotuloDeSeguir } from './modelo-computacao'
import { suaRespostaNoConstrutor } from './modelo-construtor'
import { jogoDaAulaDoInventor } from './modelo-inventor'
import {
  avisoDeEntregaDoInventor,
  conferiuESupos,
  conviteAComparar,
  leituraDaCorrecaoDoInventor,
  leituraDaQuestaoDoInventor,
  ritmoDosTrechos,
  rotuloDoTreinoDoInventor,
  separarSimbolos,
  somaDaSegundaFase,
  textosDaAberturaDoInventor,
  tituloDaAbertura,
  type Unidade,
  unidadeDoPasso,
  unidadesDaProva,
  valeTreinarNoInventor,
  verificarNaPausa,
} from './modelo-inventor-telas'
import { useNotasDaRevisao } from './notas-da-revisao'
import { type AcaoDaProva, useOutraProva } from './outra-prova'
import { BotaoC, C, TecladoDeNumero } from './pecas-construtor'
import {
  BarraDoInventor,
  BotoesDeConfianca,
  type EstadoDaUnidade,
  PlanoDoInventor,
  type TrechoDoPlano,
} from './pecas-inventor'
import { TelaQuestaoDoConstrutor } from './telas-construtor'
import {
  type AbaDoItem,
  compararComASua,
  type ItemCorrigido,
  type QuadradoDoResultado,
  TelaCorrecaoDoInventor,
  TelaCorrecaoDosItens,
  TelaInicioDoInventor,
  TelaItensDoInventor,
  TelaPausaDoInventor,
  TelaPlanoDoInventor,
  TelaResultadoDoInventor,
  type TreinoDaCorrecao,
} from './telas-inventor'
import { rotuloDoJogo } from './treino-computacao'

/**
 * A casca do Inventor (11 e 12 anos) do player de prova, fiel ao protótipo do canvas do simulado
 * do Inventor (18/12/2026, `sim.py` e `discursiva.py`): a barra com "Mostrar o tempo", o plano da
 * prova com o ritmo de cada trecho, o visto verde ("conferi") e a bolinha amarela ("vou
 * verificar"), "Conferi" e "Vou verificar" depois de responder, o relógio escondido, a pausa só
 * com o Zappy, o resultado com "O que você conferiu e o que supôs", a correção com "Em símbolos" e
 * o "Treinar: jogo NN" do Básico do Inventor. A 2ª fase é a questão em itens: abas a, b e c, a e b
 * no teclado da tela, c explicado escrevendo, desenhando ou falando (Falar só com a permissão dos
 * pais). Depois da entrega, a própria pessoa compara o c com a rubrica e se dá a nota (a mesma conta e
 * a mesma guarda do Arquiteto, `notas-da-revisao.tsx`). O estado e o servidor são os do `estado.tsx` (com o "conferi" e o relógio).
 */

const LARGURA_INVENTOR = 980

const RESPIRE =
  'Levante, estique os braços, beba água. Se quiser parar, pode sair: fica tudo guardado.'

export type PropsDoInventor = PropsDoSimulado &
  Readonly<{
    /** Os pais permitem gravar a voz (o "Falar" do item c). */
    gravarFala?: boolean
    /** O envio do desenho e da fala do item c (sem ele, o item c fica só com Escrever). */
    midia?: MidiaDaExplicacao
  }>

/** O invólucro (computador e celular em pé) com a barra, o plano e os botões. */
function Casca({
  retrato,
  tela,
  barra,
  plano,
  fala,
  aviso,
  botoes,
  children,
  refDoPalco,
}: Readonly<{
  retrato: boolean
  tela: string
  barra: ReactNode
  plano: ReactNode
  fala: string
  aviso: string | null
  botoes: ReactNode
  children: ReactNode
  refDoPalco: Ref<HTMLDivElement>
}>) {
  const recado = aviso ? (
    <p
      role="alert"
      className="m-0 rounded-2xl px-4 py-2 text-center"
      style={{ background: C.avisoFundo, boxShadow: `0 0 0 2px ${C.avisoLinha}`, fontWeight: 800 }}
    >
      {aviso}
    </p>
  ) : null
  return (
    <div
      ref={refDoPalco}
      data-simulado-inventor=""
      data-retrato={retrato ? '' : undefined}
      data-tela={tela}
      className="flex w-full select-none flex-col"
      style={{ minHeight: '100dvh', background: C.chao, color: C.tinta, fontFamily: FONTE_NUNITO }}
    >
      {barra}
      {retrato ? (
        <>
          <main className="flex flex-1 flex-col" style={{ padding: '8px 12px 12px', gap: 10 }}>
            {children}
            {recado}
            <span className="sr-only" aria-live="polite">
              {fala}
            </span>
          </main>
          {botoes ? (
            <div
              className="sticky bottom-0 flex"
              style={{ gap: 8, padding: '10px 12px 14px', background: C.chao }}
            >
              {botoes}
            </div>
          ) : null}
        </>
      ) : (
        <div className="flex flex-1">
          {plano}
          <main className="flex min-w-0 flex-1 flex-col" style={{ padding: '22px 26px' }}>
            <div
              className="mx-auto flex w-full flex-1 flex-col"
              style={{ maxWidth: 1080, gap: 16 }}
            >
              {children}
              {recado}
              {botoes ? (
                <div className="flex flex-wrap items-center" style={{ gap: 12 }}>
                  {botoes}
                </div>
              ) : null}
            </div>
          </main>
        </div>
      )}
    </div>
  )
}

/** Os trechos do plano: o nome, o ritmo (com o tempo à vista) ou as questões, e as questões. */
function trechosDoPlano(
  simulado: Simulado,
  unidades: readonly Unidade[],
  ritmo: readonly number[],
  tempoAVista: boolean,
  trechoAtual: number | null,
): TrechoDoPlano[] {
  return simulado.trechos.map((_, t) => {
    const daqui = unidades.flatMap((u, k) => (u.trecho === t ? [k] : []))
    const a = unidades[daqui[0] ?? 0]?.numero ?? 1
    const b = unidades[daqui[daqui.length - 1] ?? 0]?.numero ?? a
    return {
      nome: simulado.trechos.length > 1 ? `Trecho ${t + 1}` : 'Questões',
      lado: tempoAVista ? `até uns ${ritmo[t]} min` : `questões ${a} a ${b}`,
      atual: trechoAtual === t,
      unidades: daqui,
    }
  })
}

function falasDoInventor(
  unidades: readonly Unidade[],
  daUnidade: readonly number[],
  simulado: Simulado,
  verificar: () => number,
  porTrecho: number,
): FalasDoSimulado {
  const n = (i: number) => unidades[daUnidade[i] ?? 0]?.numero ?? i + 1
  return {
    inicio: 'Oi! Eu leio qualquer questão quando você tocar em Ouvir.',
    questao: (i) => {
      const item = simulado.questoes[i]?.item
      return item
        ? `Questão ${n(i)}, item ${item.letra}. Toque em Ouvir se quiser que eu leia.`
        : `Questão ${n(i)}. Toque em Ouvir se quiser que eu leia.`
    },
    marcado: 'Marcado. Já conferiu ou vai verificar depois?',
    pulou: 'Tudo bem. Ela fica no plano para depois.',
    pausa: (t) => `Fim do trecho ${t + 1}. Hora de uma pausa.`,
    todas: () =>
      verificar()
        ? 'Esse é o plano da prova. Volte nas amarelas antes de entregar.'
        : 'Esse é o plano da prova. Quando quiser, entregue.',
    irRevisar: () => 'Esse é o plano da prova.',
    confirmar: () => 'Antes de entregar: veja o que falta e o que ficou para verificar.',
    entregando: 'Entregando…',
    entregue: 'Pronto! Agora dá para ver a correção de cada questão.',
    naoEntregou: 'Não deu para entregar agora. Vamos tentar de novo?',
    resultado: 'Esse é o seu resultado.',
    acertou: (k) => `Você acertou a ${n(k)}.`,
    vamosVer: (k) => `Vamos ver a ${n(k)} juntos.`,
    bandeira: (ligada) => (ligada ? 'Anotado como hipótese.' : 'Tirei a marca.'),
    confianca: (marca) =>
      marca === 'conferi'
        ? simulado.materia === 'computacao'
          ? 'Anotado: você conferiu. Como conferiu? Lendo de novo, testando um caso ou por outro caminho.'
          : 'Anotado: você conferiu. Como conferiu? Testando um caso, refazendo a conta ou pelo desenho.'
        : marca === 'verificar'
          ? 'Anotado como hipótese. Ela aparece amarela no plano para você voltar.'
          : 'Tirei a marca.',
    semResposta: 'Responda primeiro. Depois diga se conferiu.',
    tirouConferi: 'Você mudou a resposta, então tirei o “conferi”. Confira a nova.',
    tempo: (ligado) =>
      ligado
        ? `Mostrando o tempo. O ritmo sugerido aparece no plano: uns ${porTrecho} minutos por trecho.`
        : 'Escondi o tempo. Ele continua indo para o relatório.',
  }
}

const modoInicial = (e: Explicacao | null | undefined): ModoDaExplicacao =>
  e && !e.texto.trim() && e.desenho
    ? 'desenhar'
    : e && !e.texto.trim() && e.fala
      ? 'falar'
      : 'escrever'

export function PlayerDoInventor({
  abrirTreino,
  outraProva,
  simulado,
  gravarFala = false,
  midia,
  ...props
}: PropsDoInventor & Readonly<{ simulado: Simulado }>) {
  const [ref, retrato] = useRetrato(LARGURA_INVENTOR)
  const unidades = useMemo(() => unidadesDaProva(simulado), [simulado])
  const daUnidade = useMemo(() => unidadeDoPasso(unidades), [unidades])
  const ritmo = ritmoDosTrechos(simulado.minutos, simulado.trechos.length)
  const verificarRef = useRef(0)
  const falas = useMemo(
    () =>
      falasDoInventor(
        unidades,
        daUnidade,
        simulado,
        () => verificarRef.current,
        Math.round(simulado.minutos / Math.max(1, simulado.trechos.length)),
      ),
    [unidades, daUnidade, simulado],
  )
  const estado = useSimulado({
    ...props,
    simulado,
    faixa: 'inventor',
    falas,
    comBandeira: true,
    comConferi: true,
    comRelogio: true,
  })
  const {
    ultima,
    tela,
    q,
    resp,
    marcadas,
    conferidas,
    explicacoes,
    quantasMarcadas,
    puladas,
    pausas,
    confirmar,
    setConfirmar,
    fala,
    entrega,
    treino,
    encerrada,
    correcao,
    tempoAVista,
  } = estado
  verificarRef.current = quantasMarcadas
  const outra = useOutraProva(!!correcao, outraProva)
  // O item c é conferido pela própria pessoa: a nota dela entra na soma e na cor da questão.
  const revisao = useNotasDaRevisao(props.initial.attempt.id, simulado, explicacoes)
  const notas = revisao.notas
  const M = unidades.length
  const questao = simulado.questoes[q] as Questao
  const unidadeAtual = daUnidade[q] ?? 0
  const unidade = unidades[unidadeAtual] as Unidade
  const trechos = simulado.trechos.length
  const comQuestao = tela === 'questao' || tela === 'correcao'
  const comFala = gravarFala && !!midia

  // O relógio à vista anda de 15 em 15 segundos (os minutos na barra e no plano).
  const [, setTique] = useState(0)
  useEffect(() => {
    if (!tempoAVista || encerrada) return
    const id = setInterval(() => setTique((n) => n + 1), 15_000)
    return () => clearInterval(id)
  }, [tempoAVista, encerrada])
  const minutos = Math.floor(estado.tempoDeProvaMs() / 60_000)
  const tempoTexto = tempoAVista
    ? tela === 'inicio'
      ? 'Tempo à vista'
      : `${minutos} min de ${simulado.minutos}`
    : 'Mostrar o tempo'
  const tempo = { aVista: tempoAVista, texto: tempoTexto, onAlternar: estado.alternarTempo }

  // ── O item c: o quadro, a fala e os envios (fora da tela do item, para sobreviver à troca) ──
  const [modos, setModos] = useState<Record<string, ModoDaExplicacao>>({})
  const [quadros, setQuadros] = useState<Record<string, QuadroDoItem>>({})
  const quadrosRef = useRef(quadros)
  quadrosRef.current = quadros
  const enviados = useRef<Record<string, number>>({})
  const [envios, setEnvios] = useState<
    Record<string, { desenho?: EnvioDoItem; fala?: EnvioDoItem }>
  >({})
  const [imagens, setImagens] = useState<Record<string, string>>({})
  const [linksDaFala, setLinksDaFala] = useState<Record<string, string>>({})
  const tocar = useTocarFala()
  const mudarEnvio = (stepId: string, tipo: 'desenho' | 'fala', valor: EnvioDoItem) =>
    setEnvios((antes) => ({ ...antes, [stepId]: { ...antes[stepId], [tipo]: valor } }))
  const mudarQuadro = (stepId: string, mudar: (q: QuadroDoItem) => QuadroDoItem) => {
    const proximo = mudar(quadrosRef.current[stepId] ?? { tracos: [], versao: 0 })
    quadrosRef.current = { ...quadrosRef.current, [stepId]: proximo }
    setQuadros(quadrosRef.current)
  }
  const modoDe = (index: number): ModoDaExplicacao => {
    const stepId = simulado.questoes[index]?.stepId ?? ''
    return modos[stepId] ?? modoInicial(explicacoes[index])
  }

  /** O PNG do quadro do item, enviado pela fila (antes do `save` com a referência). */
  function enviarQuadro(index: number) {
    const stepId = simulado.questoes[index]?.stepId
    if (!stepId || !midia) return
    const quadro = quadrosRef.current[stepId]
    if (!quadro?.tracos.length || enviados.current[stepId] === quadro.versao) return
    const tracos: readonly TracoDoQuadro[] = quadro.tracos
    enviados.current[stepId] = quadro.versao
    mudarEnvio(stepId, 'desenho', 'enviando')
    void estado
      .naFila(async () => {
        const png = await (midia.png ?? pngDoQuadro)(tracos)
        const { ref: desenho } = await midia.enviarDesenho(stepId, png)
        // Apagou enquanto enviava: a referência não volta.
        if (quadrosRef.current[stepId]?.tracos.length)
          estado.explicar(index, (e) => ({ ...e, desenho }))
        mudarEnvio(stepId, 'desenho', null)
      })
      .catch(() => {
        enviados.current[stepId] = -1
        mudarEnvio(stepId, 'desenho', 'erro')
      })
  }
  const enviarQuadroRef = useRef(enviarQuadro)
  enviarQuadroRef.current = enviarQuadro
  // Sair do desenho (outro modo, outro item, outra tela): o quadro vira PNG e é enviado.
  const quadroAberto =
    tela === 'questao' && !encerrada && questao.tipo === 'explicacao' && modoDe(q) === 'desenhar'
      ? q
      : null
  useEffect(() => {
    if (quadroAberto === null) return
    return () => enviarQuadroRef.current(quadroAberto)
  }, [quadroAberto])
  // O desenho guardado (reaberto em outro dia): o link para mostrar no quadro.
  const desenhoGuardado =
    quadroAberto !== null && explicacoes[quadroAberto]?.desenho
      ? (simulado.questoes[quadroAberto]?.stepId ?? null)
      : null
  useEffect(() => {
    if (!desenhoGuardado || !midia || imagens[desenhoGuardado]) return
    if (quadrosRef.current[desenhoGuardado]?.tracos.length) return
    let vivo = true
    midia
      .linkDoDesenho(desenhoGuardado)
      .then((url) => {
        if (vivo) setImagens((antes) => ({ ...antes, [desenhoGuardado]: url }))
      })
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [desenhoGuardado, midia, imagens])

  function enviarFala(index: number, audio: Blob, segundos: number) {
    const stepId = simulado.questoes[index]?.stepId
    if (!stepId || !midia) return
    mudarEnvio(stepId, 'fala', 'enviando')
    void estado
      .naFila(async () => {
        const { ref: fala, url } = await midia.enviarFala(
          stepId,
          audio,
          Math.max(EXAM_VOICE_MIN_SECONDS, segundos),
        )
        estado.explicar(index, (e) => ({ ...e, fala }))
        setLinksDaFala((antes) => ({ ...antes, [stepId]: url }))
        mudarEnvio(stepId, 'fala', null)
      })
      .catch(() => mudarEnvio(stepId, 'fala', 'erro'))
  }
  function ouvirFala(index: number) {
    const stepId = simulado.questoes[index]?.stepId
    const guardada = explicacoes[index]?.fala
    if (!stepId) return
    const link = linksDaFala[stepId]
    if (link) return tocar(link)
    const formato = guardada ? examVoiceFormatOf(guardada.key) : null
    if (!midia || !formato) return
    void midia
      .linkDaFala(stepId, formato)
      .then((url) => {
        setLinksDaFala((antes) => ({ ...antes, [stepId]: url }))
        tocar(url)
      })
      .catch(() => undefined)
  }

  // ── O estado de cada questão (a questão em itens é uma só) ──
  const estados: EstadoDaUnidade[] = unidades.map((u, k) => {
    const feitos = u.passos.filter((i) => resp[i]).length
    const verificar = u.passos.some((i) => resp[i] && marcadas[i])
    const conferi = !verificar && feitos === u.passos.length && u.passos.every((i) => conferidas[i])
    const doC = u.passos.find((i) => simulado.questoes[i]?.tipo === 'explicacao')
    const contas = correcao
      ? u.passos.every((i) => i === doC || correcao[i]?.acertou === true)
      : false
    // Verde só com os três itens prontos: a e b certos e a nota do c dada (10 ou 6).
    const semNota = contas && doC !== undefined && notas[doC] === null
    const certa = contas && !semNota && (doC === undefined || (notas[doC] ?? 0) > 2)
    const e: EstadoDaUnidade['estado'] = correcao
      ? certa
        ? 'certa'
        : semNota
          ? 'em parte'
          : 'errada'
      : feitos === u.passos.length
        ? 'respondida'
        : feitos > 0
          ? 'em parte'
          : u.passos.some((i) => puladas.has(i))
            ? 'pulada'
            : 'sem resposta'
    const dito =
      e === 'certa'
        ? 'acertou'
        : e === 'errada'
          ? 'vale treinar'
          : semNota
            ? 'acertou a e b, falta a sua nota no c'
            : e === 'em parte'
              ? `${feitos} de ${u.passos.length} itens`
              : e
    return {
      numero: u.numero,
      estado: e,
      conferi: !correcao && conferi,
      verificar: !correcao && verificar,
      atual: comQuestao && unidadeAtual === k,
      aria: `Questão ${u.numero}${u.itens ? ', itens a, b e c' : ''}, ${dito}${
        !correcao && conferi ? ', conferida' : !correcao && verificar ? ', vai verificar' : ''
      }`,
    }
  })
  const inicios = new Set(
    unidades.flatMap((u, k) => (k > 0 && unidades[k - 1]?.trecho !== u.trecho ? [k] : [])),
  )
  const abrirUnidade = (k: number) => {
    const u = unidades[k]
    if (!u) return
    if (encerrada) return estado.verCorrecao(u.passos[0])
    estado.irQuestao(u.passos.find((i) => !resp[i]) ?? (u.passos[0] as number))
  }

  const abertura = textosDaAberturaDoInventor(simulado)
  const pausaDoTrecho = pausas[pausas.length - 1] ?? 0
  const vistas = unidades.filter((u) => u.trecho <= pausaDoTrecho).length
  const pausaTitulo = `Fim do trecho ${pausaDoTrecho + 1} de ${trechos}`
  const pausaFeitas = `${vistas} de ${M} questões já vistas`
  const pausaVerificar = verificarNaPausa(quantasMarcadas)
  const pausaRitmo = tempoAVista
    ? `Você está em ${minutos} min. O ritmo sugerido para o fim deste trecho é uns ${ritmo[pausaDoTrecho]} min.`
    : 'O tempo está escondido. Se quiser treinar o ritmo, mostre o tempo no alto.'
  const explicacaoDoPlano = quantasMarcadas
    ? 'As amarelas são hipóteses que você quis verificar. Toque numa questão para ver ou mudar.'
    : 'Toque numa questão para ver ou mudar. Quando quiser, entregue.'
  const aviso = avisoDeEntregaDoInventor(simulado, resp, quantasMarcadas)

  // ── O resultado ──
  const corrigiveis = simulado.questoes.flatMap((x, i) => (x.tipo === 'explicacao' ? [] : [i]))
  const acertos = correcao ? corrigiveis.filter((i) => correcao[i]?.acertou).length : 0
  const explicadas = simulado.questoes.length - corrigiveis.length
  const segundaFase = ehSegundaFase(simulado)
  const acertosTxt = `${segundaFase ? 'Itens a e b:' : 'Acertou'} ${acertos} de ${corrigiveis.length}`
  const pontosDaProva =
    segundaFase && correcao
      ? somaDaSegundaFase(simulado, correcao, notas)
      : textoDosPontos(correcao)
  const resultadoTxt = pontosDaProva ? `${acertosTxt} · ${pontosDaProva}` : acertosTxt
  const itensC = resumoDosItensC(simulado, notas)
  const tempoFinal = estado.relogioFoiVisto ? `em ${minutos} min, de ${simulado.minutos}` : null
  const conferiu: readonly [string, string] = correcao
    ? conferiuESupos(simulado, correcao, conferidas, marcadas)
    : ['', '']
  const convite = correcao ? conviteAComparar(simulado, correcao, notas) : null
  const noResumo = retrato ? 3 : 4
  const treinos = !correcao
    ? []
    : convite
      ? [convite]
      : explicadas
        ? valeTreinarNoArquiteto(simulado, correcao, noResumo, jogoDaAulaDoInventor, notas)
        : valeTreinarNoInventor(simulado, correcao, noResumo)
  const quadrados: QuadradoDoResultado[] = simulado.questoes.map((x, i) => {
    const n = unidades[daUnidade[i] ?? 0]?.numero ?? i + 1
    const explicada = x.tipo === 'explicacao'
    const certa = !explicada && !!correcao?.[i]?.acertou
    return {
      rotulo: x.item ? `${n}${x.item.letra}` : `${n}`,
      estado: explicada ? 'adulto' : certa ? 'certa' : 'errada',
      aria: `Questão ${n}${x.item ? `, item ${x.item.letra}` : ''}, ${
        explicada
          ? notas[i] === null
            ? 'falta a sua nota'
            : `você se deu ${notas[i]}`
          : certa
            ? 'acertou'
            : 'vale treinar'
      }`,
      onClick: () => estado.verCorrecao(i),
    }
  })

  // ── A correção ──
  const corr = correcao?.[q]
  const treinoDa = ({ aula, missao, jogo: daProva }: Correcao): TreinoDaCorrecao | null => {
    if (daProva) {
      const href = treino?.[daProva.chave]
      return href ? { rotulo: rotuloDoJogo(daProva), href } : null
    }
    if (missao) {
      const href = treino?.[missao]
      return href ? { rotulo: rotuloDaMissao(missao), href } : null
    }
    const jogo = jogoDaAulaDoInventor(aula)
    const href = jogo ? treino?.[jogo] : null
    return jogo && href ? { rotulo: rotuloDoTreinoDoInventor(jogo), href } : null
  }
  const onTreinar = (href: string) =>
    abrirTreino ? abrirTreino(href) : globalThis.location?.assign(href)
  const itensCorrigidos: ItemCorrigido[] =
    correcao && unidade.itens
      ? unidade.passos.map((i) => {
          const x = simulado.questoes[i] as Questao
          const c = correcao[i]!
          const { comoPensar, simbolos } = separarSimbolos(c.comoPensar)
          return {
            questao: x,
            correcao: c,
            suaResposta: x.tipo === 'explicacao' ? '' : suaRespostaNoConstrutor(x, c),
            comoPensar,
            simbolos,
            explicacao: explicacoes[i] ?? null,
          }
        })
      : []
  const itemC = itensCorrigidos.find((it) => it.questao.tipo === 'explicacao')
  const cEmBranco = !explicacaoFeita(itemC?.explicacao)

  const ouvir: string[] =
    tela === 'inicio'
      ? abertura.ouvir
      : tela === 'questao'
        ? leituraDaQuestaoDoInventor(questao, comFala)
        : tela === 'pausa'
          ? [`${pausaTitulo}.`, `${pausaFeitas}.`, pausaVerificar, pausaRitmo, RESPIRE]
          : tela === 'revisar'
            ? ['O plano da prova.', explicacaoDoPlano, ...(confirmar ? [aviso] : [])]
            : tela === 'resultado'
              ? [
                  'Você entregou o simulado.',
                  `${resultadoTxt}.`,
                  ...(itensC ? [itensC] : []),
                  ...conferiu,
                  'Vale treinar:',
                  ...treinos,
                ]
              : corr && unidade.itens
                ? [
                    questao.item?.contexto ?? '',
                    ...itensCorrigidos.flatMap((it) =>
                      leituraDaCorrecaoDoInventor(it.questao, it.correcao),
                    ),
                    ...(itemC
                      ? [
                          'Compare com a sua.',
                          compararComASua(cEmBranco),
                          ...(itemC.correcao.rubrica ?? []),
                        ]
                      : []),
                  ]
                : corr
                  ? leituraDaCorrecaoDoInventor(questao, corr)
                  : []

  const rotuloDoTrecho = trechos > 1 ? `Trecho ${questao.trecho + 1} de ${trechos} · ` : ''
  const rotuloDaQuestao = `${rotuloDoTrecho}Questão ${unidade.numero} de ${M}`

  /** A resposta do item aberto da questão em itens (a pergunta fica embaixo da história). */
  function respostaDoItem(): ReactNode {
    if (questao.tipo !== 'explicacao')
      return (
        <TecladoDeNumero
          key={questao.stepId}
          valor={resp[q] ?? ''}
          unidade={questao.unidade}
          retrato={retrato}
          disabled={entrega.enviando}
          onMudar={(novo) => estado.responder(novo || null)}
        />
      )
    const index = q
    const stepId = questao.stepId
    const explicacao = explicacoes[index] ?? EXPLICACAO_VAZIA
    const disponiveis: ModoDaExplicacao[] = [
      'escrever',
      ...(midia ? (['desenhar'] as const) : []),
      ...(comFala ? (['falar'] as const) : []),
    ]
    const modo = disponiveis.includes(modoDe(index)) ? modoDe(index) : 'escrever'
    const quadro = quadros[stepId] ?? { tracos: [], versao: 0 }
    return (
      <>
        <ModosDaExplicacao
          modos={disponiveis}
          modo={modo}
          explicacao={explicacao}
          retrato={retrato}
          onModo={(m) => setModos((antes) => ({ ...antes, [stepId]: m }))}
        />
        {modo === 'escrever' ? (
          <TextoDaExplicacao
            texto={explicacao.texto}
            limite={questao.limite ?? 4000}
            disabled={entrega.enviando}
            onTexto={(texto) => estado.explicar(index, (e) => ({ ...e, texto }))}
          />
        ) : modo === 'desenhar' ? (
          <QuadroDeDesenho
            quadro={quadro}
            imagem={explicacao.desenho ? (imagens[stepId] ?? null) : null}
            envio={envios[stepId]?.desenho ?? null}
            disabled={entrega.enviando}
            onTracos={(tracos) => mudarQuadro(stepId, (a) => ({ tracos, versao: a.versao + 1 }))}
            onApagar={() => {
              mudarQuadro(stepId, (a) => {
                enviados.current[stepId] = a.versao + 1
                return { tracos: [], versao: a.versao + 1 }
              })
              setImagens((antes) => {
                const { [stepId]: _, ...resto } = antes
                return resto
              })
              mudarEnvio(stepId, 'desenho', null)
              estado.explicar(index, ({ desenho: _, ...resto }) => resto)
            }}
            onTentarDeNovo={() => enviarQuadro(index)}
          />
        ) : (
          <GravadorDaFala
            segundosGuardados={explicacao.fala?.seconds ?? null}
            envio={envios[stepId]?.fala ?? null}
            disabled={entrega.enviando}
            onGravado={(audio, segundos) => enviarFala(index, audio, segundos)}
            onOuvir={() => ouvirFala(index)}
          />
        )}
      </>
    )
  }

  const abas: AbaDoItem[] = unidade.itens
    ? unidade.passos.map((i) => {
        const x = simulado.questoes[i] as Questao
        const feito = !!resp[i]
        return {
          letra: x.item?.letra ?? 'a',
          estado: !feito
            ? 'falta'
            : conferidas[i]
              ? '✓ conferi'
              : marcadas[i]
                ? 'verificar'
                : 'feito',
          cor: !feito ? C.laranja : marcadas[i] ? '#7a4a00' : C.verde,
          selecionada: i === q,
          onClick: () => {
            if (i !== q) estado.irQuestao(i)
          },
        }
      })
    : []

  const telaAtual =
    tela === 'inicio' ? (
      <TelaInicioDoInventor
        retrato={retrato}
        titulo={tituloDaAbertura(simulado, retrato)}
        subtitulo={abertura.subtitulo}
        cartoes={abertura.cartoes}
        guardado={abertura.guardado}
        tempo={tempo}
        acao={{
          rotulo: retrato ? 'Começar' : 'Começar o simulado',
          onClick: () => estado.irQuestao(0),
        }}
      />
    ) : tela === 'questao' ? (
      questao.item ? (
        <TelaItensDoInventor
          retrato={retrato}
          rotulo={`${rotuloDaQuestao} · itens a, b e c`}
          questao={questao}
          abas={abas}
          pergunta={
            <p style={{ ...ESTILO_DO_ITEM, fontSize: retrato ? 19 : 23 }}>
              {`${questao.item.letra}) ${questao.item.pergunta}`}
            </p>
          }
        >
          {respostaDoItem()}
        </TelaItensDoInventor>
      ) : (
        <TelaQuestaoDoConstrutor
          retrato={retrato}
          questao={questao}
          rotuloDaQuestao={rotuloDaQuestao}
          valor={resp[q] ?? null}
          disabled={entrega.enviando}
          onResponder={estado.responder}
        />
      )
    ) : tela === 'pausa' ? (
      <TelaPausaDoInventor
        retrato={retrato}
        titulo={pausaTitulo}
        feitas={pausaFeitas}
        verificar={pausaVerificar}
        ritmo={pausaRitmo}
        respire={RESPIRE}
        tempo={tempo}
        onContinuar={() => estado.irQuestao(q + 1)}
        onPlano={estado.irRevisar}
      />
    ) : tela === 'revisar' ? (
      <TelaPlanoDoInventor
        retrato={retrato}
        estados={estados}
        explicacao={explicacaoDoPlano}
        confirmar={confirmar}
        aviso={aviso}
        entrega={entrega}
        onAbrir={abrirUnidade}
        onEntregar={estado.entregar}
        onEntregarAssim={() => void estado.enviarTudo()}
        onVoltar={() => setConfirmar(false)}
      />
    ) : tela === 'resultado' && correcao ? (
      <TelaResultadoDoInventor
        retrato={retrato}
        acertos={resultadoTxt}
        itensC={itensC}
        tempoFinal={tempoFinal}
        quadrados={quadrados}
        conferiu={conferiu}
        treinos={treinos}
        onVer={() => estado.verCorrecao()}
        outraProva={outra.acao}
      />
    ) : corr && unidade.itens ? (
      <TelaCorrecaoDosItens
        retrato={retrato}
        rotulo={`Correção · Questão ${unidade.numero} de ${M}`}
        itens={itensCorrigidos}
        nota={itemC ? (notas[simulado.questoes.indexOf(itemC.questao)] ?? null) : null}
        onNota={(nota) => {
          if (!itemC) return
          revisao.mudar(itemC.questao.stepId, nota)
          estado.setFala(`Anotado: você se deu ${nota}. O seu resultado já conta com ela.`)
        }}
        treino={treinoDa(corr)}
        midia={midia}
        onTreinar={onTreinar}
      />
    ) : corr ? (
      (() => {
        const { comoPensar, simbolos } = separarSimbolos(corr.comoPensar)
        return (
          <TelaCorrecaoDoInventor
            retrato={retrato}
            questao={questao}
            rotulo={`Correção · Questão ${unidade.numero} de ${M}`}
            correcao={corr}
            suaResposta={suaRespostaNoConstrutor(questao, corr)}
            comoPensar={comoPensar}
            simbolos={simbolos}
            treino={treinoDa(corr)}
            onTreinar={onTreinar}
          />
        )
      })()
    ) : null

  const semResposta = !resp[q]
  const proxima =
    q >= ultima
      ? retrato
        ? 'Ver o plano'
        : 'Ir para o plano'
      : questao.item
        ? questao.item.letra === 'c'
          ? retrato
            ? 'Seguir'
            : 'Guardar e seguir'
          : 'Próximo item'
        : retrato && semResposta
          ? 'Pular'
          : rotuloDeSeguir(simulado, !semResposta, retrato)
  const confianca = (
    <BotoesDeConfianca
      retrato={retrato}
      conferi={!semResposta && conferidas[q] === true}
      verificar={!semResposta && marcadas[q] === true}
      disabled={entrega.enviando}
      onConferi={() => estado.marcarConfianca('conferi')}
      onVerificar={() => estado.marcarConfianca('verificar')}
    />
  )
  const corrUnidade = (d: number) => {
    const k = Math.min(M - 1, Math.max(0, unidadeAtual + d))
    estado.verCorrecao(unidades[k]?.passos[0])
  }
  const botoes =
    tela === 'questao' ? (
      retrato ? (
        <>
          {confianca}
          <BotaoC
            onClick={() =>
              !questao.item && semResposta && q < ultima ? estado.pular() : estado.avancar()
            }
            altura={56}
            fonte={18}
            style={{ flex: 1, padding: '0 10px' }}
          >
            {proxima}
          </BotaoC>
        </>
      ) : (
        <>
          <span style={{ fontSize: 15, fontWeight: 900, color: C.cinza }}>Essa resposta:</span>
          {confianca}
          <div className="flex-1" />
          {questao.item ? null : (
            <BotaoC tipo="branco" onClick={estado.pular} disabled={entrega.enviando}>
              Pular por agora
            </BotaoC>
          )}
          <BotaoC onClick={() => estado.avancar()} largura={190}>
            {proxima}
          </BotaoC>
        </>
      )
    ) : tela === 'correcao' ? (
      <>
        {retrato ? null : <div className="flex-1" />}
        {(
          [
            ['Anterior', () => corrUnidade(-1), unidadeAtual === 0, 'branco'],
            ['Resultado', estado.irResultado, false, 'branco'],
            ['Próxima', () => corrUnidade(1), unidadeAtual >= M - 1, 'acao'],
          ] as const
        ).map(([rotulo, onClick, disabled, tipo]) => (
          <BotaoC
            key={rotulo}
            tipo={tipo}
            onClick={onClick}
            disabled={disabled}
            altura={retrato ? 54 : 56}
            fonte={retrato ? 16 : 19}
            style={retrato ? { flex: 1, padding: '0 6px' } : undefined}
          >
            {rotulo}
          </BotaoC>
        ))}
      </>
    ) : null

  const sair = () => {
    // O desenho aberto vai para a fila antes de pausar.
    if (quadroAberto !== null) enviarQuadro(quadroAberto)
    void estado.sair()
  }
  return (
    <Casca
      refDoPalco={ref}
      retrato={retrato}
      tela={tela}
      fala={fala}
      aviso={estado.aviso ?? outra.erro}
      botoes={botoes}
      barra={
        <BarraDoInventor
          retrato={retrato}
          titulo={simulado.titulo}
          estados={estados}
          inicios={inicios}
          contador={!encerrada && tela !== 'inicio' ? `${unidade.numero}/${M}` : null}
          contadorLongo={comQuestao ? `Questão ${unidade.numero} de ${M}` : `${M} questões`}
          onPlano={entrega.enviando ? undefined : estado.irRevisar}
          tempo={
            encerrada
              ? null
              : {
                  ...tempo,
                  minutos:
                    tempoAVista && tela !== 'inicio'
                      ? `${minutos} min de ${simulado.minutos}`
                      : null,
                }
          }
          ouvir={ouvir}
          ouvirChave={`${tela}:${q}:${confirmar}`}
          onOuvir={estado.ouviu}
          onSair={sair}
          saindo={estado.saindo}
        />
      }
      plano={
        <PlanoDoInventor
          trechos={trechosDoPlano(
            simulado,
            unidades,
            ritmo,
            tempoAVista && !encerrada,
            comQuestao ? questao.trecho : null,
          )}
          estados={estados}
          encerrada={!!encerrada}
          fala={fala}
          onAbrir={entrega.enviando ? undefined : abrirUnidade}
        />
      }
    >
      {telaAtual}
    </Casca>
  )
}

/**
 * A ficha do simulado do Inventor (a abertura fora da tentativa): a mesma casca, com a ação de
 * quem hospeda (Começar, Continuar ou Ver o resultado), o plano vazio e sem o relógio (a escolha
 * do tempo é da tentativa).
 */
export function AberturaDoInventor({
  content,
  acao,
  outraProva,
  mensagem,
  onSair,
}: Readonly<{
  content: ActivityPlayerView['content']
  acao: AcaoDaProva | null
  outraProva?: AcaoDaProva | null
  mensagem?: string | null
  onSair: () => void
}>) {
  const [ref, retrato] = useRetrato(LARGURA_INVENTOR)
  const simulado = useMemo(() => lerSimulado(content), [content])
  if (!simulado) return <p role="alert">Este simulado não abriu. Tente de novo mais tarde.</p>
  const unidades = unidadesDaProva(simulado)
  const M = unidades.length
  const abertura = textosDaAberturaDoInventor(simulado)
  const ritmo = ritmoDosTrechos(simulado.minutos, simulado.trechos.length)
  const estados: EstadoDaUnidade[] = unidades.map((u) => ({
    numero: u.numero,
    estado: 'sem resposta',
    conferi: false,
    verificar: false,
    atual: false,
    aria: `Questão ${u.numero}${u.itens ? ', itens a, b e c' : ''}, sem resposta`,
  }))
  const fala = 'Oi! Eu leio qualquer questão quando você tocar em Ouvir.'
  return (
    <Casca
      refDoPalco={ref}
      retrato={retrato}
      tela="ficha"
      fala={fala}
      aviso={null}
      botoes={null}
      barra={
        <BarraDoInventor
          retrato={retrato}
          titulo={simulado.titulo}
          estados={estados}
          inicios={
            new Set(
              unidades.flatMap((u, k) =>
                k > 0 && unidades[k - 1]?.trecho !== u.trecho ? [k] : [],
              ),
            )
          }
          contador={null}
          contadorLongo={`${M} questões`}
          tempo={null}
          ouvir={abertura.ouvir}
          ouvirChave="ficha"
          onSair={onSair}
          saindo={false}
        />
      }
      plano={
        <PlanoDoInventor
          trechos={trechosDoPlano(simulado, unidades, ritmo, false, null)}
          estados={estados}
          encerrada={false}
          fala={fala}
        />
      }
    >
      <TelaInicioDoInventor
        retrato={retrato}
        titulo={tituloDaAbertura(simulado, retrato)}
        subtitulo={abertura.subtitulo}
        cartoes={abertura.cartoes}
        guardado={abertura.guardado}
        tempo={null}
        acao={acao}
        outraProva={outraProva}
        mensagem={mensagem}
      />
    </Casca>
  )
}
