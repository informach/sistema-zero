import { expect, test } from 'bun:test'
import { type BlocoLido, quemMaisUsa, tipoDoNome } from './quemMaisUsa'

const b = (id: string, type: string, nome: string | null, raiz: string): BlocoLido => ({
  id,
  type,
  nome,
  raiz,
})

test('variáveis e funções pelo tipo do bloco', () => {
  expect(tipoDoNome('sz_val_variable')).toBe('variavel')
  expect(tipoDoNome('sz_js_var_assign')).toBe('variavel')
  expect(tipoDoNome('sz_js_call_function')).toBe('funcao')
  expect(tipoDoNome('sz_js_function')).toBe('funcao')
  expect(tipoDoNome('sz_val_number')).toBeNull()
})

test('as outras pilhas que usam a variável e a função do bloco escolhido', () => {
  const blocos = [
    b('h1', 'sz_on_start', null, 'h1'),
    b('a1', 'sz_js_var_assign', 'velocidade', 'h1'),
    b('h2', 'sz_on_tick', null, 'h2'),
    b('v2', 'sz_val_variable', 'velocidade', 'h2'),
    b('c2', 'sz_js_call_function', 'patrulhar', 'h2'),
    b('h3', 'sz_on_key', null, 'h3'),
    b('v3', 'sz_val_variable', 'velocidade', 'h3'),
    b('v3b', 'sz_val_variable', 'velocidade', 'h3'),
    b('f4', 'sz_js_function', 'patrulhar', 'f4'),
    // Um texto com o mesmo nome não é a variável.
    b('t5', 'sz_val_text', 'velocidade', 'h5'),
  ]
  expect(quemMaisUsa(blocos, new Set(['a1']))).toEqual([
    { nome: 'velocidade', tipo: 'variavel', pilhas: ['h2', 'h3'] },
  ])
  expect(quemMaisUsa(blocos, new Set(['h2', 'v2', 'c2']))).toEqual([
    { nome: 'velocidade', tipo: 'variavel', pilhas: ['h1', 'h3'] },
    { nome: 'patrulhar', tipo: 'funcao', pilhas: ['f4'] },
  ])
  expect(quemMaisUsa(blocos, new Set(['h1']))).toEqual([])
})
