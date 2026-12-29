import {
  SCHOOL_CHARGE_KIND_LABELS,
  SCHOOL_CONTRACT_STATUS_LABELS,
  type SchoolChargeSpaceView,
  type SchoolClassView,
  type SchoolContractSummaryView,
} from '@sistemazero/core/institutions'
import { formatSchoolCents, SCHOOL_MIN_SEATS } from '@sistemazero/core/school-pricing'
import {
  formatChargeMonth,
  formatDay,
  formatDayMonth,
  formatShortDay,
  joinNames,
  plural,
  saoPauloDay,
} from '@/lib/escola-format'
import {
  Chip,
  type ChipTone,
  EmptyCard,
  ErrorCard,
  IconList,
  Line,
  PageHead,
  ProgressBar,
} from '../escola-ui'
import { CopyPixButton } from './copy-pix-button'

/**
 * G5 Contrato e vagas (só a gestão): o que a escola paga hoje, faixa por faixa, as bibliotecas, as
 * cobranças do mês com o Pix e o contrato. O preço sai das faixas congeladas do contrato
 * (`schoolMonthlyPrice` do core, calculado no serviço).
 */
export interface ContractData {
  now: string
  yearLabel: string | null
  contract: SchoolContractSummaryView | null
  /** `false` quando o contrato não carregou. */
  contractRead: boolean
  charges: SchoolChargeSpaceView[] | null
  classes: SchoolClassView[] | null
}

/** A situação da cobrança, sempre em texto ("Vence em 10/03", "Vencida em 10/03", "Paga em 09/02"). */
export function chargeStatus(
  charge: SchoolChargeSpaceView,
  today: string,
): { tone: ChipTone; text: string } {
  if (charge.status === 'paga')
    return { tone: 'ok', text: `Paga em ${formatShortDay(charge.paidAt ?? charge.dueOn)}` }
  if (charge.status === 'cancelada') return { tone: 'mute', text: 'Cancelada' }
  if (charge.dueOn < today)
    return { tone: 'bad', text: `Vencida em ${formatShortDay(charge.dueOn)}` }
  return { tone: 'wait', text: `Vence em ${formatShortDay(charge.dueOn)}` }
}

function bandLabel(line: { from: number; to: number; seats: number; unitCents: number }) {
  return `${plural(line.seats, 'vaga', 'vagas')} × ${formatSchoolCents(line.unitCents)} (${line.from}ª a ${line.to}ª)`
}

/** A frase do preço da próxima vaga, pela faixa de depois. */
function nextSeatPrice(contract: SchoolContractSummaryView): string | null {
  const next = contract.seats + 1
  const band = contract.priceBands.find((b) => b.from <= next && (b.to === null || b.to >= next))
  if (!band) return null
  return `Da ${next}ª vaga em diante, cada uma sai por ${formatSchoolCents(band.unitCents)}.`
}

function libraryCoverage(contract: SchoolContractSummaryView, classes: SchoolClassView[] | null) {
  const library = contract.modules.find((m) => m.module === 'biblioteca_escolar')
  if (!library) return null
  if (library.allClasses) return 'Todas as turmas do ano'
  if (!classes) return `${plural(library.classIds.length, 'turma coberta', 'turmas cobertas')}`
  const covered = classes.filter((c) => library.classIds.includes(c.id))
  const students = covered.reduce((sum, c) => sum + c.students, 0)
  return covered.length
    ? `${plural(students, 'aluno', 'alunos')} ${covered.length === 1 ? 'da turma' : 'das turmas'} ${joinNames(covered.map((c) => c.name))}`
    : 'Nenhuma turma coberta ainda'
}

