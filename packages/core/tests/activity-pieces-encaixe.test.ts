import { describe, expect, test } from 'bun:test'
import { createActivityPiecesState } from '../src/activity-pieces'
import {
  ACTIVITY_PIECES_CATALOG,
  createActivityPiecesInteraction,
} from '../src/activity-pieces/editorial'
import { evaluateActivityPieces } from '../src/activity-pieces/evaluate'
import { mesa } from '../src/activity-pieces/mesa-estado'

const livres = ACTIVITY_PIECES_CATALOG.map((preset) =>
  createActivityPiecesInteraction(preset.id),
).filter((definition) => definition.config.challenge.tipo === 'livre-plano')
/** Sorteio repetível. */
function sorte(semente: number) {
  let n = semente
  return () => {
    n = (n * 16807) % 2147483647
    return n / 2147483647
  }
}

describe('Tangram e parentes: arrastar, soltar e girar', () => {
  test('em qualquer ordem, soltar perto do lugar certo monta a figura', () => {
    expect(livres.length).toBeGreaterThan(0)
    for (const definition of livres)
      for (let semente = 1; semente <= 6; semente++) {
        const s = sorte(semente * 7919)
        const { challenge } = definition.config
        if (challenge.tipo !== 'livre-plano') continue
        const certo = definition.solution.referenceArrangement
        let montagem = createActivityPiecesState(definition.config).arrangement
        const ordem = Object.keys(certo.poses).sort(() => s() - 0.5)
        for (const id of ordem) {
          const alvo = certo.poses[id]
          if (!alvo || !('angulo' in alvo)) throw new Error('Pose plana esperada')
          // A peça já girada, solta a até 0,2 do lugar (na caixa justa, em que nada prende, 0,05).
          const girada = { ...montagem.poses, [id]: { ...alvo, x: 40, y: 40 } }
          montagem = { ...montagem, poses: girada as typeof montagem.poses }
          const volta = s() * Math.PI * 2
          const longe = s() * (challenge.modo === 'caber' ? 0.05 : 0.2)
          for (const acao of [
            {
              tipo: 'arrastar',
              id,
              x: alvo.x + Math.cos(volta) * longe,
              y: alvo.y + Math.sin(volta) * longe,
            },
            { tipo: 'soltar', id },
          ] as const)
            montagem = mesa(challenge, { montagem, selecionada: id, movimentos: 0 }, acao).montagem
        }
        expect(
          evaluateActivityPieces(definition.config, definition.solution, {
            kind: 'pieces',
            arrangement: montagem,
          }).result,
          `${challenge.id} ${ordem.join(',')} (${semente})`,
        ).toBe('passed')
      }
  })

  test('na mão, a peça passa por cima das outras e gira mesmo encostada', () => {
    for (const definition of livres) {
      const { challenge } = definition.config
      const certo = definition.solution.referenceArrangement
      const [a, b] = Object.keys(certo.poses)
      if (!a || !b) continue
      const outra = certo.poses[b]
      if (!outra) throw new Error('Pose ausente')
      const inicio = { montagem: certo, selecionada: a, movimentos: 0 }
      const emCima = mesa(challenge, inicio, { tipo: 'arrastar', id: a, x: outra.x, y: outra.y })
      expect(emCima.montagem.poses[a]).toMatchObject({
        x: Math.round(outra.x * 1e6) / 1e6,
        y: Math.round(outra.y * 1e6) / 1e6,
      })
      const girada = mesa(challenge, inicio, { tipo: 'girar', sentido: 1 })
      expect(girada.montagem.poses[a]).not.toEqual(certo.poses[a])
    }
  })

  test('longe de tudo, a peça fica onde foi solta', () => {
    for (const definition of livres) {
      const { challenge } = definition.config
      const estado = createActivityPiecesState(definition.config).arrangement
      const id = Object.keys(estado.poses)[0]
      if (!id) continue
      const solta = mesa(
        challenge,
        { montagem: estado, selecionada: id, movimentos: 0 },
        { tipo: 'arrastar', id, x: 60, y: 60 },
      )
      const depois = mesa(challenge, solta, { tipo: 'soltar', id })
      expect(depois.montagem.poses[id]).toMatchObject({ x: 60, y: 60 })
    }
  })
})
