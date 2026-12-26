import type { StudioBlockVersion } from '@sistemazero/core/studio/block-versions'
import {
  AvisoCurto,
  AvisoDeFalha,
  Botao,
  BotaoDePainel,
  Campo,
  Janela,
  Linha,
  Lista,
} from '@sistemazero/ui/kids'
import { Check, FolderOpen, History, Undo2 } from 'lucide-react'
import { type JSX, useEffect, useState } from 'react'
import { cn, IconHistory } from '#ui'
import { javaScriptProject } from '../../core/editableProject'
import { loadProjectSummariesByIds } from '../../state/projectListStorage'
import { flushProjectOperations } from '../../state/projectOperations'
import { useProjectStore, useProjectStoreApi } from '../../state/projectStore'
import { useUIStore, useUIStoreApi } from '../../state/uiStore'
import { useStudioConfig } from '../../studio/config'
import { useStudioOpenProject } from '../../studio/open-project'
import { useTelaDoKids } from '../../studio/useTelaDoKids'
import { OuvirFrase } from '../OuvirFrase'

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
export function useTemVersoes(): boolean {
  const config = useStudioConfig()
  const blocosEmJavaScript = useProjectStore((s) => {
    const project = javaScriptProject(s.project)
    return project !== null && project.kind !== 'pro'
  })
  return (config.explorador || config.construtor) && config.extensions && blocosEmJavaScript
}

/** O botão "Versões" da barra. No Kids ele é da barra do design system. */
export function BotaoDasVersoes({ iconOnly = false }: { iconOnly?: boolean }): JSX.Element | null {
  const telaDoKids = useTelaDoKids()
  const ui = useUIStoreApi()
  const aberta = useUIStore((s) => s.versoesAbertas)
  if (!useTemVersoes()) return null
  const abrir = () => ui.setState({ versoesAbertas: true })
  if (telaDoKids)
    return (
      <BotaoDePainel emPe icone={History} aberto={aberta} onClick={abrir} data-sz-versoes="">
        Versões
      </BotaoDePainel>
    )
  return (
    <button
      type="button"
      onClick={abrir}
      aria-label={iconOnly ? 'Versões' : undefined}
      title={iconOnly ? 'Versões' : undefined}
      className={cn('sz-bar-pill sz-bar-pill--soft', iconOnly && 'sz-bar-pill--icon')}
      data-sz-versoes=""
    >
      <IconHistory />
      {!iconOnly ? <span>Versões</span> : null}
    </button>
  )
}

/** A janela das versões. A barra a monta uma vez; quem abre é o `versoesAbertas` da instância. */
export function JanelaDasVersoes(): JSX.Element | null {
  const aberta = useUIStore((s) => s.versoesAbertas)
  return useTemVersoes() && aberta ? <Versoes /> : null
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

const COMO_USAR =
  'Guarde uma versão quando o jogo funcionar. Se uma mudança der errado, volte para a versão que funcionava: os blocos de agora ficam guardados também.'

function Versoes(): JSX.Element | null {
  const ui = useUIStoreApi()
  const store = useProjectStoreApi()
  const project = useProjectStore((s) => javaScriptProject(s.project))
  const openProject = useStudioOpenProject()
  const projectId = project?.id ?? null
  const versoes = project?.blockVersions
  const [nome, setNome] = useState(() => proximoNomeDeVersao(versoes))
  const [aviso, setAviso] = useState<{ texto: string; falhou?: boolean } | null>(null)
  const [confirmar, setConfirmar] = useState<string | null>(null)
  const [copias, setCopias] = useState<VersaoGuardada[]>([])

  // As cópias de antes que ainda existem em Meus projetos.
  useEffect(() => {
    if (!projectId) return
    let vivo = true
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
  }, [projectId])

  if (!projectId || !project) return null
  const fechar = () => ui.setState({ versoesAbertas: false })

  const guardar = async () => {
    // O que a criança acabou de encaixar entra na versão (as edições pendentes do editor).
    await flushProjectOperations(store, projectId).catch(() => undefined)
    const erro = store.getState().saveBlockVersion(nome || proximoNomeDeVersao(versoes))
    if (erro) {
      setAviso({ texto: erro, falhou: true })
      return
    }
    setAviso({ texto: 'Versão guardada no projeto.' })
    setNome(proximoNomeDeVersao(javaScriptProject(store.getState().project)?.blockVersions))
  }

  const voltar = async (versao: StudioBlockVersion) => {
    await flushProjectOperations(store, projectId).catch(() => undefined)
    const erro = store.getState().restoreBlockVersion(versao.id)
    setConfirmar(null)
    setAviso(
      erro
        ? { texto: erro, falhou: true }
        : {
            texto: `Os blocos voltaram para "${versao.name}". Os de antes ficaram guardados.`,
          },
    )
  }

  const lista = [...(versoes ?? [])].reverse()
  return (
    <Janela
      aEsquerda
      titulo="Versões do projeto"
      ouvir={<OuvirFrase texto={`Versões do projeto. ${COMO_USAR}`} />}
      frase={COMO_USAR}
      onFechar={fechar}
      className="sz-versoes"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void guardar()
        }}
      >
        <Campo
          rotulo="Nome da versão"
          value={nome}
          maxLength={60}
          autoComplete="off"
          onChange={(event) => setNome(event.target.value)}
          lado={
            <Botao type="submit" papel="terminar" icone={Check}>
              Guardar esta versão
            </Botao>
          }
        />
      </form>
      {aviso?.falhou ? <AvisoDeFalha>{aviso.texto}</AvisoDeFalha> : null}
      {aviso && !aviso.falhou ? <AvisoCurto>{aviso.texto}</AvisoCurto> : null}
      {lista.length === 0 ? (
        <p className="kz-apoio">Nenhuma versão guardada ainda.</p>
      ) : (
        <Lista>
          {lista.map((versao) => (
            <Linha
              key={versao.id}
              icone={History}
              nome={versao.name}
              frase={
                confirmar === versao.id
                  ? 'Os blocos de agora ficam guardados.'
                  : quando(versao.createdAt)
              }
              lado={
                confirmar === versao.id ? (
                  <span className="kz-acoes">
                    <Botao papel="outro" icone={Undo2} onClick={() => void voltar(versao)}>
                      Voltar agora
                    </Botao>
                    <Botao papel="outro" icone={null} onClick={() => setConfirmar(null)}>
                      Cancelar
                    </Botao>
                  </span>
                ) : (
                  <Botao
                    papel="outro"
                    icone={Undo2}
                    aria-label={`Voltar a ${versao.name}`}
                    onClick={() => setConfirmar(versao.id)}
                  >
                    Voltar a esta versão
                  </Botao>
                )
              }
            />
          ))}
        </Lista>
      )}
      {copias.length ? (
        <>
          <h3 className="kz-nome">Cópias guardadas antes, em Meus projetos</h3>
          <Lista>
            {[...copias].reverse().map((copia) => (
              <Linha
                key={copia.id}
                icone={FolderOpen}
                cor="cinza"
                nome={copia.nome}
                frase={quando(copia.em)}
                lado={
                  openProject ? (
                    <Botao
                      papel="outro"
                      icone={FolderOpen}
                      aria-label={`Abrir ${copia.nome}`}
                      onClick={() => {
                        fechar()
                        openProject(copia.id)
                      }}
                    >
                      Abrir
                    </Botao>
                  ) : null
                }
              />
            ))}
          </Lista>
        </>
      ) : null}
    </Janela>
  )
}
