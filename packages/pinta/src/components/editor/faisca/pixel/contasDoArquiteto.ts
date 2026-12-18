/**
 * O trabalho do ARQUITETO no pixel (18/12/2026), sem React: os contextos do Conferir medidos no
 * quadro de pixel, a conferência dos critérios (a MESMA régua do vetor, `conferirCriterio`, com a
 * leitura feita nos pixels) e a comparação A|B.
 *
 * ⭐ O pixel não tem versões no formato (o vetor guarda a A em `versions`). A A da comparação fica
 * NESTE APARELHO (`sz:pinta:pixel:alternativa:<assetId>`, a última de cada desenho, e na memória da
 * aba), como as setas dos Estados no vetor. O documento guarda só o `arquiteto.comparacao` (o id da
 * A, os votos e a escolhida). Em outro aparelho a A não aparece e a tela diz isso.
 *
 * ⚠️ O trabalho só grava com `FAIXA_NO_PIXEL.liga` (`comArquiteto` → `comTrabalhoNoPixel`). Os textos
 * são da criança: nunca vão à voz da plataforma.
 */
import {
  ARQUITETO_VISTAS,
  ARQUITETO_WORK_LIMITS,
  type ArquitetoContexto,
  type ArquitetoCriterio,
  type ArquitetoWork,
} from '@sistemazero/core/creations/arquiteto-work'
import { pintaAssetFromWire, pintaAssetToWire } from '../../../../assets/wire'
import { TRANSPARENT_INDEX } from '../../../../core/palette'
import type { PintaBitmap, PixelLayeredAsset } from '../../../../core/project'
import {
  AGORA,
  CONTEXTOS_MEDIDOS,
  type Conferencia,
  DIFERENCA_DE_TOM,
  type LeituraDoContexto,
  novoIdDoArquiteto,
} from '../arquiteto'
import {
  CONTEXTO_CENARIO,
  CONTRASTE_MINIMO,
  comoDaltonismo,
  contraste,
  contrasteTexto,
  luminancia,
} from '../arquitetoContextos'
import { ARQUITETO_COPY as C } from '../arquitetoCopy'
import { comArquiteto, corPrincipalDoPixel } from './pixelFaixa'
import { PIXEL_FAIXA_COPY as P } from './pixelFaixaCopy'

/** Os contextos que existem no pixel (as vistas do Molda não). */
export type ContextoDoPixel = Exclude<ArquitetoContexto, (typeof ARQUITETO_VISTAS)[number]>

export function ehContextoDoPixel(
  contexto: ArquitetoContexto | null | undefined,
): contexto is ContextoDoPixel {
  return !!contexto && !(ARQUITETO_VISTAS as readonly string[]).includes(contexto)
}

/** Os contextos do palco do pixel, na ordem do vetor; a tritanopia entra pelos Apoios. */
export function contextosDoPixel(tritanopia: boolean): ContextoDoPixel[] {
  const base: ContextoDoPixel[] = [
    'dia',
    'noite',
    'icone',
    'semcor',
    'deuteranopia',
    'protanopia',
    'silhueta',
    'longe',
  ]
  return tritanopia ? [...base, 'tritanopia'] : base
}

