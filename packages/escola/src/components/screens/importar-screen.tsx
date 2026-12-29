import type { SchoolImportBatchView, SchoolSeatsView } from '@sistemazero/core/institutions'
import { formatDay, plural } from '@/lib/escola-format'
import { importCounts, templateHref } from '@/lib/school-import-view'
import { Chip, EmptyCard, ErrorCard, IconList, PageHead, ProgressBar } from '../escola-ui'
import { ImportPreviewTable, ImportSaveActions, ImportUpload } from './importar-actions'

/**
 * G8 Importar alunos (gestão e coordenação): mandar a planilha da secretaria, conferir linha por
 * linha e salvar. Nada entra antes de salvar; mandar de novo não duplica ninguém.
 */
export interface ImportData {
  hasYear: boolean
  /** A planilha aberta (`?planilha=`), ou `null` antes de mandar. */
  batch: SchoolImportBatchView | null
  /** `false` quando a planilha pedida não carregou. */
  batchRead: boolean
  /** As colunas que a planilha trouxe e foram ignoradas (logo depois de mandar). */
  ignored: string[]
  seats: SchoolSeatsView | null
}

function Steps({ step }: { step: 1 | 2 | 3 }) {
  const tone = (n: number) => (n < step ? 'ok' : n === step ? 'run' : 'mute')
  return (
    <ol
      className="escola-wrap"
      aria-label="Passos da importação"
      style={{ listStyle: 'none', margin: 0, padding: 0 }}
    >
      <li>
        <Chip tone={tone(1)}>1 · Mandar a planilha</Chip>
      </li>
      <li>
        <Chip tone={tone(2)}>2 · Conferir</Chip>
      </li>
      <li>
        <Chip tone={tone(3)}>3 · Salvar</Chip>
      </li>
    </ol>
  )
}

export function ImportarView({ data }: { data: ImportData }) {
  const head = (
    <PageHead
      title="Importar alunos"
      crumb={{ href: '/alunos', label: 'Alunos e famílias' }}
      subtitle="Planilha da secretaria com nome, turma, data de nascimento e e-mail do responsável. Nada além disso."
      actions={
        <a className="escola-link" href={templateHref()} download="planilha-modelo.csv">
          Baixar a planilha modelo
        </a>
      }
    />
  )
  if (!data.hasYear)
    return (
      <>
        {head}
        <EmptyCard
          title="Crie o ano letivo e as turmas antes"
          text="Cada aluno da planilha entra numa turma do ano letivo. Crie as turmas e volte aqui."
          action={
            <a className="escola-btn" href="/turmas">
              Criar as turmas
            </a>
          }
        />
      </>
    )
  if (!data.batchRead)
    return (
      <>
        {head}
        <ErrorCard
          title="A planilha não carregou agora."
          text="Recarregue a página em instantes. Se a planilha tiver mais de 7 dias sem salvar, mande de novo."
        />
      </>
    )
  const batch = data.batch
  if (!batch || batch.status === 'descartada')
    return (
      <>
        {head}
        <Steps step={1} />
        {batch ? (
          <p className="escola-alert" role="status">
            A planilha {batch.fileName} foi descartada. Nada entrou na escola.
          </p>
        ) : null}
        <div className="escola-cols">
          <div className="escola-wide">
            <ImportUpload />
          </div>
          <div className="escola-narrow">
            <section className="escola-card">
              <h2>Como deve ser a planilha</h2>
              <IconList
                icon="check"
                tone="ok"
                items={[
                  'CSV em UTF-8, separado por ponto e vírgula ou vírgula, com a linha dos títulos',
                  'Nome, turma e nascimento (dd/mm/aaaa) em todas as linhas',
                  'E-mail do responsável e matrícula quando a secretaria tiver',
                  'Até 500 alunos por planilha',
                ]}
              />
              <p className="escola-sm escola-sub">
                No Excel ou no Google Planilhas, salve como &quot;CSV UTF-8&quot;. As outras colunas
                são ignoradas.
              </p>
            </section>
          </div>
        </div>
      </>
    )
  const counts = importCounts(batch)
  if (batch.status === 'aplicada')
    return (
      <>
        {head}
        <Steps step={3} />
        <section className="escola-card" role="status">
          <h2>Planilha salva.</h2>
          <p className="escola-sub">
            {batch.appliedAt ? `Em ${formatDay(batch.appliedAt)}, ` : ''}
            {counts.ready === 1
              ? '1 aluno entrou na turma'
              : `${counts.ready} alunos entraram nas turmas`}
            , esperando o acesso. Abra o acesso em Alunos e famílias e imprima os bilhetes e os
            crachás.
          </p>
          <div className="escola-wrap">
            <a className="escola-btn" href="/alunos?situacao=solicitada">
              Abrir o acesso
            </a>
            <a className="escola-btn2" href="/alunos/impressos">
              Imprimir bilhetes e crachás
            </a>
          </div>
        </section>
      </>
    )
  const seats = batch.seats
  const after = seats ? seats.used + seats.reserved : null
  return (
    <>
      {head}
      <Steps step={2} />
      {data.ignored.length ? (
        <p className="escola-alert" role="status">
          Colunas ignoradas: {data.ignored.join(', ')}.
        </p>
      ) : null}
      <div className="escola-g4">
        <section className="escola-card escola-kpi-card">
          <span className="escola-kpi">{counts.ready}</span>
          <p className="escola-sm">prontos para entrar</p>
        </section>
        <section className="escola-card escola-kpi-card">
          <span className="escola-kpi">{counts.noEmail}</span>
          <p className="escola-sm">sem e-mail do responsável</p>
        </section>
        <section className="escola-card escola-kpi-card">
          <span className="escola-kpi">{counts.already}</span>
          <p className="escola-sm">já estão na escola</p>
        </section>
        <section className="escola-card escola-kpi-card">
          <span
            className="escola-kpi"
            style={counts.fix ? { color: 'var(--sz-escola-danger)' } : undefined}
          >
            {counts.fix}
          </span>
          <p className="escola-sm">para corrigir</p>
        </section>
      </div>
      <div className="escola-cols">
        <div className="escola-wide">
          <ImportPreviewTable batch={batch} />
        </div>
        <div className="escola-narrow">
          <section className="escola-card">
            <h2>Ao salvar</h2>
            <IconList
              icon="check"
              tone="ok"
              items={[
                'Cada aluno entra na turma e espera o acesso. Depois, a escola abre o acesso e imprime o bilhete da família e o crachá',
                'O aluno só aparece para a família depois que ela usa o bilhete: um e-mail errado não mostra a criança a ninguém',
                'Mandar a planilha corrigida de novo não duplica ninguém',
              ]}
            />
          </section>
          <section className="escola-card">
            <p className="escola-b">Vagas depois de salvar</p>
            {seats && after !== null ? (
              <>
                <ProgressBar
                  value={after}
                  max={seats.contracted}
                  label={`${after} de ${seats.contracted} vagas`}
                />
                <p className="escola-sm escola-sub">
                  {after} de {plural(seats.contracted, 'vaga', 'vagas')} com aluno.
                  {seats.free === 0 ? ' Para mais alunos, peça vagas em Contrato e vagas.' : ''}
                </p>
              </>
            ) : (
              <p className="escola-sm escola-sub">
                Sem contrato em vigor: ninguém entra até o contrato ser ativado.
              </p>
            )}
          </section>
          <ImportSaveActions batchId={batch.id} ready={counts.ready} fix={counts.fix} />
        </div>
      </div>
    </>
  )
}
