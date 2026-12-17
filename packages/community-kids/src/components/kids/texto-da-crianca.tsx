'use client'

import {
  LESSON_LEARNER_NOTE_MAX,
  type LessonLearnerNote,
  type LessonLearnerNoteKind,
  LessonLearnerNoteSavedSchema,
  LessonLearnerNotesSchema,
} from '@sistemazero/core/learning/lesson-learner-notes'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { apiGet, apiSend } from '@/lib/api'

/** O limite de uma previsão, de um "o que aprendi" ou de uma reflexão escrita pela criança. */
export const TEXTO_DA_CRIANCA_MAX = LESSON_LEARNER_NOTE_MAX

/** Para onde vai o texto: a aula, a parte (só a previsão) e o tipo. */
export interface DestinoDoTexto {
  lessonId: string
  sectionId: string | null
  kind: LessonLearnerNoteKind
}

const enderecoDaAula = (lessonId: string) =>
  `/api/members/lessons/${encodeURIComponent(lessonId)}/learner-notes`

function lerReserva(chave: string | null) {
  if (!chave) return ''
  try {
    return window.localStorage.getItem(chave) ?? ''
  } catch {
    return ''
  }
}

/**
 * Os registros da criança nesta aula, lidos da conta ao abrir (11/12/2026). `textoDe` diz o texto
 * de um tipo e parte; `guardado` põe na lista o que acabou de ser gravado, sem ler de novo.
 */
export function useRegistrosDaAula(lessonId: string, viewerId: string | null, ativo: boolean) {
  const [registros, setRegistros] = useState<readonly LessonLearnerNote[]>([])
  useEffect(() => {
    setRegistros([])
    if (!ativo || !viewerId) return
    const controller = new AbortController()
    apiGet<unknown>(
      enderecoDaAula(lessonId),
      { 'x-sz-viewer': viewerId },
      { signal: controller.signal },
    )
      .then((body) => {
        const lidos = LessonLearnerNotesSchema.safeParse(body)
        if (lidos.success && lidos.data.lessonId === lessonId.toLowerCase())
          setRegistros(lidos.data.notes)
      })
      // Sem a leitura, a tela segue com o que estiver no aparelho (a reserva).
      .catch(() => {})
    return () => controller.abort()
  }, [lessonId, viewerId, ativo])
  const textoDe = useCallback(
    (kind: LessonLearnerNoteKind, sectionId: string | null) =>
      registros.find((nota) => nota.kind === kind && nota.sectionId === sectionId)?.text ?? '',
    [registros],
  )
  const guardado = useCallback((nota: LessonLearnerNote) => {
    setRegistros((antes) => [
      nota,
      ...antes.filter((item) => item.kind !== nota.kind || item.sectionId !== nota.sectionId),
    ])
  }, [])
  return { registros, textoDe, guardado }
}

export type EstadoDoTexto = 'livre' | 'guardando' | 'guardado' | 'reserva'

/**
 * O texto que a criança escreve ou fala na aula, guardado NA CONTA (11/12/2026). "Guardado" só
 * depois da resposta do servidor; se a gravação falhar, o texto fica neste aparelho (`reserva`,
 * com a chave do perfil) e a tela diz isso. Ao abrir, vale o da conta (`inicial`) e, sem ele, o
 * que ficou no aparelho numa falha anterior.
 */
export function useTextoDaCrianca({
  destino,
  viewerId,
  inicial,
  reserva,
  aoGuardar,
}: {
  destino: DestinoDoTexto | null
  viewerId: string | null
  /** O texto já guardado na conta (lido ao abrir a aula). */
  inicial: string
  /** A chave do aparelho para a reserva (por perfil, aula e parte). */
  reserva: string | null
  aoGuardar?: (nota: LessonLearnerNote) => void
}) {
  const [texto, setTexto] = useState('')
  const [falado, setFalado] = useState(false)
  const [estado, setEstado] = useState<EstadoDoTexto>('livre')
  const mexeu = useRef(false)
  const edicao = useRef(0)
  const envio = useRef(0)
  // A reserva precisa estar aplicada antes de o campo aceitar a primeira edição.
  useLayoutEffect(() => {
    edicao.current++
    const salvo = lerReserva(reserva)
    // O que ficou no aparelho numa falha é mais novo que o da conta: não é trocado pela leitura.
    mexeu.current = Boolean(salvo)
    setTexto(salvo)
    setFalado(false)
    setEstado(salvo ? 'reserva' : 'livre')
    return () => {
      edicao.current++
    }
  }, [reserva])
  // O da conta chega depois (leitura ao abrir): vale, se a criança ainda não mexeu.
  useEffect(() => {
    if (!inicial || mexeu.current) return
    setTexto(inicial)
    setEstado('guardado')
  }, [inicial])
  async function guardar() {
    const valor = texto.trim()
    if (!valor || !destino || !viewerId || estado === 'guardando') return
    const enviada = edicao.current
    const ordem = ++envio.current
    const anterior = lerReserva(reserva)
    setEstado('guardando')
    try {
      const body = await apiSend<unknown>(
        enderecoDaAula(destino.lessonId),
        'PUT',
        { kind: destino.kind, sectionId: destino.sectionId, text: valor, spoken: falado },
        { 'x-sz-viewer': viewerId },
      )
      const salvo = LessonLearnerNoteSavedSchema.safeParse(body)
      if (!salvo.success) throw new Error('Resposta fora do contrato')
      // A reserva continua vinculada ao destino original, mesmo depois de trocar de aula.
      if (reserva && lerReserva(reserva) === anterior)
        try {
          window.localStorage.removeItem(reserva)
        } catch {}
      // Uma confirmação atrasada pertence à edição enviada, nunca à que veio depois.
      if (edicao.current !== enviada) return
      mexeu.current = false
      setTexto(salvo.data.note.text)
      setEstado('guardado')
      aoGuardar?.(salvo.data.note)
    } catch {
      if (reserva && lerReserva(reserva) === anterior)
        try {
          window.localStorage.setItem(reserva, valor)
        } catch {}
      if (edicao.current === enviada) setEstado('reserva')
    } finally {
      // A edição pode continuar durante o envio. Só libere outro Guardar ao terminar.
      if (ordem === envio.current && edicao.current !== enviada)
        setEstado((atual) => (atual === 'guardando' ? 'livre' : atual))
    }
  }
  return {
    texto,
    estado,
    mudar(valor: string) {
      edicao.current++
      mexeu.current = true
      setTexto(valor.slice(0, TEXTO_DA_CRIANCA_MAX))
      setFalado(false)
      setEstado((atual) => (atual === 'guardando' ? atual : 'livre'))
    },
    falou() {
      setFalado(true)
    },
    guardar,
  }
}

