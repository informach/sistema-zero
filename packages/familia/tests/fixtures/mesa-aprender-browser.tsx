import type { LiveCatalogView } from '@sistemazero/core/live'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { PageBody } from '../../src/components/community/page'
import { CabecalhoAprender } from '../../src/components/familia/aprender/cabecalho-aprender'
import { Certificados } from '../../src/components/familia/aprender/certificados'
import { Oficinas } from '../../src/components/familia/aprender/oficinas'
import { Percurso } from '../../src/components/familia/aprender/percurso'
import { LibrariesClient } from '../../src/components/familia/learn/libraries/libraries-client'
import { LIBRARY_PROMISE } from '../../src/components/familia/learn/libraries/library-promise'
import { cursosDoPercurso, type PercursoDados } from '../../src/lib/aprender-percurso'
import { FALHOU } from '../../src/lib/home-data'

/**
 * Aprender da Mesa da família (lote 4) com os componentes reais e a moldura: Bibliotecas
 * (`/aprender/bibliotecas`, lida pelo transporte da prova), Oficinas (`/aprender/oficinas`, com
 * `?variacao=vazio|falha`), Certificados (`/aprender/certificados`) e Seu percurso
 * (`/aprender/percurso`, com `?variacao=falha`). As três últimas chegam como o `server/percurso.ts`
 * entrega (já lidas). Os nomes e números são só exemplo, os mesmos das pranchas.
 */
const MARIANA = '66666666-aaaa-4666-8666-666666666666'
const THEO = '44444444-aaaa-4444-8444-444444444444'
const SOFIA = '55555555-aaaa-4555-8555-555555555555'
const COHORT = '99999999-aaaa-4999-8999-999999999991'
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
const pathname = window.location.pathname
const variacao = new URLSearchParams(window.location.search).get('variacao')
const user = {
  id: MARIANA,
  email: 'mariana@exemplo.com',
  firstName: 'Mariana',
  lastName: 'Lima',
  role: 'customer',
  status: 'active',
  avatarUrl: null,
} as never

/** O dia `dias` à frente (ou atrás) às `hora` horas de São Paulo. */
const dia = (dias: number, hora = 19) => {
  const at = new Date(Date.now() + dias * 86_400_000)
  at.setUTCHours(hora + 3, 0, 0, 0)
  return at.toISOString()
}
const encontro = (n: number, dias: number, extra: Record<string, unknown> = {}) => ({
  id: `99999999-aaaa-4999-8999-${String(n).padStart(12, '0')}`,
  cohortId: COHORT,
  order: n,
  title: ['Primeiro jogo', 'Personagem', 'Fases e desafios', 'Publicar'][n - 1] ?? 'Encontro',
  startsAt: dia(dias),
  endsAt: dia(dias, 20),
  occurrenceEndsAt: new Date(Date.parse(dia(dias)) + 90 * 60_000).toISOString(),
  accessEndsAt: dia(dias + 60),
  encounterNumber: n,
  encounterCount: 4,
  ...extra,
})
const agenda = (): LiveCatalogView =>
  ({
    nextCursor: null,
    programs: [],
    enrollments: [],
    courses: [{ id: 'curso-plataforma', title: 'Jogo de plataforma' }],
    cohorts: [
      {
        id: COHORT,
        programId: '',
        title: 'Turma de dezembro',
        timeZone: 'America/Sao_Paulo',
        capacity: 12,
        accessDays: 60,
        teacherIds: ['prof'],
        teacherNames: { prof: 'Carla Menezes' },
        status: 'open',
        createdAt: '2026-11-01T12:00:00.000Z',
        courseId: 'curso-plataforma',
      },
    ],
    sessions:
      variacao === 'vazio'
        ? []
        : [
            encontro(1, -14, {
              occurrenceState: 'ended',
              attended: true,
              recordingPublished: true,
            }),
            encontro(2, -7, {
              occurrenceState: 'ended',
              attended: false,
              recordingPublished: true,
            }),
            encontro(3, 2),
            encontro(4, 9),
          ],
  }) as unknown as LiveCatalogView

const certificado = (
  n: number,
  curso: string,
  quem: string | null,
  aulas: number,
  dias: number,
) => ({
  id: `cccccccc-aaaa-4ccc-8ccc-${String(n).padStart(12, '0')}`,
  serial: `SZ-2026-00${41 + n}`,
  studentName: 'Mariana Souza Lima',
  courseTitle: curso,
  courseRef: curso.toLowerCase().replaceAll(' ', '-'),
  completedAt: dia(-dias, 15),
  issuedAt: dia(-dias, 15),
  revokedAt: null,
  presenterName: quem,
  lessonCount: aulas,
})

const COURSE = (n: number) => `aaaaaaaa-aaaa-4aaa-8aaa-${String(n).padStart(12, '0')}`
const LESSON = 'bbbbbbbb-aaaa-4bbb-8bbb-000000000001'
const meusCursos = [
  ['telas-em-casa', 'Telas em casa sem briga', 2, 6],
  ['primeiro-jogo', 'Criando meu primeiro jogo', 5, 8],
  ['brincar-junto', 'Brincar junto', 6, 6],
  ['historias', 'Histórias para a hora de dormir', 4, 4],
  ['conversas', 'Conversas difíceis com crianças', 1, 5],
].map(([slug, title, feitas, total], index) => ({
  courseId: COURSE(index + 1),
  courseSlug: slug,
  title,
  continueLessonId: LESSON,
  progress: { completedLessons: feitas, totalLessons: total, percent: 0 },
})) as never

