import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import { LessonContentPreview } from '@sistemazero/member-shell/components/lesson-content-preview'
import { cenaVivaModeForBand } from '@sistemazero/member-shell/lib/cena-viva-band'
import { learnerToolsForSession } from '@sistemazero/member-shell/lib/learner-tools'
import { isVoiceInputConfigured } from '@sistemazero/member-shell/server/voice-transcribe'
import { notFound } from 'next/navigation'
import { ArquitetoAulaTrancada } from '@/components/kids/arquiteto/arquiteto-curso'
import { KidsBand } from '@/components/kids/kids-band'
import { AulaTrancadaDoExplorador, KidsLockedLesson } from '@/components/kids/kids-locked-lesson'
import { bandTheme, bandVisual } from '@/lib/band-visual'
import { getEnv } from '@/lib/env'
import { rankingShownFor } from '@/lib/gamification-label'
import { studioRecordedSpeechAllowed } from '@/lib/recorded-speech'
import type { LessonOutlineView } from '@/lib/types'
import { computeAgeFromBirthDate } from '@/lib/user-display'
import {
  getAvatarReadonly,
  getGamificationReadonly,
  getLesson,
  getMyCourse,
} from '@/server/members'
import { messageVoiceFor } from '@/server/message-voice'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getPlatformPreferences } from '@/server/platform-preferences'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { LessonPlayer } from './lesson-player-client'

export const dynamic = 'force-dynamic'

