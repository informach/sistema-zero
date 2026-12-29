import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  alturaRoda,
  amostrarFeira,
  curva,
  estadoRede,
  estatistica,
  estudos,
  executar,
  executarReceita,
  experiencias,
  fluxoCaixa,
  linhaTempo,
  matrizIA,
  padrao,
  receita,
  reproduzir,
  simConfig,
  simSolution,
  turma,
} from '../../../packages/core/src/activity-games/explorador/simulador'
import { isLearningManifest, publicFaiscaGameActivity } from '../../../packages/core/src/learning'
import { isFaiscaGameActivityCompleta } from '../../../packages/core/src/learning/faisca-game-server'
import { VISIONARIO } from '../../aulas-interativas/visionario/simuladores/missoes/aulas'
import { montar } from '../computador/missao'

const base = resolve(import.meta.dir, '../../aulas-interativas/visionario/simuladores')
const ler = (caminho: string) => JSON.parse(readFileSync(resolve(base, caminho), 'utf8'))

for (const [curso, total, extras] of [
  ['computacao', 15, 13],
  ['educacao-financeira', 14, 9],
  ['matematica-olimpica', 42, 21],
] as const) {
  test(`Visionário · ${curso} · sequência, publicação e gravação`, () => {
    const ids = new Set<string>()
    expect(
      readdirSync(resolve(base, 'cursos', curso)).filter((x) => x.endsWith('.manifesto.json')),
    ).toHaveLength(total)
    for (let n = 1; n <= total; n++) {
      const guia = ler(`producao/${curso}/aula-${String(n).padStart(2, '0')}.json`)
      const doc = ler(guia.manifesto)
      expect(isLearningManifest(doc), guia.manifesto).toBe(true)
      expect(guia.aula).toBe(n)
      expect(guia.titulo).toBe(doc.title)
      expect(guia.pausaEntrePartesS).toBe(3)
      const revisao = curso === 'matematica-olimpica' && n <= 23
      expect(guia.partes).toHaveLength(revisao ? 3 : 2)
      const blocos: string[] = doc.sections
        .flatMap((s: { blockKeys: string[] }) => s.blockKeys)
        .filter((k: string) => k.startsWith('video-') || k === 'faca-voce')
      expect(blocos.indexOf('faca-voce')).toBe(2)
      expect(blocos).toHaveLength(revisao ? 4 : 3)
      expect(guia.partes.map((p: { bloco: string }) => p.bloco)).toEqual(
        blocos.filter((k: string) => k !== 'faca-voce'),
      )
      for (const parte of guia.partes) {
        expect(parte.voz).not.toMatch(/em voz alta|Próxima parte|Concluir aula|\bPolegar\./i)
        const perguntas = parte.voz.split('[short pause]').slice(0, -1)
        const pausas = parte.cena.eventos.filter((e: { pausaS?: number }) => e.pausaS)
        expect(perguntas.length).toBeGreaterThan(0)
        expect(perguntas.length).toBe(pausas.length)
        for (const [i, trecho] of perguntas.entries()) {
          const texto: string = trecho
            .replace(/\[.*?\]/g, ' ')
            .trim()
            .replace(/\s+/g, ' ')
          expect(texto.endsWith(pausas[i].ancora), parte.cena.clipe).toBe(true)
        }
      }
      if (curso === 'computacao' && n === 1) {
        expect(
          doc.sections[1].completion.projectChecks.every((i: { optional: boolean }) => i.optional),
        ).toBe(true)
        expect(guia.partes[1].voz).toContain('opcional')
        expect(
          doc.blocks.find((b: { key: string }) => b.key === 'fala-crie').content.text,
        ).toContain('30%')
      }
      const pratica = doc.blocks.find((b: { key: string }) => b.key === 'faca-voce').content
      expect(pratica.required).toBe(true)
      expect(isFaiscaGameActivityCompleta(pratica.activity), guia.manifesto).toBe(true)
      const { momentos } = publicFaiscaGameActivity(pratica.activity)
      expect(momentos[0]?.desafio?.length).toBeGreaterThan(20)
      expect(momentos.length).toBe(
        VISIONARIO[curso][`${n}-3`] ? (VISIONARIO[curso][`${n}-4`] ? 4 : 3) : 2,
      )
      for (const m of momentos) expect(m.interaction).not.toHaveProperty('solution')
      for (const extra of momentos.slice(2)) {
        const cfg = extra.interaction.config as { id: string; band: string; mechanic: string }
        expect(cfg.band).toBe('visionario')
        expect(cfg.mechanic).toBe('simulador')
        ids.add(cfg.id)
        const trecho = curso === 'educacao-financeira' && n === 6 ? 0 : 1
        const { voz, cena } = guia.partes[trecho]
        for (const trilha of [cena.planos, cena.eventos]) {
          const demonstracoes = trilha.filter(
            (x: { alvo?: string }) => x.alvo === `computador-${cfg.id}`,
          )
          expect(demonstracoes).toHaveLength(1)
          expect(voz).toContain(demonstracoes[0].ancora)
        }
      }
    }
    expect(ids.size).toBe(extras)
  })
}

