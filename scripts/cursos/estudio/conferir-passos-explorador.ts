/**
 * A fala promete, a tela cumpre? A mesma prova de `conferir-passos-cena-viva.ts`, na trilha de jogos do
 * Explorador: toca no Estúdio de verdade o que cada vídeo manda fazer e confere os objetivos da parte.
 *
 *   cd packages/studio && bun run dev -- --port 5193 --host 127.0.0.1 --strictPort
 *   bun scripts/cursos/estudio/conferir-passos-explorador.ts [curso…]
 *
 * As fotos de cada parte ficam em `.cache/estudio-aulas/passos-explorador`.
 */
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import {
  aulasDoCurso,
  CURSOS,
} from '../../../docs/aulas-interativas-tecnico/qa/faixa-explorador-cena-viva'
import { evaluateStudioProjectStructure } from '../../../packages/studio/src/blockly/projectCheckAuthoring'

/** O que a fala promete e os objetivos da parte não olham. */
const PROMESSAS: Record<string, [passo: number, oQue: string, codigo: RegExp][]> = {
  'o-peixe-vai-e-volta': [
    [
      3,
      'Vai, vira, volta e vira, tudo dentro do Repetir.',
      /andar\("direita", 1\);\s*eu\.virar\(\);\s*eu\.andar\("esquerda", 1\);\s*eu\.virar\(\);\s*\}\);/,
    ],
    [4, 'Os dois sinos do lado de fora.', /\}\);\s*eu\.nota\("do"\);\s*eu\.nota\("sol"\);/],
  ],
  'cade-o-passaro': [
    [4, 'Some, espera e aparece.', /"sumir"\);\s*eu\.esperar\(1\);\s*eu\.mostrar/],
  ],
  'o-robo-explorador': [[4, 'O foguete mudou de casa.', /pronta:foguete", coluna: 3, linha: 2/]],
  'o-foguete-na-mesa-3d': [
    [5, 'A estrela foi uma casa para a frente.', /pronta:estrela", coluna: 4, linha: 3/],
  ],
  'meu-jogo-de-explorador': [[4, 'O jogo muda para a praia.', /inicio: "pronta:praia"/]],
}

// Dois grupos de cursos ao mesmo tempo pedem duas pastas.
const pasta = process.env.PASTA ?? '.cache/estudio-aulas/passos-explorador'
const roda = spawnSync(
  'node',
  ['scripts/cursos/estudio/passos-cena-viva.mjs', pasta, ...process.argv.slice(2)],
  {
    stdio: 'inherit',
    // Cada aula abre do zero, como para a criança que não tem o projeto da anterior.
    env: {
      ...process.env,
      FAIXA: 'explorador',
      AULAS: JSON.stringify(
        Object.fromEntries(CURSOS.map((c) => [c.slug, aulasDoCurso(c).map(({ de }) => de)])),
      ),
    },
  },
)
if (roda.status) process.exit(1)
const tudo = JSON.parse(readFileSync(`${pasta}/passos.json`, 'utf8'))
let falhas = 0
for (const curso of CURSOS) {
  const lido = tudo[curso.slug]
  if (!lido) continue
  for (const [i, projeto] of lido.partes.entries()) {
    const faltou: { label: string }[] = curso.passos[i]!.objetivos.filter(
      (o) => !o.optional && !evaluateStudioProjectStructure(o.rule, projeto),
    )
    for (const [parte, label, codigo] of PROMESSAS[curso.slug] ?? [])
      if (parte === i + 1 && !codigo.test(projeto.files['script.js'])) faltou.push({ label })
    if (faltou.length) falhas++
    console.log(
      `${faltou.length ? 'FALTOU' : 'ok    '} ${curso.slug} passo ${i + 1}${faltou.map((o) => `\n       ${o.label}`).join('')}`,
    )
    if (process.env.VER || faltou.length)
      console.log(projeto.files['script.js'].split('roteiros:')[1]?.split('// Quando')[0])
  }
  if (lido.erro) {
    falhas++
    console.log(`ERRO   ${curso.slug} ${lido.erro}`)
  }
}
process.exit(falhas ? 1 : 0)
