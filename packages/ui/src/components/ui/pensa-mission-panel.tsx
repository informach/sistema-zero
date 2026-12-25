'use client'

import type { PensaDestination } from '@sistemazero/core/pensa'
import {
  ArrowLeft,
  Check,
  CircleHelp,
  GraduationCap,
  Pencil,
  RotateCcw,
  Target,
} from 'lucide-react'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import {
  AvisoDeFalha,
  Botao,
  Campo,
  desde,
  type Icone,
  Ladrilho,
  Linha,
  Lista,
  Numero,
  PainelComResumo,
  Selo,
} from '../../kids'
import { useCreatorPresentation } from './creator-presentation'
import type { PensaMissionSession } from './pensa-mission-session'

const VOLTAR_AO_PLANO = 'Voltar ao plano'

const FERRAMENTA: Record<PensaDestination, string> = {
  studio: 'Estúdio',
  pinta: 'Pinta',
  molda: 'Molda',
}

const ESTADO = {
  conferir: { nome: 'Conferir de novo', tipo: 'premio', icone: RotateCcw },
  pronta: { nome: 'Pronta', tipo: 'feito', icone: Check },
  fazendo: { nome: 'Fazendo', tipo: 'lembrete', icone: Pencil },
  fazer: { nome: 'Por fazer', tipo: 'neutro', icone: Target },
} as const

/** Um pedaço da missão com o nome em cima: "Como deve ser", "Como conferir". */
function Parte({ titulo, children }: { titulo: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="kz-opcoes">
      <h4 id={id} className="kz-opcoes__nome">
        {titulo}
      </h4>
      {children}
    </section>
  )
}

/** Uma arte pedida pela missão: o que é, se já foi escolhida e os botões para escolher. */
export function ArteDaMissao({
  icone,
  nome,
  frase,
  escolhida,
  children,
}: {
  icone: Icone
  nome: ReactNode
  frase?: ReactNode
  escolhida: boolean
  children?: ReactNode
}) {
  return (
    <li className="kz-missao__arte" data-escolhida={escolhida || undefined}>
      <div className="kz-linha">
        <Ladrilho icone={escolhida ? Check : icone} cor={escolhida ? 'verde' : 'cinza'} />
        <span className="kz-item__texto">
          <b className="kz-nome">{nome}</b>
          {frase ? <span className="kz-apoio">{frase}</span> : null}
        </span>
      </div>
      {children}
    </li>
  )
}

/**
 * A missão do plano feito no Pensa, ao lado do trabalho, no Estúdio, no Pinta e no Molda. Aberta,
 * fica no lugar da ajuda; fechada, é a linha do pé que a traz de volta. A falha e o que falta
 * resolver aparecem dos dois jeitos.
 */
