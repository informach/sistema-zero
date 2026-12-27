'use client'

import {
  Botao,
  Campo,
  Desenho,
  Fechar,
  Foto,
  Janela,
  Lembrete,
  MioloDaJanela,
  quandoFoi,
  useChamarAdulto,
  usePecasDoKids,
  ZappyDaCasa,
} from '@sistemazero/ui/kids'
import { Textarea } from '@sistemazero/ui/textarea'
import {
  ArrowRight,
  Check,
  CheckCheck,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  Send,
  Share2,
  Undo2,
} from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { VoiceInputButton } from '../voice-input/voice-input-button'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import { useFaixaDaAtividade } from './faixa'
import { Pergunta } from './pergunta'

/** O recado para a equipe. Quem guarda é o bloco: ele vai junto com o envio. */
export interface RecadoDoEnvio {
  /** O `id` do campo: os roteiros de gravação procuram por ele. */
  id: string
  pergunta: string
  exemplo: string
  texto: string
  maximo: number
  onMudar: (texto: string) => void
  /** Apagou tudo: a mensagem deixa de ser falada. */
  onFalado: (falado: boolean) => void
  onOcupado: (ocupado: boolean) => void
  /** O perfil, quando a fala está ligada. */
  voz: { viewerId: string | null; destaque: boolean } | null
}

/** O campo do recado, com o "Falar" quando a fala está ligada. */
export function Recado({ recado, parado }: { recado: RecadoDoEnvio; parado: boolean }) {
  const kids = usePecasDoKids()
  const caixa = {
    id: recado.id,
    value: recado.texto,
    maxLength: recado.maximo,
    disabled: parado,
    placeholder: recado.exemplo,
    onChange: (evento: { target: { value: string } }) => {
      const texto = evento.target.value.slice(0, recado.maximo)
      recado.onMudar(texto)
      if (!texto.trim()) recado.onFalado(false)
    },
  }
  const falar = recado.voz ? (
    <VoiceInputButton
      teamMessage
      viewerId={recado.voz.viewerId}
      value={recado.texto}
      maxLength={recado.maximo}
      onChange={recado.onMudar}
      onSpoken={() => recado.onFalado(true)}
      onBusyChange={recado.onOcupado}
      textareaId={recado.id}
      destaque={recado.voz.destaque}
      disabled={parado}
    />
  ) : null
  if (kids)
    return (
      <div className="grid min-w-0 content-start gap-[calc(var(--fx-vao)*0.4)]">
        <Campo rotulo={`${recado.pergunta} (opcional)`} linhas={3} {...caixa} />
        {falar}
      </div>
    )
  return (
    <div className="mt-4 flex flex-col gap-1.5">
      <label htmlFor={recado.id} className="font-medium text-sm">
        {recado.pergunta}{' '}
        <span className="font-normal text-sm text-muted-foreground">(opcional)</span>
      </label>
      <Textarea rows={3} {...caixa} />
      {falar}
    </div>
  )
}

