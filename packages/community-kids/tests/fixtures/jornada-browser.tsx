import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Aprender } from '../../src/components/kids/aprender/tela'
import { AulaTrancada } from '../../src/components/kids/aula/trancada'
import { EsperandoOMural } from '../../src/components/kids/curso/esperando-o-mural'
import { CursoNaoAbre } from '../../src/components/kids/curso/nao-abre'
import { FaltaMostrar } from '../../src/components/kids/curso/no-mural'
import { Curso } from '../../src/components/kids/curso/tela'
import { TemaDoMes } from '../../src/components/kids/inicio/avisos'
import { Inicio } from '../../src/components/kids/inicio/tela'
import { KidsBand } from '../../src/components/kids/kids-band'
import { MainContainer } from '../../src/components/kids/main-container'
import { AltoDaPagina } from '../../src/components/kids/moldura/alto-da-pagina'
import { Numeros } from '../../src/components/kids/moldura/numeros'
import { voltarPara } from '../../src/components/kids/nav'
import { ParaFazer } from '../../src/components/kids/para-fazer/tela'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { Desafio } from '../../src/components/kids/trilha/desafio'
import { Trilha } from '../../src/components/kids/trilha/tela'
import { Providers } from '../../src/components/providers'
import { bandName, nomeCurtoDaTrilha } from '../../src/lib/band-tracks'
import { desafioDaTrilha, rotuloDaTrilha } from '../../src/lib/trilha'
import type { ChallengeMeView, GamificationMeView } from '../../src/lib/types'
import {
  type CenaDoInicio,
  dadosDoAprender,
  dadosDoCurso,
  dadosDoDesafio,
  dadosDoInicio,
  EU,
  paraFazerDe,
  trilhaDe,
  trilhasDa,
} from './jornada-dados'
import { PaginaComMenu } from './pagina-com-menu'

/**
 * As telas do Início ao Curso, sozinhas, nas sete faixas: `?faixa=<faixa>&tela=<nome>&cena=<cena>`.
 * Os componentes são os do app; as leituras do servidor são de mentira.
 */
const params = new URLSearchParams(location.search)
const tela = params.get('tela') ?? 'inicio'
const cena = params.get('cena') ?? 'cheia'
const faixa = (AGE_BANDS as readonly string[]).includes(params.get('faixa') ?? '')
  ? (params.get('faixa') as AgeBand)
  : 'explorador'
const vista = (params.get('vista') ?? undefined) as 'path' | 'list' | undefined
const crianca = faixa === 'faisca' || faixa === 'explorador'

const numeros = (
  <Numeros
    no="pagina"
    dados={
      {
        streak: { current: 5, activeToday: false },
        xp: 640,
        coins: { balance: 120, unlimited: false },
      } as unknown as GamificationMeView
    }
  />
)
const comNumeros = ['explorador', 'construtor', 'inventor'].includes(faixa)