export default async function LessonPage({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>
}) {
  const { slug, lessonId } = await params
  const [courseRes, lessonRes, session] = await Promise.all([
    getMyCourse(slug),
    getLesson(slug, lessonId),
    getSession(),
  ])
  if (courseRes.status === 404 || courseRes.status === 403) notFound()
  if (courseRes.status !== 200 || !courseRes.body) throw new Error('Falha ao carregar o curso')
  const course = courseRes.body

  // Aula travada pela trava sequencial (members → 423): recado kids, não erro.
  if (lessonRes.status === 423) {
    const platform = await getKidsPlatformContext()
    if (bandVisual(platform.presentationBand) === 'explorador' && course.viewMode === 'study') {
      const aulas = course.modules.flatMap((module) => module.lessons)
      const posicao = aulas.findIndex((aula) => aula.id === lessonId)
      // A que a criança pode fazer agora: a primeira aberta que ainda falta.
      const antes = aulas.findIndex((aula) => !aula.completed && !aula.locked)
      const abre = aulas[antes]
      const courseHref = `/cursos/${encodeURIComponent(course.slug)}`
      return (
        <KidsBand tone="creme" innerClassName="pt-6 md:pt-8">
          <AulaTrancadaDoExplorador
            courseHref={courseHref}
            courseTitle={course.title}
            numero={posicao >= 0 ? posicao + 1 : null}
            anterior={
              abre && antes < posicao
                ? { numero: antes + 1, href: `${courseHref}/aulas/${encodeURIComponent(abre.id)}` }
                : null
            }
          />
        </KidsBand>
      )
    }
    if (bandTheme(platform.presentationBand) === 'arquiteto' && course.viewMode === 'study') {
      // A aula que abre esta: a mais próxima antes dela que ainda falta e já está aberta.
      const aulas = course.modules.flatMap((module) => module.lessons)
      const posicao = aulas.findIndex((aula) => aula.id === lessonId)
      const anterior =
        aulas
          .slice(0, Math.max(0, posicao))
          .reverse()
          .find((aula) => !aula.completed && !aula.locked) ?? null
      const courseHref = `/cursos/${encodeURIComponent(course.slug)}`
      return (
        <KidsBand tone="creme" innerClassName="pt-6 md:pt-8">
          <ArquitetoAulaTrancada
            courseHref={courseHref}
            courseTitle={course.title}
            anterior={
              anterior
                ? {
                    titulo: anterior.title,
                    href: `${courseHref}/aulas/${encodeURIComponent(anterior.id)}`,
                  }
                : null
            }
          />
        </KidsBand>
      )
    }
    return <KidsLockedLesson courseSlug={course.slug} />
  }
  if (lessonRes.status === 404) notFound()
  if (lessonRes.status !== 200 || !lessonRes.body) throw new Error('Falha ao carregar a aula')

  const lesson = lessonRes.body
  if (course.viewMode === 'content_preview')
    return <LessonContentPreview skin="kids" course={course} lesson={lesson} />
  if (course.viewMode !== 'study') throw new Error('Resposta de curso inválida.')
  const [avatar, profileRes, gam, preferences] = await Promise.all([
    getAvatarReadonly(),
    shell.auth.getMyProfileReadonly(),
    getGamificationReadonly({ withRanking: true }).catch(() => null),
    getPlatformPreferences(),
  ])
  const band = learnerToolsForSession(gam?.status === 200 ? gam.body : null, session)?.band ?? null

  // Próxima aula para a comemoração; a navegação durante a aula é por seções.
  const flat: LessonOutlineView[] = course.modules.flatMap((m) => m.lessons)
  const index = flat.findIndex((l) => l.id === lesson.id)
  const href = (l: LessonOutlineView | undefined) =>
    l ? `/cursos/${encodeURIComponent(course.slug)}/aulas/${encodeURIComponent(l.id)}` : null
  const nextOutline = index >= 0 ? flat[index + 1] : undefined
  // Próxima aula na ORDEM (ignora a trava): a comemoração usa este link — ao concluir,
  // a aula atual já destravou a próxima.
  const nextLessonHref = href(nextOutline)

  // Perfil ATIVO = a criança (id da sessão). Server-side e best-effort: o nascimento
  // só é usado p/ a idade da PRÓPRIA criança (sem vazar dados de outros perfis).
  const mine = profileRes.status === 200 ? profileRes.body.profile : null
  const activeProfile = mine && mine.id === session?.id ? mine : undefined

  return (
    <LessonPlayer
      key={`${session?.id ?? 'anonymous'}:${lesson.id}`}
      course={course}
      lesson={lesson}
      nextLessonHref={nextLessonHref}
      streakHidden={gam?.status === 200 && !parentShowsStreak(gam.body)}
      rankingShown={rankingShownFor(gam?.status === 200 ? (gam.body ?? null) : null)}
      viewerWatermark={session?.id ? `Perfil ${session.id.slice(0, 8)}` : null}
      viewerId={session?.id ?? null}
      // O rascunho da aula guardado na conta: desligado pelo interruptor de emergência e na
      // sessão de suporte só leitura (o BFF recusaria as escritas de qualquer jeito).
      lessonDraftsEnabled={
        getEnv().LESSON_DRAFTS_ENABLED && session?.act?.mode !== 'readonly' && Boolean(session?.id)
      }
      // Falar em vez de escrever para a equipe (14/10/2026): a criança, com a fala ligada pelos
      // pais e no servidor. Sessão de suporte nunca grava a voz de ninguém.
      messageVoice={await messageVoiceFor(session, activeProfile ?? null)}
      voiceInput={
        activeProfile?.voiceInputEnabled === true &&
        session?.kids?.kind === 'student' &&
        !session.act &&
        isVoiceInputConfigured()
      }
      // O gravador das falas da Cena Viva no Estúdio da aula: a chave "Falas gravadas" dos pais
      // (a mesma régua do Estúdio livre). Sem a gamificação, fica desligado.
      recordedSpeech={studioRecordedSpeechAllowed(session, gam?.status === 200 ? gam.body : null)}
      // A Cena Viva da faixa efetiva (C7b-a): Faísca e Explorador. Sem as ferramentas, o editor de
      // sempre.
      moedas={
        gam?.status === 200 && !gam.body.coins?.unlimited ? (gam.body.coins?.balance ?? null) : null
      }
      creatorBand={band}
      // O Inventor que respondeu "Já escrevi código" abre o Estúdio da aula na Ponte (prancha P2).
      ponteAberta={band === 'inventor' && preferences?.priorCode === true}
      cenaViva={
        cenaVivaModeForBand(
          learnerToolsForSession(gam?.status === 200 ? gam.body : null, session)?.band,
        ) ?? undefined
      }
      ratingViewer={{
        name: activeProfile?.name ?? session?.activeProfile?.name ?? null,
        age: computeAgeFromBirthDate(activeProfile?.birthDate),
        avatarUrl: avatar.status === 200 ? (avatar.body?.photoUrl ?? null) : null,
      }}
      // Compartilhar usa a página de vendas do curso; kids não tem FUNNEL_URL
      // (decisão da v1) — sem salesPageUrl o botão fica oculto.
      shareUrl={course.salesPageUrl}
    />
  )
}
