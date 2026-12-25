import { ageBandIndex } from '@sistemazero/core/age-bands'
import type { CreativeToolId } from '@sistemazero/core/journey'
import { kidsPageCopy } from '@sistemazero/core/kids-platform'
import { StudioWarmup } from '@sistemazero/member-shell/components/creator/studio-warmup'
import { EsqueletoDeCriacoes } from '@sistemazero/member-shell/components/estados/esqueletos-de-lista'
import { Suspense } from 'react'
import { Criar } from '@/components/kids/criar/criar'
import { escolhasDoCriar } from '@/components/kids/criar/ferramentas'
import { CriacoesDasOficinas } from '@/components/kids/criar/oficinas'
import { PorFerramenta } from '@/components/kids/criar/por-ferramenta'
import { SecaoPorFerramenta } from '@/components/kids/criar/secao-por-ferramenta'
import { KidsBand } from '@/components/kids/kids-band'
import { NumerosDaPagina } from '@/components/kids/moldura/numeros-da-pagina'
import { bandName } from '@/lib/band-tracks'
import { readCreationsGrid } from '@/lib/home-data-read'
import { comunidadeContinuarUrl } from '@/lib/links'
import { nextBandToolsLine } from '@/lib/next-band-tools'
import { getCreativeTools } from '@/server/creative-tools'
import { getCriacoesPorFerramenta } from '@/server/criacoes-por-ferramenta'
import { getCreationArchive } from '@/server/home-data'
import { ageBandsReadonly } from '@/server/members'
import { listOwnCreationIndex } from '@/server/own-creation-index'
import { getPensaOpenQuestions } from '@/server/pensa-open-questions'
import { getKidsPlatformContext } from '@/server/platform-context'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

/** "3 dúvidas abertas", pelo endereço do quadro do Pensa. */
async function duvidasAbertas(): Promise<Record<string, string>> {
  const total = new Map<string, number>()
  for (const { boardId } of await getPensaOpenQuestions()) {
    const href = `/pensa?quadro=${encodeURIComponent(boardId)}`
    total.set(href, (total.get(href) ?? 0) + 1)
  }
  return Object.fromEntries(
    [...total].map(([href, n]) => [href, n === 1 ? '1 dúvida aberta' : `${n} dúvidas abertas`]),
  )
}

async function CriacoesPorFerramenta({
  abertas,
  comPlanos,
}: {
  abertas: readonly CreativeToolId[]
  comPlanos: boolean
}) {
  return <PorFerramenta {...(await getCriacoesPorFerramenta(abertas, comPlanos))} />
}

/**
 * Criar, nas sete faixas. A página lê as ferramentas da faixa, as criações da conta e o que chega na
 * próxima faixa; quem monta a tela é `Criar`.
 */
export default async function CriarPage() {
  const [{ tools, learner }, catalogo, { presentationBand: faixa }] = await Promise.all([
    getCreativeTools(),
    ageBandsReadonly().catch(() => null),
    getKidsPlatformContext(),
  ])
  const nomeDaFaixa = (qual: Parameters<typeof bandName>[0]) => bandName(qual, catalogo)
  const escolhas = escolhasDoCriar(tools, faixa, nomeDaFaixa)
  const abertas = escolhas.flatMap(({ id, estado }) => (estado === 'abre' ? [id] : []))
  const comPlanos = learner?.capabilities.includes('pensa') ?? false
  const emLista = faixa === 'construtor' || faixa === 'inventor'
  const maiores = faixa === null || ageBandIndex(faixa) >= ageBandIndex('visionario')
  const [criacoes, duvidas] = await Promise.all([
    (emLista
      ? getCreationArchive(abertas, comPlanos)
      : readCreationsGrid({
          read: shell.gateway.gatewayFetchReadonly,
          cloudIndex: listOwnCreationIndex,
          editable: (tool) => abertas.includes(tool),
        })
    ).catch(() => null),
    faixa === 'arquiteto' ? duvidasAbertas() : undefined,
  ])
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-[calc(var(--fx-vao)*1.4)]">
      {abertas[0] === 'estudio-completo' ? <StudioWarmup /> : null}
      <Criar
        frase={kidsPageCopy(faixa).create}
        escolhas={escolhas}
        criacoes={criacoes?.items ?? null}
        completo={criacoes?.complete ?? false}
        etiquetas={duvidas}
        comZappy={learner?.capabilities.includes('ai')}
        comPonte={faixa === 'inventor' && learner?.capabilities.includes('bridge')}
        proximaFaixa={nextBandToolsLine(
          learner,
          nomeDaFaixa,
          (produto) => tools.find((tool) => tool.id === produto)?.owned !== false,
        )}
        numeros={<NumerosDaPagina />}
        porFerramenta={
          maiores ? (
            <SecaoPorFerramenta vazia={criacoes?.complete === true && !criacoes.items.length}>
              <Suspense fallback={<EsqueletoDeCriacoes />}>
                <CriacoesPorFerramenta abertas={abertas} comPlanos={comPlanos} />
              </Suspense>
            </SecaoPorFerramenta>
          ) : undefined
        }
      >
        {faixa === 'faisca' || faixa === 'explorador' ? null : (
          <CriacoesDasOficinas comunidade={comunidadeContinuarUrl('criar-oficinas-ao-vivo')} />
        )}
      </Criar>
    </KidsBand>
  )
}
