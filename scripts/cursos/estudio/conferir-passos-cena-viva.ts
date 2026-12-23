/**
 * A fala promete, a tela cumpre? Toca no Estúdio de verdade o que cada vídeo manda fazer e confere os
 * objetivos da parte com a mesma régua do botão Verificar projeto.
 *
 *   cd packages/studio && bun run dev -- --port 5193 --host 127.0.0.1 --strictPort
 *   bun scripts/cursos/estudio/conferir-passos-cena-viva.ts [curso…]
 *
 * As fotos de cada parte ficam em `.cache/estudio-aulas/passos-cena-viva`.
 */
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import {
  aulasDoCurso,
  CURSOS,
} from '../../../docs/aulas-interativas-tecnico/qa/faixa-faisca-cena-viva'
import { evaluateStudioProjectStructure } from '../../../packages/studio/src/blockly/projectCheckAuthoring'

/** O que a fala promete e os objetivos da parte não olham. */
const PROMESSAS: Record<string, [parte: number, oQue: string, codigo: RegExp][]> = {
  'de-novo-de-novo': [
    [4, 'O sino tocado na gaveta fica do lado de fora do Repetir.', /\}\);\s*eu\.nota\(/],
    [5, 'O sino levado com o dedo entra no Repetir.', /pular\(\);\s*eu\.nota\(/],
  ],
  'o-caminho-da-estrela': [
    [2, 'Uma única peça com duas casas.', /andar\("direita", 2\);\s*}/],
    [3, 'Duas casas e uma subida.', /andar\("direita", 2\);\s*eu\.andar\("cima", 1\);/],
    [4, 'Palma ao encostar.', /"encostar"[\s\S]*som\("palma"\);/],
    [5, 'Palma e sorriso ao encostar.', /"encostar"[\s\S]*som\("palma"\);\s*eu\.cara\("feliz"\);/],
  ],
  'toca-que-eu-pulo': [[4, 'A carinha entra no grupo do toque.', /som\([^)]*\);\s*eu\.cara\(/]],
  'acende-e-apaga': [
    [5, 'A carinha vai para o grupo do Ao acender.', /"acender"[\s\S]*pular\(\);\s*eu\.cara\(/],
  ],
  'pega-tres-estrelas': [
    [
      3,
      'O Pular entra no Repetir, embaixo do Andar.',
      /andar\("direita", 1\);\s*eu\.pular\(\);\s*\}/,
    ],
    [8, 'O jogo muda para a praia.', /inicio: "pronta:praia"/],
  ],
  'meu-jogo-na-mesa-3d': [[2, 'Um Andar só, com duas casas.', /andar\("direita", 2\);\s*\}/]],
}

const pasta = '.cache/estudio-aulas/passos-cena-viva'
const roda = spawnSync(
  'node',
  ['scripts/cursos/estudio/passos-cena-viva.mjs', pasta, ...process.argv.slice(2)],
  {
    stdio: 'inherit',
    // Cada aula abre do zero, como para a criança que não tem o projeto da anterior.
    env: {
      ...process.env,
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
      (o) => !evaluateStudioProjectStructure(o.rule, projeto),
    )
    for (const [parte, label, codigo] of PROMESSAS[curso.slug] ?? [])
      if (parte === i + 2 && !codigo.test(projeto.files['script.js'])) faltou.push({ label })
    if (faltou.length) falhas++
    console.log(
      `${faltou.length ? 'FALTOU' : 'ok    '} ${curso.slug} parte ${i + 2}${faltou.map((o) => `\n       ${o.label}`).join('')}`,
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
