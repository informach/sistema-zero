import { afterEach, beforeEach, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { isInteractiveBlock, publicInteractiveBlock } from '@sistemazero/core/learning'
import { InteractiveLessonBlock } from '@sistemazero/member-shell/components/learning-activity'
import {
  type LearningExecutionAdapter,
  LearningExecutionProvider,
} from '@sistemazero/member-shell/components/learning-execution-context'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react'

/** Uma parte da aula com dois blocos: os botões de um não mexem no outro (decisão de 29/12/2026). */
const AULAS = join(import.meta.dir, '../../../docs/aulas-interativas')
beforeEach(() => localStorage.clear())
afterEach(cleanup)

/** A aula gravada, sem servidor: guarda a resposta e devolve o progresso. */
const aula: LearningExecutionAdapter = {
  context: 'recorded',
  viewerId: null,
  scopeId: 'aula',
  progress: [],
  saveProgress: async (blockId, input) =>
    ({ blockId, attemptsCount: 0, updatedAt: new Date().toISOString(), ...input }) as never,
  attempt: async () => {
    throw new Error('nada é conferido aqui')
  },
}

const bloco = (faixa: string, materia: string) => {
  const { blocks } = JSON.parse(
    readFileSync(join(AULAS, faixa, materia, 'nativo/aula-1.manifesto.json'), 'utf8'),
  ) as { blocks: { content?: unknown }[] }
  const content = blocks.map((b) => b.content).find(isInteractiveBlock)
  if (!content) throw new Error(`${faixa}/${materia} sem Faça você`)
  return {
    id: materia,
    blockRevision: 'r1',
    kind: 'interactive',
    sortOrder: 0,
    content: publicInteractiveBlock(content),
  }
}

for (const faixa of AGE_BANDS)
  test(`${faixa}: duas práticas na mesma parte, cada uma com os botões dela`, async () => {
    const { container } = render(
      <PecasDoKids>
        <LearningExecutionProvider value={aula}>
          <div data-testid="oficina">
            <InteractiveLessonBlock block={bloco(faixa, 'empreendedorismo') as never} />
          </div>
          <div data-testid="digitacao">
            <InteractiveLessonBlock block={bloco(faixa, 'digitacao') as never} />
          </div>
        </LearningExecutionProvider>
      </PecasDoKids>,
    )
    const de = (id: string) => within(container.querySelector<HTMLElement>(`[data-testid=${id}]`)!)
    const oficina = de('oficina')
    const digitacao = de('digitacao')
    for (const nome of ['Dica', 'Recomeçar', 'Expandir']) {
      expect(oficina.getAllByRole('button', { name: nome }).length).toBe(1)
      expect(digitacao.getAllByRole('button', { name: nome }).length).toBe(1)
    }
    // O `useId` do React muda quando o quadro é montado de novo; o desenho, não.
    const quadro = () => container.querySelector('.kz-ofi')?.innerHTML.replace(/_r_\w+?_/g, 'id')
    const teclado = () => container.querySelector('.kz-dig')?.innerHTML
    // O programa chega depois da moldura.
    await waitFor(() => expect(Boolean(quadro() && teclado())).toBe(true), { timeout: 10_000 })
    const [antes, teclas] = [quadro(), teclado()]

    // Uma escolha na Oficina muda só a Oficina.
    const mudar = [...container.querySelectorAll<HTMLButtonElement>('.kz-ofi button')].find(
      (b) => !b.disabled && b.getAttribute('aria-pressed') !== 'true',
    )
    fireEvent.click(mudar!)
    expect(quadro() === antes).toBe(false)
    expect(teclado() === teclas).toBe(true)

    // Recomeçar na Digitação não desfaz a Oficina; na Oficina, volta ao começo dela.
    const mudado = quadro()
    fireEvent.click(digitacao.getByRole('button', { name: 'Recomeçar' }))
    expect(quadro() === mudado).toBe(true)
    fireEvent.click(oficina.getByRole('button', { name: 'Recomeçar' }))
    expect(quadro() === antes).toBe(true)
  })
