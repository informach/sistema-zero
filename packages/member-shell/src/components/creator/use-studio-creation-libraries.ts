'use client'

import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type {
  StudioMoldaLibraryAdapter,
  StudioPintaLibraryAdapter,
  StudioSonoraLibraryAdapter,
} from '@sistemazero/studio'
import { useLayoutEffect, useMemo } from 'react'
import type { ServerCreationSource } from '../../lib/canonical-creations-cloud'
import type { MoldaHiddenModels } from '../../lib/molda-hidden-models'
import type { PintaHiddenDrawings } from '../../lib/pinta-hidden-drawings'
import { sessionFetch } from '../../lib/session-fetch'
import { usePintaAccount } from './pinta-account-scope'
import { readLibrary } from './read-creation-library'
import { savePintaStudioBundle } from './save-pinta-studio-bundle'

/** Abre a ferramenta de criação do próprio app numa aba nova, sem dar acesso a esta janela. */
function openCreationTool(path: '/pinta' | '/molda' | '/sonora'): void {
  window.open(path, '_blank', 'noopener')
}

/** Same ownership, validation and namespace rules for classic and Pro hosts. */
export function useStudioCreationLibraries(
  localNamespace: string | null,
  pintaOwned: boolean,
  moldaOwned: boolean,
  pessoaId?: string | null,
  /** Os desenhos que a criança tirou da galeria do Pinta (19/12/2026): a gaveta não os mostra. */
  hiddenPinta?: PintaHiddenDrawings,
  /** As criações tiradas da galeria do Molda (19/12/2026): a gaveta também não as mostra. */
  hiddenMolda?: MoldaHiddenModels,
  account?: {
    sonoraBand?: AgeBand | null
    audience: 'kids' | 'adult'
    creationSource?: ServerCreationSource
  },
) {
  const audience = account?.audience
  const source = account?.creationSource
  const pintaAccount = usePintaAccount(pessoaId ?? null, audience ?? 'kids')
  const scope = useMemo(
    () =>
      audience && pessoaId
        ? { audience, viewerId: pessoaId, source, causal: !!pintaAccount }
        : null,
    [audience, pessoaId, source, pintaAccount],
  )
  const pintaOwner = useMemo(
    () => ({
      namespace: (localNamespace ?? '').trim(),
      owned: pintaOwned,
      scope,
      controller: new AbortController(),
    }),
    [localNamespace, pintaOwned, scope],
  )
  useLayoutEffect(() => {
    // StrictMode can start another lifetime on the same memoized owner. An old
    // operation retains its old signal and can never be revived by this setup.
    if (pintaOwner.controller.signal.aborted) pintaOwner.controller = new AbortController()
    return () => pintaOwner.controller.abort()
  }, [pintaOwner])
  const moldaOwner = useMemo(
    () => ({
      namespace: (localNamespace ?? '').trim(),
      pessoaId: pessoaId ?? null,
      owned: moldaOwned,
      scope,
      controller: new AbortController(),
    }),
    [localNamespace, pessoaId, moldaOwned, scope],
  )
  useLayoutEffect(() => {
    if (moldaOwner.controller.signal.aborted) moldaOwner.controller = new AbortController()
    return () => moldaOwner.controller.abort()
  }, [moldaOwner])
  // "Trazer do Pinta" (fluxo pull): o Estúdio lista a galeria do Pinta e importa
  // um desenho por id. O import GRAVA em personal-assets antes de devolver — é o
  // que liga o auto-update dos jogos (guard `getPersonalAsset` do resyncToStudio
  // no pinta-client) e o botão "editar desenho". Import dinâmico do SUBPATH
  // `studio-library` (⚠️ NUNCA a raiz `@sistemazero/pinta` — puxaria o app
  // inteiro do Pinta pro bundle do /estudio). Cada operação captura o namespace
  // explícito e o lifetime antes de qualquer await, sem alterar o perfil global.
  const pintaLibrary = useMemo<StudioPintaLibraryAdapter | undefined>(() => {
    if (!pintaOwner.owned) return undefined
    const namespace = pintaOwner.namespace
    const operationSignal = (signal?: AbortSignal) =>
      signal
        ? AbortSignal.any([pintaOwner.controller.signal, signal])
        : pintaOwner.controller.signal
    return {
      // A gaveta da Cena Viva: "Desenhar um novo" abre o Pinta numa aba nova (a gaveta relê ao voltar).
      openEditor: () => openCreationTool('/pinta'),
      async list(options) {
        const signal = operationSignal(options?.signal)
        const includeImageSelection = options?.includeImageSelection === true
        signal.throwIfAborted()
        const lib = await import('@sistemazero/pinta/studio-library')
        signal.throwIfAborted()
        const read = () =>
          lib.listGalleryForStudio({
            namespace,
            signal,
            ...(includeImageSelection ? { includeImageSelection: true } : {}),
          })
        const [drawings, hidden] = await Promise.all([
          readLibrary(read, scope, 'pinta', namespace, signal),
          hiddenPinta ? hiddenPinta() : null,
        ])
        signal.throwIfAborted()
        return drawings
          .filter((d) => !hidden?.has(d.id))
          .map((d) => ({
            id: d.id,
            name: d.name,
            role: d.role,
            style: d.style ?? undefined,
            updatedAt: d.updatedAt,
            thumbDataUrl: d.thumbDataUrl,
            ...(d.projectName ? { projectName: d.projectName } : {}),
            ...(d.imageSelection ? { imageSelection: d.imageSelection } : {}),
            ...(d.regionalWorld ? { regionalWorld: true as const } : {}),
            // Os números do cartão das janelas por faixa (opcionais: só os que se aplicam).
            ...(d.frames !== undefined ? { frames: d.frames } : {}),
            ...(d.width !== undefined ? { width: d.width } : {}),
            ...(d.height !== undefined ? { height: d.height } : {}),
            ...(d.tiles !== undefined ? { tiles: d.tiles } : {}),
            ...(d.cols !== undefined ? { cols: d.cols } : {}),
            ...(d.rows !== undefined ? { rows: d.rows } : {}),
          }))
      },
      async importDrawings(input, options) {
        const signal = operationSignal(options?.signal)
        // Captured before the first await: the profile and the request cannot change midway.
        const request = {
          json: String(input.json),
          ids: [...input.ids].map(String),
          origin: typeof input.origin === 'string' ? input.origin : undefined,
        }
        signal.throwIfAborted()
        const lib = await import('@sistemazero/pinta/studio-library')
        signal.throwIfAborted()
        const result = await lib.importDrawingsForStudio(request.json, request.ids, {
          namespace,
          signal,
          ...(request.origin ? { origin: request.origin } : {}),
        })
        signal.throwIfAborted()
        if (!result.ok) return { ok: false, error: result.message }
        return { ok: true, drawings: result.drawings }
      },
      async inspectImage(drawingId, options) {
        const signal = operationSignal(options?.signal)
        // The kind decides the dependencies: a `map` fingerprints every tileset of the map.
        const selection = options?.selection
        signal.throwIfAborted()
        const lib = await import('@sistemazero/pinta/studio-library')
        signal.throwIfAborted()
        const provenance = await lib.inspectImageForStudio(drawingId, {
          namespace,
          signal,
          ...(selection ? { selection } : {}),
        })
        signal.throwIfAborted()
        return provenance
      },
      async previewImage(recipe, limits, options) {
        const signal = operationSignal(options?.signal)
        const input = structuredClone({
          recipe,
          limits,
          expectedProvenance: options?.expectedProvenance,
        })
        signal.throwIfAborted()
        const lib = await import('@sistemazero/pinta/studio-library')
        signal.throwIfAborted()
        const image = await lib.exportImageForStudio(input.recipe, input.limits, {
          namespace,
          signal,
          expectedProvenance: input.expectedProvenance,
        })
        signal.throwIfAborted()
        return image
      },
      async import(drawingId, options) {
        const signal = operationSignal(options?.signal)
        const imageRequest = options?.image ? structuredClone(options.image) : undefined
        if (imageRequest && imageRequest.recipe.drawingId !== drawingId)
          throw new Error('A seleção não corresponde ao desenho solicitado.')
        signal.throwIfAborted()
        const lib = await import('@sistemazero/pinta/studio-library')
        signal.throwIfAborted()
        const imageResult = imageRequest
          ? await lib.exportImageAndSourceForStudio(imageRequest.recipe, imageRequest.limits, {
              namespace,
              signal,
            })
          : undefined
        const result =
          imageResult ?? (await lib.exportAssetForStudio(drawingId, { namespace, signal }))
        signal.throwIfAborted()
        if (!result.ok) {
          if (result.reason === 'map-links-invalid') return { ok: false, error: result.message }
          if (result.reason === 'not-found') {
            return {
              ok: false,
              error: 'Esse desenho não está mais na galeria do Pinta.',
              code: 'not-found',
            }
          }
          if (result.reason === 'asset-too-big' || result.reason === 'sheet-too-big') {
            return {
              ok: false,
              error: 'Esse desenho é grande demais para o Estúdio.',
              code: 'too-big',
            }
          }
          return {
            ok: false,
            error: 'Não consegui preparar esse desenho agora. Tente de novo.',
            code: 'raster-failed',
          }
        }
        signal.throwIfAborted()
        const saved = await savePintaStudioBundle(result.asset, namespace, signal)
        signal.throwIfAborted()
        if (!saved.ok) {
          return {
            ok: false,
            error: saved.error ?? 'Não consegui trazer esse desenho agora. Tente de novo.',
          }
        }
        // O upsert pode sufixar o nome (colisão com OUTRO desenho) — o Estúdio
        // usa o nome salvo, senão os blocos referenciariam um nome divergente.
        return {
          ok: true,
          asset: {
            ...(imageResult?.ok
              ? {
                  id: result.asset.id,
                  dataUrl: imageResult.image.dataUrl,
                  width: imageResult.image.derivation.output.width,
                  height: imageResult.image.derivation.output.height,
                  pintaImage: imageResult.image.derivation,
                }
              : saved.asset),
            name: saved.asset.name,
            libRevision: saved.asset.libRevision,
          },
        }
      },
    }
  }, [pintaOwner, hiddenPinta, scope])

  // "Trazer do Molda" (fluxo pull, irmão do de cima): lista a galeria 3D e importa uma
  // criação por id. O `exportAssetForStudio` já devolve o binário validado pelos tetos
  // do Estúdio (modelo .glb, textura .png, céu .hdr); o import GRAVA em personal-assets
  // (com o `kind` e o nome do arquivo) antes de devolver, pelo selo "✓ no projeto".
  // Import dinâmico do SUBPATH `studio-library` (⚠️ NUNCA a raiz `@sistemazero/molda`,
  // que puxaria o app inteiro, com three.js, pro bundle do /estudio).
  const moldaLibrary = useMemo<StudioMoldaLibraryAdapter | undefined>(() => {
    if (!moldaOwner.owned) return undefined
    const namespace = moldaOwner.namespace,
      pessoa = moldaOwner.pessoaId,
      signalFor = (signal?: AbortSignal) =>
        signal
          ? AbortSignal.any([moldaOwner.controller.signal, signal])
          : moldaOwner.controller.signal
    const abrirFonte = async (signal: AbortSignal) => {
      signal.throwIfAborted()
      const lib = await import('@sistemazero/molda-cenarios/studio-library')
      signal.throwIfAborted()
      const host = lib.criarHostHttp({
        ...(moldaOwner.pessoaId ? { pessoaId: moldaOwner.pessoaId } : {}),
        buscar: (endereco, init) =>
          sessionFetch(endereco, {
            ...init,
            signal: init?.signal ? AbortSignal.any([signal, init.signal]) : signal,
          }),
        enviar: (endereco, init) =>
          fetch(endereco, {
            ...init,
            signal: init?.signal ? AbortSignal.any([signal, init.signal]) : signal,
          }),
      })
      return { lib, host }
    }
    const cenarios: StudioMoldaLibraryAdapter['cenarios'] = moldaOwner.pessoaId
      ? {
          async disponivel(options) {
            const signal = signalFor(options.signal)
            signal.throwIfAborted()
            if (!pessoa) return false
            const resposta = await sessionFetch('/api/cenarios/acesso', {
              signal,
              headers: { accept: 'application/json', 'x-sz-viewer': pessoa },
            })
            signal.throwIfAborted()
            if (!resposta.ok) throw Error('Não consegui conferir o acesso aos cenários agora.')
            const dados: unknown = await resposta.json()
            signal.throwIfAborted()
            if (
              !dados ||
              typeof dados !== 'object' ||
              !('aberto' in dados) ||
              typeof dados.aberto !== 'boolean'
            )
              throw Error('O servidor não confirmou o acesso aos cenários.')
            return dados.aberto
          },
          async listar(options: { signal: AbortSignal }) {
            const signal = signalFor(options.signal),
              { lib, host } = await abrirFonte(signal)
            const resultado = await lib.listarCenariosParaStudio(host, signal)
            signal.throwIfAborted()
            return resultado
          },
          async preparar(id, revisao, options) {
            const signal = signalFor(options.signal),
              juntar = options.juntar,
              progresso = options.progresso,
              { lib, host } = await abrirFonte(signal)
            const resultado = await lib.prepararCenarioParaStudio(host, id, revisao, {
              sinal: signal,
              juntar,
              progresso,
              ...(options.relevo ? { relevo: options.relevo } : {}),
            })
            signal.throwIfAborted()
            return resultado
          },
        }
      : undefined
    return {
      // A gaveta da Cena Viva: "Modelar um novo" abre o Molda numa aba nova (a gaveta relê ao voltar).
      openEditor: () => openCreationTool('/molda'),
      ...(cenarios ? { cenarios } : {}),
      async list(options) {
        const signal = signalFor(options?.signal)
        signal.throwIfAborted()
        const lib = await import('@sistemazero/molda/studio-library')
        signal.throwIfAborted()
        const read = () => lib.listGalleryForStudio({ namespace, signal })
        const [items, hidden] = await Promise.all([
          readLibrary(read, scope, 'molda', namespace, signal),
          hiddenMolda ? hiddenMolda() : null,
        ])
        signal.throwIfAborted()
        return items
          .filter((item) => !hidden?.has(item.id))
          .map((item) => ({
            id: item.id,
            name: item.name,
            kind: item.kind,
            updatedAt: item.updatedAt,
            thumbDataUrl: item.thumbDataUrl,
            ...(Number.isFinite(item.bytes) ? { bytes: item.bytes } : {}),
          }))
      },
      async import(creationId, options) {
        const signal = signalFor(options?.signal),
          acceptedReview = options?.acceptedReview
        signal.throwIfAborted()
        const lib = await import('@sistemazero/molda/studio-library')
        signal.throwIfAborted()
        const result = await lib.exportAssetForStudio(creationId, {
          namespace,
          signal,
          ...(acceptedReview ? { acceptedReview } : {}),
        })
        signal.throwIfAborted()
        if (!result.ok) {
          if (result.reason === 'needs-review') {
            return {
              ok: false,
              code: 'needs-review',
              error: 'Confira as mudanças nesta cópia.',
              review: result.review,
            }
          }
          if (result.reason === 'not-found') {
            return {
              ok: false,
              error: 'Essa criação não está mais na galeria do Molda.',
              code: 'not-found',
            }
          }
          if (result.reason === 'asset-too-big') {
            return {
              ok: false,
              error: 'Essa criação é grande demais para o Estúdio.',
              code: 'too-big',
            }
          }
          return {
            ok: false,
            error: 'Não consegui preparar essa criação agora. Tente de novo.',
            code: 'encode-failed',
          }
        }
        const bridge = await import('@sistemazero/studio/personal-assets')
        signal.throwIfAborted()
        const saved = await bridge.savePersonalAsset(
          {
            id: result.asset.id,
            name: result.asset.name,
            kind: result.asset.kind,
            // A textura é imagem, mas NÃO é desenho do Pinta: sem a origem o painel
            // ofereceria "editar desenho" e abriria o Pinta num id do Molda.
            origin: 'molda',
            dataUrl: result.asset.dataUrl,
            originalFileName: result.asset.originalFileName,
            ...(result.asset.width !== undefined ? { width: result.asset.width } : {}),
            ...(result.asset.height !== undefined ? { height: result.asset.height } : {}),
          },
          { namespace },
        )
        signal.throwIfAborted()
        if (!saved.ok) {
          return {
            ok: false,
            error: saved.error ?? 'Não consegui trazer essa criação agora. Tente de novo.',
          }
        }
        // O upsert pode sufixar o nome (colisão com OUTRA criação) — o Estúdio usa o
        // nome salvo, senão os blocos referenciariam um nome divergente.
        return {
          ok: true,
          asset: {
            id: result.asset.id,
            name: saved.name ?? result.asset.name,
            kind: result.asset.kind,
            dataUrl: result.asset.dataUrl,
            originalFileName: result.asset.originalFileName,
            ...(result.asset.width !== undefined ? { width: result.asset.width } : {}),
            ...(result.asset.height !== undefined ? { height: result.asset.height } : {}),
            ...(saved.updatedAt !== undefined ? { libRevision: saved.updatedAt } : {}),
          },
        }
      },
    }
  }, [moldaOwner, hiddenMolda, scope])

  const faixa = audience === 'adult' ? 'realizador' : account?.sonoraBand
  const sonoraLibrary = useMemo<StudioSonoraLibraryAdapter | undefined>(() => {
    if (!faixa || !localNamespace || !pessoaId || !audience) return
    const perfil = audience === 'adult' ? `adult:${pessoaId}` : pessoaId
    return {
      open: () => openCreationTool('/sonora'),
      list: async () => {
        const { ContaSonora } = await import('../sonora/conta')
        const sync = new ContaSonora(
          faixa,
          { viewerId: pessoaId, audience, source },
          () => {},
          () => {},
          () => undefined,
        )
        try {
          await sync.atualizar()
          return (await import('../sonora/galeria')).sonsDoPerfil(perfil, faixa)
        } finally {
          sync.fechar()
        }
      },
    }
  }, [faixa, localNamespace, pessoaId, audience, source])
  return { pintaLibrary, moldaLibrary, sonoraLibrary }
}
