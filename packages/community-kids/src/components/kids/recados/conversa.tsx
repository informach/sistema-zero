'use client'

import {
  AvisoDeFalha,
  Botao,
  Cartao,
  Espera,
  Foto,
  Ladrilho,
  quandoFoi,
  Recado,
} from '@sistemazero/member-shell/components/kids'
import { renderMarkdown } from '@sistemazero/member-shell/lib/markdown'
import { refreshTeacherUnread } from '@sistemazero/member-shell/lib/teacher-unread'
import { BookOpen, ChevronDown, ChevronUp, Mail, Play } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import type { TeacherThreadView } from '@/lib/types'
import { Fala } from '../convivio/fala'
import { semMarcas } from '../convivio/mensagem'
import { OuvirTexto } from '../convivio/quem-fez'
import type { FiguraDoRecado } from '../convivio/tipos'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { useCrianca, useFaixa } from '../moldura/faixa'
import { NaoAbriu } from '../moldura/nao-abriu'
import { voltarPara } from '../nav'
import { RECADOS, SEM_TITULO, SOBRE } from './assuntos'
import { RostoDaEquipe } from './equipe'
import { Responder } from './responder'

type Mensagem = TeacherThreadView['messages'][number]
const EQUIPE = 'A equipe'
const enderecoDaConversa = (id: string) => `/api/members/teacher-threads/${id}`

/** A conversa inteira com a equipe: buscar, marcar como lida e trazer as mensagens antigas. */
function useConversa(threadId: string) {
  const [conversa, setConversa] = useState<TeacherThreadView | null>(null)
  const [estado, setEstado] = useState<'lendo' | 'pronto' | 'falhou' | 'sumiu'>('lendo')
  const [buscando, setBuscando] = useState(false)
  const [falhouAntigas, setFalhouAntigas] = useState(false)

  const ler = useCallback(async () => {
    setEstado('lendo')
    try {
      setConversa(await apiGet<TeacherThreadView>(enderecoDaConversa(threadId)))
      setEstado('pronto')
      // A leitura fica marcada em segundo plano: se falhar, o selo "Novo" só demora a sair.
      apiSend(`${enderecoDaConversa(threadId)}/read`, 'POST')
        .then(refreshTeacherUnread)
        .catch(() => {})
    } catch (causa) {
      setEstado((causa as ApiError)?.status === 404 ? 'sumiu' : 'falhou')
    }
  }, [threadId])
  useEffect(() => {
    void ler()
  }, [ler])

  async function verAntigas() {
    if (!conversa?.nextCursor || buscando) return
    setBuscando(true)
    setFalhouAntigas(false)
    try {
      const antes = await apiGet<TeacherThreadView>(
        `${enderecoDaConversa(threadId)}?before=${encodeURIComponent(conversa.nextCursor)}`,
      )
      setConversa((atual) =>
        atual ? { ...antes, messages: [...antes.messages, ...atual.messages] } : antes,
      )
      return antes.messages.at(-1)?.id
    } catch {
      setFalhouAntigas(true)
    } finally {
      setBuscando(false)
    }
  }
  return { conversa, setConversa, estado, ler, buscando, falhouAntigas, verAntigas }
}

/** Um recado aberto, nas sete faixas: de onde ele veio, a conversa e a resposta. */
export function RecadoAberto({
  threadId,
  viewerId,
  voz,
  figura,
}: {
  threadId: string
  viewerId: string
  voz: boolean
  /** A capa e o endereço do jogo de que a equipe fala. Sem eles, a conversa abre do mesmo jeito. */
  figura: FiguraDoRecado | null
}) {
  const faisca = useFaixa() === 'faisca'
  const { conversa, setConversa, estado, ler, ...antigas } = useConversa(threadId)
  const daEquipe = conversa?.messages.filter(({ authorRole }) => authorRole === 'teacher').at(-1)
  const titulo = !conversa
    ? 'Recado'
    : faisca
      ? (daEquipe?.authorName ?? 'Recado da equipe')
      : (conversa.title ?? SEM_TITULO)
  return (
    <>
      <AltoDaPagina
        titulo={titulo}
        frase={conversa ? sobreAConversa(conversa) : null}
        fala={['Um recado da equipe.', 'Toque no Ouvir de cada mensagem para escutar.']}
        voltar={voltarPara(RECADOS)}
      />
      {estado === 'lendo' ? (
        <Espera className="kz-abrindo-recado" titulo="Abrindo o recado" ouvir={null} />
      ) : estado === 'sumiu' ? (
        <NaoAchei />
      ) : estado === 'falhou' || !conversa ? (
        <NaoAbriu
          titulo="O recado não abriu agora"
          frase="A conversa continua guardada."
          tentarDeNovo={() => void ler()}
        />
      ) : (
        <>
          <Cartao className="flex flex-col gap-(--fx-vao)">
            <DeOndeVeio conversa={conversa} figura={figura} />
            {faisca ? (
              <UmaPorVez conversa={conversa} {...antigas} />
            ) : (
              <Todas conversa={conversa} {...antigas} />
            )}
          </Cartao>
          <Responder threadId={threadId} viewerId={viewerId} voz={voz} onRespondeu={setConversa} />
        </>
      )}
    </>
  )
}

