import '../e2e/fixtures/edisvg-process.js'
import { readyActivities } from '@sistemazero/core/course-tools'
import type { LearningAnswers } from '@sistemazero/core/learning'
import { PlatformActivityView } from '@sistemazero/member-shell/components/platform-activity'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { LessonParityPreview } from '../../../member-shell/tests/browser/lesson-parity-context'
import { course, lesson, user } from '../../../member-shell/tests/browser/lesson-parity-data'
import { LessonPlayer } from '../../src/app/(app)/cursos/[slug]/aulas/[lessonId]/lesson-player-client'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { AdultGamificationProvider } from '../../src/components/community/gamification-provider'
import { FamilyActivities } from '../../src/components/familia/lesson-activities'
import { lessons } from '../../src/components/familia/lesson-activities/language'

function Fixture() {
  const memory = location.search.includes('memory')
  const [answers, onChange] = useState<LearningAnswers>({})
  const query = new URLSearchParams(location.search)
  const n = Number(query.get('lesson'))
  const ready = readyActivities[n - 2]
  const item = lessons[n]
  if (ready && item) {
    const model: typeof lesson = {
      ...lesson,
      title: item.title,
      learningProgress: { sectionId: null, blocks: [] },
      blocks: [
        {
          id: '11345678-aaaa-4aaa-aaaa-123456789123',
          kind: 'interactive',
          sortOrder: 0,
          content: {
            kind: 'interactive',
            required: false,
            hints: [],
            title: item.title,
            instructions: item.instructions,
            activity: { type: 'platform', readyId: ready.id },
            collects: ready.collects,
          },
        },
      ],
    }
    return (
      <LessonParityPreview>
        <AdultGamificationProvider initial={null}>
          <CommunityFrame user={user} banner={null}>
            <FamilyActivities>
              <LessonPlayer
                course={course}
                lesson={model}
                nextLessonHref={null}
                viewerWatermark={null}
                viewerId={user.id}
                viewerSessionId={null}
                lessonDraftsEnabled={false}
                creationSharingEnabled={false}
                viewer={user}
                shareUrl={null}
              />
            </FamilyActivities>
          </CommunityFrame>
        </AdultGamificationProvider>
      </LessonParityPreview>
    )
  }
  return (
    <main style={{ maxWidth: 900, margin: 'auto', padding: '14px' }}>
      <FamilyActivities>
        <PlatformActivityView
          id={memory ? 'o-que-entrou-em-acao' : 'tres-jeitos-de-ajudar'}
          courseSlug="curso-teste"
          lessonId="12345678-aaaa-4aaa-aaaa-123456789123"
          blockId="11345678-aaaa-4aaa-aaaa-123456789123"
          preview={false}
          instructions={
            memory
              ? 'Seis cenas de crianças usando a tela. O que cada uma tá exercitando?'
              : 'Quatro momentos de uma semana comum. Como você entra em cada um, e o que diz?'
          }
          answers={answers}
          onChange={onChange}
        />
      </FamilyActivities>
    </main>
  )
}
const root = document.getElementById('root')
if (root) createRoot(root).render(<Fixture />)
