/** As 425 ideias do curso, lidas de interesses.txt, e “onde isso ajuda” de cada habilidade. */
import { readFileSync } from 'node:fs'; import { REPO } from './base.mjs'
const PASTA = `${REPO}docs/aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/`
export const leBanco = (txt = readFileSync(PASTA + 'interesses.txt', 'utf8')) => { const T = []; let grupo = ''
  for (const l of txt.split('\n')) { if (l.startsWith('# ')) grupo = l.slice(2); else if (l[0] === '@') { const [id, nome, termos] = l.slice(1).split('|'); T.push({ id, nome, termos, grupo, ideias: [] }) }
    else if (l.includes('|')) { const [uso, fala, fazer, hab, sinal, permite] = l.split('|'); T.at(-1).ideias.push({ uso: uso.replace('*', ''), fala, fazer, hab, sinal, permite }) } }
  return T }
export const ONDE = Function('return ' + readFileSync(PASTA + 'mapa-interesses.js', 'utf8').match(/const noDiaADia = (\{[\s\S]*?\n\})/)[1])()
/** O mesmo texto com “ele” ou “ela”. O ~ marca o “ele” que não é o filho. */
export const pron = (t, f) => (f ? t.replace(/(?<!~)\b([Dd]?)ele\b/g, '$1ela').replace(/(?<!~)\bEle\b/g, 'Ela').replace(/\bseu filho\b/g, 'sua filha').replace(/\bSeu filho\b/g, 'Sua filha') : t).replaceAll('~', '')
export const daIdeia = (id, uso, f) => { const i = leBanco().find((t) => t.id === id).ideias.find((x) => x.uso === uso); return { fala: i.fala, hab: i.hab, fazer: pron(i.fazer, f), sinal: pron(i.sinal, f), permite: pron(i.permite, f), onde: pron(ONDE[i.hab], f) } }
/** As frases do dia corrido, de pistas.txt: onde olhar, me conta depois e o que reparar. Sem a linha dizer, o que a tela permite e a habilidade vêm da ideia. */
export const lePistas = () => { const P = new Map(); let id = ''; const I = new Map(leBanco().flatMap((t) => t.ideias.map((i) => [`${t.id}|${i.uso}`, i])))
  for (const l of readFileSync(PASTA + 'pistas.txt', 'utf8').split('\n')) { if (l[0] === '#') continue; if (l[0] === '@') id = l.slice(1); else if (l.includes('|')) { const [uso, olhar, depois, sinal, permite, hab] = l.split('|'), k = `${id}|${uso}`, i = I.get(k); P.set(k, { olhar, depois, sinal, permite: permite || i.permite, hab: hab || i.hab }) } }
  return P }
export const daPista = (id, uso, quando, f) => { const p = lePistas().get(`${id}|${uso}`), olhar = pron(p.olhar, f), depois = pron(p.depois, f).replace('{quando}', quando).replace(/\s+/g, ' ').trim(); return { olhar: olhar.replace(/,$/, ''), depois, frase: `${olhar} ${depois}.`, sinal: pron(p.sinal, f), permite: pron(p.permite, f), hab: p.hab } }
