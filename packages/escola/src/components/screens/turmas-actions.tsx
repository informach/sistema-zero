'use client'

import { type AgeBandsCatalog, bandNamesFrom } from '@sistemazero/core/band-authoring'
import {
  allowedSchoolClassAgeBands,
  INSTITUTION_GRADE_LABELS,
  INSTITUTION_GRADES,
  type InstitutionGrade,
  isAllowedSchoolClassAgeBand,
  SCHOOL_CLASS_MAX_STUDENTS,
  SCHOOL_CLASS_SHIFT_LABELS,
  SCHOOL_CLASS_SHIFTS,
  SCHOOL_ZAPPY_RULE_LABELS,
  SCHOOL_ZAPPY_RULES,
  type SchoolClassAgeBand,
  type SchoolClassView,
  schoolClassChoosesZappy,
  suggestedSchoolClassAgeBand,
} from '@sistemazero/core/institutions'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { escolaFetch, resultMessage } from '@/lib/escola-api'
import { type TeacherOption, zappyTip } from '@/lib/school-classes'

type Message = { tone: 'ok' | 'error'; text: string } | null

function Alert({ message }: { message: Message }) {
  if (!message) return null
  return (
    <p
      className="escola-alert"
      data-tone={message.tone}
      role={message.tone === 'error' ? 'alert' : 'status'}
    >
      {message.text}
    </p>
  )
}

/** G7 sem ano letivo: criar o ano (em andamento), com o começo e o fim das aulas. */
export function CreateYearForm({ defaultLabel }: { defaultLabel: string }) {
  const router = useRouter()
  const [label, setLabel] = useState(defaultLabel)
  const [startsOn, setStartsOn] = useState('')
  const [endsOn, setEndsOn] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<Message>(null)
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!label.trim() || !startsOn || !endsOn)
      return setMessage({ tone: 'error', text: 'Digite o nome, o começo e o fim do ano letivo.' })
    setLoading(true)
    setMessage(null)
    const result = await escolaFetch('/api/escola/anos', {
      body: { label: label.trim(), startsOn, endsOn, status: 'ativo' },
    })
    setLoading(false)
    if (!result.ok)
      return setMessage({
        tone: 'error',
        text: resultMessage(result, 'Não foi possível criar o ano letivo.'),
      })
    router.refresh()
  }
  return (
    <section className="escola-card" aria-labelledby="ano-criar">
      <h2 id="ano-criar">Criar o ano letivo</h2>
      <form className="escola-form" onSubmit={submit} noValidate>
        <div className="escola-field">
          <label htmlFor="ano-nome">Nome</label>
          <input
            id="ano-nome"
            className="escola-input"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
        </div>
        <div className="escola-field">
          <label htmlFor="ano-comeco">Começo das aulas</label>
          <input
            id="ano-comeco"
            className="escola-input"
            type="date"
            value={startsOn}
            onChange={(e) => setStartsOn(e.target.value)}
          />
        </div>
        <div className="escola-field">
          <label htmlFor="ano-fim">Fim das aulas</label>
          <input
            id="ano-fim"
            className="escola-input"
            type="date"
            value={endsOn}
            onChange={(e) => setEndsOn(e.target.value)}
          />
        </div>
        <Alert message={message} />
        <button type="submit" className="escola-btn" data-tone="brand" disabled={loading}>
          {loading ? 'Criando...' : 'Criar o ano letivo'}
        </button>
      </form>
    </section>
  )
}

