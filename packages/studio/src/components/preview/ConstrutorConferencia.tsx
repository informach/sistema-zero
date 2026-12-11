import { type JSX, useEffect, useState } from 'react'
import { flushProjectOperations } from '../../state/projectOperations'
import { useProjectStore, useProjectStoreApi } from '../../state/projectStore'
import { useStudioPersistence } from '../../state/studioStores'
import { useStudioConfig } from '../../studio/config'
import { useT } from '../../studio/i18n'

/** Os cinco casos que a criança confere num jogo (o guia do Construtor: a lista de conferência). */
export const CASOS_DA_CONFERENCIA = ['start', 'challenge', 'win', 'error', 'restart'] as const
type Caso = (typeof CASOS_DA_CONFERENCIA)[number]

/** A chave da lista de um projeto, neste aparelho. */
export const chaveDaConferencia = (projectId: string) => `sz:estudio:conferencia:${projectId}`
const chaveDasVersoes = (projectId: string) => `sz:estudio:versoes:${projectId}`

function ler(chave: string): Caso[] {
  try {
    const salvo = JSON.parse(window.localStorage.getItem(chave) ?? '[]')
    return Array.isArray(salvo)
      ? salvo.filter((caso): caso is Caso => CASOS_DA_CONFERENCIA.includes(caso))
      : []
  } catch {
    return []
  }
}

/**
 * A faixa do Construtor embaixo do cabeçalho do palco (proposta visual de 11/12/2026, prancha F1):
 * a lista de conferência do jogo (começo, desafio, vitória, erro, reinício), marcada pela criança e
 * guardada neste aparelho por projeto, e, no Estúdio livre, o "Guardar como versão", que guarda uma
 * cópia com o número da versão para comparar depois.
 */
export function ConstrutorConferencia(): JSX.Element | null {
  // Só o Construtor monta a faixa (e o serviço de gravação que o Guardar como versão usa).
  return useStudioConfig().construtor ? <FaixaDoConstrutor /> : null
}

function FaixaDoConstrutor(): JSX.Element | null {
  const t = useT()
  const config = useStudioConfig()
  const store = useProjectStoreApi()
  const persistence = useStudioPersistence()
  const project = useProjectStore((s) => s.project)
  const projectId = project?.id ?? null
  const [marcados, setMarcados] = useState<Caso[]>([])
  const [versao, setVersao] = useState<{
    estado: 'guardando' | 'ok' | 'erro'
    nome?: string
  } | null>(null)
  useEffect(() => {
    setVersao(null)
    setMarcados(projectId ? ler(chaveDaConferencia(projectId)) : [])
  }, [projectId])
  if (!projectId || !project) return null

  const alternar = (caso: Caso) => {
    const proximo = marcados.includes(caso)
      ? marcados.filter((item) => item !== caso)
      : [...marcados, caso]
    setMarcados(proximo)
    try {
      window.localStorage.setItem(chaveDaConferencia(projectId), JSON.stringify(proximo))
    } catch {
      // Sem armazenamento: a lista vale só nesta tela.
    }
  }

  const guardarVersao = async () => {
    setVersao({ estado: 'guardando' })
    try {
      await flushProjectOperations(store, projectId)
      await persistence.save()
      const copia = await store.getState().duplicateProject(projectId)
      if (!copia) throw new Error('sem cópia')
      let numero = 1
      try {
        numero = Number(window.localStorage.getItem(chaveDasVersoes(projectId)) ?? '0') + 1
        window.localStorage.setItem(chaveDasVersoes(projectId), String(numero))
      } catch {
        // Sem armazenamento: a versão sai com o número 1.
      }
      const nome = t('construtor.version.name', { name: project.name, n: numero })
      await store.getState().renameProject(copia.id, nome)
      setVersao({ estado: 'ok', nome })
    } catch {
      setVersao({ estado: 'erro' })
    }
  }

  return (
    <div
      className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-sz-border bg-sz-panel px-3 py-2"
      data-sz-construtor-conferencia=""
    >
      <fieldset className="m-0 flex flex-wrap items-center gap-1.5 border-0 p-0">
        <legend className="float-left mr-1 text-xs font-bold text-sz-fg-soft">
          {t('construtor.check.title')}
        </legend>
        {CASOS_DA_CONFERENCIA.map((caso) => (
          <label
            key={caso}
            className="sz-pro-btn sz-pro-btn--sm cursor-pointer has-[:checked]:border-sz-accent"
          >
            <input
              type="checkbox"
              checked={marcados.includes(caso)}
              onChange={() => alternar(caso)}
              className="size-3.5"
            />
            <span>{t(`construtor.check.${caso}`)}</span>
          </label>
        ))}
        <span className="text-xs text-sz-fg-soft">
          {t('construtor.check.count', {
            done: marcados.length,
            total: CASOS_DA_CONFERENCIA.length,
          })}
        </span>
      </fieldset>
      {config.extensions ? (
        <span className="ml-auto flex items-center gap-2">
          {versao?.estado === 'ok' ? (
            <span role="status" className="text-xs text-sz-fg-soft">
              {t('construtor.version.saved', { name: versao.nome ?? '' })}
            </span>
          ) : versao?.estado === 'erro' ? (
            <span role="status" className="text-xs text-sz-fg-soft">
              {t('construtor.version.error')}
            </span>
          ) : null}
          <button
            type="button"
            className="sz-pro-btn sz-pro-btn--sm"
            disabled={versao?.estado === 'guardando'}
            onClick={() => void guardarVersao()}
          >
            {t('construtor.version.save')}
          </button>
        </span>
      ) : null}
    </div>
  )
}
