import type { ProjectAsset } from '../../core/projectAssets'

/**
 * Quem pode aparecer no campo de ator (`field_actor_picker`): uma extensão registra uma FONTE
 * por chave (ex.: o elenco da Cena Viva), e o bloco cita a chave no JSON (`source`). O campo é
 * genérico; quem diz quem está em cena é a extensão.
 *
 * Módulo puro (sem Blockly): o catálogo de blocos do servidor importa a extensão sem o editor.
 */
export interface ActorPickerOption {
  /** O valor gravado no bloco (ex.: `pronta:gato` ou o nome de um desenho do projeto). */
  value: string
  /** O nome que o adulto lê (texto alternativo da miniatura e o que a voz diz). */
  label: string
  /** A miniatura, como endereço de imagem. */
  src: string
  /**
   * Uma AÇÃO em vez de um valor (ex.: "gravar uma fala"): escolhê-la chama a função e o campo
   * guarda o valor que ela devolver depois (ou continua com o que tinha).
   */
  action?: (choose: (value: string) => void) => void
}

/** O que a fonte recebe: o workspace do bloco e os materiais do projeto aberto. */
export interface ActorPickerContext {
  workspace: unknown
  assets: readonly ProjectAsset[]
  /**
   * O valor do campo agora: a fonte que esconde uma opção (o cenário tirado da fileira) mantém a
   * do bloco que já a usa, com a figura certa.
   */
  current?: string
}

export type ActorPickerSource = (context: ActorPickerContext) => readonly ActorPickerOption[]

const SOURCES = new Map<string, ActorPickerSource>()

/** Registra (ou troca) a fonte de uma chave. Idempotente. */
export function registerActorPickerSource(key: string, source: ActorPickerSource): void {
  SOURCES.set(key, source)
}

export function actorPickerOptions(
  key: string | undefined,
  context: ActorPickerContext,
): readonly ActorPickerOption[] {
  const source = key ? SOURCES.get(key) : undefined
  return source ? source(context) : []
}

/** Um valor de ator bem formado: um desenho do projeto ou uma arte pronta (`pronta:<id>`). */
export function isActorPickerValue(value: unknown): value is string {
  return typeof value === 'string' && /^(?:pronta:)?[a-z0-9][a-z0-9-]{0,47}$/.test(value)
}
