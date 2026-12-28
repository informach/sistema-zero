import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import type {
  ASSESSMENT_PLAN_GOALS,
  AssessmentShareLinkLevel,
} from '@sistemazero/core/activity-learning'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { ActivityPlayer } from '@sistemazero/member-shell/components/activity-library/activity-player'
import { createActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import type { ResumoDoSimulado } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/api-do-realizador'
import type { MidiaDaExplicacao } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/midia-da-explicacao'
import { ResumoDoRealizador } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/resumo-do-realizador'
import {
  AberturaDoSimulado,
  SimuladoDoExplorador,
} from '@sistemazero/member-shell/components/activity-library/explorador-simulado/simulado-do-explorador'
import { Zappy } from '@sistemazero/member-shell/components/kids'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ListaDeAvaliacoes } from '../../src/components/kids/bibliotecas/lista-de-avaliacoes'
import { MapaDasMissoes } from '../../src/components/kids/bibliotecas/mapa-das-missoes'
import { AberturaDoJogoDaTrilha } from '../../src/components/kids/jogos/abertura'
import { ComAsCores, jogoNaTrilha, mecanicaDoJogo } from '../../src/components/kids/jogos/na-trilha'
import { partidaDoJogo } from '../../src/components/kids/jogos/partida'
import { KidsBand } from '../../src/components/kids/kids-band'
import { AltoDaPagina } from '../../src/components/kids/moldura/alto-da-pagina'
import { ChamarAdulto } from '../../src/components/kids/moldura/chamar-adulto'
import { FamiliaNaFaixa } from '../../src/components/kids/moldura/familia-na-faixa'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { SondagemDoRealizadorTela } from '../../src/components/kids/realizador/sondagem'
import { faiscaTrilhaDaBiblioteca } from '../../src/lib/faisca-biblioteca'
import { naTela } from '../fixtures/atividade-na-tela'
import { RESUMO_DE_EXEMPLO } from './resumo-de-exemplo'

const MAPA = { href: '#mapa', label: 'Voltar ao mapa' }

const api = createActivityPlayerApi('/__preview')
const unused = () => null

const BIBLIOTECA = '9d000000-0000-4000-8000-000000000001'

/**
 * A abertura de um jogo (`?tela=abertura&jogo=N`) e a página do mapa da biblioteca
 * (`?tela=trilha[&nivel=intermediario|avancado][&feitas=N]`): N paradas feitas.
 * O Explorador: `&perfil=explorador` (Básico) ou `&perfil=explorador&nivel=intermediario`.
 */
function FaiscaTela({ tela }: { tela: string }) {
  const [data, setData] = useState<{
    content: Parameters<typeof mecanicaDoJogo>[0] | null
    items: Parameters<typeof faiscaTrilhaDaBiblioteca>[0]
  } | null>(null)
  useEffect(() => {
    fetch(`/__preview/faisca${location.search}`)
      .then((response) => response.json())
      .then(setData)
  }, [])
  if (!data) return <p>Preparando…</p>
  if (tela === 'trilha') {
    const paradas = faiscaTrilhaDaBiblioteca(data.items)
    if (!paradas) return <p role="alert">Trilha não reconhecida.</p>
    const feitas = Number(new URLSearchParams(location.search).get('feitas') ?? 0)
    return (
      <MapaDasMissoes
        paradas={paradas.map((parada, i) => ({
          ...parada,
          item: { ...parada.item, done: i < feitas },
        }))}
        libraryId={BIBLIOTECA}
        href={() => '#'}
        voltar={{ href: '#', label: 'Voltar para as bibliotecas' }}
      />
    )
  }
  if (!data.content) return <p role="alert">Jogo inexistente.</p>
  const mecanica = mecanicaDoJogo(data.content)
  if (!mecanica) return <p role="alert">Não é um jogo.</p>
  return (
    <AberturaDoJogoDaTrilha
      content={data.content}
      mecanica={mecanica}
      recado={null}
      acao={{ tipo: 'comecar', ocupado: false, onClick: () => {} }}
      voltar={MAPA}
    />
  )
}

