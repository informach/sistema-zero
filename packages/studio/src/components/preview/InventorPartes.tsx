import { type JSX, useEffect, useId, useRef, useState } from 'react'
import { javaScriptProject } from '../../core/editableProject'
import { useProjectStore, useProjectStoreApi } from '../../state/projectStore'
import { useUIStore, useUIStoreApi } from '../../state/uiStore'
import { useStudioConfig } from '../../studio/config'
import { INVENTOR_COPY } from '../inventor/inventorCopy'

const C = INVENTOR_COPY.partes

/** O estado de uma parte do projeto, na ordem em que a criança avança. */
export const ESTADOS_DA_PARTE = ['todo', 'testing', 'done'] as const
export type EstadoDaParte = (typeof ESTADOS_DA_PARTE)[number]

export interface ParteDoProjeto {
  nome: string
  estado: EstadoDaParte
  /** Os ids das raízes das pilhas da parte ("Testar só esta parte"). Ids órfãos são tolerados. */
  pilhas: string[]
}

/** Quantas pilhas uma parte guarda. */
export const PILHAS_MAX = 20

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
          ? [
              {
                nome: item.nome.trim().slice(0, NOME_DA_PARTE_MAX),
                estado: item.estado,
                pilhas: Array.isArray(item.pilhas)
                  ? [
                      ...new Set(
                        (item.pilhas as unknown[]).filter(
                          (id): id is string => typeof id === 'string' && id.length <= 64,
                        ),
                      ),
                    ].slice(0, PILHAS_MAX)
                  : [],
              },
            ]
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
  const campo = useId()
  const projectId = useProjectStore((s) => s.project?.id ?? null)
  const projetos = useProjectStoreApi()
  const ui = useUIStoreApi()
  const trialRun = useUIStore((s) => s.trialRun)
  const [aviso, setAviso] = useState<string | null>(null)
  const acendeu = useRef(false)
  // As pilhas da parte em teste ficam acesas na bancada (só aparência).
  useEffect(() => {
    const ids = trialRun && trialRun.projectId === projectId ? trialRun.rootIds : []
    // Baixado só quando há o que acender (o Blockly das pilhas fica fora da abertura).
    if (!ids.length && !acendeu.current) return
    acendeu.current = ids.length > 0
    void import('../../blockly/pilhaDaParte').then(({ acenderPilhas }) => acenderPilhas(ids))
  }, [trialRun, projectId])
  // Sair do Estúdio (ou trocar de projeto) volta ao jogo inteiro.
  useEffect(
    () => () => {
      if (ui.getState().trialRun) ui.setState({ trialRun: null })
    },
    [ui],
  )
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
    guardar([...partes, { nome, estado: 'todo', pilhas: [] }])
    setNova('')
  }
  const feitas = partes.filter((parte) => parte.estado === 'done').length
  const emTeste = trialRun && trialRun.projectId === projectId ? trialRun : null
  const porPilha = async (index: number) => {
    const { pilhaEscolhida } = await import('../../blockly/pilhaDaParte')
    const pilha = pilhaEscolhida()
    if (!pilha) return setAviso(C.semPilha)
    const parte = partes[index]
    if (!parte || parte.pilhas.includes(pilha.id) || parte.pilhas.length >= PILHAS_MAX) return
    setAviso(C.pilhaPosta(pilha.titulo, parte.nome))
    guardar(
      partes.map((item, i) =>
        i === index ? { ...item, pilhas: [...item.pilhas, pilha.id] } : item,
      ),
    )
  }
  const testar = async (parte: ParteDoProjeto) => {
    const { scriptDoTeste } = await import('../../preview/trialRun')
    const teste = scriptDoTeste(javaScriptProject(projetos.getState().project), parte.pilhas)
    if ('motivo' in teste) return setAviso(C.semTeste[teste.motivo])
    setAviso(null)
    ui.setState({ trialRun: { projectId, parte: parte.nome, rootIds: parte.pilhas } })
  }

  return (
    <div
      className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-sz-border bg-sz-panel px-3 py-2"
      data-sz-inventor-partes=""
    >
      <span className="text-xs font-bold text-sz-fg-soft">{C.titulo}</span>
      <ul className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0">
        {partes.map((parte, index) => (
          <li key={parte.nome} className="flex items-center gap-0.5">
            <button
              type="button"
              className="sz-pro-btn sz-pro-btn--sm"
              data-estado={parte.estado}
              aria-label={C.avancar(parte.nome, C.estado[parte.estado])}
              onClick={() =>
                guardar(
                  partes.map((item, i) =>
                    i === index ? { ...item, estado: proximoEstado(item.estado) } : item,
                  ),
                )
              }
            >
              <span>{parte.nome}</span>
              <span className="text-xs text-sz-fg-soft">· {C.estado[parte.estado]}</span>
            </button>
            <button
              type="button"
              className="sz-pro-btn sz-pro-btn--sm"
              aria-label={C.porPilha(parte.nome)}
              title={C.porPilha(parte.nome)}
              onClick={() => void porPilha(index)}
            >
              +{parte.pilhas.length ? ` ${parte.pilhas.length}` : ''}
            </button>
            {parte.pilhas.length ? (
              <button
                type="button"
                className="sz-pro-btn sz-pro-btn--sm"
                aria-pressed={emTeste?.parte === parte.nome}
                onClick={() => void testar(parte)}
              >
                {C.testar(parte.nome)}
              </button>
            ) : null}
            <button
              type="button"
              className="sz-pro-btn sz-pro-btn--sm"
              aria-label={C.tirar(parte.nome)}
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
            {C.nova}
          </label>
          <input
            id={campo}
            value={nova}
            maxLength={NOME_DA_PARTE_MAX}
            placeholder={C.exemplo}
            onChange={(event) => setNova(event.target.value)}
            className="h-8 w-40 rounded-md border border-sz-border bg-sz-bg px-2 text-sm text-sz-fg"
          />
          <button type="submit" className="sz-pro-btn sz-pro-btn--sm" disabled={!nova.trim()}>
            {C.por}
          </button>
        </form>
      ) : null}
      {partes.length ? (
        <span className="ml-auto text-xs text-sz-fg-soft">{C.conta(feitas, partes.length)}</span>
      ) : null}
      {emTeste ? (
        <p
          role="status"
          data-sz-inventor-teste-da-parte=""
          className="m-0 flex w-full flex-wrap items-center gap-2 rounded-md bg-[#eee8fd] px-2 py-1 text-sm font-bold text-[#4b2a9a]"
        >
          {C.testando(emTeste.parte)}
          <button
            type="button"
            className="sz-pro-btn sz-pro-btn--sm"
            onClick={() => ui.setState({ trialRun: null })}
          >
            {C.voltar}
          </button>
        </p>
      ) : aviso ? (
        <p role="status" className="m-0 w-full text-xs text-sz-fg-soft">
          {aviso}
        </p>
      ) : null}
    </div>
  )
}