/** G7: criar a turma e, se escolhido, pôr quem dá aula nela. */
export function CreateClassForm({
  schoolYearId,
  teachers,
  bandCatalog = null,
}: {
  schoolYearId: string
  teachers: TeacherOption[] | null
  /** As faixas como a autoria editou (`null`: os padrões do core). */
  bandCatalog?: AgeBandsCatalog | null
}) {
  const names = bandNamesFrom(bandCatalog)
  const router = useRouter()
  const [name, setName] = useState('')
  const [grade, setGrade] = useState<InstitutionGrade>('ef5')
  const [shift, setShift] = useState<string>('manha')
  const [teacher, setTeacher] = useState('')
  const [capacity, setCapacity] = useState(String(SCHOOL_CLASS_MAX_STUDENTS))
  const [zappyRule, setZappyRule] = useState('em_aula')
  // Trilhas por faixa (U3, prancha Esc-CriarTurma): a faixa segue a sugestão do ano escolar até
  // quem cria escolher outra. Só aparecem as faixas que cabem no ano (até uma acima da sugerida,
  // decisão de 07/12/2026); ao trocar o ano, a escolhida que não cabe mais volta para a sugerida.
  const [chosenBand, setChosenBand] = useState<SchoolClassAgeBand | null>(null)
  const suggested = suggestedSchoolClassAgeBand(grade)
  const band = chosenBand ?? suggested
  function chooseGrade(next: InstitutionGrade) {
    setGrade(next)
    if (chosenBand !== null && !isAllowedSchoolClassAgeBand(next, chosenBand)) setChosenBand(null)
  }
  const [rankingEnabled, setRankingEnabled] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<Message>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const max = Number(capacity)
    if (!name.trim()) return setMessage({ tone: 'error', text: 'Digite o nome da turma.' })
    if (!Number.isInteger(max) || max < 1 || max > SCHOOL_CLASS_MAX_STUDENTS)
      return setMessage({ tone: 'error', text: 'Cabem de 1 a 40 alunos por turma.' })
    setLoading(true)
    setMessage(null)
    const created = await escolaFetch<{ class?: { id: string } }>('/api/escola/turmas', {
      body: {
        schoolYearId,
        name: name.trim(),
        grade,
        shift,
        capacity: max,
        ageBand: band,
        rankingEnabled,
        ...(schoolClassChoosesZappy(band) ? { zappyRule } : {}),
      },
    })
    if (!created.ok || !created.body?.class?.id) {
      setLoading(false)
      return setMessage({
        tone: 'error',
        text: resultMessage(created, 'Não foi possível criar a turma.'),
      })
    }
    if (teacher) {
      const added = await escolaFetch(
        `/api/escola/turmas/${created.body.class.id}/professores/${teacher}`,
        { method: 'PUT' },
      )
      if (!added.ok) {
        setLoading(false)
        setMessage({
          tone: 'error',
          text: `A turma foi criada, mas quem dá aula não entrou: ${resultMessage(added, 'tente de novo no cartão da turma.')}`,
        })
        return router.refresh()
      }
    }
    setLoading(false)
    setMessage({ tone: 'ok', text: `Turma ${name.trim()} criada.` })
    setName('')
    setChosenBand(null)
    router.refresh()
  }

  return (
    <section className="escola-card" aria-labelledby="turma-criar">
      <h2 id="turma-criar">Criar turma</h2>
      <form className="escola-form" onSubmit={submit} noValidate>
        <div className="escola-field">
          <label htmlFor="turma-nome">Nome</label>
          <input
            id="turma-nome"
            className="escola-input"
            placeholder="6º ano B"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="escola-field">
          <label htmlFor="turma-ano">Ano escolar</label>
          <select
            id="turma-ano"
            className="escola-input"
            value={grade}
            onChange={(e) => chooseGrade(e.target.value as InstitutionGrade)}
          >
            {INSTITUTION_GRADES.map((g) => (
              <option key={g} value={g}>
                {INSTITUTION_GRADE_LABELS[g]}
              </option>
            ))}
          </select>
        </div>
        <div className="escola-field">
          <label htmlFor="turma-turno">Turno</label>
          <select
            id="turma-turno"
            className="escola-input"
            value={shift}
            onChange={(e) => setShift(e.target.value)}
          >
            {SCHOOL_CLASS_SHIFTS.map((s) => (
              <option key={s} value={s}>
                {SCHOOL_CLASS_SHIFT_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div className="escola-field">
          <label htmlFor="turma-professor">Quem dá aula</label>
          <select
            id="turma-professor"
            className="escola-input"
            value={teacher}
            onChange={(e) => setTeacher(e.target.value)}
          >
            <option value="">Escolher depois</option>
            {(teachers ?? []).map((t) => (
              <option key={t.userId} value={t.userId}>
                {t.name}
                {t.role === 'coordenacao' ? ' (coordenação)' : ''}
              </option>
            ))}
          </select>
          {teachers && teachers.length === 0 ? (
            <span className="escola-hint">
              Ninguém aceitou o convite de professor ainda. Convide em Equipe.
            </span>
          ) : null}
        </div>
        <div className="escola-field">
          <label htmlFor="turma-capacidade">Até quantos alunos</label>
          <input
            id="turma-capacidade"
            className="escola-input"
            inputMode="numeric"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
          />
        </div>
        <fieldset className="escola-field">
          <legend>Faixa da turma</legend>
          <span className="escola-hint">
            Decide as trilhas, os desafios e os recursos das ferramentas de todos os alunos da
            turma, em casa e na escola.
          </span>
          <div className="escola-band-options">
            {allowedSchoolClassAgeBands(grade).map((item) => (
              <label key={item} className="escola-band-option" data-checked={item === band}>
                <input
                  type="radio"
                  name="turma-faixa"
                  value={item}
                  checked={item === band}
                  onChange={() => setChosenBand(item)}
                />
                <span>
                  <strong>{names.label(item)}</strong>
                  <span className="escola-xs">
                    {names.ageLabel(item)}
                    {item === suggested
                      ? ` · sugerida para o ${INSTITUTION_GRADE_LABELS[grade]}`
                      : ''}
                  </span>
                </span>
              </label>
            ))}
          </div>
          <span className="escola-hint">
            A sugestão segue a referência escolar de cada faixa: Faísca até o 1º ano, Explorador no
            2º e 3º, Construtor no 4º e 5º, Inventor no 6º e 7º, Arquiteto no 8º e 9º e Visionário
            no Ensino Médio. Dá para escolher a sugerida, qualquer faixa abaixo dela ou a logo
            acima. Vale para cada aluno até o fim do ano letivo; quando a turma termina, a faixa do
            aluno não volta para trás.
          </span>
        </fieldset>
        <div className="escola-field">
          <label className="escola-check">
            <input
              type="checkbox"
              checked={rankingEnabled}
              onChange={(e) => setRankingEnabled(e.target.checked)}
            />
            Mostrar o ranking da turma nos tablets
          </label>
          <span className="escola-hint">
            Só com os alunos da turma, pelo XP do mês. Quem a família tirou do ranking não aparece.
          </span>
        </div>
        {schoolClassChoosesZappy(band) ? (
          <div className="escola-field">
            <label htmlFor="turma-zappy">Conversa com o Zappy</label>
            <select
              id="turma-zappy"
              className="escola-input"
              value={zappyRule}
              onChange={(e) => setZappyRule(e.target.value)}
            >
              {SCHOOL_ZAPPY_RULES.map((r) => (
                <option key={r} value={r}>
                  {SCHOOL_ZAPPY_RULE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <div className="escola-tip" data-tone="action">
          <p className="escola-sm">{zappyTip(band, names)}</p>
        </div>
        <Alert message={message} />
        <button type="submit" className="escola-btn" data-tone="brand" disabled={loading}>
          {loading ? 'Criando...' : 'Criar turma'}
        </button>
        <p className="escola-xs escola-sub">Cabem até 40 alunos por turma.</p>
      </form>
    </section>
  )
}

/** G7: no cartão da turma, pôr e tirar quem dá aula, ver os alunos e encerrar a turma vazia. */
export function ClassActions({
  klass,
  teachers,
}: {
  klass: SchoolClassView
  teachers: TeacherOption[] | null
}) {
  const router = useRouter()
  const [picked, setPicked] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<Message>(null)
  const inClass = new Set(klass.teachers.filter((t) => t.active).map((t) => t.userId))
  const available = (teachers ?? []).filter((t) => !inClass.has(t.userId))

  async function call(path: string, method: 'POST' | 'PUT' | 'DELETE', fallback: string) {
    setLoading(true)
    setMessage(null)
    const result = await escolaFetch(path, { method })
    setLoading(false)
    setConfirming(false)
    if (!result.ok) return setMessage({ tone: 'error', text: resultMessage(result, fallback) })
    setPicked('')
    router.refresh()
  }

  return (
    <div className="escola-form" style={{ gap: 10 }}>
      {klass.teachers
        .filter((t) => t.active)
        .map((t) => (
          <div className="escola-spread" key={t.userId}>
            <span className="escola-sm">{t.name ?? 'Sem nome'}</span>
            <button
              type="button"
              className="escola-link"
              data-tone="danger"
              disabled={loading}
              onClick={() =>
                call(
                  `/api/escola/turmas/${klass.id}/professores/${t.userId}`,
                  'DELETE',
                  'Não foi possível tirar da turma.',
                )
              }
            >
              Tirar da turma
            </button>
          </div>
        ))}
      {available.length ? (
        <div className="escola-wrap">
          <label className="escola-sr" htmlFor={`turma-${klass.id}-quem`}>
            Quem vai dar aula em {klass.name}
          </label>
          <select
            id={`turma-${klass.id}-quem`}
            className="escola-input"
            style={{ flex: '1 1 160px', height: 44 }}
            value={picked}
            onChange={(e) => setPicked(e.target.value)}
          >
            <option value="">Pôr alguém para dar aula</option>
            {available.map((t) => (
              <option key={t.userId} value={t.userId}>
                {t.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="escola-btn2"
            data-size="sm"
            disabled={!picked || loading}
            onClick={() =>
              call(
                `/api/escola/turmas/${klass.id}/professores/${picked}`,
                'PUT',
                'Não foi possível pôr na turma.',
              )
            }
          >
            Pôr na turma
          </button>
        </div>
      ) : null}
      <div className="escola-spread">
        <a className="escola-link" href={`/alunos?turma=${klass.id}`}>
          Ver os alunos
        </a>
        {klass.students === 0 ? (
          confirming ? (
            <span className="escola-wrap">
              <span className="escola-sm">Encerrar {klass.name}?</span>
              <button
                type="button"
                className="escola-link"
                data-tone="danger"
                disabled={loading}
                onClick={() =>
                  call(
                    `/api/escola/turmas/${klass.id}/encerrar`,
                    'POST',
                    'Não foi possível encerrar a turma.',
                  )
                }
              >
                Sim, encerrar
              </button>
              <button type="button" className="escola-link" onClick={() => setConfirming(false)}>
                Voltar
              </button>
            </span>
          ) : (
            <button
              type="button"
              className="escola-link"
              data-tone="danger"
              onClick={() => setConfirming(true)}
            >
              Encerrar turma
            </button>
          )
        ) : null}
      </div>
      {message ? (
        <p className="escola-xs" role={message.tone === 'error' ? 'alert' : 'status'}>
          {message.text}
        </p>
      ) : null}
    </div>
  )
}
