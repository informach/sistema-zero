import type {
  PensaIdea,
  PensaMissionAvailability,
  PensaMissionProgress,
  PensaPlan,
} from '@sistemazero/core/pensa'
import { useEffect, useId, useState } from 'react'
import { missionState } from '../core/copy'
import { dependenciasDasEtapas, stagesWithMissions } from '../core/planView'
import { usePensaUi } from './context'

/**
 * O planejador do Inventor (proposta visual de 11/12/2026, prancha F9). O guia do Inventor pede
 * planejar por etapas, ver o que depende do quê, rever a estimativa e saber o que falta aprender.
 * - Etapas e "depende de" vêm do plano (as dependências das missões).
 * - A estimativa (estimei e revisei), o "O que você precisa aprender" e o "Para a próxima vez"
 *   ficam NESTE aparelho, por projeto (`sz:pensa:plano:<projeto>`): nada disso muda o plano.
 * - A ideia do Zappy fica marcada; ela só entra no plano se a criança aceitar (a conferência da
 *   mudança que o Pensa já tem).
 */
export interface NotasDoPlano {
  estimativas: Record<string, { estimei?: number; revisei?: number }>
  aprender: string[]
  proxima: string
}

const VAZIO: NotasDoPlano = { estimativas: {}, aprender: [], proxima: '' }
const TEXTO_MAX = 200
const APRENDER_MAX = 8
const AULAS_MAX = 20

export function chaveDoPlano(projectId: string) {
  return `sz:pensa:plano:${projectId}`
}

function aulas(n: number) {
  return `${n} ${n === 1 ? 'aula' : 'aulas'}`
}

function numero(valor: unknown): number | undefined {
  return typeof valor === 'number' && Number.isInteger(valor) && valor >= 1 && valor <= AULAS_MAX
    ? valor
    : undefined
}

/** Lê as notas do aparelho; qualquer coisa fora do formato vira vazio. */
export function lerNotasDoPlano(projectId: string): NotasDoPlano {
  try {
    const bruto = JSON.parse(window.localStorage.getItem(chaveDoPlano(projectId)) ?? 'null')
    if (!bruto || typeof bruto !== 'object') return VAZIO
    const estimativas: NotasDoPlano['estimativas'] = {}
    for (const [id, valor] of Object.entries(bruto.estimativas ?? {})) {
      if (!valor || typeof valor !== 'object') continue
      const v = valor as Record<string, unknown>
      estimativas[id] = { estimei: numero(v.estimei), revisei: numero(v.revisei) }
    }
    const aprender = Array.isArray(bruto.aprender)
      ? bruto.aprender
          .filter((item: unknown): item is string => typeof item === 'string' && item.trim() !== '')
          .map((item: string) => item.slice(0, TEXTO_MAX))
          .slice(0, APRENDER_MAX)
      : []
    const proxima = typeof bruto.proxima === 'string' ? bruto.proxima.slice(0, TEXTO_MAX) : ''
    return { estimativas, aprender, proxima }
  } catch {
    return VAZIO
  }
}

function gravar(projectId: string, notas: NotasDoPlano) {
  try {
    window.localStorage.setItem(chaveDoPlano(projectId), JSON.stringify(notas))
  } catch {
    // Sem espaço no aparelho: a nota some ao recarregar, o plano não muda.
  }
}

const ESTADO = { feita: 'Feita', agora: 'Agora', fazer: 'A fazer' } as const

