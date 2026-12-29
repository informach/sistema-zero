/** A página Criar com seis entradas, nas sete faixas. */
import { pr, T, C8, V, cel, alto, F, FX, desde, tile, com, ix, lad, img, zap, ouvir, ouvirDa, seguir, outro, fala, parte, grade, pagina, cab, abas } from './base.mjs'
const { K, FERR } = C8
/* ══ Faísca: a foto de hoje, com mais uma fileira ══ */
export const NF = { pinta: ['Desenhar', 'no Pinta'], molda: ['Montar', 'no Molda'], estudio: ['Criar um jogo', 'no Estúdio'], pensa: ['Nova ideia', 'no Pensa'], sonora: ['Fazer música', 'no Sonora'], computador: ['Computador', 'Meu Computador'] }
const caixa = (k, s, q) => `<span style="display:grid;place-items:center;width:${q}px;height:${q}px;border-radius:${Math.round(q * .24)}px;background:#fff">${T.ferr(k, s)}</span>`
const dedo = `<span style="display:grid;place-items:center;flex:none;width:52px;height:52px;border-radius:16px;background:#fff;color:#0f1a33;box-shadow:inset 0 -4px 0 #d6deea">${T.ic('pointer', 28)}</span>`
const cartF = (k, w, vazio) => { const c = K[k].c, [t, s] = NF[k], q = cel(w) ? 88 : vazio ? 92 : 128, d = cel(w) ? 52 : vazio ? 56 : 80
  return `<li><a href="#" style="display:flex;flex-direction:column;height:100%;min-height:${cel(w) ? 172 : vazio ? 210 : 254}px;padding:${cel(w) ? '18px 10px 16px' : '20px 22px 22px'};border-radius:32px;background:var(--cor-${c});color:#fff;box-shadow:0 7px 0 var(--cor-${c}-degrau)"><span style="flex:1;display:grid;place-items:center">${caixa(k, d, q)}</span>${cel(w) ? `<b class="d" style="text-align:center;font-size:24px;margin-top:10px">${t}</b>` : `<span class="linha" style="align-items:flex-end;margin-top:12px"><span style="flex:1;min-width:0"><b class="d" style="display:block;font-size:${vazio ? 28 : 29}px;line-height:1.08">${t}</b>${vazio ? '' : `<span style="font-size:19px">${s}</span>`}</span>${dedo}</span>`}</a></li>` }
const ORDEM = ['pinta', 'molda', 'estudio', 'pensa', 'sonora', 'computador']
const ESC = 'Escolha uma: desenhar, montar, criar um jogo, ter uma ideia, fazer música ou usar o computador.'
const contF = (w, t, a) => cel(w) ? `<section class="carta" aria-label="Continuar" style="padding:12px;display:grid;gap:14px">${T.quadro(a, 'aspect-ratio:4/3')}<div class="linha"><h2 class="d t2" style="flex:1">${t}</h2>${ouvir(1)}</div>${seguir('Continuar', { cheio: 1 })}</section>` : `<section class="carta" aria-label="Continuar" style="display:flex;align-items:center;gap:26px;padding:14px 26px 14px 14px">${T.quadro(a, 'width:210px;height:150px')}<h2 class="d t2" style="flex:1">${t}</h2>${ouvir(1)}${seguir()}</section>`
const criaF = (t, a, k) => `<li class="carta" style="padding:12px;display:flex;flex-direction:column;gap:10px"><a href="#" aria-label="Abrir ${t}" style="position:relative;display:block">${T.quadro(a, 'aspect-ratio:4/3')}<span class="pi" style="position:absolute;left:8px;top:8px;min-height:0;padding:.3em .8em;font-size:16px;background:var(--cor-${T.TIPOS[k][0]});color:#fff">${T.TIPOS[k][1]}</span></a><div class="linha" style="gap:8px;padding:0 4px 4px;flex-wrap:wrap"><h3 class="d t3" style="flex:1;min-width:min-content">${t}</h3>${ouvir(1)}</div></li>`
const altoF = (w) => cab(F, 'Criar', { w, num: 0 })
export const criarF = (w) => pagina(F, 'Criar', w, altoF(w) + fala(F, ESC, { largo: cel(w) }) + contF(w, 'Dragão verde', 'd-dragao') + grade(2, ORDEM.map((k) => cartF(k, w)).join('')) + parte(F, 'Minhas criações', grade(cel(w) ? 2 : 3, [['Dragão verde', 'd-dragao', 'Pinta'], ['Festa na lua', 'son-capa-1', 'Sonora'], ...(cel(w) ? [] : [['Casinha', 'm-casa', 'Molda']])].map((x) => criaF(...x)).join('')) + `<div style="display:flex;justify-content:center">${outro('Ver mais', 'chevron-down')}</div>`))
const vazioF = (w) => pagina(F, 'Criar', w, altoF(w) + fala(F, ESC) + grade(3, ORDEM.map((k) => cartF(k, w, 1)).join('')) + `<section class="carta" style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;min-height:330px;padding:28px">${zap('happy', 150)}<div class="linha"><h2 class="d t2">Ainda não tem criação aqui</h2>${ouvir()}</div><p style="font-size:22px">Escolha uma e faça a primeira!</p></section>`)
/* ══ as páginas ══ */
const criar = (f, w) => f === F ? criarF(w) : C8.criar(f, w).replace('960 KB', '14 KB')
const FIXO = 'Nada muda de lugar. As duas novas vêm depois das quatro que a criança já conhece, com o mesmo cartão.'
const NOTA = {
  faisca: `${FIXO} Entra só mais uma fileira. O Zappy diz as seis em voz alta. O Meu Computador ganha o verde e o Sonora, o rosa.`,
  explorador: `${FIXO} O Zappy, o “Continuar” e “Minhas criações” ficam como estão. A música aparece junto das outras criações, com a etiqueta “Música”.`,
  construtor: `${FIXO} O filtro ganha “Sonora”. O Meu Computador não entra na lista nem no filtro: os arquivos dele ficam só neste aparelho.`,
  inventor: `${FIXO} O filtro ganha “Sonora”. O Meu Computador não entra na lista nem no filtro: os arquivos dele ficam só neste aparelho.`,
  arquiteto: 'Eram quatro cartões numa fileira. Com seis, ficam três em cada uma, com o mesmo cartão. O filtro ganha “Sonora”. O Meu Computador só tem a entrada: os arquivos dele ficam neste aparelho.',
  visionario: 'Eram quatro cartões numa fileira. Com seis, ficam três em cada uma. As músicas ganham o cartão delas, e os planos do Pensa ficam ao lado. O Meu Computador só tem a entrada: os arquivos dele ficam neste aparelho.',
}
pr('Criar', 'Criar', 1440, criar, { nota: NOTA })
pr('CriarVazio', 'Criar, na primeira vez', 1440, (f, w) => f === F ? vazioF(w) : C8.vazio(f, w), { nota: { faisca: 'Na primeira vez, as seis cabem em duas fileiras de três. O recado deixa de dizer “uma das quatro”.', explorador: 'As mesmas palavras de hoje.' } })
pr('CriarT', 'Criar no tablet', 834, criar)
pr('CriarC', 'Criar no celular', 390, criar)
