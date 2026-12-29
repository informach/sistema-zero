import { expect, test } from 'bun:test'
import { contar, lerTrava, passou, type Trava } from './contagem'

test('nenhuma tela ganha desenho fora do design system', () => {
  // Reprovou? Use a peça de `@sistemazero/member-shell/components/kids` no lugar da classe antiga
  // (`fx-*`, `aq-*`, `sz-btn-gradient`), da janela à mão ou da cor em hexadecimal. O que muda de uma
  // faixa para outra vem da régua: não se cria componente nem folha com nome de faixa.
  expect(passou(lerTrava(), contar())).toEqual([])
})

test('a trava reprova o aumento, o arquivo novo e a folha que cresceu, e aceita a diminuição', () => {
  const antes: Trava = {
    telas: { 'a.tsx': { classe: 3, cor: 1 } },
    folhas: { 'faisca.css': 10 },
    porFaixa: { 'faisca-home.tsx': 1 },
  }
  expect(passou(antes, { ...antes, telas: { 'a.tsx': { classe: 2 } }, folhas: {} })).toEqual([])
  expect(
    passou(antes, {
      telas: { 'a.tsx': { classe: 4 }, 'b.tsx': { janela: 1 } },
      folhas: { 'faisca.css': 11 },
      porFaixa: { 'faisca-home.tsx': 1, 'inventor-novo.tsx': 1 },
    }),
  ).toEqual([
    'a.tsx: classe 3 → 4',
    'b.tsx: janela 0 → 1',
    'faisca.css: linhas 10 → 11',
    'inventor-novo.tsx: arquivo novo com nome de faixa',
  ])
})
