/** Base da proposta: as duas ferramentas novas entram nos mesmos dados que já montam o Criar aprovado (faixas-no-padrao/gen/t8-criar.mjs).
    Nada do Criar é redesenhado: Sonora e Meu Computador são só mais duas entradas da lista. */
import { readFileSync, readdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url'
import * as T from '../../faixas-no-padrao-2026-12-24/gen/telas.mjs'
import * as C8 from '../../faixas-no-padrao-2026-12-24/gen/t8-criar.mjs'
import * as G8 from '../../faixas-no-padrao-2026-12-24/gen/t8b-galerias.mjs'
export { T, C8, G8 }
export const { n, nome, desde, ate, passo, img, zap, ic, lad, botao, outro, seguir, confirmar, ouvir, ouvirDa, voltar, guardado, abas, selo, suave, lin, col, carta, parte, grade, pagina, raiz, cab, fala, janela, recado, linha, apoios, alca } = T
export const TODAS = ['faisca', ...T.FX], cel = (w) => w < 500, alto = (w) => w < 900
/** O valor da faixa: vale o da faixa anterior até alguém mudar. */
export const V = (f, o) => { let v; for (const x of TODAS) { if (x in o) v = o[x]; if (x === f) return v } }
/* ── artes e ícones ── */
const A = fileURLToPath(new URL('../assets/', import.meta.url)).replace(/\\/g, '/'); for (const a of readdirSync(A)) T.ARQ[a.replace(/\.\w+$/, '')] = A + a
const MAIS = JSON.parse(readFileSync(new URL('icones-mais.json', import.meta.url), 'utf8'))
export const ix = (i, s = 0, w = 2.6, st = '') => MAIS[i] ? ic('circle', s, w, st).replace(/(<svg class="ic"[^>]*>)[\s\S]*?<\/svg>/, (_, a) => `${a}${MAIS[i]}</svg>`) : ic(i, s, w, st)
/** Troca o primeiro ícone de uma peça pronta. */
export const com = (h, i, w) => h.replace(/<svg class="ic"[\s\S]*?<\/svg>/, (a) => { const st = a.match(/style="([^"]*)"/)?.[1] ?? ''; return ix(i, 0, w ?? 2.6, st) })
export const tile = (i, c, s) => com(lad('circle', c, s), i)
export const bt = (c, i, t, x = {}) => com(botao(c, 'circle', t, x), i, 3)
/* ── os dois símbolos, no traço chapado dos outros quatro ── */
T.SIMBOLOS.sonora = '<path d="M36 22 84 10v14L36 36z" fill="#c8246f" stroke="#c8246f" stroke-width="5" stroke-linejoin="round"/><path d="M36 24v52M84 12v50" stroke="#f0529a" stroke-width="9" stroke-linecap="round"/><ellipse cx="25" cy="78" rx="15.500" ry="12.500" transform="rotate(-18 25 78)" fill="#f0529a"/><ellipse cx="73" cy="64" rx="15.500" ry="12.500" transform="rotate(-18 73 64)" fill="#f0529a"/><circle cx="56" cy="88" r="6" fill="#FEB204"/><circle cx="12" cy="40" r="5" fill="#8452ec"/>'
T.SIMBOLOS.computador = '<rect x="6" y="12" width="88" height="60" rx="10" fill="#0b7a54"/><rect x="14" y="20" width="72" height="44" rx="4" fill="#c9f2df"/><path d="M42 72h16l3 12H39z" fill="#075c3f"/><rect x="27" y="82" width="46" height="9" rx="4.500" fill="#0b7a54"/><rect x="21" y="27" width="13" height="13" rx="3.500" fill="#FEB204"/><rect x="21" y="45" width="13" height="13" rx="3.500" fill="#0D64FF"/><path d="m46 30 26 13-11 4-5 11z" fill="#075c3f" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>'
/* ── as duas entradas ── */
C8.K.sonora = { nome: 'Sonora', c: 'rosa', i: 'music', gal: 'Minhas músicas', um: 'música', varios: 'músicas', fem: 1, capa: 'son-ex-larga', nivel: { construtor: 'Melodia e ritmo', inventor: 'Duas partes' },
  its: [['Festa na lua', 'son-capa-1', 'Sintetizador'], ['Chuva na janela', 'son-capa-2', 'Piano'], ['Passo do robô', 'son-capa-3', 'Sintetizador'], ['Ninar do gato', 'son-capa-4', 'Violão'], ['Banda da praia', 'son-capa-5', 'Xilofone'], ['Voo do besouro', 'son-capa-6', 'Xilofone'], ['Corrida no espaço', 'son-capa-7', 'Sintetizador'], ['Canção da manhã', 'son-capa-8', 'Piano']] }
C8.K.computador = { nome: 'Meu Computador', c: 'verde', i: 'monitor', gal: 'Meu Computador', um: 'arquivo', varios: 'arquivos', fem: 0, nivel: { construtor: 'Treino', inventor: 'Treino' } }
C8.KS.push('sonora', 'computador')
C8.FERR.sonora = ['son-ex', ['Fazer uma música', 'No Sonora, com cores'], 'Monte músicas e sons para os seus jogos.', 'Melodia, ritmo e baixo em três partes.', 'Crie músicas e efeitos.', ['Partes', 'Baixo'], 'Combine melodia, ritmo e efeitos em duas partes.']
C8.FERR.computador = ['pc-ex', ['Usar o computador', 'No Meu Computador'], 'Treine arquivos, digitação e programas.', 'Pastas, textos, mensagens e digitação para treinar.', 'Treine programas e digitação.', ['Arquivos', 'Digitação'], 'Organize arquivos, escreva textos e treine a digitação.']
C8.TIT.sonora = 'Músicas do Sonora'
T.TIPOS.Sonora = ['rosa', 'Música']
T.FILHOS.Criar.push('Sonora', 'Meu Computador')
/* uma música entre as criações mais novas, no lugar de um dos jogos */
C8.MISTO.splice(4, 1, ['Festa na lua', 'son-capa-1', 'Sonora'])
/* as galerias aprendem as palavras da ferramenta nova */
G8.G.sonora = { novo: 'Nova música', ph: 'Procurar música', filtros: () => [], ordem: () => ['Mais recentes', 'Por nome', 'Mais antigas'], traz: () => [], fecho: () => [], guarda: 'Tudo é guardado sozinho enquanto você cria.', vazio: { construtor: 'Nenhuma música ainda. Comece em “Novo projeto” e faça a primeira.', arquiteto: 'Nenhuma música ainda. Use “Nova música” para começar.', visionario: 'Seu portfólio ainda está vazio. Crie a primeira música em “Nova música”.', realizador: 'Nada por aqui ainda. Toque em “Nova música” para começar a primeira.' } }
G8.NG.sonora = ['músicas guardadas', 'Nenhuma música ainda']
G8.DICA.sonora = 'Melodia, ritmo e efeitos.'
G8.PRIM.sonora = 'Vamos fazer a sua primeira música? Cada cor é um som!'
G8.opE.sonora = ['download', 'Baixar']
G8.E.sonora = { zero: [['Começar do zero', 'Você escolhe cada som', 'son-ex', 'plus']], pronto: ['Mudar uma pronta', 'Troque as notas e o som', ['son-capa-5', 'son-capa-3', 'son-capa-4']], fim: [] }
/* ── as telas ── */
export const TELAS = []
/** larguras: html(f, w). faixas: em quais aparece. */
export const pr = (arq, titulo, w, html, o = {}) => TELAS.push({ arq, titulo, w, html: (f, l) => T.idade(f, html(f, l)), faixas: o.faixas ?? TODAS, ...o })
/** Do Explorador em diante, as telas do Criar saem prontas do gerador aprovado. */
export const F = 'faisca', FX = T.FX
