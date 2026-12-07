import type { JSStatement } from '../ir/schema'

/**
 * Contrato das RAÍZES que uma extensão traz para o projeto. Módulo só de tipos (sem Blockly):
 * as extensões o implementam sem arrastar o editor para o catálogo do servidor.
 *
 * Há dois jeitos de uma extensão ter raízes próprias:
 * - **Áreas** (`kind: 'areas'`, o Jogo de Treino): molduras com um encaixe `CHILDREN`, uma de
 *   cada no projeto, oferecidas em 🗂️ Áreas do projeto, como as seis do núcleo.
 * - **Chapéus** (`kind: 'hats'`, a Cena Viva): blocos "Quando…" com os comandos encaixados
 *   EMBAIXO (`nextStatement`), que a criança usa quantas vezes quiser e que moram na paleta da
 *   própria extensão. Cada chapéu tem campos (quem faz, a cena…) que fazem parte do programa.
 *
 * Nos dois casos as raízes viram UM statement na seção "start" da IR, e as molduras seguem o
 * nome `sz_frame_<extensão>_<raiz>` para a conferência de estrutura do core contar os blocos.
 */
interface ExtensionRootSetBase {
  extensionId: string
  /** Prefixo dos blocos da extensão (comandos, não as raízes). */
  blockPrefix: string
  /** Os tipos das molduras (ou dos chapéus), na ordem de leitura. */
  frames: readonly string[]
}

export interface FixedExtensionAreaSet extends ExtensionRootSetBase {
  kind: 'areas'
  /** Os nomes das áreas que a criança vê (mesma ordem de `frames`). */
  labels: readonly string[]
  /** Junta o conteúdo das molduras (na ordem de `frames`) num statement da seção "start". */
  toStatement(children: readonly JSStatement[][]): JSStatement
  /** Reconhece o statement e devolve o conteúdo de cada moldura (ou null). */
  fromStatement(statement: JSStatement): JSStatement[][] | null
  /** Monta os blocos de uma moldura sabendo qual é (IR → blocos). */
  inFrame<T>(frame: string, run: () => T): T
}

/** Um chapéu como a IR o vê: o tipo, os campos e os comandos de baixo. */
export interface ExtensionHat {
  /** O tipo do chapéu (um dos `frames`). */
  frame: string
  /** O id do bloco, para o round-trip devolver o mesmo bloco. */
  id?: string
  /** Os campos do chapéu, pelo nome (ex.: `{ QUEM: 'pronta:gato' }`). */
  fields: Readonly<Record<string, string>>
  /** Os comandos encaixados embaixo, de cima para baixo. */
  body: JSStatement[]
}

/**
 * Dados do projeto que a extensão guarda FORA dos blocos (o palco: quem está em cena, onde cada
 * um começa). O Estúdio os põe no estado salvo do Blockly com um serializador registrado na chave
 * `key` (`blockly/extensionWorkspaceData.ts`), e eles viajam na IR junto com os chapéus. A
 * extensão recebe o valor cru em `toStatement` e é ela quem o valida.
 */
export interface ExtensionWorkspaceData {
  /** A chave do serializador no estado salvo do workspace. */
  key: string
}

/**
 * ⚠️ Regras dos chapéus:
 * - só CAMPOS, nenhum encaixe: a guarda de documento recusa um `sz_frame_*` com encaixe além de
 *   `CHILDREN` (`core/projectDocumentGuards.ts`), e a IR do chapéu (`ExtensionHat`) só leva campos;
 * - o `nextStatement` do chapéu usa um tipo de conexão PRÓPRIO da extensão: embaixo dele só entram
 *   os comandos dela. Os escopos de nomes (variáveis, parâmetros) do Estúdio não atravessam a
 *   pilha de um chapéu, e não precisam: a extensão não tem nomes.
 */
export interface HatExtensionAreaSet extends ExtensionRootSetBase {
  kind: 'hats'
  data?: ExtensionWorkspaceData
  /**
   * Junta os chapéus (na ordem de leitura do canvas) e os dados num statement da seção
   * "start". Só é chamada quando há chapéu ou dados.
   */
  toStatement(hats: readonly ExtensionHat[], data: unknown): JSStatement
  /**
   * Os dados assentados depois de ler os chapéus (ex.: a casa de quem um bloco acabou de citar),
   * para o workspace guardar e a leitura seguinte dar o MESMO palco. Undefined quando nada muda.
   */
  settle?(hats: readonly ExtensionHat[], data: unknown): unknown
  /** Reconhece o statement e devolve os chapéus e os dados (ou null). */
  fromStatement(statement: JSStatement): { hats: ExtensionHat[]; data?: unknown } | null
  /** Monta os blocos embaixo de um chapéu sabendo qual é (IR → blocos). */
  inHat<T>(hat: ExtensionHat, run: () => T): T
}

export type ExtensionAreaSet = FixedExtensionAreaSet | HatExtensionAreaSet
