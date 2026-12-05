import { formatDay } from '@/lib/escola-format'
import type { SchoolReport } from '@/lib/school-report'
import { EmptyCard, ErrorCard, PageHead } from '../escola-ui'

/**
 * G12 Relatórios (gestão e coordenação): o que cada turma praticou nas atividades da escola, sem
 * ninguém preencher nada. BNCC Computação, uso por turma; a planilha e o PDF para baixar.
 */
export type ReportTab = 'bncc' | 'uso' | 'habilidades'

export interface ReportsData {
  classes: { id: string; name: string }[] | null
  classId: string | null
  from: string
  to: string
  tab: ReportTab
  report: SchoolReport | null
  /** `null` sem erro; senão a frase do que não carregou. */
  error: string | null
}

function tabHref(data: ReportsData, tab: ReportTab) {
  const params = new URLSearchParams()
  if (data.classId) params.set('turma', data.classId)
  params.set('de', data.from)
  params.set('ate', data.to)
  if (tab !== 'bncc') params.set('aba', tab)
  return `/relatorios?${params.toString()}`
}

function downloadHref(data: ReportsData, format: 'csv' | 'pdf') {
  const params = new URLSearchParams({
    turma: data.classId ?? '',
    de: data.from,
    ate: data.to,
    formato: format,
  })
  return `/api/escola/relatorios?${params.toString()}`
}

