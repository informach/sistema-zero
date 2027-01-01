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
/* ── o Plano Telas Aliadas: a mesma ideia em três idades, o que serve pra qualquer assunto e o “Como fazer” tirado das falas ── */
export const faixaDe = (anos) => anos <= 7 ? '7' : anos <= 11 ? '8' : '12'
/** As faixas 7 e 12, de idades.txt. A de 8 a 11 é a de interesses.txt e pistas.txt. */
export const leIdades = (txt = readFileSync(PASTA + 'idades.txt', 'utf8')) => { const M = new Map(); let id = ''
  for (const l of txt.split('\n')) { if (l[0] === '#') continue; if (l[0] === '@') id = l.slice(1); else if (l.includes('|')) { const [faixa, uso, convite, fazer, sinalJunto, frase, sinal, permite, hab] = l.split('|'); M.set(`${id}|${uso}|${faixa}`, { convite, fazer, sinalJunto, frase, sinal, permite, hab }) } }
  return M }
const hora = (t, quando) => t.replace('{quando}', quando).replace(/\s+([.,!?])/g, '$1').replace(/\s+/g, ' ').trim()
/** A ideia do dia. dia: 'tempo' ou 'corrido'. f: uma filha. */
export const doDia = (id, uso, anos, dia, { quando = '', f } = {}) => { const fx = faixaDe(anos)
  if (fx === '8') { if (dia === 'corrido') { const p = daPista(id, uso, quando, f); return { ...p, onde: pron(ONDE[p.hab], f) } } const i = daIdeia(id, uso, f); return { ...i, frase: i.fala } }
  const i = leIdades().get(`${id}|${uso}|${fx}`); if (!i) throw Error(`sem idade ${id} ${uso} ${fx}`)
  const junto = dia === 'tempo'; return { frase: pron(hora(junto ? i.convite : i.frase, quando), f), fazer: junto ? pron(i.fazer, f) : '', sinal: pron(junto ? i.sinalJunto : i.sinal, f), permite: pron(i.permite, f), hab: i.hab, onde: pron(ONDE[i.hab], f) } }
/** plano-geral.txt: a outra frase, o que deixar pronto e o que treinar. */
export const leGeral = () => { const G = { frases: [], prontas: [], treinar: [], idade: [], treina: [] }; let k = ''
  for (const l of readFileSync(PASTA + 'plano-geral.txt', 'utf8').split('\n')) { if (!l || l[0] === '#') continue; if (l[0] === '@') k = l.slice(1); else G[k].push(l.split('|')) }
  return G }
/** O “Como fazer” de cada dia e de cada uso sai do fechamento do vídeo que ensina aquilo: o primeiro vídeo da aula é fazer junto, o segundo é a pista, o terceiro é a atividade que orienta. */
export const AULA_DO_USO = { Assistir: 4, Jogar: 5, Comunicar: 6, Pesquisar: 7, Criar: 8 }
export const comoFazer = (k, uso, f) => { const a = AULA_DO_USO[uso], arq = a <= 5 ? 'aulas-4-5' : a <= 7 ? 'aulas-6-7' : 'aulas-8', aulas = readFileSync(`${PASTA}${arq}.txt`, 'utf8').split(/\n(?=# )/), txt = aulas[arq === 'aulas-4-5' ? a - 4 : arq === 'aulas-6-7' ? a - 6 : 0]
  const v = txt.split(/\n(?=## )/)[k + 1], nome = v.match(/^## ([^|]+)\|/)[1], fim = v.split('>Fechamento|')[1], [, sua, dele] = fim.match(/A sua parte é (.+?)\. A parte dele é (.+?)[.|]/), sinal = fim.match(/percebe que (?:deu certo|a pista foi boa|escolheu bem)\? (.+?)\|/)[1]
  return { aula: a, video: k + 1, nome, sua: pron(sua, f), dele: pron(dele, f), sinal: pron(sinal, f) } }
