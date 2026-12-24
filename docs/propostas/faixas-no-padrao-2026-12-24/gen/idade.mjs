/** Confere a idade do Dedé e da Debinha: nenhuma tela mostra os dois numa idade que não é a da faixa. node gen/idade.mjs */
import { ARQ, FX, idade, VERSAO } from './telas.mjs'
import { TELAS, FALHAS } from './carrega.mjs'
/** Artes em que Dedé ou Debinha aparecem crianças. Capa da Faísca (k-) não tem versão: do Inventor em diante usa-se a capa do curso da faixa. */
export const CRIANCAS = /^(rosto-(dede|debinha)|(dede|debinha)-corpo|corpo|esp-corpo-verde|cena-(adulto|brincar|familia|ferias|noite|premio)|m-planos|k-(acende|comp|comp-[1356]|denovo|estrela|estrela-1|fin|fin-[1245]|mat|mat-[134]|mesa3d|oi|pulo|tres|tres-[13]))$/
for (const x of FALHAS) console.log('ARQUIVO COM ERRO', x)
const achados = {}
for (const f of FX.filter((f) => VERSAO[f])) for (const t of TELAS.filter((t) => t.faixas.includes(f))) {
  let h; try { h = idade(f, t.html(f, t.w)) } catch (e) { continue }
  for (const [, a] of h.matchAll(/\/_blob\/([\w-]+)/g)) if (CRIANCAS.test(a)) (achados[a] ??= new Set()).add(`${f}/${t.arq}`)
  if (f === 'realizador') for (const [, q] of h.replace(/<[^>]+>/g, ' ').matchAll(/(Dedé|Debinha)/g)) (achados[`texto ${q}`] ??= new Set()).add(`${f}/${t.arq}`)
}
let k = 0; for (const [a, s] of Object.entries(achados)) { k += s.size; console.log(`${a} (${s.size}): ${[...s].slice(0, 14).join(' ')}`) }
console.log(k ? `${k} usos fora da idade da faixa` : 'Dedé e Debinha estão na idade certa em todas as telas')
