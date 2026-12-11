import { type JSX, useEffect, useState } from 'react'
import { cn, IconUndo, Modal } from '#ui'
import { loadProjectSummariesByIds } from '../../state/projectListStorage'
import { flushProjectOperations } from '../../state/projectOperations'
import { useProjectStore, useProjectStoreApi } from '../../state/projectStore'
import { useStudioPersistence } from '../../state/studioStores'
import { useUIStore, useUIStoreApi } from '../../state/uiStore'
import { useStudioConfig } from '../../studio/config'
import { useStudioOpenProject } from '../../studio/open-project'

/**
 * As Versões do projeto no jeito do Explorador (proposta visual de 11/12/2026, pranchas F1 e F2;
 * L8): "Versões" na barra de cima abre a janela com "Guardar esta versão" e as versões guardadas,
 * cada uma com "Abrir".
 *
 * A escolha: a versão é uma CÓPIA do projeto em Meus projetos (`duplicateProject`, o mesmo do
 * "Guardar como versão" do Construtor), com o nome "… · versão N". O Histórico do Pro guarda a
 * árvore de arquivos e restaura arquivos; num projeto de blocos a fonte é o estado dos blocos (os
 * arquivos são gerados dele), então ligar o Histórico aqui pedia um formato novo e uma restauração
 * nova — risco sem necessidade. A cópia já passa pela gravação, pela nuvem e pela exclusão de
 * sempre, e "voltar à versão que funcionava" é abrir a cópia. A lista das versões de cada projeto
 * mora neste aparelho (como a lista de conferência do Construtor); uma cópia apagada em Meus
 * projetos some da lista.
 *
 * Só no Estúdio livre (`config.extensions`, como o Construtor): na aula o projeto é o rascunho da
 * aula, que não se duplica.
 */
export function ExploradorVersoes({
  iconOnly = false,
}: {
  iconOnly?: boolean
}): JSX.Element | null {
  const config = useStudioConfig()
  const kind = useProjectStore((s) => s.project?.kind)
  if (!config.explorador || !config.extensions || kind === 'pro') return null
  return <Versoes iconOnly={iconOnly} />
}

export interface VersaoGuardada {
  id: string
  nome: string
  em: number
}

const MAX_VERSOES = 30
/** A lista das versões de um projeto, neste aparelho. */
export const chaveDasVersoesDoExplorador = (projectId: string) =>
  `sz:estudio:versoes-explorador:${projectId}`
/** O número da próxima versão (a mesma chave do "Guardar como versão" do Construtor). */
const chaveDoNumero = (projectId: string) => `sz:estudio:versoes:${projectId}`

export function lerVersoes(projectId: string): VersaoGuardada[] {
  try {
    const salvo = JSON.parse(
      window.localStorage.getItem(chaveDasVersoesDoExplorador(projectId)) ?? '[]',
    )
    return Array.isArray(salvo)
      ? salvo.filter(
          (v): v is VersaoGuardada =>
            !!v &&
            typeof v.id === 'string' &&
            typeof v.nome === 'string' &&
            typeof v.em === 'number',
        )
      : []
  } catch {
    return []
  }
}

function gravarVersoes(projectId: string, versoes: readonly VersaoGuardada[]): void {
  try {
    window.localStorage.setItem(
      chaveDasVersoesDoExplorador(projectId),
      JSON.stringify(versoes.slice(-MAX_VERSOES)),
    )
  } catch {
    // Sem armazenamento: a versão continua em Meus projetos, só não aparece nesta lista.
  }
}

function proximoNumero(projectId: string): number {
  try {
    const numero = Number(window.localStorage.getItem(chaveDoNumero(projectId)) ?? '0') + 1
    window.localStorage.setItem(chaveDoNumero(projectId), String(numero))
    return Number.isFinite(numero) && numero > 0 ? numero : 1
  } catch {
    return 1
  }
}

const quando = (em: number) =>
  new Date(em).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })

function Versoes({ iconOnly }: { iconOnly: boolean }): JSX.Element | null {
  const ui = useUIStoreApi()
  const aberta = useUIStore((s) => s.versoesAbertas)
  const store = useProjectStoreApi()
  const persistence = useStudioPersistence()
  const project = useProjectStore((s) => s.project)
  const openProject = useStudioOpenProject()
  const projectId = project?.id ?? null
  const [versoes, setVersoes] = useState<VersaoGuardada[]>([])
  const [estado, setEstado] = useState<'guardando' | 'ok' | 'erro' | null>(null)

  // Ao abrir, a lista deste projeto, sem as cópias que não existem mais em Meus projetos.
  useEffect(() => {
    if (!aberta || !projectId) return
    let vivo = true
    setEstado(null)
    const lista = lerVersoes(projectId)
    setVersoes(lista)
    void loadProjectSummariesByIds(lista.map((v) => v.id))
      .then((resumos) => {
        if (!vivo) return
        const existem = lista.filter((_, i) => resumos[i])
        if (existem.length !== lista.length) gravarVersoes(projectId, existem)
        setVersoes(existem)
      })
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [aberta, projectId])

  if (!projectId || !project) return null
  const fechar = () => ui.setState({ versoesAbertas: false })

  const guardar = async () => {
    setEstado('guardando')
    try {
      await flushProjectOperations(store, projectId)
      await persistence.save()
      const copia = await store.getState().duplicateProject(projectId)
      if (!copia) throw new Error('sem cópia')
      const nome = `${project.name} · versão ${proximoNumero(projectId)}`
      await store.getState().renameProject(copia.id, nome)
      const lista = [...lerVersoes(projectId), { id: copia.id, nome, em: Date.now() }]
      gravarVersoes(projectId, lista)
      setVersoes(lista.slice(-MAX_VERSOES))
      setEstado('ok')
    } catch {
      setEstado('erro')
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => ui.setState({ versoesAbertas: true })}
        aria-label={iconOnly ? 'Versões' : undefined}
        title={iconOnly ? 'Versões' : undefined}
        className={cn('sz-bar-pill sz-bar-pill--soft', iconOnly && 'sz-bar-pill--icon')}
        data-sz-versoes=""
      >
        <IconUndo />
        {!iconOnly ? <span>Versões</span> : null}
      </button>
      <Modal
        open={aberta}
        title="Versões do projeto"
        onClose={fechar}
        footer={
          <button type="button" className="sz-pro-btn" onClick={fechar}>
            Fechar
          </button>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="m-0 text-sm text-sz-fg-soft">
            Guarde uma versão quando o jogo funcionar. Se uma mudança der errado, abra a versão que
            funcionava.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="sz-pro-btn sz-pro-btn--primary"
              disabled={estado === 'guardando'}
              onClick={() => void guardar()}
            >
              Guardar esta versão
            </button>
            {estado === 'ok' ? (
              <span role="status" className="text-sm text-sz-fg-soft">
                Guardada em Meus projetos.
              </span>
            ) : estado === 'erro' ? (
              <span role="status" className="text-sm text-sz-fg-soft">
                Não deu para guardar agora. Tente de novo.
              </span>
            ) : null}
          </div>
          {versoes.length === 0 ? (
            <p className="m-0 text-sm">Nenhuma versão guardada ainda.</p>
          ) : (
            <ul aria-label="Versões guardadas" className="m-0 flex list-none flex-col gap-2 p-0">
              {[...versoes].reverse().map((versao) => (
                <li
                  key={versao.id}
                  className="flex items-center gap-3 rounded-lg border border-sz-border px-3 py-2"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold text-sm">{versao.nome}</span>
                    <span className="block text-xs text-sz-fg-soft">{quando(versao.em)}</span>
                  </span>
                  {openProject ? (
                    <button
                      type="button"
                      className="sz-pro-btn sz-pro-btn--sm"
                      aria-label={`Abrir ${versao.nome}`}
                      onClick={() => {
                        fechar()
                        openProject(versao.id)
                      }}
                    >
                      Abrir
                    </button>
                  ) : (
                    <span className="text-xs text-sz-fg-soft">Em Meus projetos</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Modal>
    </>
  )
}