/** A miniatura guardada neste computador. Sem ela, o formulário ocupa a janela inteira. */
function useCapa(carregar: (() => Promise<string | null>) | undefined): string | null {
  const [capa, setCapa] = useState<string | null>(null)
  const [ler] = useState(() => carregar)
  useEffect(() => {
    let vivo = true
    ler?.()
      .then((lida) => vivo && setCapa(lida))
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [ler])
  return capa
}

/** Confirma antes de mandar para a equipe: um toque sem querer mandava um projeto vazio. */
export function JanelaDeEnvio({
  titulo,
  frases,
  rotulo,
  recado,
  capa: carregarCapa,
  igualAoComeco,
  testes,
  enviando,
  parado,
  onEnviar,
  onFechar,
}: {
  titulo: string
  frases: readonly string[]
  /** "Enviar" ou "Reenviar". */
  rotulo: string
  recado: RecadoDoEnvio
  capa?: () => Promise<string | null>
  /** Já houve um envio, e o projeto voltou a ser o do começo da aula. */
  igualAoComeco?: { frase: string; voltar: boolean } | null
  /** "3 de 3 passaram". */
  testes?: string | null
  enviando: boolean
  /** A fala ainda vira texto. */
  parado: boolean
  onEnviar: () => void
  onFechar: () => void
}) {
  const kids = usePecasDoKids()
  const capa = useCapa(kids ? carregarCapa : undefined)
  const casos = testes ? (
    <>
      <b>Casos de teste:</b> {testes}.
    </>
  ) : null
  return (
    <Pergunta
      titulo={titulo}
      frases={frases}
      lidas={[
        titulo,
        ...frases,
        recado.pergunta,
        ...(igualAoComeco?.voltar ? [igualAoComeco.frase] : []),
      ]}
      larga
      onFechar={onFechar}
      acao={{
        rotulo,
        icone: Send,
        papel: 'projeto',
        parada: parado || enviando,
        onClick: onEnviar,
      }}
    >
      {kids ? (
        <>
          <div
            className={
              capa
                ? 'grid items-start gap-[calc(var(--fx-vao)*0.7)] sm:grid-cols-[1fr_1.25fr]'
                : undefined
            }
          >
            {capa ? <Foto src={capa} className="aspect-video" /> : null}
            <Recado recado={recado} parado={enviando} />
          </div>
          {casos ? (
            <p role="status" className="kz-linha kz-texto">
              <Desenho icone={Check} traco={3.2} />
              <span>{casos}</span>
            </p>
          ) : null}
          {igualAoComeco ? (
            <Lembrete
              icone={Lightbulb}
              acoes={
                igualAoComeco.voltar ? (
                  <Botao papel="outro" icone={Undo2} onClick={onFechar}>
                    Voltar e mudar
                  </Botao>
                ) : null
              }
            >
              {igualAoComeco.frase}
            </Lembrete>
          ) : null}
        </>
      ) : (
        <>
          {igualAoComeco ? (
            <p className="mt-3 text-sm font-medium text-destructive">{igualAoComeco.frase}</p>
          ) : null}
          {casos ? (
            <p role="status" className="mt-3 rounded-lg bg-muted/60 px-3 py-2 text-sm">
              {casos}
            </p>
          ) : null}
          <Recado recado={recado} parado={enviando} />
        </>
      )}
    </Pergunta>
  )
}

const FOI = 'A equipe vai ver o que você fez. A resposta chega nos Recados.'

/** Depois de enviar, no Explorador: o jogo foi, e a resposta chega nos Recados. */
export function JanelaDeEnviado({
  titulo,
  onCompartilhar,
  onFechar,
}: {
  titulo: string
  /** Só onde a aula deixa compartilhar o projeto (a última do curso). */
  onCompartilhar?: () => void
  onFechar: () => void
}) {
  return (
    <Janela
      titulo={titulo}
      frase={FOI}
      figura={<img src="/ilustra/cenas/recado.webp" alt="" className="kz-familia h-56 w-auto" />}
      figuraEhZappy={false}
      ouvir={<ZappyOuvirButton compacto textos={[titulo, FOI]} />}
      onFechar={onFechar}
      acoes={(fechar) => (
        <>
          {onCompartilhar ? (
            <Botao
              papel="outro"
              icone={Share2}
              grande
              onClick={() => {
                fechar()
                onCompartilhar()
              }}
            >
              Compartilhar
            </Botao>
          ) : null}
          <Botao papel="seguir" icone={ArrowRight} iconeNoFim grande onClick={fechar}>
            Continuar a aula
          </Botao>
        </>
      )}
    />
  )
}

/** Por que não foi. `guardado`: o trabalho está salvo aqui, e vale tentar de novo. */
export interface FalhaDoEnvio {
  frase: string
  guardado: boolean
}

/** "hoje às 9h15" no Kids; "em 25/12/2026, 09:15:00" nas outras comunidades. Completa "Foi …". */
export function quandoFoiEnviado(quando: string | null | undefined, kids: boolean): string | null {
  if (!quando) return null
  if (!kids) return `em ${new Date(quando).toLocaleString('pt-BR')}`
  const dia = quandoFoi(quando, { hora: true })
  return /^\d/.test(dia) ? `em ${dia}` : dia
}

/** O resultado da tentativa atual. O histórico continua no rodapé ao voltar à edição. */
export function ResultadoDoProjeto({
  falhou,
  quando,
  capa: carregarCapa,
  onVoltar,
  onEnviar,
  onCompartilhar,
}: {
  falhou: boolean
  quando: string | null
  capa: () => Promise<string | null>
  onVoltar: () => void
  onEnviar: () => void
  onCompartilhar?: () => void
}) {
  const id = useId()
  const painel = useRef<HTMLDivElement>(null)
  const { primeiras, faisca } = useFaixaDaAtividade()
  const chamar = useChamarAdulto()
  const capa = useCapa(faisca ? undefined : carregarCapa)
  const titulo = falhou ? 'Não foi possível enviar o projeto' : 'Projeto enviado!'
  const ajuda = falhou
    ? 'Ele está guardado aqui. Nada se perdeu.'
    : 'Você pode continuar editando e enviar de novo quando quiser.'
  const data = quandoFoiEnviado(quando, true)
  useEffect(() => {
    painel.current?.focus()
  }, [])
  return (
    <div
      ref={painel}
      role="region"
      tabIndex={-1}
      aria-labelledby={id}
      className="kz-resultado-do-projeto"
    >
      <Fechar rotulo="Voltar ao editor" className="kz-janela__fechar" onClick={onVoltar} />
      {capa ? <Foto src={capa} className="aspect-video" /> : null}
      <MioloDaJanela
        id={id}
        titulo={titulo}
        alerta={falhou}
        figura={<ZappyDaCasa jeito={falhou ? 'thinking' : 'celebrating'} />}
        ouvir={<ZappyOuvirButton compacto textos={[titulo, ajuda]} />}
        frase={!falhou && data ? `Foi ${data}. ${ajuda}` : ajuda}
        acoes={
          <>
            <Botao
              papel={falhou ? 'denovo' : 'outro'}
              icone={RotateCcw}
              grande={primeiras}
              onClick={onEnviar}
            >
              {falhou ? 'Tentar de novo' : 'Enviar de novo'}
            </Botao>
            {falhou && primeiras ? chamar?.({}) : null}
            {!falhou && onCompartilhar ? (
              <Botao papel="seguir" icone={Share2} onClick={onCompartilhar}>
                Compartilhar
              </Botao>
            ) : null}
          </>
        }
      />
    </div>
  )
}

/** O que aconteceu com o envio, embaixo da ferramenta. */

export function EstadoDoEnvio({
  enviado,
  frase,
  semEnvio,
  mudou,
  conta,
  visto,
  falha,
  onTentar,
  cheia = false,
}: {
  enviado: boolean
  /**
   * "Projeto enviado! Foi em 24/12/2026." Antes do envio, "Continue construindo", que a Faísca e o
   * Explorador não recebem. No Kids, o que falta para seguir mora só no caminho do pé (`OQueFalta`).
   */
  frase: string | null
  /** Por que aqui não dá para enviar. */
  semEnvio?: string | null
  /** Mexeu depois de enviar. */
  mudou?: string | null
  /** A versão que veio da conta. */
  conta?: string | null
  /** "A equipe já viu o seu projeto." */
  visto?: string | null
  falha?: FalhaDoEnvio | null
  onTentar: () => void
  /** A ferramenta está na tela toda: só aparece o que aconteceu, não o que falta fazer. */
  cheia?: boolean
}) {
  const { kids, primeiras } = useFaixaDaAtividade()
  const chamar = useChamarAdulto()
  if (!kids)
    return (
      <>
        {falha ? (
          <p role="alert" className="text-sm text-destructive">
            {falha.frase}
          </p>
        ) : null}
        {enviado ? (
          <div className="space-y-1">
            <p className="inline-flex items-center gap-2 text-sm text-accent dark:text-primary">
              <CheckCircle2 className="size-4" />
              {frase}
            </p>
            {mudou ? <p className="sz-lesson-draft-outdated text-sm font-medium">{mudou}</p> : null}
            {/* O professor carimbou "já conferi". Não é nota: é ele dizendo que viu. */}
            {visto ? (
              <p className="flex items-center gap-2 text-sm text-success">
                <CheckCheck className="size-4" />
                {visto}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">{semEnvio ?? frase}</p>
        )}
        {conta ? <p className="text-sm text-muted-foreground">{conta}</p> : null}
      </>
    )
  return (
    <>
      {falha ? (
        <Lembrete
          urgente
          icone={Send}
          acoes={
            falha.guardado ? (
              <>
                <Botao papel="denovo" onClick={onTentar}>
                  Tentar de novo
                </Botao>
                {primeiras ? chamar?.({}) : null}
              </>
            ) : null
          }
        >
          {falha.guardado ? (
            <>
              {/* O convite a tentar é o botão. */}
              <b>{falha.frase.replace(/ Tente de novo\.$/, '')}</b> Ele está guardado aqui. Nada se
              perdeu.
            </>
          ) : (
            falha.frase
          )}
        </Lembrete>
      ) : null}
      {enviado ? (
        <Lembrete icone={mudou ? Send : Check} tom={mudou ? 'mudou' : 'feito'}>
          <b>{frase}</b> {mudou ?? visto}
        </Lembrete>
      ) : semEnvio ? (
        <Lembrete icone={Send}>{semEnvio}</Lembrete>
      ) : falha || cheia || primeiras || !frase ? null : (
        <p className="kz-apoio">{frase}</p>
      )}
      {conta ? <p className="kz-apoio">{conta}</p> : null}
    </>
  )
}
