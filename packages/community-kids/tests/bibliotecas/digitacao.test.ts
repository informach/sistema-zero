import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { AGE_BANDS } from '@sistemazero/core/age-bands/vocabulary'
import { montarMapa } from '@sistemazero/ui/kids/mapa'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  lugarDaPratica,
  ordemDaPratica,
} from '../../src/components/kids/bibliotecas/catalogo-praticas'
import { juntarMapa } from '../../src/components/kids/bibliotecas/dados'
import { lerDesenho } from '../../src/components/kids/bibliotecas/desenho'
import {
  desenhoDoDocumento,
  mapaDaEtapa,
} from '../../src/components/kids/bibliotecas/etapa-com-mapa'
import { praticaDepois } from '../../src/components/kids/bibliotecas/proxima-parada'
import { jogoNaTrilha } from '../../src/components/kids/jogos/na-trilha'

for (const materia of ['digitacao', 'empreendedorismo'] as const)
  for (const faixa of AGE_BANDS)
    for (const nivel of ['basico', 'intermediario', 'avancado'] as const)
      test(`${materia} · ${faixa} · ${nivel} · mapa da trilha e da biblioteca`, async () => {
        const caminho = resolve(
          import.meta.dir,
          `../../../../docs/aulas-interativas/${faixa}/bibliotecas/${materia}/${nivel}.json`,
        )
        const publicadas: { content: { title: string } }[] = JSON.parse(
          readFileSync(caminho, 'utf8'),
        ).activities
        const atividades = publicadas.map(({ content }, i) => ({
          id: String(i),
          title: content.title,
          revisionId: `r${i}`,
        }))
        const items = [...atividades].reverse()
        const pedido = { faixa, nivel, materia }
        expect(mapaDaEtapa(items)?.desenho).toEqual(pedido)
        expect(desenhoDoDocumento({ items, hasMore: false })).toEqual(pedido)
        expect(desenhoDoDocumento({ items, hasMore: true })).toBeUndefined()
        // O desempate do catálogo usa o id. Cada posição precisa manter a revisão e o link
        // da atividade certa nas seis ordens possíveis de chegada.
        for (const ordem of ['012', '021', '102', '120', '201', '210']) {
          const recebidas = Object.freeze([...ordem].map((i) => atividades[Number(i)]!))
          const ordenadas = ordemDaPratica(recebidas)
          expect(ordenadas?.desenho).toEqual(pedido)
          atividades.forEach((atividade, i) => {
            expect(ordenadas?.items[i]).toBe(atividade)
          })
        }
        expect(ordemDaPratica(items.slice(1))).toBeNull()
        expect(ordemDaPratica([items[0]!, items[1]!, items[0]!])).toBeNull()
        const { desenho } = await lerDesenho(pedido)
        const lugares = juntarMapa(
          desenho,
          atividades.map(({ title }) => ({ nome: title, estrelas: 0 })),
        )
        for (const largura of [320, 390, 820, 1280]) {
          const mapa = montarMapa({
            banda: faixa,
            materia,
            lugares,
            largura,
            agora: 1,
            fim: { tipo: 'final', nome: 'Desafio final' },
          })
          expect(mapa.paradas.map((p) => p.parada.nome)).toEqual(atividades.map((a) => a.title))
          expect(mapa.fim).toBeTruthy()
        }
      })

const lerTitulos = (caminho: string): string[] =>
  JSON.parse(
    readFileSync(resolve(import.meta.dir, '../../../../docs/aulas-interativas', caminho), 'utf8'),
  ).activities.map((a: { content: { title: string } }) => a.content.title)

test('cada atividade sabe a matéria, o nível e a parada dela; o desafio tem a placa dele', () => {
  for (const [materia, nome] of [
    ['digitacao', 'Digitação'],
    ['empreendedorismo', 'Empreendedorismo'],
  ] as const)
    for (const faixa of AGE_BANDS) {
      for (const [nivel, dito] of [
        ['basico', 'Básico'],
        ['intermediario', 'Intermediário'],
        ['avancado', 'Avançado'],
      ] as const)
        lerTitulos(`${faixa}/bibliotecas/${materia}/${nivel}.json`).forEach((titulo, i) => {
          expect(lugarDaPratica(titulo), titulo).toEqual({ materia, faixa, nivel, numero: i + 1 })
          const jogo = jogoNaTrilha(titulo, 'simulador')
          expect(jogo.desafio, titulo).toBe(false)
          const placa = renderToStaticMarkup(jogo.placa)
          expect(placa, titulo).toContain(titulo)
          if (faixa !== 'faisca') {
            expect(placa, titulo).toContain(nome)
            expect(placa, titulo).toContain(dito)
          }
        })
      const [final = ''] = lerTitulos(
        `${faixa}/${materia}/avaliacoes/${materia}-${faixa}-desafio-final.json`,
      )
      expect(lugarDaPratica(final)?.numero, final).toBeNull()
      const jogo = jogoNaTrilha(final, 'simulador')
      // As rodadas são as de sempre: "Próxima história" é dos desafios com histórias.
      expect(jogo, final).toMatchObject({ final: true, desafio: false, faixa })
      const placa = renderToStaticMarkup(jogo.placa)
      expect(placa, final).toContain(final)
      if (faixa !== 'faisca') expect(placa, final).toContain('Desafio final')
    }
  expect(lugarDaPratica('Laboratório 1 · A lojinha')).toBeNull()
})

test('no fim da atividade, a próxima parada segue a ordem do mapa', () => {
  const itens = ['Troca de tecla', 'Ache a vogal', 'O eco da letra'].map((title, i) => ({
    activityId: `a${i}`,
    title,
    revisionId: `r${i}`,
  })) as unknown as Parameters<typeof praticaDepois>[0]
  const feita = (activityId: string) => ({
    activityId,
    state: 'completed' as const,
    sharedSessionId: null,
  })
  expect(praticaDepois(itens, [], 'Ache a vogal')).toEqual({
    nome: 'O eco da letra',
    item: itens[2]!,
  })
  expect(praticaDepois(itens, [], 'O eco da letra')).toMatchObject({ item: itens[0]! })
  // A última abre o mapa enquanto faltar alguma; com as três feitas, é o fim do caminho.
  expect(praticaDepois(itens, [feita('a1')], 'Troca de tecla')).toBe('mapa')
  expect(praticaDepois(itens, [feita('a1'), feita('a2')], 'Troca de tecla')).toBe('fim')
  expect(praticaDepois(itens, [], 'Outro jogo')).toBeNull()
})
