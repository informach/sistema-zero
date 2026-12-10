import type { ExtensionHat, HatExtensionAreaSet } from '../../blockly/extensionAreaSet'
import {
  CENA_BLOCK_PREFIX,
  CENA_EXTENSION_ID,
  CENA_HAT_TYPES,
  cenaBlockType,
  cenaHat,
  cenaHatArgParts,
} from './catalog'
import { buildCenaScene, cenaActorsInScripts, cenaScriptFromHat, inCenaScript } from './codec'
import type { CenaScene, CenaScript } from './ir'
import { cenaStageToData, settleCenaStageData } from './stage'

/** Os programas dos chapéus que fecham (chapéu com campo mal formado fica de fora). */
function scriptsOf(hats: readonly ExtensionHat[]): CenaScript[] {
  return hats.flatMap((hat): CenaScript[] => {
    const script = cenaScriptFromHat(hat.frame, hat.fields, hat.body, hat.id)
    return script ? [script] : []
  })
}

/** A chave dos dados do palco no estado salvo do Blockly. */
export const CENA_STAGE_DATA_KEY = 'szCenaViva'

/**
 * Os "Quando…" da Cena Viva como raízes de extensão (chapéus, `extensionAreaSet.ts`): cada chapéu
 * é o começo de um programa, quantos a criança quiser, e todos viram UMA cena (`cv:scene`) na
 * seção "start" da IR, junto com o palco. Chapéu que não fecha (campo mal formado) fica de fora,
 * como um bloco solto.
 */
export const CENA_HAT_SET: HatExtensionAreaSet = {
  kind: 'hats',
  extensionId: CENA_EXTENSION_ID,
  blockPrefix: CENA_BLOCK_PREFIX,
  frames: CENA_HAT_TYPES,
  data: { key: CENA_STAGE_DATA_KEY },
  toStatement(hats, data) {
    return buildCenaScene(scriptsOf(hats), data)
  },
  settle: (hats, data) => settleCenaStageData(data, cenaActorsInScripts(scriptsOf(hats))),
  fromStatement(statement) {
    if (statement.type !== 'cv:scene') return null
    const scene = statement as CenaScene
    const hats = scene.scripts.flatMap((script) => {
      const entry = cenaHat(script.quando)
      if (!entry) return []
      const fields: Record<string, string> = { QUEM: script.quem }
      cenaHatArgParts(entry).forEach((part, index) => {
        fields[part.name] = script.com[index] ?? ''
      })
      return [{ frame: cenaBlockType(entry), id: script.__id, fields, body: script.body }]
    })
    return { hats, data: cenaStageToData(scene.stage) }
  },
  inHat: (_hat, run) => inCenaScript(run),
}
