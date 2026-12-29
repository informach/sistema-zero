import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Verifica também o texto lido em voz alta, os critérios e os materiais de apoio.
// Uma personagem fictícia ou uma combinação matemática de duplas continua válida.
const dependencia =
  /\b(?:em dupla|com (?:uma dupla|um colega|outra pessoa)|sua dupla|da dupla|pass(?:e|ar) a vez|passe o aparelho|com um adulto, procure tucano|apresentar à turma|confira sua observação com a turma|troqu(?:em|e|ar) (?:os )?papéis|pessoa do (?:som|caminho)|conversei com alguém|(?:desafie|para) alguém da família|peça a alguém (?:que siga|para seguir|que pense))\b/i
const publicDir = resolve(import.meta.dirname, '../public')
const docs = resolve(import.meta.dirname, '../../../docs/aulas-interativas')
function confira(path: string) {
  const trecho = readFileSync(path, 'utf8').match(dependencia)
  expect(trecho ? [path, trecho[0]] : []).toEqual([])
}
for (const faixa of ['faisca', 'explorador', 'construtor', 'inventor', 'arquiteto']) {
  for (const nivel of ['basico', 'intermediario', 'avancado']) {
    if (faixa === 'arquiteto' && nivel === 'avancado') continue
    test('Computação individual · ' + faixa + ' · ' + nivel, () => {
      const raiz = nivel === 'basico' && ['faisca', 'explorador', 'construtor'].includes(faixa)
      const dir = resolve(publicDir, 'computacao-' + faixa, raiz ? '.' : nivel)
      for (const arquivo of ['roteiro.json', 'jogos.js']) confira(resolve(dir, arquivo))
      confira(resolve(docs, faixa, 'bibliotecas/computacao', nivel + '.json'))
    })
  }
}
test('Matemática permite testar o próprio percurso e registrar a conclusão sem testemunha', () => {
  for (const faixa of ['construtor', 'arquiteto']) {
    const dir = resolve(
      publicDir,
      'mat-construtor',
      faixa === 'construtor' ? 'avancado' : 'arquiteto-avancado',
    )
    for (const arquivo of ['mapa.js', 'jogos.js', 'desenhos.js']) confira(resolve(dir, arquivo))
    confira(
      resolve(
        docs,
        faixa,
        'bibliotecas/matematica-olimpica/importacao',
        'matematica-' + faixa + '-avancado-01.json',
      ),
    )
  }
})
