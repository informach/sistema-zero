'use client'

import {
  EXAM_DRAWING_HEIGHT,
  EXAM_DRAWING_WIDTH,
  EXAM_VOICE_MAX_SECONDS,
  EXAM_VOICE_MIN_SECONDS,
  examVoiceFormatOf,
} from '@sistemazero/core/activity-interactions'
import { AvisoDeFalha, Botao, Campo } from '@sistemazero/ui/kids'
import { PapelDeDesenho, Pilulas, Topico } from '@sistemazero/ui/kids/jogo'
import { Check, Mic, Pencil, Square, Trash2, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useVoiceRecorder, type VoiceProblem } from '../../../../lib/voice/use-voice-recorder'
import type { EstadoDoSimulado } from '../estado'
import { type MidiaDaExplicacao, pngDoQuadro, type TracoDoQuadro } from '../midia-da-explicacao'
import {
  EXPLICACAO_VAZIA,
  type Explicacao,
  explicacaoFeita,
  PARTES_VAZIAS,
  type Questao,
  type Simulado,
  textoDaExplicacao,
} from '../modelo'
import { limiteDaParte, PARTES_DO_ARGUMENTO } from '../modelo-arquiteto-telas'

/**
 * O item c da 2ª fase: explicar escrevendo, desenhando ou falando (falar só com a permissão dos
 * pais). O texto, o desenho e a fala valem igual e ficam os três guardados.
 */
export type ModoDaExplicacao = 'escrever' | 'desenhar' | 'falar'
type Envio = 'enviando' | 'erro' | null
/** Os traços no aparelho e a versão deles: o que já foi enviado não vai de novo. */
type Quadro = Readonly<{ tracos: readonly TracoDoQuadro[]; versao: number }>

const EM_BRANCO: Quadro = { tracos: [], versao: 0 }

const modoInicial = (e: Explicacao | null | undefined): ModoDaExplicacao => {
  if (!e || textoDaExplicacao(e).trim()) return 'escrever'
  return e.desenho ? 'desenhar' : e.fala ? 'falar' : 'escrever'
}

/** Toca um link de áudio (a fala guardada). */
export function useTocarFala() {
  const audio = useRef<HTMLAudioElement | null>(null)
  useEffect(() => () => audio.current?.pause(), [])
  return (url: string) => {
    audio.current?.pause()
    try {
      audio.current = new Audio(url)
      void audio.current.play().catch(() => undefined)
    } catch {
      // Sem áudio no aparelho: nada a fazer.
    }
  }
}

// ── O que acontece ────────────────────────────────────────────────────────────────────────

/**
 * O quadro, a fala e os envios de cada item c. Moram na prova, e não no item, para sobreviver à
 * troca de questão: ao sair do desenho, os traços viram PNG e vão pela fila da prova.
 */