test('Mudanças no experimento pedem uma justificativa nova e resistem à retomada', () => {
  let total = 0
  for (const area of Object.values(VISIONARIO))
    for (const m of Object.values(area)) {
      if (!m.lab) continue
      total++
      const tarefa = montar(m, 'visionario', 'teste')
      const config = simConfig.parse(tarefa.config)
      const [v1, v2, nota] = simSolution.parse(tarefa.solution).example
      const inicio = reproduzir(config, [v1!])!
      expect(executar(config, inicio, nota!)).not.toBe('')
      expect(executar(config, inicio, v1!)).not.toBe('')
      const retorno = reproduzir(config, JSON.parse(JSON.stringify([v1, v2, nota])))!
      expect(retorno.values.explicou).toBe('sim')
      expect(executar(config, retorno, v1!)).toBe('')
      expect(retorno.values.explicou).toBeUndefined()
      expect(retorno.values.revisaoLab).toBeUndefined()
    }
  expect(total).toBe(11)
})
test('Alterar só um vértice não é transladar o triângulo e editar o menor tempo não atende ao pedido sobre o maior', () => {
  for (const [missao, dados] of [
    [VISIONARIO['matematica-olimpica']['17-3']!, [[[6, 4], padrao[1], padrao[2]], 5, 'triangulo']],
    [VISIONARIO['matematica-olimpica']['28-3']!, [[45, ...turma.slice(1)], 0, 3, 2, 0]],
    [VISIONARIO.computacao['9-3']!, [turma, 2, 3, 0, 0]],
  ] as const) {
    const t = montar(missao, 'visionario', 'teste')
    const config = simConfig.parse(t.config)
    const [primeira] = simSolution.parse(t.solution).example
    const teste = reproduzir(config, [primeira!, ['investigar', JSON.stringify(dados)]])!
    expect(teste.values.comparou).toBeUndefined()
  }
})
test('O gráfico usa os números originais das linhas selecionadas e inclui ambos os turnos na amostra estratificada', () => {
  for (const metodo of [0, 1, 2, 3]) {
    const { amostra, linhas } = estatistica(turma, metodo, 3)
    expect(amostra).toEqual(linhas.map((i) => turma[i]!))
    if (metodo === 3) expect(linhas.filter((i) => i < 6)).toHaveLength(2)
  }
})

test('Cada estudo exige uma mudança válida, restaura a comparação e invalida a conclusão anterior', () => {
  const tipos = new Set<string>()
  for (const area of Object.values(VISIONARIO)) {
    for (const m of Object.values(area)) {
      if (!m.estudo) continue
      tipos.add(m.estudo)
      const t = montar(m, 'visionario', 'teste')
      const config = simConfig.parse(t.config)
      const passos = simSolution.parse(t.solution).example
      const [v1, v2] = passos
      const inicio = reproduzir(config, [v1!])!
      expect(inicio.values.revisou).toBeUndefined()
      expect(executar(config, inicio, v1!), m.estudo).not.toBe('')
      for (const entrada of ['null', '{}', '!', '{"dados":[999,0,0],"texto":"teste de limite"}']) {
        expect(executar(config, inicio, ['documentar', entrada])).not.toBe('')
      }
      if (estudos[m.estudo].escrita) {
        expect(
          executar(config, inicio, [
            'documentar',
            JSON.stringify({ ...JSON.parse(v2![1]!), texto: '' }),
          ]),
        ).not.toBe('')
      }
      const volta = reproduzir(config, JSON.parse(JSON.stringify(passos)))!
      expect(volta.values.revisou).toBe('sim')
      expect(volta.values['campo:fim']).toBeDefined()
      expect(executar(config, volta, v2!)).toBe('')
      expect(volta.values['campo:fim']).toBeUndefined()
      expect(volta.values.referencia).toBe(inicio.values.referencia)
    }
  }
  expect(tipos.size).toBe(25)
  expect([...tipos].sort()).toEqual(
    Object.keys(estudos)
      .filter((tipo) => !Object.hasOwn(experiencias, tipo))
      .sort(),
  )
})

test('Roda, fator, máximo e máquina inversa usam os mesmos dados das experiências', () => {
  for (const periodo of [4, 10, 16, 20]) {
    expect(alturaRoda(periodo / 4, 3, periodo, 4)).toBeCloseTo(7)
    expect(curva('ciclos', periodo * 0.75, 3, periodo)).toBeCloseTo(1)
  }
  expect(curva('fator', 3, -20, 0)).toBeCloseTo(51.2)
  expect(receita(24.5)).toBeGreaterThan(receita(24))
  expect(receita(24)).toBe(receita(25))
  expect(executarReceita('somar 6; dividir 3', 9)).toBe(5)
  expect(executarReceita('dividir 0', 3)).toBeNull()
  expect(executarReceita('outro 2', 3)).toBeNull()
})
test('Mudar a data altera o rendimento e o valor presente mesmo sem mudar o total contratado', () => {
  expect(linhaTempo(0, 200, 1).at(-1)?.saldo).toBeCloseTo(804)
  expect(linhaTempo(1, 200, 1).at(-1)?.saldo).toBeCloseTo(805)
  const tres = fluxoCaixa(600, 3, 10)
  const seis = fluxoCaixa(600, 6, 10)
  expect(tres.at(-1)?.acumulado).toBeCloseTo(660)
  expect(seis.at(-1)?.acumulado).toBeCloseTo(660)
  expect(tres.reduce((a, b) => a + b.presente, 0)).toBeGreaterThan(
    seis.reduce((a, b) => a + b.presente, 0),
  )
})
test('Amostra, classificador e conectividade distinguem os cenários', () => {
  for (const largura of [2, 3, 4, 5, 6]) {
    const dados = amostrarFeira(3, largura, 0)
    expect(dados.frequencias.reduce((a, b) => a + b, 0)).toBe(12)
  }
  expect(amostrarFeira(0, 3, 2).media).toBeNull()
  expect(matrizIA(0, 0, 1).filter((x) => x.acerto)).toHaveLength(4)
  expect(matrizIA(0, 0, 2).filter((x) => x.acerto).length).toBeLessThan(
    matrizIA(2, 0, 2).filter((x) => x.acerto).length,
  )
  expect(estadoRede(1, 1, 0).ok).toBe(true)
  expect(estadoRede(1, 1, 1).ok).toBe(false)
})
