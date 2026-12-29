/**
 * A oficina original no Kids: a moldura, a barra e os instrumentos são as peças da plataforma, com
 * tudo o que ela já fazia. O desenho confere-se em navegador (`galerias-de-verdade-browser`).
 */
import { describe, expect, test } from 'bun:test'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { structuredBytes } from '../../../core/structuredBytes'
import { createSceneProject } from '../../../scene/createProject'
import type { MoldaSceneDocument } from '../../../scene/document'
import { createDocumentEditorStore } from '../../../state/editorStore'
import { sceneViewportProbe } from '../../../testing/sceneViewportProbe'
import type { SceneExitMode } from './SceneExitControl'
import { SceneWorkshop } from './SceneWorkshop'

async function abrir({ naAula = false } = {}) {
  const editor = createDocumentEditorStore<MoldaSceneDocument>({
    asset: createSceneProject({ kind: 'empty', name: 'casa-da-arvore' }),
    sizeOf: structuredBytes,
    persistence: { save: async () => {} },
    autosaveMs: 60_000,
  })
  const probe = sceneViewportProbe()
  const saidas: SceneExitMode[] = []
  render(
    <PecasDoKids>
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', 'realizador')}>
        <SceneWorkshop
          editor={editor}
          viewportFactory={probe.factory}
          onExit={naAula ? undefined : (modo) => saidas.push(modo)}
        />
      </CreatorPresentationProvider>
    </PecasDoKids>,
  )
  await waitFor(() => expect(probe.ports.length > 0).toBe(true))
  return { editor, saidas }
}
const botao = (name: string | RegExp) => screen.getByRole('button', { name })

describe('a oficina original com as peças do Kids', () => {
  test('uma barra só, com o que era da antiga, e "Voltar" guarda e sai', async () => {
    const { saidas } = await abrir()
    expect(document.querySelector('.mld-original .kz-editor') === null).toBe(false)
    expect(document.querySelector('.mld-workshop-header') === null).toBe(true)
    for (const nome of ['Carinhas', 'Trazer 3D', 'Desfazer', 'Refazer', 'Ver modelo'])
      expect(botao(nome)).toBeTruthy()

    fireEvent.click(botao('Salvar e exportar'))
    const janela = within(screen.getByRole('dialog', { name: 'Salvar e exportar' }))
    for (const nome of ['Guardar agora', 'Baixar projeto', 'Exportar GLB'])
      expect(janela.getByRole('button', { name: nome })).toBeTruthy()
    fireEvent.click(janela.getByRole('button', { name: 'Exportar GLB' }))
    expect(screen.queryByRole('dialog', { name: 'Salvar e exportar' }) === null).toBe(true)
    fireEvent.click(await screen.findByRole('button', { name: 'Fechar' }))

    fireEvent.click(botao('Voltar para Meus modelos'))
    await waitFor(() => expect(saidas).toEqual(['saved']))
  })

  test('os instrumentos, as peças e as três partes do trabalho', async () => {
    const { editor } = await abrir()
    expect(botao('Escolher').className).toContain('kz-instrumento')
    fireEvent.click(botao('Caixa'))
    await waitFor(() => expect(editor.getState().asset.nodes.length).toBe(1))
    const partes = within(screen.getByRole('group', { name: 'O que você quer fazer?' }))
    fireEvent.click(partes.getByRole('button', { name: 'Animar' }))
    expect(partes.getByRole('button', { name: 'Animar' }).getAttribute('aria-pressed')).toBe('true')
  })

  test('"Ver modelo" tira as ferramentas e o mesmo botão volta; na aula não há Voltar', async () => {
    await abrir({ naAula: true })
    expect(screen.queryByRole('button', { name: 'Voltar para Meus modelos' }) === null).toBe(true)
    fireEvent.click(botao('Ver modelo'))
    fireEvent.click(botao('Voltar a editar'))
    expect(botao('Ver modelo')).toBeTruthy()
  })
})
