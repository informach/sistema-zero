import { expect, test } from 'bun:test'
import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import {
  corrigir,
  lerSimulado,
} from '../src/components/activity-library/explorador-simulado/modelo'
import { valeTreinarNoArquiteto } from '../src/components/activity-library/explorador-simulado/modelo-arquiteto-telas'
import {
  jogoDoTreino,
  niveisDoTreino,
} from '../src/components/activity-library/explorador-simulado/treino-matematica'
import { simuladoDoRealizadorDeTeste, tentativaDoSimulado } from './support/simulado-falso'

test('o jogo escrito na questão dá o botão, o nível e a posição do endereço', () => {
  expect(jogoDoTreino('realizador', { level: 'intermediario', game: 7 })).toEqual({
    chave: 207,
    nivel: 'intermediario',
    numero: 7,
    titulo: 'jogo 07 do Intermediário · Variações de preço',
    curto: 'jogo 07 do Intermediário',
  })
  expect(jogoDoTreino('construtor', { level: 'basico', game: 8 })?.titulo).toStartWith('jogo 08 · ')
  // Sem destino, faixa sem estes mapas ou jogo que não existe: nada (vale o jogo da aula).
  expect(jogoDoTreino('realizador', undefined)).toBeNull()
  expect(jogoDoTreino('faisca', { level: 'basico', game: 1 })).toBeNull()
  expect(jogoDoTreino('explorador', { level: 'avancado', game: 21 })?.titulo).toStartWith(
    'jogo 21 do Avançado · ',
  )
  expect(jogoDoTreino('realizador', { level: 'basico', game: 26 })).toBeNull()
})

/** A prova de teste com o destino escrito nas duas primeiras questões, entregue em branco. */
function entregue(destinos: readonly string[]) {
  const publicacao = simuladoDoRealizadorDeTeste()
  const comDestino = ActivityPublicationContentSchema.parse({
    ...publicacao,
    variants: publicacao.variants.map((variant) => ({
      ...variant,
      steps: variant.steps.map((step, i) =>
        step.learning && destinos[i]
          ? {
              ...step,
              learning: {
                ...step.learning,
                problemFamilyKey: `simulado-realizador:intermediaria:${destinos[i]}`,
              },
            }
          : step,
      ),
    })),
  })
  const respostas = comDestino.variants[0]!.steps.map(() => null)
  return {
    aberta: tentativaDoSimulado(comDestino).view(),
    fechada: tentativaDoSimulado(comDestino, { respostas }).view(),
  }
}

test('a correção usa o jogo da questão; sem ele, o do Básico da aula; antes da entrega, nada', () => {
  const { aberta, fechada } = entregue(['treino-intermediario-07', 'treino-avancado-17'])
  expect(JSON.stringify(aberta)).not.toContain('treino-')
  expect(JSON.stringify(aberta)).not.toContain('trainingGame')
  const simulado = lerSimulado(fechada.content)!
  const correcao = corrigir(simulado, fechada)!
  expect(correcao.slice(0, 3).map((c) => c.jogo?.chave)).toEqual([207, 317, undefined])
  expect(niveisDoTreino(correcao).sort()).toEqual(['avancado', 'basico', 'intermediario'])
  const vale = valeTreinarNoArquiteto(simulado, correcao, 3, () => 4)
  expect(vale[0]).toEndWith(' · jogo 07 do Intermediário')
  expect(vale[1]).toEndWith(' · jogo 17 do Avançado')
  expect(vale[2]).toEndWith(' · jogo 04')
  // A prova de antes: nenhum destino, só o Básico.
  const antiga = entregue([]).fechada
  const semDestino = corrigir(lerSimulado(antiga.content)!, antiga)!
  expect(semDestino.every((c) => c.jogo === undefined)).toBe(true)
  expect(niveisDoTreino(semDestino)).toEqual(['basico'])
})
