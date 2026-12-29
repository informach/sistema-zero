import {
  INSTITUTION_STAFF_ROLE_LABELS,
  type InvitationPublicView,
} from '@sistemazero/core/institutions'
import { SystemLogo } from '@sistemazero/ui/system-logo'
import { formatLongDay } from '@/lib/escola-format'
import { Chip, IconList, Line, Tip } from '../escola-ui'
import { InviteAcceptForm } from './invite-accept-form'

/**
 * G1 Aceitar o convite: o convite (escola, função, para quem, até quando) e o formulário de entrar
 * ou criar a conta. Fora da área logada: quem aceita ainda não tem vínculo com a escola.
 */
export type InviteState =
  | { kind: 'ok'; token: string; invitation: InvitationPublicView }
  | { kind: 'not_found' }
  | { kind: 'unavailable' }

const WHAT_YOU_DO: Record<string, readonly string[]> = {
  gestao: [
    'Montar as turmas do ano e convidar até 4 professores',
    'Cadastrar os alunos com a planilha da secretaria',
    'Imprimir os bilhetes das famílias e os crachás dos alunos',
    'Preparar os tablets da escola',
    'Ver o que cada turma praticou, com a BNCC Computação',
  ],
  coordenacao: [
    'Montar as turmas do ano e escolher o professor de cada uma',
    'Cadastrar os alunos com a planilha da secretaria',
    'Imprimir os bilhetes das famílias e os crachás dos alunos',
    'Preparar os tablets da escola',
    'Ver o que cada turma praticou, com a BNCC Computação',
  ],
  professor: [
    'Atribuir aulas das trilhas e atividades às suas turmas',
    'Acompanhar o que cada aluno fez nas atividades da escola',
    'Conversar com os alunos nos recados de cada atividade',
    'Fazer a formação e os itens das trilhas com a sua conta',
  ],
}

const STATE_COPY: Record<
  Exclude<InvitationPublicView['state'], 'valid'>,
  { title: string; text: string; login?: boolean }
> = {
  expired: {
    title: 'Este convite venceu.',
    text: 'O convite vale 14 dias. Peça um convite novo à gestão da escola.',
  },
  used: {
    title: 'Este convite já foi aceito.',
    text: 'Entre no Escola com o e-mail que recebeu o convite.',
    login: true,
  },
  revoked: {
    title: 'Este convite foi cancelado.',
    text: 'Se você ainda faz parte da equipe, peça um convite novo à gestão da escola.',
  },
  ended: {
    title: 'Este convite não vale mais.',
    text: 'Peça um convite novo à gestão da escola.',
  },
  unavailable: {
    title: 'A escola está pausada agora.',
    text: 'O convite volta a valer quando a escola voltar a usar o Sistema Zero. Fale com a gestão da escola.',
  },
}

function Frame({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <main className="escola-full">
      <SystemLogo system="escola" surface="claro" className="escola-full-logo" priority />
      <div className="escola-cols" style={{ width: '100%', maxWidth: 1120 }}>
        <div className="escola-wide">{children}</div>
        {aside ? <div className="escola-narrow">{aside}</div> : null}
      </div>
    </main>
  )
}

export function InviteView({ state }: { state: InviteState }) {
  if (state.kind !== 'ok')
    return (
      <Frame>
        <section className="escola-card" role={state.kind === 'unavailable' ? 'alert' : undefined}>
          <h1 className="escola-full-title">
            {state.kind === 'not_found'
              ? 'Não encontramos este convite.'
              : 'Não foi possível abrir o convite agora.'}
          </h1>
          <p className="escola-sub">
            {state.kind === 'not_found'
              ? 'Confira se o link do e-mail abriu inteiro. Se o convite foi reenviado, use o link do e-mail mais novo.'
              : 'O Escola está fora do ar ou demorou para responder. Tente de novo em alguns instantes.'}
          </p>
        </section>
      </Frame>
    )
  const { invitation, token } = state
  const school = invitation.unitName
    ? `${invitation.institutionName} · ${invitation.unitName}`
    : invitation.institutionName
  const items = WHAT_YOU_DO[invitation.role] ?? WHAT_YOU_DO.professor ?? []
  return (
    <Frame
      aside={
        <section className="escola-card" data-tone="dark" aria-labelledby="convite-o-que">
          <span className="escola-cap">No Sistema Zero Escola</span>
          <h2 id="convite-o-que">O que você vai fazer por aqui</h2>
          <IconList icon="check" items={items} />
          <p className="escola-sm escola-sub">
            Os alunos estudam no Sistema Zero Kids, com o mesmo perfil de casa. A escola vê só o que
            foi feito para a escola.
          </p>
        </section>
      }
    >
      <div className="escola-head-text">
        <span style={{ alignSelf: 'flex-start' }}>
          <Chip tone="brand">Convite</Chip>
        </span>
        <h1 className="escola-full-title" style={{ fontSize: 34 }}>
          Você recebeu um convite para a equipe da {invitation.institutionName}
        </h1>
        <p className="escola-sub" style={{ fontSize: 18 }}>
          Entre com a sua conta para aceitar. É com ela que você vai usar o Sistema Zero Escola
          daqui para frente.
        </p>
      </div>
      <section className="escola-card" aria-label="O convite">
        <Line label="Escola">{school}</Line>
        <Line label="Sua função">{INSTITUTION_STAFF_ROLE_LABELS[invitation.role]}</Line>
        <Line label="Convite para">{invitation.emailHint}</Line>
        {invitation.expiresAt ? (
          <Line label="Vale até">{formatLongDay(invitation.expiresAt)}</Line>
        ) : null}
      </section>
      {invitation.state === 'valid' ? (
        <>
          <InviteAcceptForm token={token} />
          <Tip>
            Use a sua conta pessoal. Se você também tem filhos no Sistema Zero Família, entre com o
            mesmo e-mail e a mesma senha: a área da escola e a da sua família ficam separadas, cada
            uma no seu endereço.
          </Tip>
        </>
      ) : (
        <section className="escola-card" role="status">
          <h2>{STATE_COPY[invitation.state].title}</h2>
          <p className="escola-sub">{STATE_COPY[invitation.state].text}</p>
          {STATE_COPY[invitation.state].login ? (
            <a className="escola-btn" href="/login">
              Entrar no Escola
            </a>
          ) : null}
        </section>
      )}
    </Frame>
  )
}
