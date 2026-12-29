import { MULTIPLAYER_AUTHORING_VERSION } from '@sistemazero/core/multiplayer/compiler-contract'
import {
  type OfficialPlayTarget,
  officialPlayTarget,
} from '@sistemazero/multiplayer-client/export-launcher'
import type { EditableStudioProject } from '../core/editableProject'
import { assertMultiplayerRecord } from '../core/multiplayerProject'
import { projectPublicationId } from '../core/projectPublication'
import { multiplayerExportRuntime } from '../official-extensions/multiplayer/exportCopy'
import {
  MULTIPLAYER_EXPORT_MANIFEST_PATH,
  MULTIPLAYER_EXPORT_README_PATH,
  type MultiplayerExport,
  type MultiplayerExportPublication,
} from './multiplayerExportFiles'

/**
 * A exportação web de um projeto com Multiplayer (MP-50). A cópia leva as fontes como estão, o
 * manifesto da partida e o runtime da cópia (`exportCopy.ts`), que mostra a dependência online e
 * abre só o player oficial da publicação. Nenhum bilhete, sala, convite, segredo ou endereço da
 * borda entra no pacote; a cópia não vira publicação, não pede nada ao servidor e não mexe na cota
 * de quem criou. Quem decide se a partida abre é a plataforma, na hora, pela regra de hospedagem
 * de agora (MP-26), com a sessão de quem joga.
 *
 * Carregado sob demanda, só quando o projeto tem o Multiplayer.
 */

/** Onde a publicação mora: o id do link do Mural e a origem do app em que o Estúdio está aberto. */
export interface MultiplayerPublicationBinding {
  readonly playId: string | undefined
  readonly origin: string | undefined
}

export function hasMultiplayerCompanion(project: {
  readonly installedExtensions: readonly { readonly id: string }[]
}): boolean {
  return project.installedExtensions.some((extension) => extension.id === 'multiplayer')
}

/** O vínculo da cópia: o player oficial só quando a origem é oficial e o projeto está no Mural. */
export function multiplayerPublicationBinding(
  project: EditableStudioProject,
  publication: MultiplayerExportPublication,
): MultiplayerPublicationBinding {
  return {
    playId: publication.playId ?? projectPublicationId(project),
    origin: publication.platformOrigin,
  }
}

function readme(target: OfficialPlayTarget | null): string {
  return [
    'Multiplayer nesta cópia do jogo',
    '',
    'Este jogo foi feito para jogar junto com até quatro pessoas pela internet. A partida online',
    'acontece no Sistema Zero: esta cópia abre sem ela e não fala com o servidor das salas.',
    '',
    target
      ? `Para jogar junto, abra o jogo no Sistema Zero: ${target.url}`
      : 'Para jogar junto, publique o jogo no Mural do Sistema Zero e jogue por lá.',
    'O Sistema Zero confere, na hora, se o jogo pode abrir a partida online. Esta cópia não guarda',
    'permissão nenhuma nem senha da plataforma.',
    '',
    'Para testar com quatro telas no mesmo computador, use o laboratório do Multiplayer no Estúdio.',
    '',
    'O arquivo manifesto.json diz qual motor e quais regras esta cópia leva. As regras do servidor',
    'continuam no seu código (script.js ou a pasta src).',
    '',
  ].join('\n')
}

/**
 * Os arquivos da cópia. O manifesto leva a configuração conferida do projeto (motor, mínimo de
 * jogadores, hash das regras e o manifesto da compilação, quando houver) e o player oficial.
 */
export async function buildMultiplayerExport(input: {
  readonly project: EditableStudioProject
  readonly publicationBinding: MultiplayerPublicationBinding
}): Promise<MultiplayerExport> {
  const { project, publicationBinding } = input
  if (!hasMultiplayerCompanion(project))
    throw new Error('Este projeto não tem o Multiplayer para exportar.')
  const record = project.multiplayer ? await assertMultiplayerRecord(project.multiplayer) : null
  const target = officialPlayTarget(publicationBinding.origin, publicationBinding.playId)
  const manifest = {
    formatVersion: 1,
    multiplayer: {
      authoringVersion: MULTIPLAYER_AUTHORING_VERSION,
      engine: record?.engine ?? null,
      minimumPlayers: record?.minimumPlayers ?? null,
      rulesHash: record?.rulesHash ?? null,
      manifest: record?.manifest ?? null,
    },
    online: {
      where: 'platform',
      player: target?.url ?? null,
    },
  }
  return {
    runtime: multiplayerExportRuntime(target),
    target,
    files: {
      [MULTIPLAYER_EXPORT_MANIFEST_PATH]: `${JSON.stringify(manifest, null, 2)}\n`,
      [MULTIPLAYER_EXPORT_README_PATH]: readme(target),
    },
  }
}
