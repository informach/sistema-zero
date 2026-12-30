import { expect } from 'bun:test'
import type { Faixa } from '../computador/missao'
import { simConfig, simLogica, simSolution } from '../computador/nucleo'

type Momento = { key: string; interaction: { config: unknown; solution: unknown } }

// Avaliar também as omissões e uma decisão plausível, mas incorreta.
export function conferirProducao(f: Faixa, n: number, momentos: readonly Momento[]) {
  const produz = f !== 'faisca' && f !== 'explorador' && n % 3 === 0
  expect(momentos).toHaveLength(produz ? 4 : 3)
  if (!produz) return
  const ultima = momentos[3]!
  expect(ultima.key).toBe('aplicar')
  const c = simConfig.parse(ultima.interaction.config)
  const s = simSolution.parse(ultima.interaction.solution)
  expect(c.apps).toContain('Texto')
  expect(c.band).toBe(f)
  expect(simLogica.configIssue?.(c)).toBeNull()
  expect(simLogica.solutionIssue?.(c, s)).toBeNull()
  const passou = (steps: typeof s.example) =>
    simLogica.evaluate(c, s, { mechanic: 'simulador', id: c.id, steps }, {} as never).result ===
    'passed'
  expect(passou(s.example)).toBe(true)
  for (let j = 0; j < s.example.length; j++)
    expect(passou(s.example.filter((_, k) => k !== j))).toBe(false)
  const campo = c.fields[0]!
  const resposta = s.example.find(([key]) => key === 'campo:' + campo.id)![1]
  const erro = campo.choices.find((x) => x !== resposta)!
  expect(passou(s.example.map(([k, x]) => [k, k === 'campo:' + campo.id ? erro : x]))).toBe(false)
  const trocar = (texto: string) =>
    s.example.map(([k, x]): [string, string] => [
      k,
      x.replace(/Registro:.+$/, 'Registro: ' + texto),
    ])
  expect(passou(trocar('Oi'))).toBe(false)
  expect(passou(trocar('Um registro com palavras próprias.'))).toBe(true)
}
