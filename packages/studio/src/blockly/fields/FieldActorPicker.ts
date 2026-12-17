import * as Blockly from 'blockly/core'
import type { ProjectAsset } from '#core'
import { miniaturasDosModelos } from '../../three/modelThumbnails'
import {
  type ActorPickerOption,
  actorPickerOptions,
  isActorPickerValue,
} from './actorPickerSources'

/**
 * Campo de ATOR (`field_actor_picker`): quem faz, mostrado SÓ pela miniatura do personagem, para
 * quem ainda não lê. É o menu com imagem do próprio Blockly (cada opção é uma figura de cerca de
 * 52 px), com as opções vindas da fonte registrada pela extensão (`actorPickerSources.ts`).
 *
 * O valor continua uma string (o nome do desenho ou `pronta:<id>`), então IR, round-trip e
 * serialização são os de um campo de texto. Um valor que a fonte não lista agora (o desenho
 * ainda não chegou, ou saiu do elenco) é preservado e aparece com a figura de "quem?".
 */
interface ActorWorkspace {
  __szAssets?: () => ProjectAsset[]
  targetWorkspace?: ActorWorkspace | null
}

interface ActorFieldConfig extends Blockly.FieldDropdownFromJsonConfig {
  value?: string
  source?: string
  size?: number
}