export function InventorPlano({
  projectId,
  plan,
  progress,
  availability,
  ideas,
}: {
  projectId: string
  plan: PensaPlan
  progress: readonly PensaMissionProgress[]
  availability: readonly PensaMissionAvailability[]
  ideas: readonly PensaIdea[]
}) {
  const { readOnly } = usePensaUi()
  const [notas, setNotas] = useState<NotasDoPlano>(VAZIO)
  const [novo, setNovo] = useState('')
  const campo = useId()
  useEffect(() => setNotas(lerNotasDoPlano(projectId)), [projectId])
  const mudar = (proximas: NotasDoPlano) => {
    setNotas(proximas)
    gravar(projectId, proximas)
  }
  const dependencias = dependenciasDasEtapas(plan)
  let agoraMarcado = false
  const etapas = stagesWithMissions(plan).map(({ stage, missions }) => {
    const estados = missions.map((mission) =>
      missionState(
        progress.find((item) => item.missionId === mission.id),
        availability.find((item) => item.missionId === mission.id),
      ),
    )
    const feita = estados.every((estado) => estado === 'done' || estado === 'skip')
    const estado: keyof typeof ESTADO = feita ? 'feita' : agoraMarcado ? 'fazer' : 'agora'
    if (estado === 'agora') agoraMarcado = true
    return { stage, missions, estados, estado }
  })
  const feitas = etapas.filter((etapa) => etapa.estado === 'feita').length
  const estimativa = (stageId: string, qual: 'estimei' | 'revisei', passo: 1 | -1) => {
    const atual = notas.estimativas[stageId] ?? {}
    const base = atual[qual] ?? (qual === 'revisei' ? (atual.estimei ?? 1) : 0)
    const valor = Math.min(Math.max(base + passo, 1), AULAS_MAX)
    mudar({
      ...notas,
      estimativas: { ...notas.estimativas, [stageId]: { ...atual, [qual]: valor } },
    })
  }
  const zappy = ideas.filter((idea) => idea.origin === 'zappy')

  return (
    <section className="pz-card pz-stack pz-inv-plano" aria-labelledby={`${campo}-titulo`}>
      <h2 id={`${campo}-titulo`} className="pz-title pz-title--sm">
        Etapas do plano
      </h2>
      <p className="pz-muted">
        {feitas} de {etapas.length} etapas feitas. Uma etapa só começa quando a que ela depende
        estiver pronta.
      </p>
      <ol className="pz-inv-etapas">
        {etapas.map(({ stage, missions, estados, estado }, i) => {
          const deps = dependencias.get(stage.id) ?? []
          const est = notas.estimativas[stage.id] ?? {}
          return (
            <li key={stage.id} className={`pz-inv-etapa is-${estado}`}>
              <div className="pz-row">
                <strong>
                  {i + 1}. {stage.title}
                </strong>
                <span className="pz-chip pz-chip--sm pz-chip--white">{ESTADO[estado]}</span>
              </div>
              <p className="pz-muted">
                {deps.length ? `depende de: ${deps.join(' e ')}` : 'não depende de nada'}
              </p>
              <ul className="pz-inv-itens">
                {missions.map((mission, j) => (
                  <li key={mission.id} data-feito={estados[j] === 'done' ? '' : undefined}>
                    {estados[j] === 'done' ? '✓ ' : '○ '}
                    {mission.title}
                  </li>
                ))}
              </ul>
              <div className="pz-row pz-inv-estimativa">
                {(['estimei', 'revisei'] as const).map((qual) => (
                  <span key={qual} className="pz-row">
                    <span>
                      {qual === 'estimei' ? 'Estimei' : 'Revisei para'}:{' '}
                      <output>{est[qual] ? aulas(est[qual]) : '—'}</output>
                    </span>
                    {readOnly ? null : (
                      <>
                        <button
                          type="button"
                          className="pz-btn pz-btn--sm"
                          aria-label={`${qual === 'estimei' ? 'Estimei' : 'Revisei'} menos: ${stage.title}`}
                          onClick={() => estimativa(stage.id, qual, -1)}
                        >
                          −
                        </button>
                        <button
                          type="button"
                          className="pz-btn pz-btn--sm"
                          aria-label={`${qual === 'estimei' ? 'Estimei' : 'Revisei'} mais: ${stage.title}`}
                          onClick={() => estimativa(stage.id, qual, 1)}
                        >
                          +
                        </button>
                      </>
                    )}
                  </span>
                ))}
              </div>
            </li>
          )
        })}
      </ol>
      {zappy.length ? (
        <div className="pz-stack">
          <h3 className="pz-kicker">Ideias do Zappy</h3>
          <ul className="pz-dots-list">
            {zappy.map((idea) => (
              <li key={idea.id}>
                <span className="pz-chip pz-chip--sm pz-chip--lilac">ideia do Zappy</span>{' '}
                {idea.text}
              </li>
            ))}
          </ul>
          <p className="pz-muted">Ela só entra no plano se você aceitar a mudança.</p>
        </div>
      ) : null}
      <div className="pz-stack">
        <h3 className="pz-kicker">O que você precisa aprender</h3>
        {notas.aprender.length ? (
          <ul className="pz-dots-list">
            {notas.aprender.map((item, i) => (
              <li key={item}>
                {item}
                {readOnly ? null : (
                  <button
                    type="button"
                    className="pz-link-btn"
                    aria-label={`Tirar: ${item}`}
                    onClick={() =>
                      mudar({ ...notas, aprender: notas.aprender.filter((_, k) => k !== i) })
                    }
                  >
                    {' '}
                    tirar
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="pz-muted">Anote o que você ainda não sabe fazer para este plano.</p>
        )}
        {readOnly || notas.aprender.length >= APRENDER_MAX ? null : (
          <form
            className="pz-row"
            onSubmit={(event) => {
              event.preventDefault()
              const texto = novo.trim().slice(0, TEXTO_MAX)
              if (!texto || notas.aprender.includes(texto)) return
              mudar({ ...notas, aprender: [...notas.aprender, texto] })
              setNovo('')
            }}
          >
            <input
              className="pz-input"
              aria-label="O que você precisa aprender"
              placeholder="Ex.: fichas: mudar um item sem mexer nos outros"
              maxLength={TEXTO_MAX}
              value={novo}
              onChange={(event) => setNovo(event.target.value)}
            />
            <button type="submit" className="pz-btn pz-btn--sm">
              Anotar
            </button>
          </form>
        )}
      </div>
      <label className="pz-stack">
        <span className="pz-kicker">Para a próxima vez</span>
        <textarea
          className="pz-textarea"
          rows={2}
          maxLength={TEXTO_MAX}
          readOnly={readOnly}
          placeholder="Ex.: testar a velocidade 10 antes de começar a batida"
          value={notas.proxima}
          onChange={(event) => mudar({ ...notas, proxima: event.target.value })}
        />
      </label>
    </section>
  )
}
