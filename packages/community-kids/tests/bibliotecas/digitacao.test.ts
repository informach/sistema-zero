import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { AGE_BANDS } from '@sistemazero/core/age-bands/vocabulary'
import { montarMapa } from '@sistemazero/ui/kids/mapa'
import { ordemDaPratica } from '../../src/components/kids/bibliotecas/catalogo-praticas'
import { juntarMapa } from '../../src/components/kids/bibliotecas/dados'
import { lerDesenho } from '../../src/components/kids/bibliotecas/desenho'
import {
  desenhoDoDocumento,
  mapaDaEtapa,
} from '../../src/components/kids/bibliotecas/etapa-com-mapa'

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