export function useExplicacao({
  simulado,
  estado,
  midia,
  gravarFala,
}: Readonly<{
  simulado: Simulado
  estado: EstadoDoSimulado
  /** Sem ela (outro host), só dá para escrever. */
  midia?: MidiaDaExplicacao
  gravarFala: boolean
}>) {
  const { tela, q, encerrada, explicacoes } = estado
  const comFala = gravarFala && !!midia
  const modos: readonly ModoDaExplicacao[] = [
    'escrever',
    ...(midia ? (['desenhar'] as const) : []),
    ...(comFala ? (['falar'] as const) : []),
  ]
  const [escolhidos, setEscolhidos] = useState<Record<string, ModoDaExplicacao>>({})
  const [quadros, setQuadros] = useState<Record<string, Quadro>>({})
  const agora = useRef(quadros)
  agora.current = quadros
  const enviados = useRef<Record<string, number>>({})
  const [envios, setEnvios] = useState<Record<string, { desenho?: Envio; fala?: Envio }>>({})
  const [imagens, setImagens] = useState<Record<string, string>>({})
  const [falas, setFalas] = useState<Record<string, string>>({})
  const tocar = useTocarFala()

  const passo = (index: number) => simulado.questoes[index]?.stepId ?? ''
  const mudarEnvio = (stepId: string, tipo: 'desenho' | 'fala', valor: Envio) =>
    setEnvios((antes) => ({ ...antes, [stepId]: { ...antes[stepId], [tipo]: valor } }))
  const mudarQuadro = (stepId: string, mudar: (quadro: Quadro) => Quadro) => {
    agora.current = { ...agora.current, [stepId]: mudar(agora.current[stepId] ?? EM_BRANCO) }
    setQuadros(agora.current)
  }
  const modoDe = (index: number): ModoDaExplicacao => {
    const modo = escolhidos[passo(index)] ?? modoInicial(explicacoes[index])
    return modos.includes(modo) ? modo : 'escrever'
  }

  function enviarQuadro(index: number) {
    const stepId = passo(index)
    const quadro = agora.current[stepId]
    if (!midia || !quadro?.tracos.length || enviados.current[stepId] === quadro.versao) return
    const { tracos } = quadro
    enviados.current[stepId] = quadro.versao
    mudarEnvio(stepId, 'desenho', 'enviando')
    void estado
      .naFila(async () => {
        const png = await (midia.png ?? pngDoQuadro)(tracos)
        const { ref: desenho } = await midia.enviarDesenho(stepId, png)
        // Apagou enquanto enviava: a referência não volta.
        if (agora.current[stepId]?.tracos.length) estado.explicar(index, (e) => ({ ...e, desenho }))
        mudarEnvio(stepId, 'desenho', null)
      })
      .catch(() => {
        enviados.current[stepId] = -1
        mudarEnvio(stepId, 'desenho', 'erro')
      })
  }
  const enviar = useRef(enviarQuadro)
  enviar.current = enviarQuadro
  const aberto =
    tela === 'questao' &&
    !encerrada &&
    simulado.questoes[q]?.tipo === 'explicacao' &&
    modoDe(q) === 'desenhar'
      ? q
      : null
  useEffect(() => {
    if (aberto === null) return
    return () => enviar.current(aberto)
  }, [aberto])

  // O desenho guardado em outro dia: o link para mostrar no papel.
  const guardado = aberto !== null && explicacoes[aberto]?.desenho ? passo(aberto) : null
  useEffect(() => {
    if (!guardado || !midia || imagens[guardado] || agora.current[guardado]?.tracos.length) return
    let vivo = true
    midia
      .linkDoDesenho(guardado)
      .then((url) => {
        if (vivo) setImagens((antes) => ({ ...antes, [guardado]: url }))
      })
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [guardado, midia, imagens])

  function apagarDesenho(index: number) {
    const stepId = passo(index)
    mudarQuadro(stepId, ({ versao }) => {
      enviados.current[stepId] = versao + 1
      return { tracos: [], versao: versao + 1 }
    })
    setImagens(({ [stepId]: _, ...resto }) => resto)
    mudarEnvio(stepId, 'desenho', null)
    estado.explicar(index, ({ desenho: _, ...resto }) => resto)
  }

  function enviarFala(index: number, audio: Blob, segundos: number) {
    const stepId = passo(index)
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
        setFalas((antes) => ({ ...antes, [stepId]: url }))
        mudarEnvio(stepId, 'fala', null)
      })
      .catch(() => mudarEnvio(stepId, 'fala', 'erro'))
  }

  function ouvirFala(index: number) {
    const stepId = passo(index)
    const link = falas[stepId]
    if (link) return tocar(link)
    const fala = explicacoes[index]?.fala
    const formato = fala ? examVoiceFormatOf(fala.key) : null
    if (!midia || !formato) return
    void midia
      .linkDaFala(stepId, formato)
      .then((url) => {
        setFalas((antes) => ({ ...antes, [stepId]: url }))
        tocar(url)
      })
      .catch(() => undefined)
  }

  return {
    comFala,
    modoDe,
    /** Antes de sair da prova: o desenho aberto vai para a fila. */
    guardarDesenho: () => {
      if (aberto !== null) enviarQuadro(aberto)
    },
    /** O que a `RespostaExplicada` precisa do item. */
    doItem: (index: number) => {
      const stepId = passo(index)
      const explicacao = explicacoes[index] ?? EXPLICACAO_VAZIA
      return {
        explicacao,
        modos,
        modo: modoDe(index),
        onModo: (modo: ModoDaExplicacao) =>
          setEscolhidos((antes) => ({ ...antes, [stepId]: modo })),
        onExplicar: (mudar: (e: Explicacao) => Explicacao) => estado.explicar(index, mudar),
        desenho: {
          tracos: (quadros[stepId] ?? EM_BRANCO).tracos,
          imagem: explicacao.desenho ? (imagens[stepId] ?? null) : null,
          envio: envios[stepId]?.desenho ?? null,
          onTraco: (traco: TracoDoQuadro) =>
            mudarQuadro(stepId, ({ tracos, versao }) => ({
              tracos: [...tracos, traco],
              versao: versao + 1,
            })),
          onApagar: () => apagarDesenho(index),
          onTentar: () => enviarQuadro(index),
        },
        fala: {
          segundos: explicacao.fala?.seconds ?? null,
          envio: envios[stepId]?.fala ?? null,
          onGravado: (audio: Blob, segundos: number) => enviarFala(index, audio, segundos),
          onOuvir: () => ouvirFala(index),
        },
      }
    },
  }
}