const JOGOS_DO_EXPLORADOR = Object.fromEntries(
  Array.from({ length: 32 }, (_, i) => [i + 1, `#jogo-${String(i + 1).padStart(2, '0')}`]),
)
const JOGOS_DO_CONSTRUTOR = Object.fromEntries(
  Array.from({ length: 25 }, (_, i) => [i + 1, `#jogo-${String(i + 1).padStart(2, '0')}`]),
)

/**
 * O desenho e a fala do item c na prévia: ficam no navegador (um link `blob:`), com a chave que a
 * rota do Kids daria.
 */
function midiaDaPrevia(view: ActivityPlayerView): MidiaDaExplicacao {
  const pasta = (stepId: string) =>
    `creations/${view.attempt.profileId}/simulado/${view.attempt.id}/${stepId}`
  const links = new Map<string, string>()
  const guardar = (chave: string, blob: Blob) => {
    const url = URL.createObjectURL(blob)
    links.set(chave, url)
    return url
  }
  return {
    enviarDesenho: async (stepId, png) => ({
      ref: { key: `${pasta(stepId)}/desenho.png`, width: 640, height: 400, bytes: png.size || 1 },
      url: guardar(`${stepId}:desenho`, png),
    }),
    enviarFala: async (stepId, audio, segundos) => ({
      ref: {
        key: `${pasta(stepId)}/fala.webm`,
        seconds: Math.min(60, Math.max(0.8, segundos)),
        bytes: audio.size || 1,
      },
      url: guardar(`${stepId}:fala`, audio),
    }),
    linkDoDesenho: async (stepId) => links.get(`${stepId}:desenho`) ?? '',
    linkDaFala: async (stepId) => links.get(`${stepId}:fala`) ?? '',
  }
}

/** Os links do resumo do Realizador na prévia: só na memória da página, com um token de mentira. */
function resumoDaPrevia(): ResumoDoSimulado {
  return {
    ler: async () => {
      throw new Error('A prévia não tem a página do resumo.')
    },
    links: async () => [],
    criarLink: async (level) => ({
      id: '9f000000-0000-4000-8000-000000000001',
      level,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 30 * 86_400_000).toISOString(),
      token: 'A'.repeat(43),
    }),
    desfazerLink: async () => {},
  }
}

/** O plano da prova do Arquiteto e do Visionário na prévia: só na memória da página. */
function planoDaPrevia(attemptId: string) {
  let atual = {
    attemptId,
    strategy: 'two_passes' as 'order' | 'two_passes',
    goalMinutes: 38 as (typeof ASSESSMENT_PLAN_GOALS)[number],
    shareProcess: false,
    shareLevel: null as 'done' | 'scores' | 'process' | null,
    todaySections: null as 1 | 2 | null,
    calculator: null as 'on' | 'off' | null,
    updatedAt: new Date().toISOString(),
  }
  return {
    ler: async () => atual,
    gravar: async (input: Partial<Omit<typeof atual, 'attemptId' | 'updatedAt'>>) => {
      atual = { ...atual, ...input, updatedAt: new Date().toISOString() }
      return atual
    },
  }
}

/**
 * O Simulado do Explorador (`?simulado=mirim-1-fase-1`) e o do Construtor
 * (`?simulado=construtor/mirim-2-fase-1`, `construtor/exemplo`, …, na casca do Construtor): a
 * tentativa em memória do servidor da prévia. `&entregue=1` abre no resultado; `&tela=ficha`
 * mostra a ficha; `&pular=1` abre já na questão (como vindo da ficha). O do Inventor:
 * `?simulado=inventor/obmep-1-fase-1`, `inventor/exemplo`, …; `&fala=1` liga o Falar do item c. O
 * do Arquiteto: `?simulado=arquiteto/exemplo`, `arquiteto/exemplo-canguru`, `arquiteto/obmep-2-fase-1`,
 * …, com o plano da prova guardado só na memória da página. O do Visionário:
 * `?simulado=visionario/exemplo` (com a 2ª fase em itens), `visionario/exemplo-objetiva` (com o
 * plano do dia), `visionario/obmep-3-fase-1`, …, na casca do Arquiteto no modo Visionário. O do
 * Realizador: `?simulado=realizador/exemplo` (e `realizador/exemplo-olimpica`, `realizador/intermediaria`
 * …), com o plano e os links do resumo na memória da página. O "Treinar" vai a `#jogo-NN` e o "Sair" a `#saiu`.
 */
