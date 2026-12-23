import { isAgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { setOnDemandMountingForTests } from '../src/blockly/offscreenThreshold'

// A lista inicial carrega antes do editor. Guarde os parâmetros de demonstração
// aqui para a importação tardia do editor não lê-los depois do pushState.
const initialQuery = new URLSearchParams(window.location.search)
const band = initialQuery.get('faixa')
export const PLAYGROUND_PEDAGOGICAL_BAND = isAgeBand(band) ? band : null

// `&montagem=inteira` (lote 3, comparação de dois braços do `scripts/measure-classic-opening.mjs`):
// o projeto grande abre pelo caminho dos pequenos, sem a abertura adiada nem a montagem sob
// demanda. Pelo caminho RELATIVO, como o `?autosave-ms=`: é o mesmo módulo que o editor usa, e ele
// não importa nada. Sem o parâmetro, nada muda.
if (initialQuery.get('montagem') === 'inteira') setOnDemandMountingForTests(false)

export const PLAYGROUND_DEMO_MISSION = initialQuery.get('missao')
// `&blocos=todos`: a faixa sem o pacote essencial, com o catálogo inteiro da extensão (a foto de
// todos os blocos para conferir). Sem o parâmetro, a faixa libera só o pacote essencial.
export const PLAYGROUND_ALL_BLOCKS = initialQuery.get('blocos') === 'todos'
export const E2E_AUTOSAVE_MS = Number(initialQuery.get('autosave-ms'))

/** Reabrir uma criação de teste deve manter a faixa e o repertório escolhido. */
export function playgroundBandUrl(path: string): string {
  if (!PLAYGROUND_PEDAGOGICAL_BAND) return path
  const params = new URLSearchParams({ faixa: PLAYGROUND_PEDAGOGICAL_BAND })
  if (PLAYGROUND_ALL_BLOCKS) params.set('blocos', 'todos')
  return `${path}?${params}`
}

// `/aula?aula=<curso>/<aula>&bloco=<chave>`: monta o Estúdio de uma aula dos cursos gravados
// (ver `lessonHarness.tsx`). Sem o parâmetro, nada muda.
const aula = initialQuery.get('aula')
export const PLAYGROUND_LESSON =
  window.location.pathname === '/aula' && aula
    ? {
        aula,
        bloco: initialQuery.get('bloco'),
        // `&escala=2000`: repete os eventos do projeto até passar desse número de blocos (para o
        // perfil de escala, `e2e/classic-scale.spec.ts`). Sem ele, o projeto é o da aula.
        escala: Number(initialQuery.get('escala')) || 0,
        // `&forma=sequencia` (lote 3, conserto B): em vez de repetir eventos curtos, põe a escala
        // numa sequência ÚNICA de instruções no corpo do primeiro evento.
        forma:
          initialQuery.get('forma') === 'sequencia' ? ('sequencia' as const) : ('jogo' as const),
        // `&marca=1` (lote 3, "Procurar no programa"): um bloco com o texto "marca do fim" no corpo
        // do último evento repetido, lá na cauda que nasce sem desenho.
        marca: initialQuery.get('marca') === '1',
      }
    : null

// `?casca=1` (lote 3.2): a prévia do Clássico roda dentro da casca servida pelo próprio servidor
// do playground na OUTRA origem local (127.0.0.1 ⇄ localhost são sites diferentes). Só testes.
const outroHost = window.location.hostname === 'localhost' ? '127.0.0.1' : 'localhost'
export const PLAYGROUND_PREVIEW_SHELL_URL =
  initialQuery.get('casca') === '1'
    ? `${window.location.protocol}//${outroHost}:${window.location.port}/v1/classic-shell/1.html`
    : undefined

// `?multiplayer-lab=1`: o playground faz o papel do host da equipe e liga o laboratório do
// Multiplayer (a loja oferece o complemento oculto e o editor abre as quatro telas). Sem o
// parâmetro, o playground se comporta como o Estúdio dos alunos. Ver `src/studio/multiplayer-lab.ts`.
export const PLAYGROUND_MULTIPLAYER_LAB = initialQuery.get('multiplayer-lab') === '1'

// `?multiplayer-online=http://127.0.0.1:<porta>&pessoa=a` (junto com o laboratório): o ensaio da
// sala online no navegador liga o editor ao BFF de teste (`multiplayer/tests/e2e/online-stack.ts`)
// no lugar das rotas do app, como uma pessoa da equipe. Só endereços desta máquina.
/**
 * `?multiplayer-escola=<aula>.<bloco>&multiplayer-online=…&pessoa=a` (sem o laboratório): o ensaio do
 * Multiplayer na escola. O editor faz o papel do Estúdio da aula do tablet, com a aba "Jogar com a
 * turma" (`multiplayerRooms: 'school'`), e abre a sala pelo BFF do tablet do ensaio
 * (`/api/escola/salas`) com o rascunho daquele bloco da aula.
 */
function playgroundMultiplayerSchool(): {
  readonly lessonId: string
  readonly blockId: string
} | null {
  const raw = initialQuery.get('multiplayer-escola') ?? ''
  const match =
    /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/.exec(
      raw,
    )
  return match?.[1] && match[2] ? { lessonId: match[1], blockId: match[2] } : null
}
export const PLAYGROUND_MULTIPLAYER_SCHOOL = playgroundMultiplayerSchool()

function playgroundMultiplayerOnline(): { readonly base: string; readonly person: string } | null {
  const raw = initialQuery.get('multiplayer-online')
  const person = initialQuery.get('pessoa') ?? ''
  if (
    !(PLAYGROUND_MULTIPLAYER_LAB || PLAYGROUND_MULTIPLAYER_SCHOOL) ||
    !raw ||
    !/^[a-z]$/.test(person)
  )
    return null
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return null
  }
  if (url.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(url.hostname)) return null
  return { base: url.origin, person }
}
export const PLAYGROUND_MULTIPLAYER_ONLINE = playgroundMultiplayerOnline()
