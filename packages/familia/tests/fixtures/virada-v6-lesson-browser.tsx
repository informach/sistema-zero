import '../e2e/fixtures/edisvg-process.js'
import { createRoot } from 'react-dom/client'
import { HOME_LESSON } from '../../../community-kids/tests/fixtures/school-origin-lesson-data.mjs'
import { LessonParityPreview } from '../../../member-shell/tests/browser/lesson-parity-context'
import { course, user } from '../../../member-shell/tests/browser/lesson-parity-data'
import { LessonPlayer } from '../../src/app/(app)/cursos/[slug]/aulas/[lessonId]/lesson-player-client'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { AdultGamificationProvider } from '../../src/components/community/gamification-provider'

/**
 * Virada, lote V6: a aula do ADULTO no Família, com o player real e um bloco do Pinta (a mesma aula
 * da prova do Kids). A fonte vem da leitura da aula (`?fonte=` escolhe qual leitura esta página
 * simula): sem o campo (`legacy`), `canonical_subject` ou `migrating`. A montagem do adulto leva a
 * conta e a sessão regular em toda chamada. Transporte controlado
 * (`tests/virada-v6-aula-browser.mjs`): NÃO é aceite do Auth, da borda nem do SQL.
 */
export const CONTA = '55555555-ffff-4555-8555-555555555555'
export const SESSAO = '66666666-ffff-4666-8666-666666666666'
const fonte = new URLSearchParams(location.search).get('fonte')
const { lessonDraftSource: _school, ...adult } = HOME_LESSON
const lesson =
  fonte === 'canonical_subject' || fonte === 'migrating'
    ? { ...adult, lessonDraftSource: fonte }
    : adult

const node = document.getElementById('root')
if (!node) throw Error('Raiz da prova ausente.')
createRoot(node).render(
  <LessonParityPreview>
    <AdultGamificationProvider initial={null}>
      <CommunityFrame user={{ ...user, id: CONTA }} banner={null}>
        <LessonPlayer
          course={course}
          lesson={lesson as typeof HOME_LESSON}
          nextLessonHref={null}
          viewerWatermark={null}
          viewerId={CONTA}
          viewerSessionId={SESSAO}
          lessonDraftsEnabled
          creationSharingEnabled={false}
          viewer={{ ...user, id: CONTA }}
          shareUrl={null}
        />
      </CommunityFrame>
    </AdultGamificationProvider>
  </LessonParityPreview>,
)
