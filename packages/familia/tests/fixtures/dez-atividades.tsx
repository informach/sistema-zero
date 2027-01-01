import type { LearningAnswers } from '@sistemazero/core/learning'
import { PlatformActivityView } from '@sistemazero/member-shell/components/platform-activity'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { FamilyActivities } from '../../src/components/familia/lesson-activities'

function Fixture() {
  const memory = location.search.includes('memory')
  const [answers, onChange] = useState<LearningAnswers>({})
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
