'use client'

import { AGE_BAND_DEFINITIONS, AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import {
  SCHOOL_ACTIVITY_INSTRUCTION_MAX,
  type SchoolClassStudentView,
} from '@sistemazero/core/institutions'
import { type GuidePlanning, GuidePlanningSchema } from '@sistemazero/core/pedagogical-planning'
import { PedagogicalPlanningEditor } from '@sistemazero/ui/pedagogical-planning'
import { useRouter } from 'next/navigation'
import { type ReactNode, useMemo, useRef, useState } from 'react'
import { escolaFetch, resultMessage } from '@/lib/escola-api'
import { plural } from '@/lib/escola-format'
import { EscolaIcon } from '../escola-icon'

/**
 * P5 Atribuir atividade: para quem (a turma toda ou alguns alunos), a instrução, o prazo e "pode
 * continuar em casa"; "Salvar rascunho" ou "Atribuir". Cria a atividade da escola (E4) presa à
 * revisão publicada da aula do curso ou à revisão da atividade da biblioteca. O mesmo pedido
 * (`requestId`) devolve a mesma atividade: o clique repetido não cria duas. Revisão da A3: o id é de
 * cada pedido, não do formulário; trocar a turma, o público, o conteúdo ou o botão (rascunho ou
 * atribuir) faz um pedido novo.
 */
export interface AssignContent {
  kind: 'jornada_aula' | 'biblioteca_atividade'
  id: string
  /** "Biblioteca Escolar · Grupos que multiplicam" ou "Curso · A Chave do Farol · aula 3". */
  label: string
  title: string
  /** "Matemática · 40 min · tablet" ou "cerca de 40 min". */
  meta: string
  /** A aula do curso conclui no tablet da escola (`null` na biblioteca). */
  tabletCompletion: boolean | null
  /**
   * C3: a mesma régua para quem entra no tablet com o perfil da família (o Estúdio, o Pinta e o
   * Molda da aula não guardam no tablet para esse perfil). Ausente ou `null` na biblioteca.
   */
  familyProfileTabletCompletion?: boolean | null
  /** A atividade da biblioteca funciona no tablet (`null` na aula de curso). */
  tablet: boolean | null
}

export interface AssignClass {
  id: string
  name: string
  students: number
}

export interface AtribuirFormProps {
  content: AssignContent
  classes: AssignClass[]
  classId: string
  /** Os alunos da turma escolhida (`null` quando não carregaram). */
  students: SchoolClassStudentView[] | null
  /** O endereço desta tela sem a turma (para trocar de turma). */
  baseHref: string
  /**
   * Trilhas por faixa (U3): o formulário abre em "alguns alunos" quando vem de um desafio da faixa
   * (`?para=alunos`); senão, na turma toda.
   */
  initialAudience?: 'turma' | 'alunos'
}

export function AtribuirForm(props: AtribuirFormProps) {
  const router = useRouter()
  // O mesmo id só para repetir o mesmo pedido (a turma, quem recebe, o conteúdo e o botão); o
  // formulário continua montado quando a turma troca no endereço, então o id não pode ser dele.
  const request = useRef<{ key: string; id: string } | null>(null)
  const [audience, setAudience] = useState<'turma' | 'alunos'>(props.initialAudience ?? 'turma')
  const [picked, setPicked] = useState<string[]>([])
  const [planningBand, setPlanningBand] = useState<AgeBand | ''>('')
  const [pedagogicalPlan, setPedagogicalPlan] = useState<GuidePlanning>()
  const [instruction, setInstruction] = useState('')
  const [dueOn, setDueOn] = useState('')
  const [atHome, setAtHome] = useState(true)
  const [loading, setLoading] = useState<'rascunho' | 'atribuir' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const active = useMemo(
    () => (props.students ?? []).filter((s) => s.status === 'ativa'),
    [props.students],
  )
  const waiting = (props.students ?? []).filter((s) => s.status === 'solicitada').length
  const withoutProfile = active.filter((s) => !s.hasProfile).length
  const receivers = audience === 'turma' ? active.length : picked.length
  const tooLong = [...instruction].length > SCHOOL_ACTIVITY_INSTRUCTION_MAX

  function changeClass(classId: string) {
    setPicked([])
    router.replace(`${props.baseHref}&turma=${classId}`)
  }

  function toggle(enrollmentId: string) {
    setPicked((current) =>
      current.includes(enrollmentId)
        ? current.filter((id) => id !== enrollmentId)
        : [...current, enrollmentId],
    )
  }

  async function submit(open: boolean) {
    if (tooLong) return setError('A instrução cabe em até 2.000 caracteres.')
    if (audience === 'alunos' && picked.length === 0)
      return setError('Escolha pelo menos um aluno da lista.')
    setLoading(open ? 'atribuir' : 'rascunho')
    setError(null)
    if (
      pedagogicalPlan &&
      (!GuidePlanningSchema.safeParse(pedagogicalPlan).success ||
        pedagogicalPlan.ageBand !== planningBand)
    ) {
      setLoading(null)
      setError('Revise o planejamento e a faixa de referência antes de salvar.')
      return
    }
    const key = JSON.stringify([
      props.classId,
      instruction,
      dueOn,
      atHome,
      pedagogicalPlan,
      audience,
      audience === 'alunos' ? [...picked].sort() : [],
      props.content.kind,
      props.content.id,
      open,
    ])
    if (request.current?.key !== key) request.current = { key, id: crypto.randomUUID() }
    const requestId = request.current.id
    const content =
      props.content.kind === 'jornada_aula'
        ? { kind: 'jornada_aula', lessonId: props.content.id }
        : { kind: 'biblioteca_atividade', activityId: props.content.id }
    const result = await escolaFetch<{ activity?: { id?: string } }>('/api/escola/atividades', {
      body: {
        requestId,
        ...(pedagogicalPlan ? { pedagogicalPlan } : {}),
        classId: props.classId,
        content,
        instruction: instruction.trim() ? instruction : null,
        dueOn: dueOn || null,
        mayContinueAtHome: atHome,
        audience,
        ...(audience === 'alunos' ? { enrollmentIds: picked } : {}),
        open,
      },
    })
    const id = result.body?.activity?.id
    if (!result.ok || !id) {
      setLoading(null)
      return setError(resultMessage(result, 'A atividade não foi salva agora. Tente de novo.'))
    }
    router.push(`/atividades/${id}`)
  }

  return (
    <div className="escola-cols">
      <div className="escola-wide">
        <section className="escola-card" aria-labelledby="p5-o-que">
          <p className="escola-cap" id="p5-o-que">
            O que
          </p>
          <div className="escola-row" style={{ paddingTop: 0 }}>
            <span className="escola-thumb" style={{ width: 140, minHeight: 84, fontSize: 15 }}>
              {props.content.title}
            </span>
            <div className="escola-grow">
              <p className="escola-b">{props.content.label}</p>
              <p className="escola-sm escola-sub">{props.content.meta}</p>
            </div>
            {/* Trocar o conteúdo mantém a turma escolhida (as Trilhas e a biblioteca levam `turma`). */}
            <a
              className="escola-link"
              href={`${props.content.kind === 'jornada_aula' ? '/trilhas' : '/atividades'}?turma=${props.classId}`}
            >
              Trocar
            </a>
          </div>
        </section>
        <section className="escola-card" aria-labelledby="p5-quem">
          <p className="escola-cap" id="p5-quem">
            Para quem
          </p>
          <div className="escola-field">
            <label htmlFor="p5-turma">Turma</label>
            <select
              id="p5-turma"
              className="escola-input"
              value={props.classId}
              onChange={(e) => changeClass(e.target.value)}
            >
              {props.classes.map((klass) => (
                <option key={klass.id} value={klass.id}>
                  {`${klass.name} · ${plural(klass.students, 'aluno', 'alunos')}`}
                </option>
              ))}
            </select>
          </div>
          <label className="escola-radio">
            <input
              type="radio"
              name="p5-para-quem"
              checked={audience === 'turma'}
              onChange={() => setAudience('turma')}
            />
            <div>
              <p className="escola-b">A turma toda</p>
              <p className="escola-sm escola-sub">
                {`${plural(active.length, 'aluno', 'alunos')} de hoje. Quem entrar depois na turma só recebe se você confirmar.`}
              </p>
            </div>
          </label>
          <label className="escola-radio">
            <input
              type="radio"
              name="p5-para-quem"
              checked={audience === 'alunos'}
              onChange={() => setAudience('alunos')}
            />
            <div>
              <p className="escola-b">Alguns alunos</p>
              <p className="escola-sm escola-sub">Escolha nomes da lista.</p>
            </div>
          </label>
          {audience === 'alunos' ? (
            props.students === null ? (
              <p className="escola-sm escola-sub">Os alunos da turma não carregaram agora.</p>
            ) : active.length === 0 ? (
              <p className="escola-sm escola-sub">
                Nenhum aluno com a matrícula ativa nesta turma.
              </p>
            ) : (
              <fieldset className="escola-picks" style={{ border: 0, padding: 0, margin: 0 }}>
                <legend className="escola-sr">Alunos que recebem</legend>
                {active.map((student) => (
                  <label className="escola-check" key={student.enrollmentId}>
                    <input
                      type="checkbox"
                      checked={picked.includes(student.enrollmentId)}
                      onChange={() => toggle(student.enrollmentId)}
                    />
                    <span>{student.name}</span>
                  </label>
                ))}
              </fieldset>
            )
          ) : null}
        </section>
        <section className="escola-card" aria-labelledby="p5-planejamento">
          <h2 className="escola-cap" id="p5-planejamento">
            Planejamento pelo guia
          </h2>
          <p className="escola-sm escola-sub">
            Opcional. Contextualize a tarefa e os apoios; isso não altera a faixa da turma.
          </p>
          <label className="escola-field" htmlFor="p5-faixa">
            Faixa de referência
            <select
              id="p5-faixa"
              className="escola-input"
              value={planningBand}
              disabled={loading !== null}
              onChange={(event) => setPlanningBand(event.target.value as AgeBand | '')}
            >
              <option value="">Escolha uma faixa</option>
              {AGE_BANDS.map((b) => (
                <option key={b} value={b}>
                  {AGE_BAND_DEFINITIONS[b].defaultName}
                </option>
              ))}
            </select>
          </label>
          {planningBand ? (
            <PedagogicalPlanningEditor
              band={planningBand}
              value={pedagogicalPlan}
              onChange={setPedagogicalPlan}
              disabled={loading !== null}
              appearance="school"
            />
          ) : null}
        </section>
        <section className="escola-card" aria-labelledby="p5-como">
          <p className="escola-cap" id="p5-como">
            Como começa
          </p>
          <div className="escola-field">
            <label htmlFor="p5-instrucao">O que você quer que a turma faça</label>
            <textarea
              id="p5-instrucao"
              className="escola-input"
              value={instruction}
              placeholder="Conte o que a turma faz e como mostra o que aprendeu."
              aria-invalid={tooLong ? 'true' : undefined}
              onChange={(e) => setInstruction(e.target.value)}
            />
            <span className="escola-hint">
              {`${[...instruction].length} de ${SCHOOL_ACTIVITY_INSTRUCTION_MAX} caracteres. O aluno vê a instrução quando abre a atividade.`}
            </span>
          </div>
          <div className="escola-g2">
            <div className="escola-field">
              <label htmlFor="p5-prazo">Prazo</label>
              <input
                id="p5-prazo"
                type="date"
                className="escola-input"
                value={dueOn}
                onChange={(e) => setDueOn(e.target.value)}
              />
            </div>
            <div className="escola-field">
              <span className="escola-b escola-sm">Onde</span>
              <label className="escola-check">
                <input
                  type="checkbox"
                  checked={atHome}
                  onChange={(e) => setAtHome(e.target.checked)}
                />
                <span>Pode continuar em casa, no mesmo perfil</span>
              </label>
            </div>
          </div>
        </section>
      </div>
      <div className="escola-narrow">
        <section className="escola-card" aria-labelledby="p5-antes">
          <h2 id="p5-antes">Antes de atribuir</h2>
          <Check ok>
            {props.content.kind === 'biblioteca_atividade'
              ? `${plural(active.length, 'aluno', 'alunos')} com a Biblioteca Escolar contratada`
              : `${plural(active.length, 'aluno', 'alunos')} com a matrícula ativa na turma`}
          </Check>
          {props.content.tabletCompletion === true ? (
            <Check ok>Conclui no tablet da escola</Check>
          ) : props.content.tabletCompletion === false ? (
            <Check ok={false}>
              No tablet da escola esta aula não conclui. A conclusão fica para casa, no perfil da
              família.
            </Check>
          ) : null}
          {props.content.tabletCompletion === true &&
          props.content.familyProfileTabletCompletion === false ? (
            <Check ok={false}>
              Quem entra no tablet com o perfil da família ainda não guarda o Estúdio, o Pinta e o
              Molda desta aula lá. Para esses alunos, a conclusão fica para casa.
            </Check>
          ) : null}
          {props.content.tablet === true ? <Check ok>Funciona nos tablets da escola</Check> : null}
          {props.content.tablet === false ? (
            <Check ok={false}>Esta atividade pede computador: não funciona nos tablets.</Check>
          ) : null}
          {props.content.kind === 'biblioteca_atividade' ? (
            <Check ok>Guia do professor pronto</Check>
          ) : null}
          {withoutProfile > 0 ? (
            <Check ok={false}>
              {`${plural(withoutProfile, 'aluno ainda não entrou', 'alunos ainda não entraram')} no Sistema Zero. A atividade fica esperando por eles.`}
            </Check>
          ) : null}
          {waiting > 0 ? (
            <Check ok={false}>
              {`${plural(waiting, 'aluno espera', 'alunos esperam')} o acesso e não recebe${waiting === 1 ? '' : 'm'} agora. Quando o acesso abrir, você confirma o envio no resultado.`}
            </Check>
          ) : null}
          {error ? (
            <p className="escola-alert" data-tone="error" role="alert">
              {error}
            </p>
          ) : null}
          <div className="escola-wrap">
            <button
              type="button"
              className="escola-btn2"
              disabled={loading !== null}
              onClick={() => submit(false)}
            >
              {loading === 'rascunho' ? 'Salvando...' : 'Salvar rascunho'}
            </button>
            <button
              type="button"
              className="escola-btn"
              disabled={loading !== null || (audience === 'alunos' && picked.length === 0)}
              onClick={() => submit(true)}
            >
              {loading === 'atribuir'
                ? 'Atribuindo...'
                : receivers === 0
                  ? 'Atribuir à turma'
                  : `Atribuir a ${plural(receivers, 'aluno', 'alunos')}`}
            </button>
          </div>
        </section>
        <div className="escola-tip">
          <EscolaIcon name="info" />
          <p className="escola-sm">
            Mudar a instrução depois fica registrado, com a versão que cada aluno recebeu. Para
            trocar a atividade, crie uma nova: a primeira continua guardada.
          </p>
        </div>
      </div>
    </div>
  )
}

function Check({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <div className="escola-row">
      <span
        style={{
          display: 'inline-flex',
          color: ok ? 'var(--sz-escola-success)' : 'var(--sz-escola-cta-step)',
        }}
      >
        <EscolaIcon name={ok ? 'check' : 'alerta'} />
      </span>
      <p className="escola-sm escola-grow">{children}</p>
    </div>
  )
}
