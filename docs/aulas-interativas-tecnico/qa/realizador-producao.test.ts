import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  acimaDaLinha,
  alturaNaVolta,
  estudos,
  executar,
  experiencias,
  ladoOposto,
  quadroAgenda,
  reproduzir,
  simConfig,
  simSolution,
  tarifaFaixa,
} from '../../../packages/core/src/activity-games/explorador/simulador'
import { isLearningManifest, publicFaiscaGameActivity } from '../../../packages/core/src/learning'
import { isFaiscaGameActivityCompleta } from '../../../packages/core/src/learning/faisca-game-server'
import {
  percursoDoErro,
  porTema,
  treinoRealizador,
} from '../../../packages/member-shell/src/components/pratica-realizador'
import { observar } from '../../../packages/member-shell/src/components/simulador/observacoes'
import { REALIZADOR } from '../../aulas-interativas/realizador/simuladores/missoes/aulas'
import { montar } from '../computador/missao'

const base = resolve(import.meta.dir, '../../aulas-interativas/realizador/simuladores')
const ler = (caminho: string) => JSON.parse(readFileSync(resolve(base, caminho), 'utf8'))

for (const [curso, total, extras] of [
  ['computacao', 15, 18],
  ['educacao-financeira', 14, 22],
  ['matematica-olimpica', 68, 30],
] as const) {
  test(`Realizador · ${curso} · sequência, publicação e gravação`, () => {
    const perguntas = new Set<string>()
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
      const revisao = curso === 'matematica-olimpica' && n <= 47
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
        expect(parte.voz).not.toMatch(
          /(?:Diga|Responda|Refaça a conta) em voz alta|Próxima parte|Concluir aula|\bPolegar\./i,
        )
        const trechos = parte.voz.split('[short pause]').slice(0, -1)
        const pausas = parte.cena.eventos.filter((e: { pausaS?: number }) => e.pausaS)
        expect(trechos.length).toBeGreaterThan(0)
        expect(trechos.length).toBe(pausas.length)
        for (const [i, trecho] of trechos.entries()) {
          const texto: string = trecho
            .replace(/\[.*?\]/g, ' ')
            .trim()
            .replace(/\s+/g, ' ')
          expect(texto.endsWith(pausas[i].ancora), parte.cena.clipe).toBe(true)
        }
      }
      if (curso === 'computacao') {
        expect(guia.partes[0].voz).not.toContain('Guarde essa ideia, porque daqui a pouco')
      }
      if (curso === 'educacao-financeira' && n === 11) {
        const voz = guia.partes[1].voz
        expect(voz).toContain('cento e sessenta mil reais')
        expect(voz).toContain('cento e trinta mil')
        expect(voz).not.toContain('cento e sessenta e um RDB')
      }
      if (curso === 'computacao' && n === 3) {
        expect(
          doc.sections[1].completion.projectChecks.every((i: { optional: boolean }) => i.optional),
        ).toBe(true)
        expect(guia.partes[1].voz).toContain('opcional')
        expect(
          doc.blocks.find((b: { key: string }) => b.key === 'fala-crie').content.text,
        ).toContain('saldo')
      }
      const pratica = doc.blocks.find((b: { key: string }) => b.key === 'faca-voce').content
      expect(pratica.required).toBe(true)
      expect(isFaiscaGameActivityCompleta(pratica.activity), guia.manifesto).toBe(true)
      const arquivo = guia.manifesto.split('/').pop()
      const origem = curso === 'matematica-olimpica' ? 'aulas' : 'nativo'
      const anterior = ler(`../${curso}/${origem}/${arquivo}`)
      const originais = anterior.blocks.find((b: { key: string }) => b.key === 'faca-voce').content
        .activity.momentos
      const interacao = (m: { interaction: unknown }) => m.interaction
      expect(pratica.activity.momentos.slice(0, 2).map(interacao)).toEqual(originais.map(interacao))
      const { momentos } = publicFaiscaGameActivity(pratica.activity)
      expect(momentos[0]?.desafio?.length).toBeGreaterThan(20)
      perguntas.add(momentos[0]!.desafio!)
      const id = momentos[0]!.percursoRealizador!
      expect(id).toBe(
        `${curso === 'computacao' ? 1 : curso === 'educacao-financeira' ? 2 : 3}-${n}`,
      )
      for (let r = 0; r < 3; r++) {
        const caso = treinoRealizador(id, r)!
        expect(new Set(caso.opcoes).size, id).toBe(2)
        expect(JSON.stringify(caso), id).not.toMatch(/undefined|NaN|\{[a-z]+\}/)
        expect(caso.pergunta, id).not.toBe(treinoRealizador(id, r + 1)!.pergunta)
      }
      expect(momentos.length).toBe(
        REALIZADOR[curso][`${n}-4`] ? 4 : REALIZADOR[curso][`${n}-3`] ? 3 : 2,
      )
      for (const m of momentos) expect(m.interaction).not.toHaveProperty('solution')
      for (const extra of momentos.slice(2)) {
        const cfg = extra.interaction.config as { id: string; band: string; mechanic: string }
        expect(cfg.band).toBe('realizador')
        expect(cfg.mechanic).toBe('simulador')
        ids.add(cfg.id)
        const trecho =
          (REALIZADOR[curso][`${n}-${momentos.indexOf(extra) + 1}`]?.parteDemonstracao ?? 2) - 1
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
    expect(perguntas.size).toBe(total)
    expect(ids.size).toBe(extras)
  })
}

