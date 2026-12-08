import { desafios } from './catalogo'
import { montagemInicial } from './montagem'
import {
  ACTIVITY_PIECES_ENGINE_VERSION,
  ACTIVITY_PIECES_SOURCE_COMMIT,
  ActivityPieceChallengeSchema,
  ActivityPiecesConfigSchema,
  ActivityPiecesSolutionSchema,
} from './schemas'
import { solucaoComoMontagem } from './solution'

/** Autoria privada; o catálogo e suas soluções nunca são importados pelo player. */
export function createActivityPiecesInteraction(id: string) {
  const source = desafios.find((entry) => entry.id === id)
  if (!source) throw new Error('O desafio de peças não existe no catálogo editorial.')
  const { estrategia, gratuito: _sourceFreeFlag, solucao: _reference, ...geometry } = source
  const challenge = ActivityPieceChallengeSchema.parse(geometry)
  const config = ActivityPiecesConfigSchema.parse({
    challenge,
    initialArrangement: montagemInicial(challenge, 1),
  })
  const solution = ActivityPiecesSolutionSchema.parse({
    engineVersion: ACTIVITY_PIECES_ENGINE_VERSION,
    explanation: estrategia,
    referenceArrangement: solucaoComoMontagem(source),
  })
  return {
    version: 1 as const,
    kind: 'pieces' as const,
    prompt: source.objetivo,
    hints: [] as string[],
    config,
    solution,
    provenance: {
      repository: 'informach/informach-apps',
      commit: ACTIVITY_PIECES_SOURCE_COMMIT,
      path: 'apps/missao-saber/src/features/pecas',
      sourceActivityId: id,
      sourceVersion: 1,
      adaptationVersion: 1,
    },
  }
}

export const ACTIVITY_PIECES_CATALOG = desafios.map(({ id, nome, conhecidoComo, faixa, tipo }) => ({
  id,
  nome,
  conhecidoComo,
  faixa,
  tipo,
}))