type DoItem = ReturnType<ReturnType<typeof useExplicacao>['doItem']>

// ── O que aparece ─────────────────────────────────────────────────────────────────────────

const NOME_DO_MODO = { escrever: 'Escrever', desenhar: 'Desenhar', falar: 'Falar' } as const

/** A caixa do modo aberto e, embaixo, os outros modos, com o visto no que já tem resposta. */
export function RespostaExplicada({
  questao,
  item,
  desligada,
  emPartes = false,
  comAdulto = true,
}: Readonly<{
  questao: Questao
  item: DoItem
  desligada: boolean
  /** Do Arquiteto em diante: o que vou mostrar, por quê e como conferi. */
  emPartes?: boolean
  /** No Realizador quem responde já é adulto. */
  comAdulto?: boolean
}>) {
  const { explicacao, modos, modo, onModo, onExplicar, desenho, fala } = item
  const feito: Record<ModoDaExplicacao, boolean> = {
    escrever: explicacao.texto.trim() !== '',
    desenhar: !!explicacao.desenho,
    falar: !!explicacao.fala,
  }
  const limite = questao.limite ?? 4000
  return (
    <>
      {modo === 'desenhar' ? (
        <Desenho {...desenho} desligada={desligada} />
      ) : modo === 'falar' ? (
        <Gravador {...fala} desligada={desligada} comAdulto={comAdulto} />
      ) : emPartes ? (
        <EmPartes
          questao={questao}
          explicacao={explicacao}
          limite={limite}
          desligada={desligada}
          onExplicar={onExplicar}
        />
      ) : (
        <Campo
          rotulo="Explique do seu jeito"
          linhas={5}
          maxLength={limite}
          value={explicacao.texto}
          disabled={desligada}
          placeholder="Escreva com suas palavras. Pode usar números e exemplos."
          onChange={(e) => {
            const texto = e.currentTarget.value.slice(0, limite)
            onExplicar((antes) => ({ ...antes, texto }))
          }}
        />
      )}
      {modos.length > 1 ? (
        <Pilulas
          rotulo="Como você quer responder"
          itens={modos.map((id) => ({
            id,
            rotulo: feito[id] ? `${NOME_DO_MODO[id]}, já tem resposta` : NOME_DO_MODO[id],
            nome: (
              <>
                {NOME_DO_MODO[id]}
                {feito[id] ? <Check aria-hidden /> : null}
              </>
            ),
          }))}
          valor={modo}
          onEscolher={onModo}
        />
      ) : null}
    </>
  )
}