/** "Sua dúvida. Helena respondeu hoje." */
function sobreAConversa({ contextType, messages }: TeacherThreadView): string {
  const { nome } = SOBRE[contextType]
  const ultima = messages.at(-1)
  if (!ultima) return nome
  const quem = ultima.authorRole === 'student' ? 'Você' : (ultima.authorName ?? EQUIPE)
  return `${nome}. ${quem} respondeu ${quandoFoi(ultima.createdAt)}.`
}

/** O jogo ou a parte da aula de que a conversa fala, com o botão que leva até lá. */
function DeOndeVeio({
  conversa,
  figura,
}: {
  conversa: TeacherThreadView
  figura: FiguraDoRecado | null
}) {
  const faixa = useFaixa()
  const crianca = useCrianca()
  const aula = conversa.messages.filter(({ helpContext }) => helpContext).at(-1)?.helpContext
  const sobre = SOBRE[conversa.contextType]
  if (!aula && !figura?.capa && !figura?.jogar) return null
  const lugar = aula
    ? 'Na aula'
    : figura?.jogar && faixa !== 'explorador'
      ? crianca
        ? 'Seu jogo no Mural'
        : 'No Mural dos Criadores'
      : sobre.nome
  const nome = aula ? aula.sectionTitle : (conversa.title ?? SEM_TITULO)
  return (
    <div className="flex flex-wrap items-center gap-[calc(var(--fx-vao)*.6)] border-(--sz-line) border-b-2 pb-(--fx-vao)">
      {aula || !figura?.capa ? (
        <Ladrilho icone={aula ? BookOpen : sobre.icone} cor={aula ? 'verde' : sobre.cor} />
      ) : (
        <Foto src={figura.capa} icone={sobre.icone} className="aspect-[16/10] w-28 sm:w-36" />
      )}
      <div className="min-w-0 flex-[1_1_7rem] [overflow-wrap:anywhere]">
        <span className="kz-apoio block">{lugar}</span>
        <b className="kz-nome block [overflow-wrap:anywhere]">{nome}</b>
      </div>
      {crianca ? <OuvirTexto texto={`${lugar}. ${nome}`} rotulo="Ouvir de onde veio" /> : null}
      {aula ? (
        <Botao
          como="a"
          papel="outro"
          icone={BookOpen}
          href={`/cursos/${encodeURIComponent(aula.courseSlug)}/aulas/${encodeURIComponent(aula.lessonId)}#section=${encodeURIComponent(aula.sectionId)}`}
        >
          {faixa === 'explorador' ? 'Abrir a aula' : 'Voltar à parte'}
        </Botao>
      ) : figura?.jogar ? (
        <Botao
          como="a"
          papel="outro"
          icone={Play}
          href={figura.jogar}
          target="_blank"
          rel="noopener noreferrer"
        >
          Abrir o jogo
        </Botao>
      ) : null}
    </div>
  )
}

/** A equipe escreve com formatação; o que a pessoa escreveu aparece como texto puro. */
function MensagemDoRecado({ mensagem }: { mensagem: Mensagem }) {
  const faisca = useFaixa() === 'faisca'
  const crianca = useCrianca()
  const minha = mensagem.authorRole === 'student'
  const quem = minha ? 'Você' : (mensagem.authorName ?? EQUIPE)
  return (
    <Fala
      minha={minha}
      rosto={<RostoDaEquipe nome={mensagem.authorName} grande={faisca} />}
      nome={quem}
      quando={quandoFoi(mensagem.createdAt)}
      lado={
        crianca && !minha ? (
          <OuvirTexto texto={semMarcas(mensagem.body)} rotulo={`Ouvir a mensagem de ${quem}`} />
        ) : null
      }
    >
      {minha ? (
        <p className="kz-fala m-0 whitespace-pre-wrap">{mensagem.body}</p>
      ) : (
        <div className="lesson-prose kz-fala">{renderMarkdown(mensagem.body)}</div>
      )}
    </Fala>
  )
}