function SimuladoPreview() {
  const params = new URLSearchParams(location.search)
  const [view, setView] = useState<ActivityPlayerView | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  useEffect(() => {
    fetch(`/__preview/simulado${location.search}`)
      .then(async (response) => {
        if (!response.ok) throw new Error(await response.text())
        return response.json()
      })
      .then(setView)
      .catch((failure) => setErro(String(failure)))
  }, [])
  const midia = useMemo(() => (view ? midiaDaPrevia(view) : undefined), [view])
  const plano = useMemo(() => (view ? planoDaPrevia(view.attempt.id) : undefined), [view])
  const resumo = useMemo(resumoDaPrevia, [])
  if (erro) return <p role="alert">{erro}</p>
  if (!view) return <p>Preparando o simulado…</p>
  const sair = () => {
    location.hash = 'saiu'
  }
  const prova = params.get('simulado') ?? ''
  const faixa = prova.startsWith('construtor/')
    ? 'construtor'
    : prova.startsWith('inventor/')
      ? 'inventor'
      : prova.startsWith('arquiteto/')
        ? 'arquiteto'
        : prova.startsWith('visionario/')
          ? 'visionario'
          : prova.startsWith('realizador/')
            ? 'realizador'
            : 'explorador'
  const tela =
    params.get('tela') === 'ficha' ? (
      <AberturaDoSimulado
        faixa={faixa}
        content={view.content}
        acao={{
          rotulo: 'Começar',
          onClick: () => {
            params.delete('tela')
            params.set('pular', '1')
            location.search = params.toString()
          },
        }}
        onSair={sair}
      />
    ) : (
      <SimuladoDoExplorador
        faixa={faixa}
        initial={view}
        api={api}
        onSair={sair}
        pularAbertura={params.has('pular')}
        treinos={async () => (faixa === 'explorador' ? JOGOS_DO_EXPLORADOR : JOGOS_DO_CONSTRUTOR)}
        midia={
          faixa === 'inventor' ||
          faixa === 'arquiteto' ||
          faixa === 'visionario' ||
          faixa === 'realizador'
            ? midia
            : undefined
        }
        plano={
          faixa === 'arquiteto' || faixa === 'visionario' || faixa === 'realizador'
            ? plano
            : undefined
        }
        resumo={faixa === 'realizador' ? resumo : undefined}
        enderecoDoResumo={faixa === 'realizador' ? '#resumo' : undefined}
        gravarFala={params.has('fala')}
        abrirTreino={(href) => {
          location.hash = href
        }}
      />
    )
  // A medida e a idade da família vêm da raiz, como no Kids; a prova ocupa a página inteira.
  document.documentElement.dataset.band = faixa
  return <div className="flex min-h-dvh w-full flex-col">{tela}</div>
}

/**
 * A sondagem do Realizador (`?tela=sondagem`) e a página "Simulados"
 * (`?tela=avaliacoes&faixa=inventor`, com `&vazia=1` ou `&falha=1`).
 */