export function RelatoriosView({ data }: { data: ReportsData }) {
  const report = data.report
  const head = (
    <PageHead
      title="Relatórios"
      subtitle="O que cada turma praticou nas atividades da escola. Sai dos registros das aulas e das atividades, sem ninguém preencher nada."
      actions={
        report ? (
          <>
            <a className="escola-btn2" href={downloadHref(data, 'csv')} download>
              Baixar a planilha
            </a>
            <a className="escola-btn2" href={downloadHref(data, 'pdf')} download>
              Baixar em PDF
            </a>
          </>
        ) : null
      }
    />
  )
  if (data.classes === null)
    return (
      <>
        {head}
        <ErrorCard title="As turmas não carregaram agora." />
      </>
    )
  if (data.classes.length === 0)
    return (
      <>
        {head}
        <EmptyCard
          title="Nenhuma turma ainda"
          text="O relatório sai por turma, das atividades que a escola atribuiu. Crie as turmas e importe os alunos para começar."
          action={
            <a className="escola-btn" href="/turmas">
              Criar a primeira turma
            </a>
          }
        />
      </>
    )
  return (
    <>
      {head}
      <nav className="escola-tabs" aria-label="Relatórios">
        {(
          [
            ['bncc', 'BNCC Computação'],
            ['uso', 'Uso por turma'],
            ['habilidades', 'Habilidades praticadas'],
          ] as const
        ).map(([tab, label]) => (
          <a
            key={tab}
            className="escola-tab"
            href={tabHref(data, tab)}
            aria-current={data.tab === tab ? 'page' : undefined}
          >
            {label}
          </a>
        ))}
      </nav>
      <form className="escola-g4" method="get" action="/relatorios" aria-label="Turma e período">
        <div className="escola-field">
          <label htmlFor="relatorio-turma">Turma</label>
          <select
            id="relatorio-turma"
            name="turma"
            className="escola-input"
            defaultValue={data.classId ?? ''}
          >
            {data.classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="escola-field">
          <label htmlFor="relatorio-de">De</label>
          <input
            id="relatorio-de"
            name="de"
            type="date"
            className="escola-input"
            defaultValue={data.from}
          />
        </div>
        <div className="escola-field">
          <label htmlFor="relatorio-ate">Até</label>
          <input
            id="relatorio-ate"
            name="ate"
            type="date"
            className="escola-input"
            defaultValue={data.to}
          />
        </div>
        {data.tab !== 'bncc' ? <input type="hidden" name="aba" value={data.tab} /> : null}
        <div className="escola-field" style={{ justifyContent: 'flex-end' }}>
          <button type="submit" className="escola-btn">
            Ver relatório
          </button>
        </div>
      </form>
      {data.error ? <ErrorCard title={data.error} /> : null}
      {report ? <ReportBody data={data} report={report} /> : null}
    </>
  )
}

function ReportBody({ data, report }: { data: ReportsData; report: SchoolReport }) {
  return (
    <>
      <p className="escola-sm escola-sub">
        {report.className} · de {formatDay(report.from)} a {formatDay(report.to)}
      </p>
      <div className="escola-g4">
        <section className="escola-card escola-kpi-card">
          <span className="escola-kpi">{report.students}</span>
          <p className="escola-sm">alunos na turma</p>
        </section>
        <section className="escola-card escola-kpi-card">
          <span className="escola-kpi">{report.withRecord}</span>
          <p className="escola-sm">com registro nas atividades</p>
        </section>
        <section className="escola-card escola-kpi-card">
          <span className="escola-kpi">{report.refs.length}</span>
          <p className="escola-sm">referências da BNCC trabalhadas</p>
        </section>
        <section className="escola-card escola-kpi-card">
          <span className="escola-kpi">{report.activities.length}</span>
          <p className="escola-sm">atividades atribuídas no período</p>
        </section>
      </div>
      {data.tab === 'bncc' ? (
        <section className="escola-card" aria-labelledby="relatorio-bncc">
          <h2 id="relatorio-bncc">O que foi trabalhado</h2>
          {report.refsUnavailable ? (
            <p className="escola-sub">
              As referências da BNCC não carregaram agora. Recarregue em instantes.
            </p>
          ) : report.refs.length === 0 ? (
            <p className="escola-sub">
              {report.activities.length
                ? 'As aulas atribuídas no período ainda não têm referência da BNCC marcada.'
                : 'Nenhuma atividade atribuída no período. Troque o período ou a turma.'}
            </p>
          ) : (
            <div className="escola-scroll">
              <table className="escola-table">
                <thead>
                  <tr>
                    <th scope="col">Referência</th>
                    <th scope="col">O que a BNCC pede</th>
                    <th scope="col">Onde foi trabalhada</th>
                    <th scope="col">Com registro</th>
                  </tr>
                </thead>
                <tbody>
                  {report.refs.map((ref) => (
                    <tr key={ref.code}>
                      <td className="escola-b">{ref.code}</td>
                      <td style={{ minWidth: 260 }}>{ref.text}</td>
                      <td>{ref.where.join(' · ')}</td>
                      <td>
                        <b>
                          {ref.withRecord} de {report.students}
                        </b>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="escola-xs escola-sub">
            Mostra o que a turma praticou, não é nota nem prova de domínio. As referências de cada
            aula vêm marcadas pelo Sistema Zero.
          </p>
        </section>
      ) : null}
      {data.tab === 'uso' ? (
        <section className="escola-card" aria-labelledby="relatorio-uso">
          <h2 id="relatorio-uso">Atividades da escola no período</h2>
          {report.activities.length === 0 ? (
            <p className="escola-sub">Nenhuma atividade atribuída no período.</p>
          ) : (
            <div className="escola-scroll">
              <table className="escola-table">
                <thead>
                  <tr>
                    <th scope="col">Atividade</th>
                    <th scope="col">Atribuída em</th>
                    <th scope="col">Receberam</th>
                    <th scope="col">Com registro</th>
                  </tr>
                </thead>
                <tbody>
                  {report.activities.map((activity) => (
                    <tr key={activity.id}>
                      <td className="escola-b">{activity.label}</td>
                      <td>{activity.openedAt ? formatDay(activity.openedAt) : ''}</td>
                      <td>{activity.received}</td>
                      <td>{activity.unread ? 'Sem leitura agora' : activity.withRecord}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="escola-xs escola-sub">
            Conta só o que foi feito nas atividades da escola. O que o aluno faz em casa fica com a
            família.
          </p>
        </section>
      ) : null}
      {data.tab === 'habilidades' ? (
        <EmptyCard
          title="As habilidades do Mapa ainda não aparecem aqui"
          text="Por enquanto, o relatório mostra as referências da BNCC e o uso por turma. As habilidades praticadas (planejar, pensar em passos, testar e corrigir) chegam numa próxima etapa."
        />
      ) : null}
    </>
  )
}
