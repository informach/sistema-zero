/** A entrada é uma só para todas as faixas: ela vem antes de a plataforma saber quem é. As telas são as mesmas da Faísca. */
import { pr, pg, modelo } from './telas.mjs'
import { P, CSS, BLOB } from '../../faisca-uniformizacao-2026-12-24/gen/lib.mjs'
import { entrada } from '../../faisca-uniformizacao-2026-12-24/gen/comum.mjs'
import { coresCSS } from '../../padrao-plataforma-2026-12-24/gen/pecas.mjs'
/* a página sai com as cores pelo nome (comNome, telas.mjs); sem este trecho a entrada perdia o azul, os contornos e os quadradinhos */
const CORES_COM_NOME = coresCSS().split('\n').filter((l) => l.startsWith('.fx{')).join('\n').replace('.fx{', '.tela{')
const nome = Object.fromEntries(Object.entries(BLOB).map(([n, id]) => [id, n]))
/* no canvas da Faísca a arte já tem o endereço de lá; aqui volta a ser o nome */
const solta = (h) => h.replace(/\/_blob\/([^"')]+)/g, (_, x) => '/_blob/' + (nome[x] ?? x))
const põe = (arq, t, w, h, nota) => pr(arq, t, w, () => solta(h), { css: CSS + '\n' + CORES_COM_NOME, nota })
const antes = P.length
entrada('entrada')
for (const p of P.splice(antes)) põe(p.arq, p.titulo, p.w, p.html, p.nota)
pg(13, 'entrada', '13. Entrada, igual em todas as faixas', [['Quem vai entrar?', 'QuemEntra QuemEntraT QuemEntraC QuemEntraFamilia'], ['Quem é', 'Entrar EntrarC Pin PinNao'], ['O código e a ajuda', 'Codigo CodigoNao AjudaEntrar'], ['Esperar, e quando algo não vem', 'Entrando EntrarPrazo PinEspera PerfisNao'], ['O link de um jogo', 'JogarNao JogarNaoC']])
const IGUAL = Object.fromEntries(['faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador'].map((f) => [f, f === 'faisca' ? 'É a mesma tela nas sete faixas.' : 'Igual.']))
modelo('Entrar', { nome: 'Entrada', grupo: 'Chegar', para: 'Escolher quem vai usar, antes de a plataforma saber a faixa.', ordem: ['A marca', 'Antes de tudo, "Quem vai entrar?": a criança ou o adulto', 'A pergunta "Quem vai criar hoje?", com Ouvir', 'O rosto e o nome de cada pessoa', 'Entrar com o código e pedir ajuda'], muda: IGUAL, regras: ['Fundo marinho, o mesmo do menu.', 'O número secreto e o código usam o mesmo cartão branco.', 'Quando não dá certo, o contorno fica laranja, nunca vermelho.'], estados: ['QuemEntra', 'Pin', 'PinNao', 'Codigo', 'CodigoNao', 'AjudaEntrar', 'Entrando', 'EntrarPrazo', 'PinEspera', 'PerfisNao', 'JogarNao'] })
