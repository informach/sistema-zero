/**
 * A aba "Jogar junto" da criança (MP-45, prancha "Estúdio: aba Jogar junto" da proposta aprovada em
 * 23/12/2026): a mesma seção da sala online da equipe, com o texto da criança, sem o laboratório de
 * quatro telas. Só monta quando o host liberou as salas da criança e passou o adaptador; quem decide
 * se a sala abre é o servidor (o direito do editor, a chave dos pais e o limite do dia).
 *
 * Multiplayer na escola (prancha "Aluno: aba Jogar com a turma"): no Estúdio da aula do tablet, a
 * mesma seção na variante da escola, sem convite; a sala aparece para os colegas da turma.
 */
import { STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION } from '@sistemazero/core/studio/project-format'
import type { JSX } from 'react'
import { Button } from '#ui'
import { installExtension } from '../../../state/extensionsAdapter'
import { useProjectStore, useProjectStoreApi } from '../../../state/projectStore'
import { useStudioMultiplayerSchool } from '../../../studio/multiplayer-lab'
import { useStudioMultiplayerOnline } from '../../../studio/multiplayer-online'
import { useStudioExecution } from '../../../studio/observation'
import { findExtension } from '../../index'
import { simulatorCopy } from '../simulator/panelCopy'
import { labSupport } from './labInputs'
import { OnlineRoomSection } from './OnlineRoomSection'
import { playWithClassText } from './playTogetherCopy'

const t = simulatorCopy('pt-BR')

/**
 * Na escola, o Estúdio da aula não tem a loja de extensões: a aba "Jogar com a turma" oferece pôr o
 * Multiplayer no jogo JavaScript cujo motor abre a sala online (o mesmo complemento que a criança
 * põe pela loja em casa). Outro motor, a frase de sempre. ⚠️ Só o documento do formato atual (3)
 * compila as regras no servidor (`compileMultiplayerProject` lê o `StudioProjectDocument`): o jogo
 * do formato antigo (2) não ganha o botão, porque a sala dele nunca abriria.
 */
function SchoolInstall(): JSX.Element {
  const store = useProjectStoreApi()
  const author = useStudioExecution().editingAccess === 'author'
  const installable = useProjectStore((s) =>
    s.project && s.project.formatVersion === STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION
      ? labSupport({
          ...s.project,
          installedExtensions: [...(s.project.installedExtensions ?? []), { id: 'multiplayer' }],
        }).ok
      : false,
  )
  return (
    <section
      className="flex flex-col gap-2 rounded-2xl border-2 border-sz-border p-3"
      aria-label={playWithClassText('section')}
      data-multiplayer-school-install=""
    >
      <h3 className="m-0 text-sm font-bold text-sz-fg">{playWithClassText('title')}</h3>
      <p className="m-0 text-xs leading-snug">
        {installable ? playWithClassText('install.text') : t('online.problem.engine')}
      </p>
      {installable ? (
        <div>
          <Button
            size="sm"
            disabled={!author}
            onClick={() => {
              const multiplayer = findExtension('multiplayer')
              if (multiplayer) installExtension(multiplayer, store)
            }}
          >
            {playWithClassText('install.action')}
          </Button>
        </div>
      ) : null}
    </section>
  )
}

export function PlayTogetherPanel(): JSX.Element | null {
  const online = useStudioMultiplayerOnline()
  const school = useStudioMultiplayerSchool()
  // Primitivo no seletor: um objeto novo a cada leitura faria o painel renderizar sem parar.
  const supported = useProjectStore((s) => (s.project ? labSupport(s.project).ok : false))
  const installed = useProjectStore((s) =>
    Boolean(s.project?.installedExtensions?.some((extension) => extension.id === 'multiplayer')),
  )
  if (!online) return null
  if (school && !installed)
    return (
      <div className="flex flex-col gap-3 text-sm" data-multiplayer-play-together="">
        <SchoolInstall />
      </div>
    )
  return (
    <div className="flex flex-col gap-3 text-sm" data-multiplayer-play-together="">
      <OnlineRoomSection
        online={online}
        supported={supported}
        variant={school ? 'school' : 'child'}
      />
    </div>
  )
}

export default PlayTogetherPanel
