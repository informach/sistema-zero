import { type JSX, useEffect, useId, useState } from 'react'
import { useProjectStore } from '../../state/projectStore'
import { useStudioConfig } from '../../studio/config'
import { useT } from '../../studio/i18n'

/** O estado de uma parte do projeto, na ordem em que a criança avança. */
export const ESTADOS_DA_PARTE = ['todo', 'testing', 'done'] as const
export type EstadoDaParte = (typeof ESTADOS_DA_PARTE)[number]

export interface ParteDoProjeto {
  nome: string
  estado: EstadoDaParte
}

/** Quantas partes um projeto guarda e o tamanho do nome de cada uma. */
export const PARTES_MAX = 8
export const NOME_DA_PARTE_MAX = 40

/** A chave das partes de um projeto, neste aparelho. */
export const chaveDasPartes = (projectId: string) => `sz:estudio:partes:${projectId}`

/** Lê as partes guardadas; o que não tem o formato é descartado. */
export function lerPartes(valor: string | null): ParteDoProjeto[] {
  try {
    const bruto = JSON.parse(valor ?? '[]')
    if (!Array.isArray(bruto)) return []
    return bruto
      .flatMap((item): ParteDoProjeto[] =>
        item &&
        typeof item.nome === 'string' &&
        item.nome.trim() &&
        ESTADOS_DA_PARTE.includes(item.estado)
          ? [{ nome: item.nome.trim().slice(0, NOME_DA_PARTE_MAX), estado: item.estado }]
          : [],
      )
      .filter((parte, i, todas) => todas.findIndex((outra) => outra.nome === parte.nome) === i)
      .slice(0, PARTES_MAX)
  } catch {
    return []
  }
}

/** O próximo estado ao tocar na parte: A fazer → Testando → Feito → A fazer. */
export function proximoEstado(estado: EstadoDaParte): EstadoDaParte {
  const i = ESTADOS_DA_PARTE.indexOf(estado)
  return ESTADOS_DA_PARTE[(i + 1) % ESTADOS_DA_PARTE.length] ?? 'todo'
}

/**
 * As partes do projeto do Inventor (proposta visual de 11/12/2026, prancha F1), embaixo da lista
 * de conferência do Construtor: o projeto dividido em partes (controle, placar, drones, fim da fase),
 * cada uma com o estado. Tocar na parte avança o estado. O guia: dividir um projeto em partes
 * pequenas com uma entrega verificável; testar cada parte e depois a integração. Fica neste
 * aparelho, por projeto, como a lista de conferência.
 */
export function InventorPartes(): JSX.Element | null {
  return useStudioConfig().inventor ? <PartesDoInventor /> : null
}

function PartesDoInventor(): JSX.Element | null {
  const t = useT()
  const campo = useId()
  const projectId = useProjectStore((s) => s.project?.id ?? null)
  const [partes, setPartes] = useState<ParteDoProjeto[]>([])
  const [nova, setNova] = useState('')
  useEffect(() => {
    if (!projectId) return setPartes([])
    try {
      setPartes(lerPartes(window.localStorage.getItem(chaveDasPartes(projectId))))
    } catch {
      setPartes([])
    }
  }, [projectId])
  if (!projectId) return null

  const guardar = (proximas: ParteDoProjeto[]) => {
    setPartes(proximas)
    try {
      window.localStorage.setItem(chaveDasPartes(projectId), JSON.stringify(proximas))
    } catch {
      // Sem armazenamento: as partes valem só nesta tela.
    }
  }
  const acrescentar = () => {
    const nome = nova.trim().slice(0, NOME_DA_PARTE_MAX)
    // O nome identifica a parte: dois iguais seriam a mesma parte.
    if (!nome || partes.length >= PARTES_MAX || partes.some((parte) => parte.nome === nome)) return
    guardar([...partes, { nome, estado: 'todo' }])
    setNova('')
  }
  const feitas = partes.filter((parte) => parte.estado === 'done').length

  return (
    <div
      className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-sz-border bg-sz-panel px-3 py-2"
      data-sz-inventor-partes=""
    >
      <span className="text-xs font-bold text-sz-fg-soft">{t('inventor.parts.title')}</span>
      <ul className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0">
        {partes.map((parte, index) => (
          <li key={parte.nome} className="flex items-center gap-0.5">
            <button
              type="button"
              className="sz-pro-btn sz-pro-btn--sm"
              data-estado={parte.estado}
              aria-label={t('inventor.parts.cycle', {
                name: parte.nome,
                state: t(`inventor.parts.state.${parte.estado}`),
              })}
              onClick={() =>
                guardar(
                  partes.map((item, i) =>
                    i === index ? { ...item, estado: proximoEstado(item.estado) } : item,
                  ),
                )
              }
            >
              <span>{parte.nome}</span>
              <span className="text-xs text-sz-fg-soft">
                · {t(`inventor.parts.state.${parte.estado}`)}
              </span>
            </button>
            <button
              type="button"
              className="sz-pro-btn sz-pro-btn--sm"
              aria-label={t('inventor.parts.remove', { name: parte.nome })}
              onClick={() => guardar(partes.filter((_, i) => i !== index))}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      {partes.length < PARTES_MAX ? (
        <form
          className="flex items-center gap-1.5"
          onSubmit={(event) => {
            event.preventDefault()
            acrescentar()
          }}
        >
          <label htmlFor={campo} className="sr-only">
            {t('inventor.parts.new')}
          </label>
          <input
            id={campo}
            value={nova}
            maxLength={NOME_DA_PARTE_MAX}
            placeholder={t('inventor.parts.placeholder')}
            onChange={(event) => setNova(event.target.value)}
            className="h-8 w-40 rounded-md border border-sz-border bg-sz-bg px-2 text-sm text-sz-fg"
          />
          <button type="submit" className="sz-pro-btn sz-pro-btn--sm" disabled={!nova.trim()}>
            {t('inventor.parts.add')}
          </button>
        </form>
      ) : null}
      {partes.length ? (
        <span className="ml-auto text-xs text-sz-fg-soft">
          {t('inventor.parts.count', { done: feitas, total: partes.length })}
        </span>
      ) : null}
    </div>
  )
}
