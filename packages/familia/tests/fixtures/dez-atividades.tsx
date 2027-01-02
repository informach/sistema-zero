import '../e2e/fixtures/edisvg-process.js'
import { readyActivities } from '@sistemazero/core/course-tools'
import { type LearningAnswers, platformCompleted } from '@sistemazero/core/learning'
import { PlatformActivityView } from '@sistemazero/member-shell/components/platform-activity'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'

const router = {
  bfcacheId: 'atividade',
  back() {},
  forward() {},
  push() {},
  replace() {},
  prefetch: async () => {},
  refresh() {},
}

import { user } from '../../../member-shell/tests/browser/lesson-parity-data'
import { LessonPlayer } from '../../src/app/(app)/cursos/[slug]/aulas/[lessonId]/lesson-player-client'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { AdultGamificationProvider } from '../../src/components/community/gamification-provider'
import { FamilyActivities } from '../../src/components/familia/lesson-activities'
import { activities } from '../../src/components/familia/lesson-activities/crises/home'
import { lessons } from '../../src/components/familia/lesson-activities/language'
import { aulaDeExemplo } from './aprender-cursos-exemplo'

const stories = [
  'o-que-veio-antes',
  'quanto-ele-aguenta',
  'qual-pedido-cabe',
  'treino-da-hora-dificil',
]

// Registro de conferência isolado, enquanto o cadastro no admin aguarda aprovação.
if (Number(new URLSearchParams(location.search).get('lesson')) >= 12) {
  for (const [i, item] of activities.entries()) {
    const id = stories[i]
    if (id && !readyActivities.some((entry) => entry.id === id) && Array.isArray(readyActivities))
      readyActivities.push({ id, title: item.nome, description: item.sub, collects: [] })
  }
}
const titles = [
  'A tela é mesmo a vilã?',
  'O que meu filho precisa desenvolver?',
  'Como ajudar meu filho a desenvolver essas habilidades?',
  'Quando ele diz “vem ver esse vídeo”',
  'Quando ele quer jogar',
  'Quando a conversa acontece pela tela',
  'Como descobrir se a resposta faz sentido?',
  'Uma ideia que é dele',
  'Quando ele cria o próprio jogo',
  'E na minha casa, por onde eu começo?',
]
function Fixture() {
  const memory = location.search.includes('memory')
  const [answers, onChange] = useState<LearningAnswers>({})
  const query = new URLSearchParams(location.search)
  const n = Number(query.get('lesson') ?? -1)
  const story = activities[n - 12]
  const storyId = stories[n - 12]
  const ready = storyId
    ? { id: storyId, collects: [] }
    : n === 9
      ? readyActivities.find((a) => a.id === 'atelie-de-ideias')
      : n === 10
        ? readyActivities.find((a) => a.id === 'esconderijo-do-filhote')
        : readyActivities[n]
  const item = story ? { title: story.nome, instructions: story.sub } : lessons[n]
  if (ready && item) {
    const { course, lesson } = aulaDeExemplo()
    if (story)
      course.title = 'Como ajudar seu filho autista a lidar com frustrações e evitar crises'
    const position = [2, 4, 5, 6][n - 12] ?? (n <= 1 ? 1 : Math.max(2, n - 1))
    const module = course.modules[0]
    if (!module) throw Error('Curso sem aulas')
    const courseTitles = story
      ? [
          'Frustrações e crises',
          'De onde vem a frustração',
          'Antes da crise',
          'Antes da crise: treinar a espera num dia bom',
          'Antes da crise: um jeito de pedir',
          'Durante a crise: a intervenção inteligente',
          'Depois da crise',
        ]
      : titles
    module.lessons = courseTitles.map((title, i) => ({
      title,
      id: i + 1 === position ? lesson.id : 'demo-' + i,
      slug: 'aula-' + (i + 1),
      sortOrder: i,
      completed: i + 1 < position,
      locked: false,
      estimatedMinutes: null,
    }))
    course.progress.totalLessons = courseTitles.length
    course.progress.completedLessons = position - 1
    course.progress.percent = Math.round(((position - 1) * 100) / courseTitles.length)
    const parts = lesson.sections?.slice(0, 3)
    const slot = n === 0 ? 0 : 2
    const last = parts?.[slot]
    if (!last || !lesson.sectionProgress) throw Error('Parte da atividade ausente')
    // Mapa e habilidades são essenciais nos manifestos. Exercitamos também o jogo como obrigatório.
    const required = n === 1 || n === 3 || n === 10
    const model: typeof lesson = {
      ...lesson,
      title: courseTitles[position - 1] ?? item.title,
      sections: parts?.map((s, i) => (i === slot ? { ...s, title: item.title } : s)),
      sectionProgress: {
        ...lesson.sectionProgress,
        total: 3,
        completed: required ? 2 : 3,
        percent: required ? 67 : 100,
        sections: lesson.sectionProgress.sections.slice(0, 3).map((s, i) => ({
          ...s,
          title: i === slot ? item.title : s.title,
          status: i < 2 || !required ? 'completed' : 'available',
        })),
      },
      learningProgress: { sectionId: last.id, blocks: [] },
      blocks: [
        ...lesson.blocks.filter((b) =>
          parts?.some((s, i) => i !== slot && s.blockIds.includes(b.id)),
        ),
        {
          id: last.blockIds[0] ?? 'atividade',
          kind: 'interactive',
          // Cada cenário simula um bloco distinto, inclusive na recuperação de rascunhos.
          blockRevision: ready.id + '-' + query.get('width'),
          sortOrder: n === 0 ? 501 : 504,
          content: {
            kind: 'interactive',
            required,
            hints: [],
            title: item.title,
            instructions: item.instructions,
            activity: { type: 'platform', readyId: ready.id },
            collects: ready.collects,
          },
        },
      ],
    }
    if (required)
      Object.assign(window, {
        model,
        valid: (answers: LearningAnswers) => platformCompleted(ready.id, answers),
      })
    return (
      <AppRouterContext.Provider value={router}>
        <PathnameContext.Provider value={'/cursos/' + course.slug + '/aulas/' + model.id}>
          <SearchParamsContext.Provider value={query}>
            <AdultGamificationProvider initial={null}>
              <CommunityFrame user={user} banner={null}>
                <FamilyActivities
                  links={{
                    viewer: user.id,
                    plan: { lessonId: lesson.id, open: false },
                    ids: module.lessons.map((l) => l.id),
                  }}
                  gate={{ lessonId: lesson.id, open: query.has('open') }}
                >
                  <LessonPlayer
                    parents
                    course={course}
                    lesson={model}
                    nextLessonHref={null}
                    viewerWatermark={null}
                    viewerId={required ? user.id : null}
                    viewerSessionId={null}
                    lessonDraftsEnabled={false}
                    creationSharingEnabled={false}
                    viewer={user}
                    shareUrl={null}
                  />
                </FamilyActivities>
              </CommunityFrame>
            </AdultGamificationProvider>
          </SearchParamsContext.Provider>
        </PathnameContext.Provider>
      </AppRouterContext.Provider>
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