/** O recado ao lado do botão, conforme o estado da gravação. */
export function RecadoDoTexto({
  estado,
  guardadoTexto,
}: {
  estado: EstadoDoTexto
  guardadoTexto: string
}) {
  if (estado === 'livre') return null
  return (
    <span role="status" className="font-bold text-(--sz-ink-muted) text-sm">
      {estado === 'guardando'
        ? 'Guardando…'
        : estado === 'guardado'
          ? guardadoTexto
          : 'Não deu para guardar na sua conta agora. Ficou neste aparelho: toque em Guardar de novo.'}
    </span>
  )
}

/**
 * O texto do fim da aula (prancha P7): o "Conte o que você mudou" do Explorador e o "O que você
 * aprendeu a fazer?" do Construtor, escrito ou falado e guardado na conta.
 */
export function ContarNoFim({
  titulo,
  destino,
  reserva,
  viewerId,
  contexto,
  voz,
  inicial = '',
  aoGuardar,
  placeholder,
  botao = 'fx-botao--branco',
  estiloDoBotao,
  frases,
}: {
  titulo: string
  destino: DestinoDoTexto | null
  reserva: string | null
  viewerId: string | null
  contexto: string
  /** A fala ligada pelos pais (a mesma capacidade do "Preciso de ajuda"). */
  voz: boolean
  inicial?: string
  aoGuardar?: (nota: LessonLearnerNote) => void
  placeholder?: string
  botao?: string
  estiloDoBotao?: CSSProperties
  /**
   * As frases prontas do "Escolher uma frase" (Explorador, prancha P7). Tocar numa frase a põe na
   * caixa: a criança pode completar e guarda como o texto escrito (mesma rota, mesmo registro).
   */
  frases?: readonly string[]
}) {
  const id = useId()
  const contado = useTextoDaCrianca({ destino, viewerId, inicial, reserva, aoGuardar })
  const [ocupado, setOcupado] = useState(false)
  if (!destino || !viewerId) return null
  return (
    <section className="fx-carta flex w-full max-w-3xl flex-col gap-3 p-5">
      <label htmlFor={`${id}-texto`} className="font-black text-lg">
        {titulo}
      </label>
      <textarea
        id={`${id}-texto`}
        value={contado.texto}
        maxLength={TEXTO_DA_CRIANCA_MAX}
        rows={2}
        placeholder={placeholder}
        onChange={(event) => contado.mudar(event.target.value)}
        className="w-full resize-none rounded-xl bg-(--sz-ground-alt) px-3 py-2.5 font-bold outline-none focus-visible:shadow-[inset_0_0_0_3px_var(--sz-action)]"
      />
      {frases?.length ? (
        <div role="group" aria-labelledby={`${id}-frases`} className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h3 id={`${id}-frases`} className="font-black text-base">
              Ou escolha uma frase
            </h3>
            <ZappyOuvirButton
              textos={frases}
              rotulo="Ouvir as frases"
              className="fx-ouvir min-h-11 px-3"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            {frases.map((frase) => (
              <button
                key={frase}
                type="button"
                aria-pressed={contado.texto === frase}
                onClick={() => contado.mudar(frase)}
                className="fx-botao fx-botao--ex fx-botao--branco min-h-12 px-4 text-(--sz-ink) text-lg aria-pressed:bg-(--sz-action) aria-pressed:text-white"
              >
                {frase}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        {voz ? (
          <VoiceInputButton
            viewerId={viewerId}
            context={contexto}
            value={contado.texto}
            maxLength={TEXTO_DA_CRIANCA_MAX}
            onChange={contado.mudar}
            onSpoken={contado.falou}
            onBusyChange={setOcupado}
            textareaId={`${id}-texto`}
          />
        ) : null}
        <button
          type="button"
          disabled={ocupado || contado.estado === 'guardando' || !contado.texto.trim()}
          onClick={() => void contado.guardar()}
          className={`fx-botao fx-botao--co ${botao} min-h-11 px-4 text-base disabled:opacity-55`}
          style={estiloDoBotao}
        >
          Guardar
        </button>
        <RecadoDoTexto estado={contado.estado} guardadoTexto="Guardado." />
      </div>
    </section>
  )
}