const TELAS: Record<string, () => ReactNode> = {
  inicio: () => (
    <Inicio
      {...dadosDoInicio(faixa, cena as CenaDoInicio)}
      numeros={comNumeros ? numeros : null}
      avatar={<img src="/ilustra/debinha-flat-rosto.webp" alt="" className="size-full" />}
      temaDoMes={
        crianca ? null : (
          <TemaDoMes
            data={
              {
                challenge: {
                  slug: 'espaco',
                  emoji: '🚀',
                  title: 'Aventura no espaço',
                  description: 'Leve o seu herói para fora do planeta.',
                },
                entered: false,
              } as unknown as ChallengeMeView
            }
          />
        )
      }
    />
  ),
  aprender: () => (
    <Aprender
      {...dadosDoAprender(faixa, cena)}
      numeros={faixa === 'construtor' || faixa === 'inventor' ? numeros : null}
    />
  ),
  'para-fazer': () => (
    <>
      <AltoDaPagina
        titulo="Para fazer"
        frase={
          faixa === 'realizador'
            ? 'As atividades da turma e o que você começou.'
            : 'As atividades da escola, as sugestões da família e o que você começou.'
        }
        fala={['Para fazer']}
        voltar={voltarPara('/trilhas')}
      />
      <ParaFazer faixa={faixa} view={paraFazerDe(faixa, cena)} cursos={new Map()} />
    </>
  ),
  trilha: () => {
    const track = trilhaDe(faixa, cena)
    return (
      <>
        <AltoDaPagina titulo={null} fala={null} voltar={voltarPara('/trilhas')} />
        <Trilha
          track={track}
          nome={nomeCurtoDaTrilha(track.name)}
          rotulo={rotuloDaTrilha(faixa, bandName(faixa, null))}
          faixa={faixa}
          nivelPara={faixa}
          viewerId={EU}
          vista={vista}
          readOnly={false}
          desafio={desafioDaTrilha(track, trilhasDa(faixa), null)}
          xpDaTrilha={100}
        />
      </>
    )
  },
  desafio: () => <Desafio {...dadosDoDesafio(faixa)} />,
  curso: () => {
    const dados = dadosDoCurso(faixa, cena)
    const noMural =
      cena === 'mural' ? (
        <FaltaMostrar faixa={faixa} coisa="projeto" href="/cursos/x/aulas/y" conferindo={false} />
      ) : cena === 'espera' ? (
        <EsperandoOMural
          faixa={faixa}
          coisa="projeto"
          confirmado={false}
          voltar={dados.voltar}
          mural="/mural-dos-criadores"
        />
      ) : null
    return <Curso {...dados} vista={vista} noMural={noMural} />
  },
  'curso-nao-abre': () => (
    <CursoNaoAbre voltar={{ href: '/trilhas', label: 'Voltar para Aprender' }} />
  ),
  'aula-trancada': () => (
    <AulaTrancada
      curso={{ href: '/cursos/guarda-estrelas', titulo: 'Guarda-estrelas', capa: null }}
      aula={{ numero: 2, titulo: 'A festa das três estrelas' }}
      antes={{ numero: 1, titulo: 'Encostou, ganhou', href: '/cursos/guarda-estrelas/aulas/1' }}
    />
  ),
}

const router = {
  bfcacheId: 'jornada-qa',
  back() {},
  forward() {},
  refresh() {},
  hmrRefresh() {},
  push() {},
  replace() {},
  prefetch() {},
}
const root = document.getElementById('root')
if (!root) throw Error('Missing visual qualification root')
// A aula inclui os jogadores das bibliotecas. Nenhuma outra página precisa carregar esse pacote.
const naAula = ['aula', 'quiz', 'certificado', 'lista', 'retomada'].includes(tela)
if (naAula) {
  const { Aula, PedacoDaAula, servidorDaAula } = await import('./jornada-aula')
  servidorDaAula(cena)
  TELAS[tela] =
    tela === 'aula'
      ? () => <Aula faixa={faixa} cena={cena} />
      : () => <PedacoDaAula faixa={faixa} tela={tela} cena={cena} />
}
const montar = TELAS[tela]
if (!montar) throw Error(`Tela desconhecida: ${tela}`)
// A faixa na raiz, como o menu faz no app: o CSS comum das faixas depende dela.
document.documentElement.dataset.szFaixaPlataforma = faixa

createRoot(root).render(
  <Providers>
    <AppRouterContext.Provider value={router}>
      <SearchParamsContext.Provider value={new URLSearchParams()}>
        <PlatformSupports band={faixa} viewerId={EU} readOnly={false}>
          {tela === 'aula' ? (
            montar()
          ) : naAula ? (
            <PathnameContext.Provider value="/cursos/guarda-estrelas/aulas/aula-2">
              <div data-tela={tela} className="flex min-h-dvh flex-col">
                <MainContainer>{montar()}</MainContainer>
              </div>
            </PathnameContext.Provider>
          ) : (
            <PaginaComMenu
              tela={tela}
              faixa={faixa}
              viewerId={EU}
              caminho={
                tela === 'inicio' ? '/' : tela === 'curso' ? '/cursos/guarda-estrelas' : '/trilhas'
              }
            >
              <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
                {montar()}
              </KidsBand>
            </PaginaComMenu>
          )}
        </PlatformSupports>
      </SearchParamsContext.Provider>
    </AppRouterContext.Provider>
  </Providers>,
)
