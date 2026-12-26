'use client'

import type {
  LessonLearnerNote,
  LessonLearnerNoteKind,
} from '@sistemazero/core/learning/lesson-learner-notes'
import {
  Botao,
  BotaoComFigura,
  Campo,
  Cartao,
  desde,
  Escolhas,
  Ladrilho,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import {
  Blocks,
  Check,
  Lightbulb,
  MessageCircle,
  Microscope,
  Palette,
  Pencil,
  Sparkles,
} from 'lucide-react'
import { type ReactNode, useEffect, useId, useState } from 'react'
import { subirAprendiDoAparelho } from '@/lib/aprendi-do-aparelho'
import { DesenhoNoFim } from '../desenho-da-crianca'
import { useFaixa } from '../moldura/faixa'
import {
  type EstadoDoTexto,
  RecadoDoTexto,
  TEXTO_DA_CRIANCA_MAX,
  useTextoDaCrianca,
} from '../texto-da-crianca'

type Contado = ReturnType<typeof useTextoDaCrianca>

interface PropsDoConte {
  lessonId: string
  viewerId: string
  /** O nome da aula: ajuda a transcrição da fala. */
  contexto: string
  /** A fala ligada pela família (a mesma capacidade do pedido de ajuda). */
  voz: boolean
  /** O que já está guardado na conta, lido ao abrir a aula. */
  textoDe: (kind: LessonLearnerNoteKind, sectionId: string | null) => string
  aoGuardar: (nota: LessonLearnerNote) => void
}

/**
 * A pergunta do fim da aula, do Explorador ao Inventor: a criança escolhe uma frase, escreve, fala ou
 * desenha, e fica guardado na conta. A Faísca não tem pergunta, e do Arquiteto em diante o fim mostra
 * o que foi feito.
 */
export function Conte(props: Omit<PropsDoConte, 'viewerId'> & { viewerId: string | null }) {
  const faixa = useFaixa()
  const { viewerId } = props
  if (!viewerId || !faixa || faixa === 'faisca' || desde(faixa, 'arquiteto')) return null
  if (faixa === 'explorador') return <OQueMudou {...props} viewerId={viewerId} />
  if (faixa === 'inventor') return <SeiSuponhoVerificar {...props} viewerId={viewerId} />
  return <OQueAprendi {...props} viewerId={viewerId} />
}

function Quadro({
  titulo,
  ouvir,
  children,
}: {
  titulo: string
  ouvir: readonly string[]
  children: ReactNode
}) {
  const id = useId()
  return (
    <Cartao como="section" aria-labelledby={id} className="kz-conte">
      <div className="kz-linha">
        <Ladrilho icone={useFaixa() === 'inventor' ? Microscope : MessageCircle} cor="roxo" />
        <TituloDaParte id={id} ouvir={ouvir}>
          {titulo}
        </TituloDaParte>
      </div>
      {children}
    </Cartao>
  )
}

function Falar({
  de,
  para,
  viewerId,
  contexto,
  onOcupado,
}: {
  de: Contado
  /** O id da caixa de texto. */
  para: string
  viewerId: string
  contexto: string
  onOcupado: (ocupado: boolean) => void
}) {
  return (
    <VoiceInputButton
      viewerId={viewerId}
      context={contexto}
      value={de.texto}
      maxLength={TEXTO_DA_CRIANCA_MAX}
      onChange={de.mudar}
      onSpoken={de.falou}
      onBusyChange={onOcupado}
      textareaId={para}
    />
  )
}

/** As frases prontas do Explorador, cada uma com a figura dela. */
const FRASES = [
  { id: 'Troquei um bloco', icone: Blocks, cor: 'roxo' },
  { id: 'Mudei o número', icone: Pencil, cor: 'azul' },
  { id: 'Aconteceu outra coisa', icone: Sparkles, cor: 'laranja' },
  { id: 'Errei e descobri', icone: Lightbulb, cor: 'teal' },
] as const

function OQueMudou({ lessonId, viewerId, contexto, voz, textoDe, aoGuardar }: PropsDoConte) {
  const id = useId()
  const contado = useTextoDaCrianca({
    destino: { lessonId, sectionId: null, kind: 'reflexao' },
    viewerId,
    inicial: textoDe('reflexao', null),
    reserva: `sz:reflexao:${viewerId}:${lessonId}`,
    aoGuardar,
  })
  const [ocupado, setOcupado] = useState(false)
  const [desenhando, setDesenhando] = useState(false)
  return (
    <Quadro
      titulo="Conte o que você mudou"
      ouvir={['Conte o que você mudou.', ...FRASES.map((frase) => frase.id)]}
    >
      <Escolhas<string>
        rotulo="Escolha uma frase"
        emLinha
        opcoes={FRASES.map(({ id: frase, icone, cor }) => ({
          id: frase,
          texto: frase,
          figura: { icone, cor },
        }))}
        escolhidas={[contado.texto]}
        onEscolher={contado.mudar}
      />
      <Campo
        id={id}
        rotulo={<span className="kz-so-leitor">Conte com as suas palavras</span>}
        linhas={1}
        value={contado.texto}
        maxLength={TEXTO_DA_CRIANCA_MAX}
        placeholder="Eu mudei…"
        onChange={(event) => contado.mudar(event.target.value)}
      />
      <div className="kz-linha flex-wrap">
        {voz ? (
          <Falar
            de={contado}
            para={id}
            viewerId={viewerId}
            contexto={contexto}
            onOcupado={setOcupado}
          />
        ) : null}
        <BotaoComFigura
          icone={Palette}
          cor="roxo"
          aria-expanded={desenhando}
          onClick={() => setDesenhando((aberto) => !aberto)}
        >
          Desenhar
        </BotaoComFigura>
        <Guardar textos={[contado]} ocupado={ocupado} />
      </div>
      <DesenhoNoFim
        lessonId={lessonId}
        viewerId={viewerId}
        aberto={desenhando}
        onAberto={setDesenhando}
      />
    </Quadro>
  )
}

function OQueAprendi({ lessonId, viewerId, contexto, voz, textoDe, aoGuardar }: PropsDoConte) {
  const id = useId()
  const contado = useTextoDaCrianca({
    destino: { lessonId, sectionId: null, kind: 'aprendi' },
    viewerId,
    inicial: textoDe('aprendi', null),
    reserva: `sz:aprendi:${viewerId}:${lessonId}`,
    aoGuardar,
  })
  const [ocupado, setOcupado] = useState(false)
  return (
    <Quadro titulo="O que você aprendeu a fazer?" ouvir={['O que você aprendeu a fazer?']}>
      <Campo
        id={id}
        rotulo={voz ? 'Escreva ou fale' : 'Escreva'}
        linhas={2}
        value={contado.texto}
        maxLength={TEXTO_DA_CRIANCA_MAX}
        onChange={(event) => contado.mudar(event.target.value)}
      />
      <div className="kz-linha flex-wrap">
        {voz ? (
          <Falar
            de={contado}
            para={id}
            viewerId={viewerId}
            contexto={contexto}
            onOcupado={setOcupado}
          />
        ) : null}
        <Guardar textos={[contado]} ocupado={ocupado} />
      </div>
    </Quadro>
  )
}

/** O "aprendi" do Inventor em três partes: o que sabe, o que supõe e o que ainda vai verificar. */
function SeiSuponhoVerificar(props: PropsDoConte) {
  const { lessonId, viewerId, textoDe, aoGuardar } = props
  const base = `sz:aprendi:${viewerId}:${lessonId}`
  const [pronto, setPronto] = useState(false)
  // O que ficou só no aparelho antes de o texto morar na conta sobe na primeira abertura.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a subida roda uma vez por aula e perfil
  useEffect(() => {
    let vivo = true
    setPronto(false)
    void subirAprendiDoAparelho({ viewerId, lessonId, base, textoDe, aoGuardar }).finally(() => {
      if (vivo) setPronto(true)
    })
    return () => {
      vivo = false
    }
  }, [base])
  return pronto ? <TresCampos {...props} base={base} /> : null
}

function TresCampos({
  lessonId,
  viewerId,
  contexto,
  voz,
  textoDe,
  aoGuardar,
  base,
}: PropsDoConte & { base: string }) {
  const [ocupados, setOcupados] = useState<readonly string[]>([])
  const comum = { viewerId, aoGuardar }
  const sei = useTextoDaCrianca({
    ...comum,
    destino: { lessonId, sectionId: null, kind: 'aprendi_sei' },
    inicial: textoDe('aprendi_sei', null),
    reserva: `${base}:sei`,
  })
  const suponho = useTextoDaCrianca({
    ...comum,
    destino: { lessonId, sectionId: null, kind: 'aprendi_suponho' },
    inicial: textoDe('aprendi_suponho', null),
    reserva: `${base}:suponho`,
  })
  const verificar = useTextoDaCrianca({
    ...comum,
    destino: { lessonId, sectionId: null, kind: 'aprendi_verificar' },
    inicial: textoDe('aprendi_verificar', null),
    reserva: `${base}:verificar`,
  })
  const id = useId()
  const campos = [
    ['Sei', sei],
    ['Suponho', suponho],
    ['Vou verificar', verificar],
  ] as const
  return (
    <Quadro
      titulo="Conte o que você aprendeu"
      ouvir={['Conte o que você aprendeu.', 'O que você sabe, supõe e vai verificar.']}
    >
      <div className="grid gap-4 md:grid-cols-3">
        {campos.map(([nome, campo]) => (
          <div key={nome} className="flex min-w-0 flex-col gap-2">
            <Campo
              id={`${id}-${nome}`}
              rotulo={nome}
              linhas={3}
              value={campo.texto}
              maxLength={TEXTO_DA_CRIANCA_MAX}
              onChange={(event) => campo.mudar(event.target.value)}
            />
            {voz ? (
              <Falar
                de={campo}
                para={`${id}-${nome}`}
                viewerId={viewerId}
                contexto={`${contexto} · ${nome}`}
                onOcupado={(sim) =>
                  setOcupados((antes) =>
                    sim ? [...antes, nome] : antes.filter((outro) => outro !== nome),
                  )
                }
              />
            ) : null}
          </div>
        ))}
      </div>
      <div className="kz-linha flex-wrap">
        <span className="kz-apoio">
          {voz ? 'Pode escrever ou falar. ' : ''}Fica guardado na sua conta.
        </span>
        <Guardar textos={[sei, suponho, verificar]} ocupado={ocupados.length > 0} />
      </div>
    </Quadro>
  )
}

/** Guarda de uma vez o que mudou, e diz como foi. */
function Guardar({ textos, ocupado }: { textos: readonly Contado[]; ocupado: boolean }) {
  const escritos = textos.filter((texto) => texto.texto.trim())
  const estado: EstadoDoTexto = escritos.some((texto) => texto.estado === 'guardando')
    ? 'guardando'
    : escritos.some((texto) => texto.estado === 'reserva')
      ? 'reserva'
      : escritos.length && escritos.every((texto) => texto.estado === 'guardado')
        ? 'guardado'
        : 'livre'
  return (
    <>
      <RecadoDoTexto estado={estado} guardadoTexto="Guardado." />
      <Botao
        papel="terminar"
        icone={Check}
        className="kz-solto"
        ocupado={estado === 'guardando' && 'Guardando'}
        disabled={ocupado || !escritos.length}
        onClick={() => {
          for (const texto of escritos) if (texto.estado !== 'guardado') void texto.guardar()
        }}
      >
        Guardar
      </Botao>
    </>
  )
}
