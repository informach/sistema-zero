import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  CicloDeQuadros,
  ColisaoDasIlhas,
  TrilhaDaMissao,
  VistaDasIlhas,
} from '../src/aventura/sessao/estado-da-cena'
import { AtividadeAtual, ComandosDaTela } from '../src/aventura/sessao/estado-do-jogador'

test('cada perfil recebe um estado novo, inclusive vetores, câmera, controles e qualidade', () => {
  const criar = () => ({
    ciclo: new CicloDeQuadros(60),
    vista: new VistaDasIlhas(),
    colisao: new ColisaoDasIlhas(),
    trilha: new TrilhaDaMissao(),
    atividade: new AtividadeAtual(),
    entrada: new ComandosDaTela(),
  })
  const a = criar(),
    b = criar()
  a.ciclo.perdido = true
  a.atividade.mission = true
  a.entrada.joy[1] = 1
  a.vista.lookDir.set(4, 4, 4)
  a.trilha.trail.position.x = 60
  expect(b.ciclo.perdido).toBeFalse()
  expect(a.ciclo.ajustar.custo).not.toBe(b.ciclo.ajustar.custo)
  expect(b.atividade.mission).toBeFalse()
  expect(b.entrada.joy).toEqual([0, 0])
  expect(b.vista.lookDir.length()).toBe(0)
  expect(a.vista.questCam).not.toBe(b.vista.questCam)
  expect(b.trilha.trail.position.x).toBe(0)
  expect(a.colisao.solids).not.toBe(b.colisao.solids)
})

test('a composição delega passo e desenho, as regras do passo independem do navegador', () => {
  const ler = (nome: string) =>
    readFileSync(join(import.meta.dir, '../src/aventura/sessao', nome + '.ts'), 'utf8')
  expect(ler('execucao')).not.toMatch(
    /\b(?:world\.step|renderer\.render|sim\.avancar|requestAnimationFrame)\s*\(/,
  )
  expect(ler('passo')).not.toMatch(
    /\b(?:window|document|renderer|requestAnimationFrame|performance|setTimeout)\b/,
  )
})
