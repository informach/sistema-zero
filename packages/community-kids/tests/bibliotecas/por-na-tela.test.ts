import { expect, test } from 'bun:test'
import { porNaTela } from '@sistemazero/ui/kids/moldura'

const tela = (html: string) => {
  const raiz = document.createElement('main')
  document.body.append(raiz)
  porNaTela(raiz, html)
  return raiz
}

test('troca texto e atributos sem trocar o botão, que continua com o foco', () => {
  const raiz = tela('<footer><button class="a" disabled>Conferir</button></footer>')
  const botao = raiz.querySelector('button')
  porNaTela(raiz, '<footer><button class="b">Próxima rodada</button><i></i></footer>')
  expect(raiz.querySelector('button') === botao).toBe(true)
  expect(raiz.innerHTML).toBe('<footer><button class="b">Próxima rodada</button><i></i></footer>')
})

test('o que fica no palco não é tocado', () => {
  const raiz = tela('<p>Rodada 1</p><article data-fica=""></article>')
  const palco = raiz.querySelector('article')
  if (palco) palco.innerHTML = '<b>peças</b>'
  porNaTela(raiz, '<p>Rodada 2</p><article data-fica=""></article>')
  expect(raiz.innerHTML).toBe('<p>Rodada 2</p><article data-fica=""><b>peças</b></article>')
})

test('o que sobrou sai e o que mudou de tipo é trocado', () => {
  const raiz = tela('<p>um</p><p>dois</p><p>três</p>')
  porNaTela(raiz, '<p>um</p><h3>dois</h3>')
  expect(raiz.innerHTML).toBe('<p>um</p><h3>dois</h3>')
})

test('a resposta nova do balão vem para a vista; o resto da tela trocar não move nada', () => {
  const jogo = (resposta: string, palco: string) =>
    `<div class="kz-jogo__corpo"><div class="kz-balao"><div class="kz-balao__caixa"><div role="status">${resposta}</div></div></div><p>${palco}</p></div>`
  const raiz = tela(jogo('', 'um'))
  let vezes = 0
  const caixa = raiz.querySelector('.kz-balao__caixa')
  if (caixa) caixa.scrollIntoView = () => void vezes++
  porNaTela(raiz, jogo('', 'dois'))
  expect(vezes).toBe(0)
  porNaTela(raiz, jogo('Conte de novo.', 'dois'))
  expect(vezes).toBe(1)
  porNaTela(raiz, jogo('Conte de novo.', 'três'))
  expect(vezes).toBe(1)
})
