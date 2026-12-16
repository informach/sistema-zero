import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import type { CreativeToolId } from '@sistemazero/core/journey'
import { kidsPageCopy } from '@sistemazero/core/kids-platform'
import { StudioWarmup } from '@sistemazero/member-shell/components/creator/studio-warmup'
import { LiveCreationList } from '@sistemazero/member-shell/components/live/live-creation-list'
import { Code2, Plus, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { type CSSProperties, Suspense } from 'react'
import { ArquitetoCriacoes } from '@/components/kids/arquiteto/arquiteto-criacoes'
import { Orientacao } from '@/components/kids/arquiteto/arquiteto-home'
import { ARQ_FERRAMENTA } from '@/components/kids/arquiteto/ferramentas'
import { ConstrutorAcervo } from '@/components/kids/construtor/construtor-acervo'
import { CreatorWorks } from '@/components/kids/creator-works'
import { ConstrutorTopo } from '@/components/kids/explorador/explorador-parts'
import { FaiscaApoios } from '@/components/kids/faisca/faisca-apoios'
import {
  FaiscaCriar,
  type FaiscaEscolha,
  FaiscaFerramentas,
} from '@/components/kids/faisca/faisca-criar'
import { corDa, FAISCA_COR, FaiscaCabecalho } from '@/components/kids/faisca/faisca-parts'
import { FAISCA_FERRAMENTA } from '@/components/kids/home/faisca-home'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import { LearningOrientation } from '@/components/kids/learning-orientation'
import { ToolArt } from '@/components/kids/tool-art'
import { bandName } from '@/lib/band-tracks'
import { bandTheme, bandVisual, jeitoDeProjeto, jeitoPequeno } from '@/lib/band-visual'
import { readCreationsGrid } from '@/lib/home-data-read'
import { comunidadeContinuarUrl } from '@/lib/links'
import { nextBandToolsLine } from '@/lib/next-band-tools'
import { TOOL_SIGNATURE } from '@/lib/tool-signature'
import { getCreativeTools, type KidsCreativeTool } from '@/server/creative-tools'
import { getCreationArchive } from '@/server/home-data'
import { ageBandsReadonly } from '@/server/members'
import { listOwnCreationIndex } from '@/server/own-creation-index'
import { getPensaOpenQuestions } from '@/server/pensa-open-questions'
import { getKidsPlatformContext } from '@/server/platform-context'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

/** O que cada ferramenta FAZ e a cor da capa (prancha Kids-Criar). Nome e endereço: `TOOL_SIGNATURE`. */
const FERRAMENTAS: Record<CreativeToolId, { descricao: string; cor: string }> = {
  'estudio-completo': { descricao: 'Monte jogos com blocos.', cor: '#1b5cf3' },
  pinta: { descricao: 'Desenhe personagens e cenários.', cor: '#6b3fd1' },
  molda: { descricao: 'Monte peças em 3D.', cor: '#0e7c86' },
  pensa: { descricao: 'Registre e organize suas ideias.', cor: '#d97a00' },
}

/** O que cada ferramenta faz no Arquiteto (prancha P9) e a etiqueta do que ela tem. */
const ARQ_CRIAR: Record<CreativeToolId, { frase: string; etiqueta: string }> = {
  'estudio-completo': {
    frase: 'Jogos com blocos, Ponte e código no Estúdio Pro.',
    etiqueta: 'Blocos · Ponte · Pro',
  },
  pinta: {
    frase: 'Personagens, cenários e animações quadro a quadro.',
    etiqueta: 'Camadas · Quadros',
  },
  molda: { frase: 'Peças e cenários 3D com medidas exatas.', etiqueta: 'Vistas · Precisão' },
  pensa: {
    frase: 'Planos, critérios, fontes e decisões do projeto.',
    etiqueta: 'Decisões · Versões',
  },
}

/** A ordem da prancha: Estúdio, Pinta, Molda e Pensa. */
const ORDEM: CreativeToolId[] = ['estudio-completo', 'pinta', 'molda', 'pensa']

/** Abre já (a ferramenta da faixa, com o produto, e o Estúdio com blocos para criar). */
function opens(tool: KidsCreativeTool): boolean {
  return tool.state === 'available' && (!tool.studioCurriculum || tool.studioCurriculum === 'ready')
}

/**
 * O Criar (trilhas por faixa, U1: prancha Kids-Criar). As ferramentas no alto, cada uma com a capa
 * na cor dela (a que ainda não abre, apagada e com o porquê), o aviso do que chega na próxima faixa
 * e as criações da criança. Saíram o herói dos cursos e os modos da Jornada.
 */
export default async function CriarPage() {
  const [{ tools, learner }, catalog, platform] = await Promise.all([
    getCreativeTools(),
    ageBandsReadonly().catch(() => null),
    getKidsPlatformContext(),
  ])
  const band = platform.presentationBand
  const young = band === 'faisca' || band === 'explorador'
  const order = young ? (['pinta', 'molda', 'estudio-completo', 'pensa'] as const) : ORDEM
  const ordered = order.flatMap((id) => tools.filter((tool) => tool.id === id))
  const primeira = ordered.find(opens)
  const warmup = primeira?.id === 'estudio-completo' ? <StudioWarmup /> : null
  const aviso = nextBandToolsLine(
    learner,
    (band) => bandName(band, catalog),
    (product) => tools.find((tool) => tool.id === product)?.owned !== false,
  )
  const visual = bandVisual(band)
  if (bandTheme(band) === 'arquiteto') {
    const abre = new Set(ordered.filter(opens).map((tool) => tool.id))
    const [grade, duvidas] = await Promise.all([
      readCreationsGrid({
        read: shell.gateway.gatewayFetchReadonly,
        cloudIndex: listOwnCreationIndex,
        editable: (tool) => abre.has(tool),
      }),
      getPensaOpenQuestions(),
    ])
    // "3 dúvidas abertas" na etiqueta do quadro do Pensa (pelo endereço da criação).
    const abertas = new Map<string, number>()
    for (const duvida of duvidas) {
      const href = `/pensa?quadro=${encodeURIComponent(duvida.boardId)}`
      abertas.set(href, (abertas.get(href) ?? 0) + 1)
    }
    const etiquetas = Object.fromEntries(
      [...abertas].map(([href, total]) => [
        href,
        total === 1 ? '1 dúvida aberta' : `${total} dúvidas abertas`,
      ]),
    )
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-6">
        {warmup}
        <div className="flex flex-wrap items-start gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="sz-display text-[2.375rem] leading-tight">Criar</h1>
            <p className="mt-1 font-bold text-(--sz-ink-muted) text-[1.0625rem]">
              Integre componentes, compare soluções e revise o conjunto com critérios.
            </p>
          </div>
          {primeira ? (
            <Link
              href={TOOL_SIGNATURE[primeira.id].href}
              prefetch={false}
              className="aq-botao shrink-0"
            >
              <Plus className="size-5" aria-hidden />
              Nova criação
            </Link>
          ) : null}
        </div>
        <Orientacao />
        <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 xl:grid-cols-4">
          {ordered.map((tool) => {
            const { nome } = ARQ_FERRAMENTA[tool.id]
            const arq = ARQ_CRIAR[tool.id]
            const status = statusLine(tool, (faixa) => bandName(faixa, catalog))
            const corpo = (
              <>
                <span className="relative grid h-36 place-items-center bg-(--chao-alt)">
                  {/* Marco C (C7): só a imagem aprovada da ferramenta, sem selo ao lado (12/12). */}
                  <ToolArt tool={tool.id} className="size-24" />
                </span>
                <span className="flex flex-1 flex-col gap-1.5 p-4">
                  <b className="sz-display text-[1.375rem]">{nome}</b>
                  <span className="font-bold text-(--sz-ink-muted) text-sm">{arq.frase}</span>
                  {status ? (
                    <span className="font-bold text-sm">{status}</span>
                  ) : (
                    <span className="aq-etq mt-auto w-fit">{arq.etiqueta}</span>
                  )}
                </span>
              </>
            )
            return (
              <li key={tool.id}>
                {opens(tool) || tool.studioCurriculum === 'empty' ? (
                  <Link
                    href={opens(tool) ? TOOL_SIGNATURE[tool.id].href : '/trilhas'}
                    prefetch={false}
                    className="aq-carta flex h-full flex-col overflow-hidden"
                  >
                    {corpo}
                  </Link>
                ) : (
                  <div className="aq-carta flex h-full flex-col overflow-hidden opacity-60">
                    {corpo}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        {aviso ? (
          <p className="flex items-center gap-3 rounded-[1.25rem] bg-(--band-ceu) px-5 py-4 font-bold text-sm">
            <Sparkles className="size-5 shrink-0" aria-hidden="true" />
            {aviso}
          </p>
        ) : null}
        <ArquitetoCriacoes
          criacoes={grade.items}
          incompleta={!grade.complete}
          etiquetas={etiquetas}
        />
        {ordered.length ? (
          <details id="acervo" className="aq-carta p-5">
            <summary className="min-h-11 cursor-pointer font-extrabold">
              Organizar e arquivar criações
            </summary>
            <Suspense
              fallback={
                <p role="status" className="font-semibold text-muted-foreground text-sm">
                  Buscando suas criações…
                </p>
              }
            >
              <CreatorWorks
                available={ordered.filter(opens).map((tool) => tool.id)}
                plannerAvailable={learner?.capabilities.includes('pensa') ?? false}
              />
            </Suspense>
          </details>
        ) : null}
        <LiveCreationList membershipHref={comunidadeContinuarUrl('criar-oficinas-ao-vivo')} />
      </KidsBand>
    )
  }
  if (visual === 'faisca') {
    // O Criar da Faísca (proposta de 16/12/2026, guiada pelo guia de perfis pedagógicos): a fala
    // do Zappy, o Continuar, as quatro escolhas com as palavras das galerias e Minhas criações
    // misturadas, como no Início. A ferramenta de outra faixa não aparece; a que a conta não tem
    // chama um adulto.
    const abre = new Set(ordered.filter(opens).map((tool) => tool.id))
    const grade = await readCreationsGrid({
      read: shell.gateway.gatewayFetchReadonly,
      cloudIndex: listOwnCreationIndex,
      editable: (tool) => abre.has(tool),
    }).catch(() => null)
    const escolhas: FaiscaEscolha[] = ordered
      .filter((tool) => tool.state !== 'band-locked')
      .map((tool) => ({
        id: tool.id,
        frase: `no ${TOOL_SIGNATURE[tool.id].nome}`,
        estado: opens(tool)
          ? { tipo: 'abre', href: TOOL_SIGNATURE[tool.id].href }
          : tool.state === 'available' && tool.studioCurriculum === 'empty'
            ? { tipo: 'abre', href: '/trilhas' }
            : tool.state === 'not-included'
              ? { tipo: 'adulto' }
              : { tipo: 'fechada' },
      }))
    return (
      <KidsBand tone="creme">
        <FaiscaCriar
          fala={kidsPageCopy(band).create}
          escolhas={escolhas}
          criacoes={grade?.items ?? null}
          completo={grade?.complete ?? false}
          apoios={<FaiscaApoios />}
        />
      </KidsBand>
    )
  }
  if (jeitoPequeno(visual)) {
    // O Criar do Explorador (proposta visual de 11/12/2026): cartões com a frase do que cada
    // ferramenta faz, os atalhos por ferramenta e Nova criação.
    const frases: Record<CreativeToolId, string> = {
      pinta: 'Desenhe, copie e mude partes.',
      molda: 'Monte peças em 3D e gire.',
      'estudio-completo': 'Monte blocos e faça o jogo andar.',
      pensa: 'Junte imagens e palavras do seu plano.',
    }
    const visiveis = ordered.filter(
      (tool) => tool.state === 'available' || tool.state === 'unavailable',
    )
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
        {warmup}
        <FaiscaCabecalho
          titulo="Criar"
          fala={[
            'Criar',
            ...visiveis.map((tool) => `${TOOL_SIGNATURE[tool.id].nome}: ${frases[tool.id]}.`),
          ]}
          extra={
            primeira ? (
              <Link
                href={TOOL_SIGNATURE[primeira.id].href}
                prefetch={false}
                className="fx-botao fx-botao--ex"
                style={corDa('inicio')}
              >
                <Plus className="size-6" aria-hidden />
                Nova criação
              </Link>
            ) : null
          }
        />
        <p className="-mt-4 font-bold text-(--sz-ink-muted) text-xl">
          Escolha uma ferramenta, mude uma parte e teste.
        </p>
        <FaiscaFerramentas
          ferramentas={visiveis.map((tool) => ({
            id: tool.id,
            nome: TOOL_SIGNATURE[tool.id].nome,
            frase: frases[tool.id],
            href: opens(tool)
              ? TOOL_SIGNATURE[tool.id].href
              : tool.studioCurriculum === 'empty'
                ? '/trilhas'
                : null,
          }))}
        />
        {ordered.length ? (
          <nav aria-label="Ir para as criações de" className="flex flex-wrap gap-2">
            {ordered.filter(opens).map((tool) => (
              <a
                key={tool.id}
                href={`#${tool.id}`}
                className="fx-botao fx-botao--branco fx-botao--ex min-h-12 px-4 text-lg text-(--sz-ink)"
              >
                {TOOL_SIGNATURE[tool.id].nome}
              </a>
            ))}
          </nav>
        ) : null}
        {ordered.length ? (
          <div id="acervo">
            <Suspense
              fallback={
                <p role="status" className="font-semibold text-lg text-muted-foreground">
                  Buscando suas criações…
                </p>
              }
            >
              <CreatorWorks
                available={ordered.filter(opens).map((tool) => tool.id)}
                plannerAvailable={learner?.capabilities.includes('pensa') ?? false}
                visual={visual}
              />
            </Suspense>
          </div>
        ) : null}
      </KidsBand>
    )
  }
  if (jeitoDeProjeto(visual)) {
    // O Criar do Construtor (proposta visual de 11/12/2026, prancha P8): as ferramentas com o nível
    // de cada uma nesta faixa, o Novo projeto e o Meu acervo numa lista só.
    const plannerAvailable = learner?.capabilities.includes('pensa') ?? false
    const comZappy = learner?.capabilities.includes('ai') ?? false
    // O Inventor (prancha P8 da proposta dele): o Estúdio com o Jogo 2D e o 3D desde o começo, a
    // frase de cada ferramenta na faixa (a do core) e o aviso da Ponte, que chega nesta faixa.
    const inventor = visual === 'inventor'
    const comPonte = inventor && (learner?.capabilities.includes('bridge') ?? false)
    const fraseDaFaixa = (tool: 'studio' | 'pinta' | 'molda' | 'pensa') =>
      creatorPedagogicalPresentation(tool, 'inventor').help
    const nivel: Record<CreativeToolId, { frase: string; selo: string | null }> = {
      'estudio-completo': {
        frase: inventor
          ? fraseDaFaixa('studio')
          : 'Monte jogos com blocos: regras, valores e fases.',
        selo: inventor ? 'Jogo 2D e 3D' : 'Jogo 2D',
      },
      pinta: {
        frase: inventor ? fraseDaFaixa('pinta') : 'Desenhe com camadas, quadros e mapas.',
        selo: 'Completo',
      },
      molda: {
        frase: inventor ? fraseDaFaixa('molda') : 'Modele em 3D com vistas e materiais.',
        selo: 'Intermediário',
      },
      pensa: {
        frase: inventor
          ? fraseDaFaixa('pensa')
          : comZappy
            ? 'Planeje com o quadro e o Zappy.'
            : 'Planeje com o quadro.',
        selo: comZappy ? 'Com o Zappy' : null,
      },
    }
    const visiveis = ordered.filter(
      (tool) => tool.state === 'available' || tool.state === 'unavailable',
    )
    const abertas = ordered.filter(opens).map((tool) => tool.id)
    const acervo = await getCreationArchive(abertas, plannerAvailable).catch(() => null)
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
        {warmup}
        <ConstrutorTopo
          titulo="Criar"
          frase={kidsPageCopy(band).create}
          extra={
            primeira ? (
              <Link
                href={TOOL_SIGNATURE[primeira.id].href}
                prefetch={false}
                className={inventor ? 'fx-botao fx-botao--in' : 'fx-botao fx-botao--co'}
                style={corDa('inicio')}
              >
                <Plus className="size-5" aria-hidden />
                Novo projeto
              </Link>
            ) : null
          }
        />
        <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
          {visiveis.map((tool) => {
            const { parte } = FAISCA_FERRAMENTA[tool.id]
            const cor = FAISCA_COR[parte].cor
            const status = statusLine(tool, (b) => bandName(b, catalog))
            const corpo = (
              <>
                {/* Marco C (C7): a imagem aprovada da ferramenta num ladrilho claro, sem relevo. */}
                <span
                  aria-hidden
                  className="grid size-16 shrink-0 place-items-center rounded-2xl"
                  style={{ background: `color-mix(in oklab, ${cor} 12%, white)` }}
                >
                  <ToolArt tool={tool.id} className="size-12" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-2">
                    <b className="sz-display text-2xl">{TOOL_SIGNATURE[tool.id].nome}</b>
                    {nivel[tool.id].selo ? (
                      <span
                        className="rounded-full px-2.5 py-0.5 font-black text-xs uppercase tracking-[0.06em]"
                        style={{ background: `color-mix(in oklab, ${cor} 14%, white)`, color: cor }}
                      >
                        {nivel[tool.id].selo}
                      </span>
                    ) : null}
                  </span>
                  <span className="font-bold text-(--sz-ink-muted) text-sm">
                    {status ?? nivel[tool.id].frase}
                  </span>
                </span>
              </>
            )
            const classe = 'fx-carta flex h-full items-center gap-4 p-4'
            return (
              <li key={tool.id}>
                {opens(tool) ? (
                  <Link href={TOOL_SIGNATURE[tool.id].href} prefetch={false} className={classe}>
                    {corpo}
                  </Link>
                ) : tool.studioCurriculum === 'empty' ? (
                  <Link href="/trilhas" prefetch={false} className={classe}>
                    {corpo}
                  </Link>
                ) : (
                  <div className={`${classe} opacity-60`}>{corpo}</div>
                )}
              </li>
            )
          })}
        </ul>
        {comPonte ? <NovoNaFaixaPonte /> : null}
        {acervo ? (
          <ConstrutorAcervo
            criacoes={acervo.items}
            completo={acervo.complete}
            inventor={inventor}
          />
        ) : (
          <p role="status" className="font-bold">
            Não conseguimos abrir o Meu acervo agora. Suas criações continuam guardadas.
          </p>
        )}
        {ordered.length ? (
          <details id="acervo" className="fx-carta-plana p-5 md:p-6">
            <summary className="min-h-11 cursor-pointer font-black text-lg">
              Ver por ferramenta (renomear, apagar e mais)
            </summary>
            <div className="mt-4">
              <Suspense
                fallback={
                  <p role="status" className="font-semibold text-muted-foreground text-sm">
                    Buscando suas criações…
                  </p>
                }
              >
                <CreatorWorks
                  available={abertas}
                  plannerAvailable={plannerAvailable}
                  visual={visual}
                />
              </Suspense>
            </div>
          </details>
        ) : null}
        {aviso ? (
          <p className="flex items-center gap-3 self-start rounded-[1.25rem] bg-[#eef3ff] px-5 py-3 font-bold text-[#1343b8]">
            <Sparkles className="size-5 shrink-0" aria-hidden="true" />
            {aviso}
          </p>
        ) : null}
        <LiveCreationList membershipHref={comunidadeContinuarUrl('criar-oficinas-ao-vivo')} />
      </KidsBand>
    )
  }
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-6">
      {warmup}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <KidsPageHeader title="Criar" subtitle={kidsPageCopy(band).create} />
        {primeira ? (
          <Link
            href={TOOL_SIGNATURE[primeira.id].href}
            prefetch={false}
            className="sz-btn-gradient h-12 shrink-0 px-6"
          >
            Nova criação
          </Link>
        ) : null}
      </div>

      <LearningOrientation band={band} />
      <ul className="m-0 grid list-none gap-4 p-0 [grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr))]">
        {ordered
          .filter((tool) => !young || tool.state === 'available' || tool.state === 'unavailable')
          .map((tool) => {
            const assinatura = TOOL_SIGNATURE[tool.id]
            const ferramenta = FERRAMENTAS[tool.id]
            const status = statusLine(tool, (band) => bandName(band, catalog))
            const corpo = (
              <>
                {/* Marco C (C7): a imagem aprovada da ferramenta num ladrilho claro. */}
                <span
                  aria-hidden
                  className="grid h-28 w-full place-items-center rounded-[18px]"
                  style={{ background: `color-mix(in oklab, ${ferramenta.cor} 12%, white)` }}
                >
                  <ToolArt tool={tool.id} className="size-20" />
                </span>
                <span className="mt-3 block font-extrabold text-lg">{assinatura.nome}</span>
                <span className="mt-1 block text-muted-foreground text-sm">
                  {ferramenta.descricao}
                </span>
                {status ? <span className="mt-2 block font-bold text-sm">{status}</span> : null}
              </>
            )
            return (
              <li key={tool.id} className="h-full">
                {opens(tool) ? (
                  <Link
                    href={assinatura.href}
                    prefetch={false}
                    className="kids-carta block h-full p-4"
                  >
                    {corpo}
                  </Link>
                ) : tool.studioCurriculum === 'empty' ? (
                  // O Estúdio sem blocos ainda: os blocos vêm das trilhas, então o cartão leva até elas.
                  <Link href="/trilhas" prefetch={false} className="kids-carta block h-full p-4">
                    {corpo}
                  </Link>
                ) : (
                  <div className="kids-carta h-full p-4 opacity-60">{corpo}</div>
                )}
              </li>
            )
          })}
      </ul>

      {aviso && !young ? (
        <p className="flex items-center gap-3 rounded-[1.25rem] bg-(--band-ceu) px-5 py-4 font-bold text-sm">
          <Sparkles className="size-5 shrink-0" aria-hidden="true" />
          {aviso}
        </p>
      ) : null}

      {ordered.length ? (
        <div id="acervo" className="rounded-[1.75rem] bg-card p-5 md:p-7">
          <Suspense
            fallback={
              <p role="status" className="font-semibold text-muted-foreground text-sm">
                Buscando suas criações…
              </p>
            }
          >
            <CreatorWorks
              available={ordered.filter(opens).map((tool) => tool.id)}
              plannerAvailable={learner?.capabilities.includes('pensa') ?? false}
            />
          </Suspense>
        </div>
      ) : null}
      <LiveCreationList membershipHref={comunidadeContinuarUrl('criar-oficinas-ao-vivo')} />
    </KidsBand>
  )
}

/** Por que a ferramenta ainda não abre (a que abre não tem linha). */
function statusLine(
  tool: KidsCreativeTool,
  name: (band: NonNullable<KidsCreativeTool['opensAt']>) => string,
): string | null {
  if (opens(tool)) return null
  if (tool.state === 'available')
    return tool.studioCurriculum === 'empty'
      ? 'Os blocos para criar vêm das trilhas'
      : 'Não foi possível consultar seus blocos agora'
  if (tool.state === 'band-locked')
    return tool.opensAt ? `Chega na faixa ${name(tool.opensAt)}` : 'Ainda não é da sua faixa'
  if (tool.state === 'not-included') return 'Não incluído nos acessos desta conta'
  return 'Não foi possível consultar agora'
}

/**
 * "Novo na sua faixa: Ponte" (Inventor, prancha P8): a Ponte mostra cada bloco ao lado da linha de
 * texto que faz a mesma coisa. Usar é escolha; os blocos continuam valendo.
 */
function NovoNaFaixaPonte() {
  return (
    <section
      aria-labelledby="novo-ponte"
      className="flex flex-wrap items-center gap-4 rounded-[1.75rem] bg-[#eee8fd] p-5 shadow-[0_0_0_2px_#cdbdf5]"
    >
      <span
        aria-hidden
        className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#6b3fd1] text-white"
      >
        <Code2 className="size-7" />
      </span>
      <div className="min-w-0 flex-[1_1_18rem]">
        <p className="font-black text-[#4b2a9a] text-xs uppercase tracking-[0.08em]">
          Novo na sua faixa
        </p>
        <h2 id="novo-ponte" className="font-black text-xl">
          Ponte: veja seus blocos também em texto
        </h2>
        <p className="font-bold text-(--sz-ink-muted) text-sm">
          No Estúdio, troque Blocos por Ponte. Cada bloco aparece ao lado da linha que faz a mesma
          coisa. Você usa se quiser, e os blocos continuam valendo.
        </p>
      </div>
      <Link
        href="/estudio"
        prefetch={false}
        className="fx-botao fx-botao--in"
        style={{ '--fx-cor': '#6b3fd1', '--fx-degrau': '#4a2a9c' } as CSSProperties}
      >
        Abrir o Estúdio
      </Link>
    </section>
  )
}