export function PensaMissionPanel({
  session,
  children,
  recovery,
}: {
  session: PensaMissionSession
  /** O que a ferramenta pede: instalar, escolher a arte. */
  children?: ReactNode
  /** O que falta resolver antes de seguir. */
  recovery?: ReactNode
}) {
  const faixa = useCreatorPresentation()?.band ?? 'realizador'
  const [fazendo, setFazendo] = useState(false)
  const [falha, setFalha] = useState<string | null>(null)
  const [recado, setRecado] = useState('')
  const [nota, setNota] = useState(session.progress.resumeNote ?? '')
  const emAndamento = useRef(false)
  const refRecado = useRef<HTMLParagraphElement>(null)
  const refPronta = useRef<HTMLParagraphElement>(null)
  // O botão "Conferi e está pronto" some quando a missão fica pronta: o foco vai para o recado
  // assim que quem hospeda mostra a resposta do servidor.
  const focarPronta = useRef(false)
  const { mission, progress, order, nextMission, handoffTo } = session
  const pronta = progress.status === 'completed' && progress.validity === 'current'
  const conferirDeNovo = progress.validity === 'needs_review'
  useEffect(() => {
    if (!pronta || !focarPronta.current) return
    focarPronta.current = false
    refPronta.current?.focus()
  }, [pronta])

  const estado =
    ESTADO[
      conferirDeNovo
        ? 'conferir'
        : pronta
          ? 'pronta'
          : progress.status === 'in_progress'
            ? 'fazendo'
            : 'fazer'
    ]
  const quemPrograma = mission.kind === 'asset' && handoffTo ? handoffTo : null
  const links = session.references.filter((referencia) => referencia.href)
  const parada = Boolean(session.blockedReason)

  async function fazer(
    acao: () => void | Promise<void>,
    enquanto: string,
    depois = '',
    foco: 'recado' | 'pronta' = 'recado',
  ) {
    if (emAndamento.current) return
    emAndamento.current = true
    focarPronta.current = foco === 'pronta'
    setFazendo(true)
    setFalha(null)
    setRecado(enquanto)
    try {
      await acao()
      setRecado(depois)
      if (foco === 'pronta') {
        if (refPronta.current) {
          focarPronta.current = false
          refPronta.current.focus()
        }
      } else if (depois) refRecado.current?.focus()
    } catch (causa) {
      focarPronta.current = false
      const frase =
        causa && typeof causa === 'object' && 'childMessage' in causa ? causa.childMessage : null
      setRecado('')
      setFalha(
        typeof frase === 'string' ? frase : 'Não consegui guardar esta mudança. Tente de novo.',
      )
    } finally {
      emAndamento.current = false
      setFazendo(false)
    }
  }

  const selo = (
    <Selo tipo={estado.tipo} icone={estado.icone}>
      {estado.nome}
    </Selo>
  )
  const qual = order ? `Missão ${order.index} de ${order.total}` : null

  return (
    <PainelComResumo
      titulo="Missão do plano"
      abrir="Ver a missão"
      aberto={!session.collapsed}
      onMudar={(aberto) => session.onCollapsedChange(!aberto)}
      className="kz-missao"
      resumo={
        <>
          {selo}
          <b className="kz-nome">{mission.title}</b>
          {qual ? <span className="kz-apoio">{qual}</span> : null}
        </>
      }
      avisos={
        falha || recovery ? (
          <>
            {recovery}
            {falha ? <AvisoDeFalha>{falha}</AvisoDeFalha> : null}
          </>
        ) : null
      }
      pe={
        <div className="kz-missao__pe">
          {parada ? (
            <p className="kz-apoio" role="status">
              {session.blockedReason}
            </p>
          ) : null}
          {pronta ? (
            <>
              <p ref={refPronta} tabIndex={-1} className="kz-linha kz-missao__pronta">
                <Ladrilho icone={Check} cor="verde" />
                <span>
                  {nextMission
                    ? `Missão pronta. A próxima é ${nextMission.title}${
                        nextMission.destination === mission.destination
                          ? ''
                          : `, no ${FERRAMENTA[nextMission.destination]}`
                      }.`
                    : 'Missão pronta.'}
                </span>
              </p>
              <Botao
                papel="projeto"
                cheio
                aria-disabled={fazendo}
                onClick={() => void fazer(session.onNextMission, 'Abrindo o seu caminho')}
              >
                {session.nextMissionLabel}
              </Botao>
              <Botao
                papel="outro"
                cheio
                icone={Pencil}
                disabled={fazendo || parada}
                onClick={() =>
                  void fazer(
                    session.onReopen,
                    'Abrindo a missão de novo',
                    'Você pode continuar esta missão.',
                  )
                }
              >
                Quero mexer de novo
              </Botao>
            </>
          ) : (
            <>
              <p className="kz-apoio">
                {conferirDeNovo
                  ? 'A missão volta a ficar pronta.'
                  : quemPrograma
                    ? `Depois de conferir, ${quemPrograma.name ?? 'quem programa'} encontra esta arte no Estúdio.`
                    : 'A missão fica pronta e a próxima aparece aqui.'}
              </p>
              <Botao
                papel="projeto"
                cheio
                icone={Check}
                disabled={parada}
                aria-disabled={fazendo}
                aria-busy={fazendo}
                onClick={() =>
                  void fazer(session.onComplete, 'Guardando e conferindo', '', 'pronta')
                }
              >
                {conferirDeNovo
                  ? 'Conferi de novo'
                  : mission.kind === 'setup'
                    ? 'Já preparei'
                    : mission.kind === 'playtest'
                      ? 'Experimentei'
                      : 'Conferi e está pronto'}
              </Botao>
            </>
          )}
          <p ref={refRecado} role="status" tabIndex={-1} className="kz-apoio kz-missao__recado">
            {recado}
          </p>
        </div>
      }
    >
      <div className="kz-linha">
        {selo}
        <span className="kz-apoio">{[qual, session.project.name].filter(Boolean).join(' · ')}</span>
      </div>
      <h3 className="kz-nome">{mission.title}</h3>
      <div className="kz-linha">
        {session.renderListen?.('objective')}
        <p className="kz-texto">{mission.objective}</p>
      </div>
      {quemPrograma ? (
        <p className="kz-texto">
          Você faz as artes.{' '}
          <strong>{quemPrograma.name ? `${quemPrograma.name} programa` : 'Quem programa'}</strong>{' '}
          {quemPrograma.name ? 'e recebe' : 'recebe'} o que você criar nesta missão.
        </p>
      ) : null}
      {mission.kind === 'setup' ? (
        <Parte titulo="Ferramentas para este jogo">
          <div className="kz-linha">
            {session.renderListen?.('setup')}
            <p className="kz-texto">{mission.setup.recommendation}</p>
          </div>
        </Parte>
      ) : null}
      {children}
      {mission.rules.length ? (
        // A arte é descrita pela aparência; as outras missões, pelo que aquilo faz.
        <Parte titulo={mission.kind === 'asset' ? 'Como deve ser' : 'Como deve funcionar'}>
          <Lista juntas>
            {mission.rules.map((regra) => (
              <Linha
                key={regra.id}
                nome={regra.text}
                lado={session.renderListen?.('rule', regra.id)}
              />
            ))}
          </Lista>
        </Parte>
      ) : null}
      <Parte titulo="Como conferir">
        <Lista juntas>
          {mission.checks.map((passo, vez) => (
            <Linha
              key={passo.id}
              figura={
                pronta ? <Ladrilho icone={Check} cor="verde" /> : <Numero numero={vez + 1} suave />
              }
              nome={passo.action}
              frase={
                <>
                  Pronto quando: <span>{passo.expected}</span>
                </>
              }
              lado={session.renderListen?.('check', passo.id)}
            />
          ))}
        </Lista>
      </Parte>
      {desde(faixa, 'construtor') ? (
        <div className="kz-missao__nota">
          <Campo
            rotulo="Onde parei"
            linhas={2}
            value={nota}
            maxLength={2000}
            placeholder="Uma nota para continuar depois"
            onChange={(evento) => setNota(evento.currentTarget.value)}
          />
          <Botao
            papel="outro"
            icone={Check}
            disabled={fazendo || parada}
            onClick={() =>
              void fazer(() => session.onSaveNote(nota), 'Guardando a sua nota', 'Nota guardada.')
            }
          >
            Guardar nota
          </Botao>
        </div>
      ) : null}
      {links.length ? (
        <Parte titulo="Aulas e ajudas para rever">
          <Lista juntas>
            {links.map((referencia) => (
              <Linha
                key={`${referencia.kind}:${referencia.id}`}
                como="a"
                href={referencia.href ?? undefined}
                icone={referencia.kind === 'help' ? CircleHelp : GraduationCap}
                cor={referencia.kind === 'help' ? 'amarelo' : 'verde'}
                nome={referencia.title}
              />
            ))}
          </Lista>
        </Parte>
      ) : null}
      <div className="kz-acoes">
        <Botao
          papel="outro"
          icone={CircleHelp}
          disabled={fazendo}
          onClick={() => void fazer(session.onNeedHelp, 'Abrindo a ajuda')}
        >
          Ajuda para esta missão
        </Botao>
        {/* Pronta e sem outra missão, o botão azul já diz "Voltar ao plano". */}
        {pronta && session.nextMissionLabel === VOLTAR_AO_PLANO ? null : (
          <Botao
            papel="outro"
            icone={ArrowLeft}
            disabled={fazendo}
            onClick={() => void fazer(session.onReturnToPlan, 'Voltando ao plano')}
          >
            {VOLTAR_AO_PLANO}
          </Botao>
        )}
      </div>
    </PainelComResumo>
  )
}
