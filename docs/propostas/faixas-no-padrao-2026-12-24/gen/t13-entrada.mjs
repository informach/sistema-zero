/** A entrada é uma só para todas as faixas: ela vem antes de a plataforma saber quem é. As telas são as mesmas da Faísca. */
import { pr, pg, modelo } from './telas.mjs'
import { P, CSS, BLOB, img, zap, ouvir, denovo, outro } from '../../faisca-uniformizacao-2026-12-24/gen/lib.mjs'
import { entrada, quemE } from '../../faisca-uniformizacao-2026-12-24/gen/comum.mjs'
const nome = Object.fromEntries(Object.entries(BLOB).map(([n, id]) => [id, n]))
/* no canvas da Faísca a arte já tem o endereço de lá; aqui volta a ser o nome */
const solta = (h) => h.replace(/\/_blob\/([^"')]+)/g, (_, x) => '/_blob/' + (nome[x] ?? x))
const põe = (arq, t, w, h, nota) => pr(arq, t, w, () => solta(h), { css: CSS, nota })
const antes = P.length
entrada('entrada')
for (const p of P.splice(antes)) põe(p.arq, p.titulo, p.w, p.html, p.arq === 'Entrar' ? 'A entrada vem antes de a plataforma saber a faixa. Por isso existe uma só, a que já está no ar, igual em todas as faixas.' : undefined)
const jogar = (W) => { const c = W < 500; return `<div class="tela" style="width:${W}px;min-height:${c ? 844 : 900}px;background:#121a30;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px;padding:${c ? '30px 16px' : '48px'};color:#fff">${img('logo', 'width:220px;height:auto')}<section style="background:#fff;color:#0f1a33;border-radius:36px;padding:${c ? '30px 18px 34px' : '44px 60px 48px'};width:${c ? '100%' : 'auto'};display:flex;flex-direction:column;align-items:center;gap:26px">${zap('thinking', c ? 150 : 220)}<div style="display:flex;align-items:center;gap:18px"><h1 class="d" style="font-size:${c ? 32 : 48}px">O jogo não abriu</h1>${ouvir(1)}</div><div style="display:flex;gap:18px;flex-wrap:wrap;justify-content:center">${denovo({ g: c ? 0 : 1 })}${outro('Ir para o Início', 'house', { g: c ? 0 : 1 })}</div></section></div>` }
põe('JogarNao', 'Um jogo que não abriu', 1440, jogar(1440), 'É a tela de quem abre o link de um jogo e ele não vem.')
põe('EntrarC', 'Quem vai criar hoje?, no celular', 390, quemE(390))
põe('JogarNaoC', 'Um jogo que não abriu, no celular', 390, jogar(390))
pg(13, 'entrada', '13. Entrada, igual em todas as faixas', [['Quem é', 'Entrar Pin PinNao'], ['O código e a ajuda', 'Codigo CodigoNao AjudaEntrar'], ['O link de um jogo', 'JogarNao'], ['Celular', 'EntrarC JogarNaoC']])
const IGUAL = Object.fromEntries(['faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador'].map((f) => [f, f === 'faisca' ? 'É a mesma tela nas sete faixas.' : 'Igual.']))
modelo('Entrar', { nome: 'Entrada', grupo: 'Chegar', para: 'Escolher quem vai usar, antes de a plataforma saber a faixa.', ordem: ['A marca', 'A pergunta "Quem vai criar hoje?", com Ouvir', 'O rosto e o nome de cada pessoa', 'Entrar com o código e pedir ajuda'], muda: IGUAL, regras: ['Fundo marinho, o mesmo do menu.', 'O número secreto e o código usam o mesmo cartão branco.', 'Quando não dá certo, o contorno fica laranja, nunca vermelho.'], estados: ['Pin', 'PinNao', 'Codigo', 'CodigoNao', 'AjudaEntrar', 'JogarNao'] })
