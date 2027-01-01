/** Os 26 desenhos de “O que eu digo agora?”: o rosto da criança e o que aconteceu. Mesmo traço dos desenhos do curso (108 × 88). */
import { miolo } from './base.mjs'

const PELE = '#FFD9B5', CABELO = '#6B4226'
/** Olhos, sobrancelhas e boca de cada jeito. O centro do rosto é (38, 47). */
const CARA = {
  feliz: '<path d="M25 44q4-5 8 0M43 44q4-5 8 0"/><path d="M28 54q10 11 20 0z" fill="#fff"/>',
  duvida: '<path d="M24 37q5-3 9 0M43 34q5-4 9 1"/><circle cx="30" cy="45" r="1.6" fill="#142d53"/><circle cx="48" cy="45" r="1.6" fill="#142d53"/><path d="M32 59q5-4 11-1"/>',
  brava: '<path d="M23 37l10 5M53 37l-10 5"/><circle cx="30" cy="47" r="1.6" fill="#142d53"/><circle cx="46" cy="47" r="1.6" fill="#142d53"/><path d="M29 61q9-8 18 0"/><circle cx="21" cy="54" r="4" fill="#FF8C7A" stroke="none"/><circle cx="55" cy="54" r="4" fill="#FF8C7A" stroke="none"/>',
  triste: '<path d="M24 40q4-4 9-5M52 40q-4-4-9-5"/><circle cx="30" cy="46" r="1.6" fill="#142d53"/><circle cx="46" cy="46" r="1.6" fill="#142d53"/><path d="M31 60q7-6 14 0"/><path d="M50 50q5 7 0 9q-5-2 0-9z" fill="#8FD3FF" stroke-width="2.4"/>',
  vergonha: '<path d="M26 45q4 3 8 0M43 45q4 3 8 0"/><path d="M34 58q4 2 8 0"/><circle cx="22" cy="53" r="5" fill="#FF9FB0" stroke="none"/><circle cx="54" cy="53" r="5" fill="#FF9FB0" stroke="none"/>',
  seria: '<circle cx="30" cy="45" r="1.6" fill="#142d53"/><circle cx="46" cy="45" r="1.6" fill="#142d53"/><path d="M31 57h14"/>',
  pede: '<path d="M24 38q4-4 9-2M43 36q5-2 9 2"/><circle cx="30" cy="45" r="2" fill="#142d53"/><circle cx="46" cy="45" r="2" fill="#142d53"/><ellipse cx="38" cy="58" rx="5" ry="3.6" fill="#fff"/>',
}
const CURTO = `<path d="M12 46C8 18 30 10 40 14c18-3 28 12 24 32-4-4-6-9-7-14-10 3-24 2-32-3-3 6-7 10-13 17z" fill="${CABELO}"/>`
const LONGO = `<path d="M12 46C6 16 30 9 40 14c18-4 29 12 24 32-5-5-7-9-8-15-9 4-22 4-31-2-2 7-7 11-13 17z" fill="${CABELO}"/>`
const MECHAS = `<path d="M14 36C4 50 6 70 12 78h12V56zM62 36c10 14 8 34 2 42H52V56z" fill="${CABELO}"/>`
const rosto = (c, ela) => `${ela ? MECHAS : ''}<circle cx="38" cy="47" r="26" fill="${PELE}"/>${ela ? LONGO : CURTO}${CARA[c]}`
/** Um desenho do curso, pequeno, no canto de baixo à direita. */
const coisa = (n) => `<g transform="translate(67 42) scale(.47)">${miolo(n).replace('stroke-width="3.4"', 'stroke-width="5"')}</g>`
const marca = (x) => `<g transform="translate(72 8)">${x}</g>`
const PERGUNTA = marca('<path d="M8 8q2-8 10-7 8 2 6 9-1 4-6 6-2 1-2 5" stroke="#F0932B" stroke-width="4.4"/><path d="M16 28v.6" stroke="#F0932B" stroke-width="5.4"/>')
const FUMACA = marca('<path d="M6 14q-4-8 4-10 4-5 9 0 8 0 6 7" stroke="#F4664F"/><path d="M10 22l-3 5M20 20l4 5" stroke="#F4664F"/>')
const CHAMA = marca('<path d="M4 20l8-3M6 8l7 5M17 2l1 9" stroke="#F0932B" stroke-width="4"/>')
const DE_NOVO = marca('<path d="M28 14a11 11 0 1 1-4-9" stroke="#0B5CD6" stroke-width="4"/><path d="M26-3v9h-9" stroke="#0B5CD6" stroke-width="4"/>')
const LIXO = '<g transform="translate(74 42)"><path d="M4 10h30M14 10V4h10v6" /><path d="M7 10l3 28h18l3-28z" fill="#DCE6F7"/><path d="M16 18v12M22 18v12"/></g>'
const CALADO = marca('<path d="M2 4h30v18H16l-7 7v-7H2z" fill="#fff"/><path d="M10 13h.5M17 13h.5M24 13h.5" stroke-width="4.4"/>')

/** id da situação → [jeito do rosto, o que aconteceu, marca] */
const TRACO = {
  chamou: ['feliz', coisa('filme'), CHAMA], 'nunca-chama': ['seria', coisa('fone'), ''], 'nao-entendeu': ['duvida', coisa('filme'), PERGUNTA], 'sempre-a-mesma': ['feliz', coisa('serie'), DE_NOVO], 'nao-quis': ['seria', coisa('filme'), CALADO],
  travou: ['duvida', coisa('volta'), DE_NOVO], 'perdeu-bravo': ['brava', coisa('jogar'), FUMACA], desistir: ['triste', coisa('jogar'), ''], 'passa-pra-mim': ['pede', coisa('jogar'), CHAMA], 'nao-entendo-o-jogo': ['feliz', coisa('tabuleiro'), PERGUNTA],
  vergonha: ['vergonha', coisa('reuniao'), ''], 'foi-boa': ['seria', coisa('telefone'), CALADO], 'vai-dar-briga': ['brava', coisa('fala'), FUMACA], 'mensagem-chateou': ['triste', coisa('fala'), ''], 'quer-mandar-foto': ['feliz', coisa('foto'), ''],
  'nao-acha': ['duvida', coisa('busca'), PERGUNTA], 'primeira-resposta': ['feliz', coisa('noticia'), CHAMA], 'copiar-tudo': ['seria', coisa('desenho'), ''], 'ia-fez': ['feliz', coisa('robo'), ''], 'me-perguntou': ['pede', coisa('geografia'), PERGUNTA],
  'por-onde-comecar': ['duvida', coisa('tablet'), PERGUNTA], 'faz-pra-mim': ['pede', coisa('pintura'), CHAMA], 'ficou-bom': ['pede', coisa('arte'), PERGUNTA], 'so-copia': ['seria', coisa('cartas'), ''], 'jogo-nao-funciona': ['duvida', coisa('programar'), ''], 'apagar-tudo': ['brava', LIXO, FUMACA],
}
export const situacao = (id, w = 72, filha) => {
  if (!TRACO[id]) throw Error('sem desenho: ' + id)
  const [c, o, m] = TRACO[id]
  return `<svg viewBox="0 0 122 88" width="${w}" height="${Math.round(w * 88 / 122)}" aria-hidden="true" style="flex:none"><g stroke="#142d53" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round">${rosto(c, filha)}${m}${o}</g></svg>`
}
