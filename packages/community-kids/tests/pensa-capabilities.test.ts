import { describe, expect, it } from 'bun:test'
import { canOpenPensaStudioTask } from '../src/lib/pensa-capabilities'
import { kidsTools, staffTools } from './learner-tools-fixtures'

const COM_BLOCO = { status: 200, body: { blocks: ['sz_g2d_setup_stage'] } }
const SEM_BLOCO = { status: 200, body: { blocks: [] } }

describe('capability Pensa → Estúdio', () => {
  it('exige simultaneamente produto, liberação pela jornada e algum bloco conquistado', () => {
    expect(
      canOpenPensaStudioTask({
        studioProductOwned: true,
        tools: kidsTools([]),
        unlocks: COM_BLOCO,
      }),
    ).toBe(false)
    expect(
      canOpenPensaStudioTask({
        studioProductOwned: false,
        tools: kidsTools(['studio']),
        unlocks: COM_BLOCO,
      }),
    ).toBe(false)
    expect(
      canOpenPensaStudioTask({
        studioProductOwned: true,
        tools: kidsTools(['studio']),
        unlocks: COM_BLOCO,
      }),
    ).toBe(true)
    // Sem bloco conquistado o Estúdio livre está trancado: a tarefa não oferece abri-lo.
    expect(
      canOpenPensaStudioTask({
        studioProductOwned: true,
        tools: kidsTools(['studio']),
        unlocks: SEM_BLOCO,
      }),
    ).toBe(false)
  })

  it('falha fechado sem policy publicada e preserva o acesso da equipe interna', () => {
    expect(
      canOpenPensaStudioTask({
        studioProductOwned: true,
        tools: null,
        unlocks: COM_BLOCO,
      }),
    ).toBe(false)
    expect(
      canOpenPensaStudioTask({
        studioProductOwned: true,
        tools: staffTools,
        unlocks: SEM_BLOCO,
      }),
    ).toBe(true)
  })
})