/** A figura de quem ainda não está no elenco: um ponto de interrogação num círculo. */
const UNKNOWN_ACTOR_SRC = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#ffffff" fill-opacity=".35" stroke="#ffffff" stroke-width="3"/><path d="M18 19a6 6 0 1 1 9 5c-2 1-3 2-3 4v1M24 34v1" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/></svg>',
)}`

const DEFAULT_ACTOR_SIZE = 40

/**
 * Os campos presos a um bloco. Quando a miniatura de um modelo 3D fica pronta (a peça do Molda,
 * desenhada pelo three.js uma vez), cada um refaz a figura do valor de agora: sem isso o cubo de
 * espera ficava no bloco até a criança mexer nele.
 */
const liveFields = new Set<FieldActorPicker>()
let stopListening: (() => void) | null = null

function refreshLiveFields(): void {
  for (const field of [...liveFields]) {
    const block = field.getSourceBlock()
    if (!block || block.isDeadOrDying()) {
      liveFields.delete(field)
      continue
    }
    const value = field.getValue()
    if (typeof value === 'string') field.refreshPicture(value)
  }
}

export class FieldActorPicker extends Blockly.FieldDropdown {
  // ⚠️ `size` e `source` não: o `Blockly.Field` já tem `size` (a medida do campo na tela).
  private readonly actorSource: string | undefined
  private readonly thumbSize: number
  /** O valor que está entrando (a lista refeita precisa incluí-lo, mesmo fora do elenco). */
  private incoming: string | undefined

  static override fromJson(options: ActorFieldConfig): FieldActorPicker {
    return new FieldActorPicker(
      typeof options.value === 'string' ? options.value : '',
      options.source,
      typeof options.size === 'number' ? options.size : DEFAULT_ACTOR_SIZE,
    )
  }

  constructor(value: string, source: string | undefined, size: number) {
    // O gerador lê `this` (o campo) na hora: o elenco muda enquanto a criança monta a cena.
    super(function (this: Blockly.FieldDropdown) {
      return (this as FieldActorPicker).menuOptions()
    })
    this.actorSource = source
    this.thumbSize = size
    // ⚠️ O `FieldDropdown` gerou e guardou as opções dentro do `super()`, quando ainda não havia
    // fonte (só a figura de "quem?"). Refaz com a fonte e escolhe o valor: sem nada no JSON, o
    // primeiro da fonte (nunca um ator inventado).
    const options = this.getOptions(false)
    const initial = isActorPickerValue(value) ? value : (options[0]?.[1] ?? '')
    if (initial === this.getValue()) this.doValueUpdate_(initial)
    else this.setValue(initial)
  }

  /**
   * A figura mostrada é a do valor de AGORA: o elenco pode ter mudado desde a última vez (um
   * desenho novo do Pinta, o bloco que acabou de sair da paleta), e o Blockly procura a opção
   * escolhida na lista guardada. Refazer a lista antes mantém figura e valor juntos.
   */
  protected override doValueUpdate_(newValue: string): void {
    if (this.thumbSize !== undefined) {
      this.incoming = newValue
      try {
        this.getOptions(false)
      } finally {
        this.incoming = undefined
      }
    }
    super.doValueUpdate_(newValue)
  }

  /** Preso ao bloco, o campo já enxerga o workspace (e os desenhos do projeto): refaz a figura. */
  override setSourceBlock(block: Blockly.Block): void {
    super.setSourceBlock(block)
    const value = this.getValue()
    if (typeof value === 'string') this.doValueUpdate_(value)
    liveFields.add(this)
    stopListening ??= miniaturasDosModelos.aoFicarPronta(refreshLiveFields)
  }

  override dispose(): void {
    liveFields.delete(this)
    if (liveFields.size === 0) {
      stopListening?.()
      stopListening = null
    }
    super.dispose()
  }

  /** Refaz a figura do valor (a miniatura de um modelo ficou pronta) e redesenha o campo. */
  refreshPicture(value: string): void {
    this.doValueUpdate_(value)
    if (this.getSourceBlock()?.rendered) this.forceRerender()
  }

  /** As opções da fonte, sempre com o valor atual entre elas (nada se perde ao abrir). */
  private menuOptions(): Blockly.MenuOption[] {
    const options = this.sourceOptions()
    const current = this.incoming ?? this.getValue()
    const listed = options.some((option) => option.value === current)
    const all: ActorPickerOption[] =
      isActorPickerValue(current) && !listed
        ? [...options, { value: current, label: 'quem?', src: UNKNOWN_ACTOR_SRC }]
        : [...options]
    if (all.length === 0) all.push({ value: 'pronta:quem', label: 'quem?', src: UNKNOWN_ACTOR_SRC })
    // ⚠️ O Blockly chama o gerador já no construtor, antes de `size` existir.
    const size = this.thumbSize ?? DEFAULT_ACTOR_SIZE
    return all.map((option) => [
      { src: option.src, width: size, height: size, alt: option.label },
      option.value,
    ])
  }

  private sourceOptions(): readonly ActorPickerOption[] {
    const own = this.getSourceBlock()?.workspace as unknown as ActorWorkspace | undefined
    // Na paleta, o bloco mora no workspace da gaveta: a fonte lê o do projeto (o principal).
    const workspace = own?.targetWorkspace ?? own
    const current = this.incoming ?? this.getValue()
    return actorPickerOptions(this.actorSource, {
      workspace,
      assets: workspace?.__szAssets?.() ?? [],
      ...(typeof current === 'string' ? { current } : {}),
    })
  }

  /**
   * Aceita qualquer nome de ator bem formado, mesmo fora do elenco de agora. Uma opção que é ação
   * ("gravar uma fala") nunca vira valor, venha de onde vier (carregar, colar, a Ponte): só a
   * escolha no menu a dispara (`onItemSelected_`).
   */
  protected override doClassValidation_(newValue?: string): string | null {
    if (!isActorPickerValue(newValue)) return null
    if (this.thumbSize !== undefined && this.actionFor(newValue)) return null
    return newValue
  }

  /** A criança escolheu no menu: uma ação roda, e o campo guarda o que ela escolher depois. */
  protected override onItemSelected_(menu: Blockly.Menu, menuItem: Blockly.MenuItem): void {
    const value = menuItem.getValue()
    const action = typeof value === 'string' ? this.actionFor(value) : undefined
    if (!action) {
      super.onItemSelected_(menu, menuItem)
      return
    }
    action((chosen) => {
      if (isActorPickerValue(chosen) && !this.getSourceBlock()?.isDisposed()) this.setValue(chosen)
    })
  }

  private actionFor(value: string): ActorPickerOption['action'] {
    return this.sourceOptions().find((option) => option.value === value && option.action)?.action
  }
}

let registered = false

/** Registra o campo customizado uma única vez (idempotente). */
export function registerFieldActorPicker(): void {
  if (registered) return
  Blockly.fieldRegistry.register('field_actor_picker', FieldActorPicker)
  registered = true
}
