import type { StudioBlockVersion } from '@sistemazero/core/studio/block-versions'
import { type JSX, useEffect, useState } from 'react'
import { cn, IconHistory, Modal } from '#ui'
import { javaScriptProject } from '../../core/editableProject'
import { loadProjectSummariesByIds } from '../../state/projectListStorage'
import { flushProjectOperations } from '../../state/projectOperations'
import { useProjectStore, useProjectStoreApi } from '../../state/projectStore'
import { useUIStore, useUIStoreApi } from '../../state/uiStore'
import { useStudioConfig } from '../../studio/config'
import { useStudioOpenProject } from '../../studio/open-project'

/**
 * As Versões do projeto de blocos (Explorador e Construtor, proposta visual de 11/12/2026):
 * "Versões" na barra de cima abre a janela com "Guardar esta versão" e as versões guardadas, cada
 * uma com "Voltar a esta versão".
 *
 * As versões moram DENTRO do projeto (`blockVersions`, `@sistemazero/core/studio/block-versions`):
 * o estado dos blocos com o nome e a data, guardado pelo autosave, na conta e no arquivo baixado,
 * como o resto do projeto. Voltar guarda antes os blocos de agora como uma versão nova
 * ("Antes de voltar a …"), então nada se perde; o editor recarrega os blocos e refaz o código.
 *
 * O Histórico do Pro (`proProjectHistory`) não serve direto aqui: ele guarda a árvore de arquivos
 * neste computador e restaura arquivos, e num projeto de blocos os arquivos são gerados dos blocos.
 *
 * Compatibilidade: as versões de antes eram CÓPIAS em Meus projetos, com a lista neste aparelho
 * (`sz:estudio:versoes-explorador:<projeto>`). Elas continuam listadas embaixo, com "Abrir".
 *
 * Só no Estúdio livre (`config.extensions`): na aula o projeto é o rascunho da aula.
 */
export function ExploradorVersoes({
  iconOnly = false,
}: {
  iconOnly?: boolean
}): JSX.Element | null {
  const config = useStudioConfig()
  const blocos = useProjectStore((s) => javaScriptProject(s.project)?.kind !== 'pro')
  const javascript = useProjectStore((s) => javaScriptProject(s.project) !== null)
  if (!(config.explorador || config.construtor) || !config.extensions || !javascript || !blocos)
    return null
  return <Versoes iconOnly={iconOnly} />
}

/** Uma cópia guardada antes (quando a versão era uma cópia em Meus projetos). */
export interface VersaoGuardada {
  id: string
  nome: string
  em: number
}

/** A lista das cópias de antes de um projeto, neste aparelho. */
export const chaveDasVersoesDoExplorador = (projectId: string) =>
  `sz:estudio:versoes-explorador:${projectId}`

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

function gravarCopias(projectId: string, copias: readonly VersaoGuardada[]): void {
  try {
    window.localStorage.setItem(chaveDasVersoesDoExplorador(projectId), JSON.stringify(copias))
  } catch {
    // Sem armazenamento: as cópias continuam em Meus projetos.
  }
}

