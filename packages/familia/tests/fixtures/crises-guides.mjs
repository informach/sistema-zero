// Temporary proof assets only, outside version control. Replace after screen approval.

import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { des } from '../../../../docs/propostas/frustracoes-e-crises-2027-01-02/gen/base.mjs'
import '../../../../docs/propostas/frustracoes-e-crises-2027-01-02/gen/comum.mjs'
import '../../../../docs/propostas/frustracoes-e-crises-2027-01-02/gen/figuras.mjs'
import {
  caraRot,
  QUEM,
  ROT,
} from '../../../../docs/propostas/frustracoes-e-crises-2027-01-02/gen/rotina.mjs'

const sharp = createRequire(new URL('../../../admin/package.json', import.meta.url))('sharp')
const diary = {
  bem: 'certo',
  sono: 'sono',
  fome: 'prato',
  dor: 'dor',
  diferente: 'mudou',
  cansado: 'cansado',
  barulho: 'barulho',
  parar: 'parar',
  mudou: 'mudou',
  espera: 'espera',
  nao: 'naopode',
  tarefa: 'tarefa',
  errou: 'errou',
  dizer: 'dizer',
  gente: 'cheio',
  luz: 'luz',
  grito: 'grito',
  chao: 'chao',
  ouvido: 'ouvido',
  bateu: 'bateu',
  correu: 'fugiu',
  travou: 'travou',
  machucou: 'dor',
  saiu: 'sair',
  acabou: 'acabou',
  ganhou: 'ganhou',
  perto: 'perto',
  sozinho: 'sozinho',
  nada: 'igual',
  quieto: 'sozinho',
  pouco: 'pouca',
  som: 'barulho',
  colo: 'abraco',
  fone: 'fonegrande',
  tempo: 'espera',
  pediu: 'dizer',
  esperou: 'espera',
  parou: 'parar',
  aceitou: 'mudou',
  voltou: 'errou',
  outra: 'outra',
}
const care = {
  subindo: 'subindo',
  crise: 'hora',
  travada: 'travou',
  diminua: 'barulho',
  atenda: 'dizer',
  lado: 'perto',
  seguro: 'escudo',
  baixe: 'luz',
  frase: 'pouca',
  espere: 'espera',
  espaco: 'rua',
  canto: 'sair',
  menos: 'pouca',
  fora: 'sozinho',
  confira: 'espera',
  passos: 'escudo',
}
for (const p of Object.keys(QUEM)) {
  const dir = 'packages/familia/public/crises/'
  for (const path of ['miniaturas/' + p + '/diario', 'miniaturas/' + p + '/hora', 'cenas/' + p])
    mkdirSync(dir + path, { recursive: true })
  const save = (k, svg, big = false) =>
    sharp(
      Buffer.from(
        svg
          .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
          .replace(/ style="[^"]*"/, ''),
      ),
      { density: 160 },
    )
      .resize(big ? 800 : 240)
      .webp()
      .toFile(dir + (big ? 'cenas/' : 'miniaturas/') + p + '/' + k + '.webp')
  await save('rosto', caraRot(p, 240))
  for (const [id, fn] of Object.entries(ROT)) {
    await save(id, fn(p))
    await save(id, fn(p), true)
  }
  for (const [id, k] of Object.entries(diary)) await save('diario/' + id, des(k, 240))
  for (const [id, k] of Object.entries(care)) await save('hora/' + id, des(k, 240))
}