/** As cores do quadro pela quantidade de quadradinhos (a mais usada primeiro), sem repetir. */
export function coresPorQuantidade(
  bitmap: PintaBitmap | null,
  colors: readonly string[],
): string[] {
  if (!bitmap) return []
  const conta = new Map<string, number>()
  for (const value of bitmap.data) {
    if (value === TRANSPARENT_INDEX) continue
    const cor = (colors[value] ?? '').toLowerCase()
    if (!/^#[0-9a-f]{6}$/.test(cor)) continue
    conta.set(cor, (conta.get(cor) ?? 0) + 1)
  }
  return [...conta.entries()].sort((a, b) => b[1] - a[1]).map(([cor]) => cor)
}

/**
 * O que o contexto mostra do quadro de pixel: medido (céus, sem cor, daltonismo) ou para olhar
 * (ícone, silhueta, de longe). As notas são as do vetor (`lerContexto`).
 */
export function lerContextoDoPixel(
  contexto: ArquitetoContexto,
  bitmap: PintaBitmap | null,
  colors: readonly string[],
): LeituraDoContexto {
  if (!ehContextoDoPixel(contexto))
    return { selo: 'olhar', nota: C.evidenciaSemContexto, razao: null }
  if (contexto === 'icone') return { selo: 'olhar', nota: C.notaIcone, razao: null }
  if (contexto === 'silhueta') return { selo: 'olhar', nota: C.notaSilhueta, razao: null }
  if (contexto === 'longe') return { selo: 'olhar', nota: C.notaLonge, razao: null }
  const principal = corPrincipalDoPixel(bitmap, colors)
  if (!principal) return { selo: 'olhar', nota: P.semCorPrincipal, razao: null }
  if (contexto === 'dia' || contexto === 'noite') {
    const razao = contraste(principal, CONTEXTO_CENARIO[contexto].ceu)
    return {
      selo: razao >= CONTRASTE_MINIMO ? 'passa' : 'naoPassa',
      nota: C.notaCeu(contexto === 'noite', contrasteTexto(razao)),
      razao,
    }
  }
  if (contexto === 'semcor') {
    const [a, b] = coresPorQuantidade(bitmap, colors)
    if (!a || !b) return { selo: 'olhar', nota: C.notaSemCorUma, razao: null }
    const ok = Math.abs(luminancia(a) - luminancia(b)) > DIFERENCA_DE_TOM
    return {
      selo: ok ? 'passa' : 'confira',
      nota: ok ? C.notaSemCorOk : C.notaSemCorParecido,
      razao: null,
    }
  }
  const chao = CONTEXTO_CENARIO.dia.chao
  const razao = contraste(comoDaltonismo(principal, contexto), comoDaltonismo(chao, contexto))
  return {
    selo: razao >= CONTRASTE_MINIMO ? 'passa' : 'confira',
    nota: C.notaDaltonismo(C.contexto[contexto].toLowerCase(), contrasteTexto(razao)),
    razao,
  }
}

/**
 * A conferência de um critério no pixel: a régua do `conferirCriterio` do vetor. O contexto do
 * critério precisa estar LIGADO (no pixel, o escolhido no painel Contextos); nos medidos a medida
 * decide e vira a evidência; nos de olhar (e nas vistas do Molda) quem decide é a pessoa
 * (`pedido`: `false` = não passou).
 */
export function conferirCriterioNoPixel(
  criterio: ArquitetoCriterio,
  bitmap: PintaBitmap | null,
  colors: readonly string[],
  ligados: readonly ArquitetoContexto[],
  pedido: boolean | null,
): Conferencia {
  // As vistas do Molda (`frente`, `lado`, ...) não existem no pixel: o critério com uma delas vira
  // critério de olhar (nunca pede um contexto que a tela não tem), como no vetor.
  if (criterio.contexto && !ehContextoDoPixel(criterio.contexto))
    return {
      tipo: 'marcar',
      passou: pedido !== false,
      evidencia: C.evidenciaOlhei(C.contexto[criterio.contexto]),
    }
  const contexto = criterio.contexto
  if (contexto && !ligados.includes(contexto)) return { tipo: 'ligar', contexto }
  if (contexto && CONTEXTOS_MEDIDOS.includes(contexto)) {
    const leitura = lerContextoDoPixel(contexto, bitmap, colors)
    if (leitura.selo === 'olhar') return { tipo: 'nada' }
    return {
      tipo: 'marcar',
      passou: pedido !== false && leitura.selo === 'passa',
      evidencia: leitura.nota,
    }
  }
  return {
    tipo: 'marcar',
    passou: pedido !== false,
    evidencia: contexto ? C.evidenciaOlhei(C.contexto[contexto]) : C.evidenciaSemContexto,
  }
}

// ── A comparação A|B ────────────────────────────────────────────────────────

/** A A de cada desenho, neste aparelho (a última "alternativa" feita). */
export const chaveDaAlternativa = (assetId: string) => `sz:pinta:pixel:alternativa:${assetId}`

/** A memória da aba (vale mesmo sem armazenamento ou com ele cheio). */
const NA_MEMORIA = new Map<string, PixelLayeredAsset>()

function ehPixel(asset: unknown): asset is PixelLayeredAsset {
  const kind = (asset as { kind?: unknown } | null)?.kind
  return kind === 'pixel-sprite' || kind === 'pixel-background'
}

/** Guarda o desenho de agora como a A (`id`). Na memória sempre; no aparelho quando cabe. */
export function guardarAlternativa(asset: PixelLayeredAsset, id: string): void {
  NA_MEMORIA.set(`${asset.id}:${id}`, asset)
  try {
    localStorage.setItem(
      chaveDaAlternativa(asset.id),
      JSON.stringify({ id, desenho: pintaAssetToWire(asset) }),
    )
  } catch {
    // Sem armazenamento (ou cheio): a A vale nesta aba.
  }
}

/** A A guardada (`null` quando ela ficou em outro aparelho ou o armazenamento foi limpo). */
export function lerAlternativa(assetId: string, id: string): PixelLayeredAsset | null {
  const memoria = NA_MEMORIA.get(`${assetId}:${id}`)
  if (memoria) return memoria
  try {
    const raw = JSON.parse(localStorage.getItem(chaveDaAlternativa(assetId)) ?? 'null') as {
      id?: unknown
      desenho?: unknown
    } | null
    if (!raw || raw.id !== id) return null
    const desenho = pintaAssetFromWire(raw.desenho)
    if (!ehPixel(desenho)) return null
    NA_MEMORIA.set(`${assetId}:${id}`, desenho)
    return desenho
  } catch {
    return null
  }
}

/** O que é do desenho e NÃO da arte: fica o de agora quando a A volta. */
const IDENTIDADE_E_TRABALHO = [
  'id',
  'name',
  'createdAt',
  'updatedAt',
  'projectRef',
  'sourceRef',
  'schema',
  'credits',
  'plan',
  'testLog',
  'checks',
  'arquiteto',
] as const

/**
 * O desenho de agora com a ARTE da A (camadas, quadros, paleta, tamanho) e a identidade e o
 * trabalho de agora. `null` quando a A é de outro tipo.
 */
export function comArteDe<A extends PixelLayeredAsset>(
  atual: A,
  outra: PixelLayeredAsset,
): A | null {
  if (outra.kind !== atual.kind) return null
  const arte: Record<string, unknown> = { ...outra }
  for (const chave of IDENTIDADE_E_TRABALHO) delete arte[chave]
  const fica: Record<string, unknown> = {}
  for (const chave of IDENTIDADE_E_TRABALHO)
    if ((atual as unknown as Record<string, unknown>)[chave] !== undefined)
      fica[chave] = (atual as unknown as Record<string, unknown>)[chave]
  return { ...arte, ...fica } as A
}

/**
 * "Fazer uma alternativa": abre a comparação com a A = o desenho de agora (o id que a tela guardou
 * com `guardarAlternativa`) e o B = o desenho, que a pessoa muda à vontade. Um desenho novo.
 */
export function abrirComparacao<A extends PixelLayeredAsset>(asset: A, idDaA: string): A {
  return comArquiteto(asset, {
    comparacao: { a: idDaA, b: AGORA, notas: {}, escolhida: null },
  })
}

/**
 * "Ficar com a A ou a B", num desenho novo (um commit): a B é o desenho de agora (fica); a A traz a
 * arte guardada. A decisão entra no diário com o critério que mais pesou. `null` sem comparação ou
 * sem a A neste aparelho.
 */
export function ficarComNoPixel<A extends PixelLayeredAsset>(
  asset: A,
  letra: 'A' | 'B',
  options: { now: number; a: PixelLayeredAsset | null },
): A | null {
  const work: ArquitetoWork = asset.arquiteto ?? {}
  const comparacao = work.comparacao
  if (!comparacao) return null
  const base = letra === 'A' ? (options.a ? comArteDe(asset, options.a) : null) : asset
  if (!base) return null
  const criterio =
    (work.criterios ?? []).find((item) => comparacao.notas[item.id] === letra)?.id ?? ''
  const decisao = {
    id: novoIdDoArquiteto('d'),
    decidi: C.decidiFicar(letra),
    criterio,
    vi: C.viComparacao(false),
    aberto: C.abertoComparacao(letra),
    em: new Date(options.now).toISOString(),
  }
  const decisoes = [decisao, ...(work.decisoes ?? [])].slice(0, ARQUITETO_WORK_LIMITS.decisoes)
  return comArquiteto(base, {
    comparacao: { ...comparacao, escolhida: letra },
    decisoes,
  })
}