export function ContratoView({ data }: { data: ContractData }) {
  const today = saoPauloDay(new Date(data.now))
  const contract = data.contract
  const head = (
    <PageHead
      title="Contrato e vagas"
      subtitle={
        contract
          ? `${data.yearLabel ? `Ano letivo de ${data.yearLabel} · ` : ''}contrato de ${formatDay(contract.startsOn)}${contract.endsOn ? ` a ${formatDay(contract.endsOn)}` : ''}`
          : undefined
      }
      actions={
        <a className="escola-btn2" href="/ajuda">
          Pedir mais vagas
        </a>
      }
    />
  )
  if (!data.contractRead)
    return (
      <>
        {head}
        <ErrorCard title="O contrato não carregou agora." />
      </>
    )
  if (!contract)
    return (
      <>
        {head}
        <EmptyCard
          title="Ainda não há contrato em vigor."
          text="A equipe do Sistema Zero prepara o contrato com você: as vagas dos alunos, até 4 professores, a vigência e a implantação. Depois de ativado, ele aparece aqui."
        />
      </>
    )
  const charges = data.charges
  const open =
    charges?.filter((c) => c.status === 'aberta').sort((a, b) => a.dueOn.localeCompare(b.dueOn)) ??
    []
  const overdue = open.some((c) => c.dueOn < today)
  const status: { tone: ChipTone; text: string } =
    contract.status === 'em_aviso'
      ? { tone: 'wait', text: 'Em aviso' }
      : overdue
        ? { tone: 'bad', text: 'Cobrança vencida' }
        : { tone: 'ok', text: 'Em dia' }
  const coverage = libraryCoverage(contract, data.classes)
  const referenceYear = Number(today.slice(0, 4))
  return (
    <>
      {head}
      <div className="escola-cols">
        <div className="escola-wide">
          <section className="escola-card" aria-labelledby="contrato-paga">
            <div className="escola-spread">
              <span className="escola-cap" id="contrato-paga">
                A escola paga hoje
              </span>
              <Chip tone={status.tone}>{status.text}</Chip>
            </div>
            <div className="escola-spread">
              <h2 style={{ fontSize: 26 }}>
                {plural(contract.seats, 'vaga de aluno', 'vagas de alunos')}
              </h2>
              <span className="escola-kpi">{formatSchoolCents(contract.monthly.totalCents)}</span>
            </div>
            <p className="escola-sub">
              Por mês, no Pix, com nota fiscal.
              {open[0] ? ` Próxima cobrança em ${formatDayMonth(open[0].dueOn)}.` : ''}
            </p>
            <div className="escola-soft">
              {contract.monthly.lines.map((line) => (
                <Line key={line.from} label={bandLabel(line)}>
                  {formatSchoolCents(line.subtotalCents)}
                </Line>
              ))}
            </div>
            <ProgressBar
              value={contract.seatsUsed}
              max={contract.seats}
              label={`${contract.seatsUsed} de ${contract.seats} vagas em uso`}
            />
            <p className="escola-sm escola-sub">
              {contract.seatsUsed} de {contract.seats} vagas em uso
              {contract.seatsReserved
                ? `, mais ${plural(contract.seatsReserved, 'aluno esperando', 'alunos esperando')} o acesso`
                : ''}
              , {formatSchoolCents(contract.monthly.averageCents)} por aluno em média.{' '}
              {nextSeatPrice(contract) ?? ''} Uma vaga é de um aluno com matrícula ativa numa turma;
              aluno que sai libera a vaga no mesmo dia.
            </p>
          </section>
          <section className="escola-card" aria-labelledby="contrato-bibliotecas">
            <h2 id="contrato-bibliotecas">Bibliotecas contratadas</h2>
            <div className="escola-row">
              <div className="escola-grow">
                <p className="escola-b">Biblioteca Escolar</p>
                <p className="escola-sm escola-sub">
                  {coverage
                    ? `${coverage} · as atividades atuais e as novas publicadas na vigência · guias para os professores`
                    : 'Não contratada. Os professores veem os títulos, mas só atribuem depois da contratação.'}
                </p>
              </div>
              {coverage ? (
                <Chip tone="ok">Contratada</Chip>
              ) : (
                <a className="escola-btn2" data-size="sm" href="/ajuda">
                  Pedir proposta
                </a>
              )}
            </div>
          </section>
          <section className="escola-card" aria-labelledby="contrato-cobrancas">
            <h2 id="contrato-cobrancas">Cobranças</h2>
            {charges === null ? (
              <p className="escola-sub">As cobranças não carregaram agora.</p>
            ) : charges.length === 0 ? (
              <p className="escola-sub">
                Nenhuma cobrança ainda. A primeira chega pelo Pix, com a nota fiscal.
              </p>
            ) : (
              <div className="escola-scroll">
                <table className="escola-table">
                  <thead>
                    <tr>
                      <th scope="col">Mês</th>
                      <th scope="col">Vagas</th>
                      <th scope="col">Valor</th>
                      <th scope="col">Situação</th>
                      <th scope="col">Pix e nota fiscal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {charges.map((charge) => {
                      const situation = chargeStatus(charge, today)
                      return (
                        <tr key={charge.id}>
                          <td className="escola-b">
                            {charge.kind === 'implantacao'
                              ? SCHOOL_CHARGE_KIND_LABELS.implantacao
                              : formatChargeMonth(charge.month, referenceYear)}
                          </td>
                          <td>
                            {charge.kind === 'implantacao' ? '1 unidade' : (charge.seats ?? '')}
                          </td>
                          <td>{formatSchoolCents(charge.amountCents)}</td>
                          <td>
                            <Chip tone={situation.tone}>{situation.text}</Chip>
                          </td>
                          <td>
                            {charge.status === 'aberta' && charge.pixText ? (
                              <CopyPixButton pix={charge.pixText} />
                            ) : charge.invoiceAvailable ? (
                              <span className="escola-sm">Nota fiscal enviada pela equipe</span>
                            ) : (
                              <span className="escola-sm escola-sub">Sem nota ainda</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
        <div className="escola-narrow">
          <section className="escola-card" aria-labelledby="contrato-o-contrato">
            <h2 id="contrato-o-contrato">O contrato</h2>
            <Line label="Plano">{`${contract.seats} vagas e até ${contract.maxTeachers} professores`}</Line>
            <Line label="Mínimo">{`${SCHOOL_MIN_SEATS} vagas`}</Line>
            <Line label="Professores">{`${contract.teachersActive} de ${contract.maxTeachers}`}</Line>
            <Line label="Vigência">
              {`${formatDay(contract.startsOn)}${contract.endsOn ? ` a ${formatDay(contract.endsOn)}` : ', sem data para acabar'}`}
            </Line>
            <Line label="Aviso para sair">{`${contract.noticeDays} dias`}</Line>
            {contract.noticeOn ? (
              <Line label="Aviso dado em">{formatDay(contract.noticeOn)}</Line>
            ) : null}
            <Line label="Situação">{SCHOOL_CONTRACT_STATUS_LABELS[contract.status]}</Line>
            <Line label="Implantação">{formatSchoolCents(contract.implantationCents)}</Line>
          </section>
          <section className="escola-card">
            <h2>Está incluído</h2>
            <IconList
              icon="check"
              tone="ok"
              items={[
                'As trilhas de todas as faixas e as ferramentas de dentro das aulas',
                'Mural da escola, avatar e quarto dos alunos',
                'Formação dos professores e as trilhas feitas com a conta de cada um',
                'Uso na escola e em casa, no mesmo perfil',
              ]}
            />
          </section>
          <section className="escola-card">
            <h2>Se o contrato terminar</h2>
            <IconList
              icon="seta"
              items={[
                'Os alunos seguem com acesso por 30 dias',
                'A escola exporta tarefas e resultados quando quiser',
                'O que cada aluno criou continua com a família',
              ]}
            />
          </section>
        </div>
      </div>
    </>
  )
}