function SondagemPreview() {
  document.documentElement.dataset.band = 'realizador'
  return (
    <div className="flex min-h-dvh w-full flex-col">
      <SondagemDoRealizadorTela
        abrirProva={(percurso) => {
          location.hash = percurso
        }}
        onSair={() => {
          location.hash = 'saiu'
        }}
      />
    </div>
  )
}
/** O resumo do Realizador (`?tela=resumo`) e a página pública do link (`&link=scores` ou `process`). */
function ResumoPreview() {
  const link = new URLSearchParams(location.search).get('link') as AssessmentShareLinkLevel | null
  document.documentElement.dataset.band = 'realizador'
  return (
    <KidsBand tone="creme">
      <ResumoDoRealizador
        titulo="Prova intermediária"
        completedAt="2026-12-20T13:45:00.000Z"
        report={RESUMO_DE_EXEMPLO}
        {...(link
          ? { modo: 'link', nivelDoLink: link, expiraEm: '2027-01-20T13:45:00.000Z' }
          : { api: resumoDaPrevia(), onSair: () => history.back() })}
      />
    </KidsBand>
  )
}
function AvaliacoesPreview() {
  const faixa = new URLSearchParams(location.search).get('faixa') as AgeBand | null
  document.documentElement.dataset.band = faixa ?? 'construtor'
  const frase = 'Responda no seu ritmo. Você vê o resultado depois de encerrar.'
  return (
    <PlatformSupports band={faixa ?? 'construtor'} viewerId="previa" readOnly>
      <main id="main-content" data-sz-pagina className="flex min-h-dvh flex-col">
        <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
          <AltoDaPagina
            titulo="Simulados"
            frase={frase}
            fala={['Simulados.', frase]}
            voltar={{ href: '#', label: 'Voltar para a biblioteca' }}
          />
          <ListaDeAvaliacoes libraryId={BIBLIOTECA} subjectKey="previa" />
        </KidsBand>
      </main>
    </PlatformSupports>
  )
}

/** Ensaio local: usa o player e o CSS reais. Nenhuma chamada ao ambiente publicado. */
function Preview() {
  if (new URLSearchParams(location.search).has('simulado')) return <SimuladoPreview />
  const tela = new URLSearchParams(location.search).get('tela')
  if (tela === 'sondagem') return <SondagemPreview />
  if (tela === 'avaliacoes') return <AvaliacoesPreview />
  if (tela === 'resumo') return <ResumoPreview />
  if (tela === 'abertura' || tela === 'trilha') {
    // A página publicada recebe a faixa no <html> pelo PlatformSupports.
    const perfil = new URLSearchParams(location.search).get('perfil')
    document.documentElement.dataset.band =
      perfil === 'explorador' || perfil === 'construtor' ? perfil : 'faisca'
    return <FaiscaTela tela={tela} />
  }
  if (tela)
    return (
      <Frame>
        <FaiscaTela tela={tela} />
      </Frame>
    )
  return <PlayerPreview />
}

function Frame({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex max-w-5xl flex-col gap-6 p-4 sm:p-8">{children}</main>
}

function PlayerPreview() {
  const [initial, setInitial] = useState<ActivityPlayerView | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    fetch(`/__preview/initial${location.search}`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Não deu para abrir o modelo.')
        return response.json()
      })
      .then(setInitial)
      .catch((failure) => setError(String(failure)))
  }, [])
  if (!initial && !error) return <p>Preparando a atividade…</p>
  // Os jogos da Faísca abrem na tela de jogo, como na tentativa do Kids.
  const mecanica = initial ? mecanicaDoJogo(initial.content) : null
  if (initial && mecanica)
    return (
      <ComAsCores cores={jogoNaTrilha(initial.activityTitle, mecanica).cores}>
        <ActivityPlayer
          key={initial.attempt.id}
          atividade={naTela}
          initial={initial}
          api={api}
          workspace={unused}
          playStage={unused}
          onRestarted={() => location.reload()}
          game={partidaDoJogo(initial, mecanica, {
            voltar: MAPA,
            sair: () => {
              location.hash = 'saiu'
            },
          })}
        />
      </ComAsCores>
    )
  if (!initial) return <p role="alert">{error}</p>
  return (
    <main className="flex min-h-dvh flex-col">
      <ActivityPlayer
        key={initial.attempt.id}
        atividade={{
          ...naTela,
          sair: () => {
            location.hash = 'saiu'
          },
        }}
        initial={initial}
        api={api}
        workspace={unused}
        playStage={unused}
        onRestarted={() => location.reload()}
      />
    </main>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('A raiz da prévia não foi encontrada.')
// As mesmas peças que o `Providers` do Kids liga: a família, o Zappy animado e o Chamar um adulto.
createRoot(root).render(
  <PecasDoKids
    chamarAdulto={({ cheio }) => <ChamarAdulto cheio={cheio} />}
    zappy={(jeito) => <Zappy pose={jeito} />}
    familia={(cena) => <FamiliaNaFaixa cena={cena} />}
  >
    <Preview />
  </PecasDoKids>,
)