const percurso = (): PercursoDados =>
  variacao === 'falha'
    ? {
        ritmo: FALHOU,
        cursos: FALHOU,
        anotacoes: FALHOU,
        conquistas: FALHOU,
        ranking: FALHOU,
        readOnly: false,
      }
    : {
        ritmo: {
          state: 'ok',
          value: {
            weekDays: [true, false, true, false, false, false, false],
            onVacation: false,
            vacationUntil: null,
          },
        },
        cursos: { state: 'ok', value: cursosDoPercurso(meusCursos) },
        anotacoes: {
          state: 'ok',
          value: [
            {
              kind: 'onde_parei',
              courseId: COURSE(2),
              courseSlug: 'primeiro-jogo',
              courseTitle: 'Criando meu primeiro jogo',
              lessonId: LESSON,
              lessonNumber: 5,
              lessonTitle: 'O placar',
              text: 'Parei no placar: falta somar ponto quando pega a moeda.',
              spoken: false,
              updatedAt: dia(-1, 21),
              doneAt: null,
            },
            {
              kind: 'ideia',
              courseId: COURSE(1),
              courseSlug: 'telas-em-casa',
              courseTitle: 'Telas em casa sem briga',
              lessonId: LESSON,
              lessonNumber: 2,
              lessonTitle: 'Combinados',
              text: 'Combinar com a família o horário das telas no fim de semana.',
              spoken: true,
              updatedAt: dia(-3, 20),
              doneAt: null,
            },
          ],
        },
        conquistas: {
          state: 'ok',
          value: [
            { slug: 'course-complete', titulo: 'Primeiro curso concluído', em: dia(-20) },
            { slug: 'first-lesson', titulo: 'Primeira aula', em: dia(-40) },
            { slug: 'first-showcase', titulo: 'Primeiro jogo no Mural', em: null },
          ],
        },
        ranking: { state: 'ok', value: { foraDoPlano: false, xpDoMes: 80 } },
        readOnly: false,
      }

function Tela() {
  if (pathname === '/aprender/bibliotecas')
    return (
      <>
        <CabecalhoAprender
          atual="bibliotecas"
          titulo="Bibliotecas de atividades"
          lead={`Atividades para fazer junto ou para a criança escolher no Kids. Sem XP, sem ranking e sem nota. ${LIBRARY_PROMISE}`}
        />
        <PageBody>
          <LibrariesClient
            viewerId={MARIANA}
            kids={[
              { id: THEO, name: 'Theo' },
              { id: SOFIA, name: 'Sofia' },
            ]}
            child={{ id: THEO, name: 'Theo' }}
            areaNames={{ matematica: 'Matemática' }}
            bands={{ [THEO]: 'explorador', [SOFIA]: 'construtor' }}
          />
        </PageBody>
      </>
    )
  if (pathname === '/aprender/oficinas')
    return (
      <>
        <CabecalhoAprender
          atual="oficinas"
          titulo="Oficinas ao vivo"
          lead="Os encontros em que você tem vaga. Câmera e microfone só são pedidos dentro da sala."
        />
        <PageBody>
          <Oficinas
            agenda={variacao === 'falha' ? FALHOU : { state: 'ok', value: agenda() }}
            temCrianca
          />
        </PageBody>
      </>
    )
  if (pathname === '/aprender/certificados')
    return (
      <>
        <CabecalhoAprender
          atual="certificados"
          titulo="Meus certificados"
          lead="Cada curso concluído gera um certificado com o seu nome completo e um link para qualquer pessoa conferir."
        />
        <PageBody>
          <Certificados
            dados={{
              lista: {
                state: 'ok',
                value: {
                  certificates: [
                    certificado(1, 'Brincar junto', 'Vivianne Lima', 6, 18),
                    certificado(2, 'Histórias para a hora de dormir', null, 4, 40),
                  ],
                  nextCursor: null,
                  legacyState: 'known',
                },
              },
              emAndamento: {
                state: 'ok',
                value: cursosDoPercurso(meusCursos).emAndamento,
              },
            }}
          />
        </PageBody>
      </>
    )
  return (
    <>
      <CabecalhoAprender
        atual="percurso"
        titulo="Seu percurso"
        lead="O que você estudou, onde parou e o que já concluiu. Sem placar: o ritmo é seu."
      />
      <PageBody>
        <Percurso dados={percurso()} viewerId={MARIANA} />
      </PageBody>
    </>
  )
}

function Fixture() {
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={pathname}>
        <SearchParamsContext.Provider value={new URLSearchParams() as never}>
          <CommunityFrame
            user={user}
            banner={null}
            temCrianca
            criancas={[
              { id: THEO, name: 'Theo', band: 'explorador' },
              { id: SOFIA, name: 'Sofia', band: 'construtor' },
            ]}
            nickname="Lua Criadora"
          >
            <Tela />
          </CommunityFrame>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