/** O nome que a janela sugere: "Versão N", contando as que o projeto já tem. */
export function proximoNomeDeVersao(versions: readonly StudioBlockVersion[] | undefined): string {
  return `Versão ${(versions?.length ?? 0) + 1}`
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
  const project = useProjectStore((s) => javaScriptProject(s.project))
  const openProject = useStudioOpenProject()
  const projectId = project?.id ?? null
  const versoes = project?.blockVersions
  const [nome, setNome] = useState('')
  const [aviso, setAviso] = useState<string | null>(null)
  const [confirmar, setConfirmar] = useState<string | null>(null)
  const [copias, setCopias] = useState<VersaoGuardada[]>([])

  // Ao abrir: o nome sugerido e as cópias de antes que ainda existem em Meus projetos.
  // biome-ignore lint/correctness/useExhaustiveDependencies: o nome sugerido é lido só ao abrir
  useEffect(() => {
    if (!aberta || !projectId) return
    let vivo = true
    setAviso(null)
    setConfirmar(null)
    setNome(proximoNomeDeVersao(javaScriptProject(store.getState().project)?.blockVersions))
    const lista = lerVersoes(projectId)
    setCopias(lista)
    if (lista.length)
      void loadProjectSummariesByIds(lista.map((v) => v.id))
        .then((resumos) => {
          if (!vivo) return
          const existem = lista.filter((_, i) => resumos[i])
          if (existem.length !== lista.length) gravarCopias(projectId, existem)
          setCopias(existem)
        })
        .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [aberta, projectId])

  if (!projectId || !project) return null
  const fechar = () => ui.setState({ versoesAbertas: false })

  const guardar = async () => {
    // O que a criança acabou de encaixar entra na versão (as edições pendentes do editor).
    await flushProjectOperations(store, projectId).catch(() => undefined)
    const erro = store.getState().saveBlockVersion(nome || proximoNomeDeVersao(versoes))
    if (erro) {
      setAviso(erro)
      return
    }
    setAviso('Versão guardada no projeto.')
    setNome(proximoNomeDeVersao(javaScriptProject(store.getState().project)?.blockVersions))
  }

  const voltar = async (versao: StudioBlockVersion) => {
    await flushProjectOperations(store, projectId).catch(() => undefined)
    const erro = store.getState().restoreBlockVersion(versao.id)
    setConfirmar(null)
    if (erro) {
      setAviso(erro)
      return
    }
    setAviso(`Os blocos voltaram para "${versao.name}". Os de antes ficaram guardados.`)
  }

  const lista = [...(versoes ?? [])].reverse()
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
        <IconHistory />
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
            Guarde uma versão quando o jogo funcionar. Se uma mudança der errado, volte para a
            versão que funcionava: os blocos de agora ficam guardados também.
          </p>
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              void guardar()
            }}
          >
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-bold">
              Nome da versão
              <input
                type="text"
                value={nome}
                maxLength={60}
                onChange={(event) => setNome(event.target.value)}
                className="rounded-lg border border-sz-border bg-sz-surface px-2 py-1.5 font-normal"
              />
            </label>
            <button type="submit" className="sz-pro-btn sz-pro-btn--primary">
              Guardar esta versão
            </button>
          </form>
          {aviso ? (
            <p role="status" className="m-0 text-sm text-sz-fg-soft">
              {aviso}
            </p>
          ) : null}
          {lista.length === 0 ? (
            <p className="m-0 text-sm">Nenhuma versão guardada ainda.</p>
          ) : (
            <ul aria-label="Versões guardadas" className="m-0 flex list-none flex-col gap-2 p-0">
              {lista.map((versao) => (
                <li
                  key={versao.id}
                  className="flex flex-wrap items-center gap-3 rounded-lg border border-sz-border px-3 py-2"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold text-sm">{versao.name}</span>
                    <span className="block text-xs text-sz-fg-soft">
                      {quando(versao.createdAt)}
                    </span>
                  </span>
                  {confirmar === versao.id ? (
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-xs">Os blocos de agora ficam guardados.</span>
                      <button
                        type="button"
                        className="sz-pro-btn sz-pro-btn--sm sz-pro-btn--primary"
                        onClick={() => void voltar(versao)}
                      >
                        Voltar agora
                      </button>
                      <button
                        type="button"
                        className="sz-pro-btn sz-pro-btn--sm"
                        onClick={() => setConfirmar(null)}
                      >
                        Cancelar
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="sz-pro-btn sz-pro-btn--sm"
                      aria-label={`Voltar a ${versao.name}`}
                      onClick={() => setConfirmar(versao.id)}
                    >
                      Voltar a esta versão
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {copias.length ? (
            <section aria-label="Cópias guardadas antes" className="flex flex-col gap-2">
              <p className="m-0 text-xs font-bold text-sz-fg-soft">
                Cópias guardadas antes, em Meus projetos
              </p>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {[...copias].reverse().map((copia) => (
                  <li
                    key={copia.id}
                    className="flex items-center gap-3 rounded-lg border border-sz-border px-3 py-2"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{copia.nome}</span>
                      <span className="block text-xs text-sz-fg-soft">{quando(copia.em)}</span>
                    </span>
                    {openProject ? (
                      <button
                        type="button"
                        className="sz-pro-btn sz-pro-btn--sm"
                        aria-label={`Abrir ${copia.nome}`}
                        onClick={() => {
                          fechar()
                          openProject(copia.id)
                        }}
                      >
                        Abrir
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </Modal>
    </>
  )
}