const LISTA = 'm-0 flex list-none flex-col gap-[calc(var(--fx-vao)*.7)] p-0'
const NAO_VIERAM = 'As mensagens antigas não vieram agora.'
type DasAntigas = Pick<
  ReturnType<typeof useConversa>,
  'buscando' | 'falhouAntigas' | 'verAntigas'
> & {
  conversa: TeacherThreadView
}

function Antigas({ buscando, onVer }: { buscando: boolean; onVer: () => void }) {
  return (
    <Botao
      papel="outro"
      icone={ChevronUp}
      className="self-center"
      ocupado={buscando && 'Buscando'}
      onClick={onVer}
    >
      Ver mensagens antigas
    </Botao>
  )
}

/** Do Explorador em diante: a conversa inteira, com a última mensagem à vista. */
function Todas({ conversa, buscando, falhouAntigas, verAntigas }: DasAntigas) {
  const fim = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    fim.current?.scrollIntoView?.({ block: 'nearest' })
  }, [])
  return (
    <>
      {conversa.nextCursor ? <Antigas buscando={buscando} onVer={() => void verAntigas()} /> : null}
      {falhouAntigas ? <AvisoDeFalha>{NAO_VIERAM}</AvisoDeFalha> : null}
      <ul className={LISTA}>
        {conversa.messages.map((mensagem) => (
          <MensagemDoRecado key={mensagem.id} mensagem={mensagem} />
        ))}
      </ul>
      <span ref={fim} aria-hidden />
    </>
  )
}

/** A Faísca: uma mensagem por vez, começando pela última. */
function UmaPorVez({ conversa, buscando, falhouAntigas, verAntigas }: DasAntigas) {
  const { messages, nextCursor } = conversa
  const ultima = messages.at(-1)?.id
  // A escolha vale até chegar uma resposta nova. Um efeito de abertura atrasado
  // não pode desfazer o primeiro toque em “Ver mensagens antigas”.
  const [escolha, escolher] = useState<{ ultima: string | undefined; id: string }>()
  const naTela = escolha && escolha.ultima === ultima ? escolha.id : ultima
  const lugar = messages.findIndex(({ id }) => id === naTela)
  const mensagem = messages[lugar]
  if (!mensagem) return null
  const anterior = messages[lugar - 1]
  const seguinte = messages[lugar + 1]
  async function voltar() {
    const id = anterior?.id ?? (await verAntigas())
    // Se a criança já avançou enquanto a página chegava, manter o que ela escolheu.
    if (id) escolher((atual) => (atual === escolha ? { ultima, id } : atual))
  }
  return (
    <>
      {anterior || nextCursor ? <Antigas buscando={buscando} onVer={() => void voltar()} /> : null}
      {falhouAntigas ? <AvisoDeFalha>{NAO_VIERAM}</AvisoDeFalha> : null}
      <ul className={LISTA} aria-live="polite">
        <MensagemDoRecado key={mensagem.id} mensagem={mensagem} />
      </ul>
      {seguinte ? (
        <Botao
          papel="outro"
          icone={ChevronDown}
          className="self-center"
          onClick={() => escolher({ ultima, id: seguinte.id })}
        >
          Ver a próxima mensagem
        </Botao>
      ) : null}
    </>
  )
}

function NaoAchei() {
  const faisca = useFaixa() === 'faisca'
  const titulo = faisca ? 'Não achei este recado' : 'Este recado não está mais aqui'
  const frase = 'Os outros continuam nos seus Recados.'
  const acoes: ReactNode = (
    <>
      <Botao como={Link} papel="seguir" icone={Mail} href={RECADOS} prefetch={false}>
        Ver meus recados
      </Botao>
      {faisca ? <ChamarAdulto /> : null}
    </>
  )
  return (
    <Recado titulo={titulo} ouvir={[`${titulo}.`, frase]} acoes={acoes}>
      {frase}
    </Recado>
  )
}