test('O gabarito da missão confere com o que aparece no simulador', () => {
  for (const [aula, resposta, resultados] of [
    [1, 'O débito entrou no saldo', ['R$ 40', 'R$ 15']],
    [2, 'A redução do lazer', ['− R$ 10', 'R$ 0']],
    [3, 'O frete supera a economia nas peças', ['R$ 30', 'R$ 28']],
    [4, 'No desconto', ['R$ 130', 'R$ 91']],
    [6, 'Não, pode faltar dinheiro após as despesas', ['R$ 2', '− R$ 7']],
    [7, 'Apenas a cesta observada pode ser comparada', ['R$ 80', 'R$ 84', 'opinião']],
    [8, 'Não, a liberação acontece depois', ['Saque bloqueado', 'Saque possível']],
    [9, 'A ordem dos saldos brutos', ['R$ 105', 'R$ 103', 'R$ 107', 'R$ 105']],
    [11, 'Produto, evento e limites aplicáveis', ['dentro dos limites', 'não é coberta']],
    [14, 'Na primeira', ['0h00 do dia 1', '1h00 do dia 1']],
    [17, 'O quadrado', ['Cerca 74 m', 'Cerca 24 m']],
  ] as const) {
    const curso = aula < 14 ? 'educacao-financeira' : 'matematica-olimpica'
    const m = REALIZADOR[curso][`${aula}-3`]!
    if (typeof m.oficina !== 'string') throw Error(`Falta o simulador em ${m.nome}`)
    const pergunta = m.perguntas![0]!
    expect(pergunta.opcoes[pergunta.certa]).toBe(resposta)
    const testes = m.faz.filter((x) => x.startsWith('ensaiar '))
    expect(testes).toHaveLength(resultados.length)
    for (const [i, teste] of testes.entries()) {
      const dados = teste.split(' ')[1]!.split(',').map(Number)
      expect(observar(m.oficina, dados), m.nome).toContain(resultados[i]!)
    }
  }
})

test('A proposta e o rascunho sobrevivem à retomada sem dispensar a revisão', () => {
  const tipos = new Set<string>()
  for (const curso of Object.values(REALIZADOR))
    for (const m of Object.values(curso)) {
      if (!m.estudo) continue
      tipos.add(m.estudo)
      const t = montar(m, 'realizador', 'teste')
      const c = simConfig.parse(t.config)
      const passos = simSolution.parse(t.solution).example
      const [base, revisao] = passos
      const inicio = reproduzir(c, [base!])!
      expect(inicio.values.revisou).toBeUndefined()
      expect(executar(c, inicio, base!), m.estudo).not.toBe('')
      for (const valor of ['null', '{}', '{"dados":[-700,5,3],"texto":"teste"}']) {
        expect(executar(c, inicio, ['rascunhoEstudo', valor])).not.toBe('')
        expect(executar(c, inicio, ['documentar', valor])).not.toBe('')
      }
      if (estudos[m.estudo].escrita)
        expect(
          executar(c, inicio, [
            'documentar',
            JSON.stringify({ ...JSON.parse(revisao![1]), texto: '' }),
          ]),
        ).not.toBe('')
      const rascunho = reproduzir(c, [base!, ['rascunhoEstudo', revisao![1]]])!
      expect(rascunho.values.rascunhoEstudo).toBe(revisao![1])
      expect(rascunho.values.revisou).toBeUndefined()
      expect(executar(c, rascunho, revisao!)).toBe('')
      expect(rascunho.values.rascunhoEstudo).toBeUndefined()
      const fim = reproduzir(c, passos)!
      expect(fim.values.referencia).toBe(inicio.values.referencia)
      expect(fim.values.revisou).toBe('sim')
      expect(fim.values['campo:fim']).toBeDefined()
      expect(executar(c, fim, revisao!)).toBe('')
      expect(fim.values['campo:fim']).toBeUndefined()
    }
  expect(Object.keys(experiencias).every((t) => tipos.has(t))).toBe(true)
})
test('Referências independentes de medida, fila e retomada', () => {
  expect(acimaDaLinha(12, 8)[0]).toBeCloseTo(1)
  expect(acimaDaLinha(12, 8)[1]).toBeCloseTo(5)
  expect(alturaNaVolta(3, 12)).toBeCloseTo(10)
  expect(ladoOposto(3, 4, 120)).toBeCloseTo(Math.sqrt(37))
  expect([9, 10, 11].map((x) => tarifaFaixa(x, 10, 3))).toEqual([20, 20, 23])
  expect(quadroAgenda(7, 5, true).map((t) => t.fila)).toEqual([1, 0])
  for (let i = 0; i < 20; i++) {
    for (const comp of [true, false])
      expect(treinoRealizador(percursoDoErro(comp, !comp, i, null), 1)).not.toBeNull()
  }
})

test('Prática por tema da correção mantém os dados consistentes', () => {
  expect(porTema.size).toBe(44)
  for (const tema of porTema.keys()) {
    for (let r = 0; r < 3; r++) {
      const caso = treinoRealizador('3-1', r, tema)!
      expect(new Set(caso.opcoes).size, tema).toBe(2)
      expect(JSON.stringify(caso), tema).not.toMatch(/undefined|NaN|\{[a-z0-9]+\}/)
      expect(caso.pergunta, tema).not.toBe(treinoRealizador('3-1', r + 1, tema)!.pergunta)
    }
  }
})
