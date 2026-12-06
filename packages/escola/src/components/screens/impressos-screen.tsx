import type { SchoolClassView } from '@sistemazero/core/institutions'
import { TICKET_BEFORE_TABLET, TICKET_USE_ONCE, ticketSteps } from '@/lib/ticket-copy'
import { EmptyCard, ErrorCard, PageHead, Tip } from '../escola-ui'
import { ImpressosForm } from './impressos-form'

/**
 * G10 Bilhetes e crachás (gestão e coordenação): escolher a turma e o que imprimir e gerar o PDF
 * (4 bilhetes por folha A4, 8 crachás por folha, com QR no crachá). As prévias mostram o desenho com
 * os dados de exemplo: os códigos de verdade só existem no PDF.
 */
export interface PrintData {
  schoolName: string
  classes: SchoolClassView[] | null
  classId: string | null
  /** Os alunos escolhidos (reimprimir o crachá de um aluno, G9). */
  enrollmentIds: string[]
  /**
   * O endereço do `/bilhete` no Família, sem o protocolo, quando a `FAMILIA_URL` existe (lote F).
   * Sem ele (o padrão), o bilhete sai sem QR e diz o caminho da Conta no app, como o PDF.
   */
  ticketAddress?: string | null
}

export function ImpressosView({ data }: { data: PrintData }) {
  const active = data.classes?.filter((c) => c.status === 'ativa') ?? []
  const ticketAddress = data.ticketAddress ?? null
  const [stepOne, stepTwo] = ticketSteps(ticketAddress, 'do aluno')
  const head = (
    <PageHead
      title="Bilhetes e crachás"
      crumb={{ href: '/alunos', label: 'Alunos e famílias' }}
      subtitle="O bilhete vai para casa, para a família fazer o primeiro acesso. O crachá fica com o aluno, para entrar no tablet da escola."
    />
  )
  if (data.classes === null)
    return (
      <>
        {head}
        <ErrorCard title="As turmas não carregaram agora." />
      </>
    )
  if (active.length === 0)
    return (
      <>
        {head}
        <EmptyCard
          title="Nenhuma turma com alunos ainda"
          text="Os bilhetes e os crachás saem por turma, para os alunos com o acesso aberto. Crie as turmas e importe os alunos."
          action={
            <a className="escola-btn" href="/alunos/importar">
              Importar alunos
            </a>
          }
        />
      </>
    )
  const selected = active.find((c) => c.id === data.classId) ?? null
  return (
    <>
      {head}
      <ImpressosForm
        classes={active.map((c) => ({ id: c.id, name: c.name, students: c.students }))}
        classId={selected?.id ?? null}
        enrollmentIds={selected ? data.enrollmentIds : []}
      />
      <Tip tone="action" icon="check">
        {TICKET_BEFORE_TABLET}
      </Tip>
      <div className="escola-cols">
        <div className="escola-wide">
          <p className="escola-cap">Prévia do bilhete · folha A4, 4 por página</p>
          <section className="escola-paper" aria-label="Prévia do bilhete">
            <div className="escola-spread">
              <span className="escola-b" style={{ color: 'var(--sz-escola-brand)' }}>
                Sistema Zero Família
              </span>
              <span className="escola-sm escola-b">{data.schoolName}</span>
            </div>
            <h2>Bilhete para a família de [nome do aluno] · {selected?.name ?? '[turma]'}</h2>
            <p className="escola-sm">
              A escola usa o Sistema Zero nas aulas, e o aluno já estuda com ele na escola. Com este
              bilhete você faz o primeiro acesso: acompanha o que ele faz, vê os recados da
              professora e pode deixar usar em casa.
            </p>
            <div className="escola-spread" style={{ alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: '1 1 260px' }}>
                <p className="escola-sm">{stepOne}</p>
                <p className="escola-sm">{stepTwo}</p>
                <span className="escola-code">XXXX-XXXX</span>
                <p className="escola-xs escola-sub">Vale 30 dias. {TICKET_USE_ONCE}</p>
              </div>
              {ticketAddress ? (
                <div
                  className="escola-qr-sample"
                  role="img"
                  aria-label="Lugar do código QR do bilhete"
                />
              ) : null}
            </div>
            <p className="escola-xs escola-sub">
              O acesso do aluno na escola já está pago pela escola. Ninguém precisa comprar nada.
              Dúvidas sobre o bilhete: secretaria da {data.schoolName}.
            </p>
          </section>
        </div>
        <div className="escola-narrow">
          <p className="escola-cap">Prévia do crachá · 8 por página</p>
          <section className="escola-badge-preview" aria-label="Prévia do crachá">
            <p>
              {data.schoolName} · {selected?.name ?? '[turma]'}
            </p>
            <div>
              <span className="escola-avatar-lg" aria-hidden="true">
                B
              </span>
              <h2>Bruno T.</h2>
              <span className="escola-code">XXX XXX</span>
              <div
                className="escola-qr-sample"
                role="img"
                aria-label="Lugar do código QR do crachá"
              />
              <p className="escola-xs escola-sub">
                Para entrar nos tablets da escola. Vale o ano letivo. Não abre o Sistema Zero fora
                da escola.
              </p>
            </div>
          </section>
          <Tip>
            O crachá traz só o apelido, nunca o nome completo. Crachá perdido: reimprima, e o antigo
            para de funcionar.
          </Tip>
        </div>
      </div>
    </>
  )
}
