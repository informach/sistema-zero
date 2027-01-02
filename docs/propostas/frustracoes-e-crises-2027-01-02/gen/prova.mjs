/** Folha de prova dos desenhos: node gen/prova.mjs saida.png */
import { createRequire } from 'node:module'
import * as A from './arte.mjs'
import { DES, des, REPO } from './base.mjs'

const novos =
  'banho cama prato dente barulho luz cheio dor sono parar mudou espera dizer errou grito chao fugiu travou ouvido sair abraco fonegrande sozinho agua2 amassar telefone2 macio pouca barquinho'.split(
    ' ',
  )
const cenas = [
  A.luna({ cara: 'duvida', junto: 1 }, 'a'),
  A.luna({ cara: 'brava', junto: 1, empurra: 1 }, 'a'),
  A.luna({ cara: 'medo', som: 1, pose: ['rosto', 'rosto'] }, 'a'),
  A.luna({ cara: 'calma', porta: 1, acabou: 1, olha: 1 }, 'a'),
  A.beto({ cara: 'alegre', dedos: 3 }, 'a'),
  A.beto({ cara: 'brava', sinal: 1 }, 'a'),
  A.beto({ cara: 'festa', solta: 1 }, 'a'),
  A.PED.leo(),
  A.PED.leo({ entrega: 1, cara: 'calma' }),
  A.PED.bia(),
  A.PED.tito(),
  A.lia({ cara: 'duvida', anda: 1 }, 'a'),
  A.lia({ cara: 'medo', estouro: 1, pose: ['rosto', 'rosto'] }, 'a'),
  A.lia({ chao: 1 }, 'a'),
  A.lia({ fora: 1, cara: 'calma' }, 'a'),
  A.lia({ fora: 1, chao: 1, adulto: 1, cara: 'calma' }, 'a'),
]
const b = await createRequire(REPO + 'packages/funnel/package.json')(
    'playwright',
  ).chromium.launch(),
  p = await b.newPage({ viewport: { width: 1800, height: 1500 } })
await p.setContent(
  `<body style="margin:0;background:#fff;font:700 15px sans-serif"><div style="display:flex;flex-wrap:wrap;gap:10px;padding:10px">${novos.map((n) => `<div style="text-align:center">${des(n, 92)}<br>${n}</div>`).join('')}</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:10px">${cenas.join('')}</div></body>`,
)
await p.screenshot({ path: process.argv[2], fullPage: true })
await b.close()
