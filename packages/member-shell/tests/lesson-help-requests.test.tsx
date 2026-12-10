import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  type LessonPlayerContextValue,
  LessonPlayerProvider,
} from '../src/components/lesson-player-context'
import { LessonSections } from '../src/components/lesson-sections'
import type { LessonDetailView } from '../src/lib/types'

/**
 * O "Preciso de ajuda" da aula leva a resposta para os Recados do app. O app Escola (A4) não tem
 * Recados: com `helpRequests: false` o botão some; sem a chave, segue como sempre (Família e Kids).
 */
const lesson: LessonDetailView = {
  id: 'aula',
  slug: 'aula',
  courseSlug: 'curso',
  moduleId: 'unidade',
  title: 'Perguntar em vez de resolver',
  completed: false,
  positionSeconds: null,
  estimatedMinutes: null,
  attachments: [],
  blocks: [],
  sections: [
    { id: 'primeira', title: 'Assistir', externalTool: null, blockIds: [], workspaceBlockId: null },
    { id: 'segunda', title: 'Praticar', externalTool: null, blockIds: [], workspaceBlockId: null },
  ],
}
const player: LessonPlayerContextValue = {
  lessonId: lesson.id,
  courseSlug: lesson.courseSlug,
  viewerId: 'conta-adulta',
  viewerWatermark: null,
  initialPositionSeconds: null,
}

function markup(value: LessonPlayerContextValue) {
  return renderToStaticMarkup(
    <LessonPlayerProvider value={value}>
      <LessonSections kids immersive lesson={lesson} renderBlocks={() => null} />
    </LessonPlayerProvider>,
  )
}

describe('o pedido de ajuda da aula', () => {
  test('sem a chave, o botão aparece (Família e Kids)', () => {
    expect(markup(player)).toContain('Preciso de ajuda')
  })

  test('com helpRequests: false (o Escola), o botão some e a navegação continua', () => {
    const html = markup({ ...player, helpRequests: false })
    expect(html.includes('Preciso de ajuda')).toBe(false)
    expect(html).toContain('Assistir')
  })
})