/** Escrever em três partes: o que vou mostrar, por quê e como conferi. */
function EmPartes({
  questao,
  explicacao,
  limite,
  desligada,
  onExplicar,
}: Readonly<{
  questao: Questao
  explicacao: Explicacao
  limite: number
  desligada: boolean
  onExplicar: DoItem['onExplicar']
}>) {
  const partes = explicacao.partes ?? PARTES_VAZIAS
  const maximo = questao.partes
    ? limiteDaParte(
        limite,
        questao.partes.map((parte) => parte.label),
      )
    : limiteDaParte(limite)
  return PARTES_DO_ARGUMENTO.map(([chave, nome, dica], k) => (
    <Campo
      key={chave}
      rotulo={questao.partes?.[k]?.label ?? nome}
      placeholder={questao.partes?.[k]?.placeholder ?? dica}
      linhas={2}
      maxLength={maximo}
      value={partes[chave]}
      disabled={desligada}
      {...{ 'data-parte': chave }}
      onChange={(e) => {
        const texto = e.currentTarget.value.slice(0, maximo)
        onExplicar((antes) => {
          const proxima = {
            ...antes,
            partes: { ...(antes.partes ?? PARTES_VAZIAS), [chave]: texto },
          }
          // A junção usa os rótulos da questão: o servidor confere.
          return { ...proxima, texto: textoDaExplicacao(proxima, questao.partes) }
        })
      }}
    />
  ))
}

function Desenho({
  tracos,
  imagem,
  envio,
  onTraco,
  onApagar,
  onTentar,
  desligada,
}: DoItem['desenho'] & Readonly<{ desligada: boolean }>) {
  const guardado = !!imagem && !tracos.length
  return (
    <>
      <PapelDeDesenho
        rotulo="Área para desenhar a explicação"
        data-quadro=""
        largura={EXAM_DRAWING_WIDTH}
        altura={EXAM_DRAWING_HEIGHT}
        riscos={tracos}
        onRisco={onTraco}
        guardado={guardado ? { src: imagem, nome: 'O desenho que você guardou' } : null}
        desligado={desligada}
        legenda={
          guardado
            ? 'Este é o desenho guardado. Para mudar, apague e desenhe de novo.'
            : tracos.length
              ? 'Seu desenho fica junto da resposta.'
              : 'Desenhe com o mouse ou o dedo: filas, setas, a tabela…'
        }
      />
      {tracos.length || guardado ? (
        <Botao papel="outro" icone={Trash2} disabled={desligada} onClick={onApagar}>
          {guardado ? 'Apagar e desenhar de novo' : 'Apagar o desenho'}
        </Botao>
      ) : null}
      {envio === 'enviando' ? <p role="status">Guardando o desenho…</p> : null}
      {envio === 'erro' ? (
        <>
          <AvisoDeFalha>Não deu para guardar o desenho.</AvisoDeFalha>
          <Botao papel="denovo" onClick={onTentar}>
            Tentar de novo
          </Botao>
        </>
      ) : null}
    </>
  )
}

