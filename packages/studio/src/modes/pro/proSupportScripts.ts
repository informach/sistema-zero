/**
 * Os arquivos de apoio da plataforma que a conversão para o Pro escreve em `public/`
 * (`export/fileMap.ts`): as teclas, o som e a fonte do jogo. Só contam como plataforma quando são,
 * byte a byte, os de hoje; alterados, são código do autor (MP-50: a regra da página da partida e a
 * prova de ausência de uso do Multiplayer).
 */
import {
  GAME_UI_FONT_IDS,
  GAME_UI_FONTS,
  gameUiFontBootstrapScript,
} from '../../official-extensions/gameUiFont'
import { buildAudioRuntime } from '../../preview/audioBridge'
import { buildInputRuntime } from '../../preview/inputBridge'

export const PRO_SUPPORT_SCRIPTS = ['sz-input.js', 'sz-audio.js', 'sz-font.js'] as const
export type ProSupportScript = (typeof PRO_SUPPORT_SCRIPTS)[number]

/** Os textos de hoje (a fonte pode ser qualquer uma das embutidas). */
export function proSupportTexts(): Readonly<Record<ProSupportScript, ReadonlySet<string>>> {
  return {
    'sz-input.js': new Set([buildInputRuntime()]),
    'sz-audio.js': new Set([buildAudioRuntime()]),
    'sz-font.js': new Set(
      GAME_UI_FONT_IDS.map((id) => gameUiFontBootstrapScript(GAME_UI_FONTS[id].family, id)),
    ),
  }
}

/** Um arquivo de apoio em `public/` igual ao que a conversão escreve hoje. */
export function isIntactProSupportScript(path: string, content: string): boolean {
  const name = PRO_SUPPORT_SCRIPTS.find((candidate) => `public/${candidate}` === path)
  return name !== undefined && proSupportTexts()[name].has(content)
}