const PROBLEMAS: Partial<Record<VoiceProblem, string>> = {
  blocked: 'O microfone está bloqueado. Peça a um adulto para liberar.',
  'no-mic': 'Não achei um microfone neste aparelho.',
  busy: 'O microfone está ocupado. Tente de novo.',
  short: 'Ficou curtinho. Grave de novo, com calma.',
  silence: 'Não ouvi sua voz. Grave de novo, mais perto do aparelho.',
  interrupted: 'A gravação parou. Grave de novo quando quiser.',
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** Falar: gravar a explicação, parar, ouvir e gravar de novo. */
function Gravador({
  segundos,
  envio,
  onGravado,
  onOuvir,
  desligada,
  comAdulto,
}: DoItem['fala'] & Readonly<{ desligada: boolean; comAdulto: boolean }>) {
  const gravador = useVoiceRecorder({ viewerId: null, onText: () => undefined, onAudio: onGravado })
  const gravando = gravador.state === 'recording' || gravador.state === 'starting'
  const gravada = segundos !== null
  const problema = !gravador.problem
    ? null
    : !comAdulto && gravador.problem === 'blocked'
      ? 'O microfone está bloqueado. Libere o microfone nas configurações do navegador.'
      : (PROBLEMAS[gravador.problem] ?? 'Não deu para gravar agora.')
  return (
    <>
      {gravador.supported ? (
        <span className="kz-acoes">
          <Botao
            papel={gravando ? 'tirar' : 'projeto'}
            icone={gravando ? Square : Mic}
            grande
            aria-pressed={gravando}
            disabled={desligada || envio === 'enviando'}
            onClick={gravando ? gravador.stop : gravador.start}
          >
            {gravando ? 'Parar de gravar' : gravada ? 'Gravar de novo' : 'Gravar minha explicação'}
          </Botao>
          {gravada && !gravando ? (
            <Botao papel="outro" icone={Volume2} onClick={onOuvir}>
              Ouvir a gravação
            </Botao>
          ) : null}
        </span>
      ) : (
        <p>Este aparelho não grava. Escreva ou desenhe a explicação.</p>
      )}
      <p aria-live="polite">
        {gravando
          ? `Gravando… ${mmss(gravador.seconds)}`
          : envio === 'enviando'
            ? 'Guardando a gravação…'
            : gravada
              ? `Explicação gravada · ${mmss(segundos)}`
              : 'Ainda nada gravado.'}
      </p>
      {problema ? <AvisoDeFalha>{problema}</AvisoDeFalha> : null}
      {envio === 'erro' ? (
        <AvisoDeFalha>Não deu para guardar a gravação. Grave de novo.</AvisoDeFalha>
      ) : null}
      <p className="kz-apoio">
        {comAdulto
          ? `Até ${EXAM_VOICE_MAX_SECONDS} segundos. Só você e o adulto ouvem.`
          : `Até ${EXAM_VOICE_MAX_SECONDS} segundos. A gravação fica só com você, até você decidir compartilhar.`}
      </p>
    </>
  )
}

/** Na correção, o que a pessoa explicou: o texto, o desenho e a fala. */
export function SuaExplicacao({
  stepId,
  explicacao,
  midia,
}: Readonly<{ stepId: string; explicacao: Explicacao | null; midia?: MidiaDaExplicacao }>) {
  const [desenho, setDesenho] = useState<string | null>(null)
  const tocar = useTocarFala()
  const temDesenho = !!explicacao?.desenho
  useEffect(() => {
    if (!temDesenho || !midia) return
    let vivo = true
    midia
      .linkDoDesenho(stepId)
      .then((url) => {
        if (vivo) setDesenho(url)
      })
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [temDesenho, midia, stepId])
  const formato = explicacao?.fala ? examVoiceFormatOf(explicacao.fala.key) : null
  return (
    <Topico icone={Pencil} cor="cinza" titulo="Sua explicação:">
      {explicacaoFeita(explicacao) ? (
        explicacao?.texto.trim() ? (
          <p>{explicacao.texto.trim()}</p>
        ) : null
      ) : (
        <p>ficou em branco. Tudo bem.</p>
      )}
      {desenho ? <img src={desenho} alt="O desenho da sua explicação" /> : null}
      {formato && midia ? (
        <Botao
          papel="outro"
          icone={Volume2}
          onClick={() =>
            void midia
              .linkDaFala(stepId, formato)
              .then(tocar)
              .catch(() => undefined)
          }
        >
          Ouvir a sua explicação
        </Botao>
      ) : null}
    </Topico>
  )
}
