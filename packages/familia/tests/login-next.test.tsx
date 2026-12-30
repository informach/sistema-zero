import { afterEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { LoginForm } from '../src/app/(auth)/login/login-form'
import { loginWithNext, safeLoginNext } from '../src/lib/login-next'

/**
 * Revisão do lote F: o login do Família volta ao bilhete da escola (`/login?next=%2Fbilhete`), uma
 * das voltas da lista fechada de `login-next` (na junção com a frente Família, que trouxe as portas do
 * funil e os destinos da área dos pais). O código do bilhete nunca vai no endereço da volta.
 */
const originalFetch = globalThis.fetch
const originalReplace = window.location.replace

afterEach(() => {
  globalThis.fetch = originalFetch
  window.location.replace = originalReplace
})

describe('a volta do login', () => {
  test('a Ajuda conserva só um assunto conhecido, sem o conteúdo da conversa', () => {
    for (const q of [
      'canal=financeiro',
      'canal=privacidade',
      'fila=incidente_tecnico',
      'fila=acesso_conta_compra',
      'fila=denuncia_comunidade',
    ]) {
      expect(safeLoginNext(`/ajuda?${q}&token=fora&q=privado#falar`)).toBe(`/ajuda?${q}`)
    }
    for (const q of [
      'chamado=11111111-aaaa-4111-8111-111111111111',
      'canal=outro',
      'canal=privacidade&canal=financeiro',
      'fila=incidente_tecnico&canal=financeiro',
      'q=privado',
    ]) {
      expect(safeLoginNext(`/ajuda?${q}`)).toBe('/ajuda')
    }
  })
  test('preserva só uma indicação pública na assinatura', () => {
    expect(safeLoginNext('/conta/assinar?porta=kids&indicacao=Ana-123&token=x')).toBe(
      '/conta/assinar?porta=kids&indicacao=ana-123',
    )
    for (const s of ['abc!', 'teste&indicacao=outra', 'abc%2Fx'])
      expect(safeLoginNext(`/conta/assinar?indicacao=${s}`)).toBe('/conta/assinar')
  })
  test('os links antigos do Kids voltam ao destino sem carregar parâmetros privados', () => {
    const id = '11111111-aaaa-4111-8111-111111111111'
    for (const path of [
      '/minha-familia/criancas/nova',
      '/minha-familia/nova-crianca',
      '/minha-familia/duplas',
      '/minha-familia/acompanhamento',
      '/minha-familia/oficinas',
      `/minha-familia/crianca/${id}`,
      `/cursos/${'a'.repeat(160)}/aulas/${id}`,
      `/recados/${id}`,
      `/recados/crianca/${id}/${id}`,
    ])
      expect(safeLoginNext(`${path}?token=descartar#privado`)).toBe(path)
    // Mesa da família, lote 6: os recados das crianças moram nos Recados.
    expect(safeLoginNext('/minha-familia/recados?child=x')).toBe('/recados')
    for (const path of [
      '/recados/x',
      `/recados/${id}/extra`,
      `/recados/crianca/${id}`,
      `/recados/crianca/x/${id}`,
      `/recados/crianca/${id}/${id}/extra`,
      `/cursos/a/b/aulas/${id}`,
      `/minha-familia/confirmar/${id}`,
      '/minha-familia/duplas/extra',
      '//outro.example/recados',
    ])
      expect(safeLoginNext(path)).toBeNull()
  })

  test('as áreas do Família conservam apenas o contexto necessário ao entrar', () => {
    const id = '11111111-aaaa-4111-8111-111111111111'
    for (const rota of [
      '/mais',
      '/aprender/percurso',
      '/aprender/oficinas',
      '/aprender/bibliotecas',
      '/aprender?acesso=liberados',
      '/aprender?aba=minha-lista',
      '/criar?ideia=vivi',
      '/comunidade?canal=criando-jogos&filtro=minhas&de=criar-helena',
      '/comunidade/tema-do-mes',
      '/comunidade/mural',
      '/comunidade/mural?aba=familia',
      `/comunidade/conversas/${id}?filtro=minhas&de=helena`,
      `/comunidade/conversas/${id}`,
      '/recados?de=voce&assunto=lesson_section',
      `/minha-familia/crianca/${id}?aba=limites`,
    ]) {
      expect(
        safeLoginNext(`${rota}${rota.includes('?') ? '&' : '?'}q=privado&token=x&nova=1#codigo`),
      ).toBe(rota)
    }
    expect(safeLoginNext('/aprender?acesso=lista&acesso=liberados')).toBe('/aprender')
    expect(safeLoginNext('/criar?ideia=fora')).toBe('/criar')
    expect(safeLoginNext('/comunidade?canal=privado&de=//fora')).toBe('/comunidade')
    expect(safeLoginNext('/recados?de=privado&assunto=texto')).toBe('/recados')
    expect(safeLoginNext('/comunidade/conversas/qualquer')).toBeNull()
  })

  test('o bilhete passa sem o código; outro site ou caminho fora da lista vão ao Início', () => {
    expect(safeLoginNext('/bilhete')).toBe('/bilhete')
    // A consulta e o fragmento caem: só o caminho volta, nunca o código.
    expect(safeLoginNext('/bilhete?codigo=K7QM4P2X')).toBe('/bilhete')
    expect(safeLoginNext('/bilhete#codigo=K7QM4P2X')).toBe('/bilhete')
    // MP-45/MP-46: o convite da sala de jogo volta só pelo caminho (o código fica na aba).
    expect(safeLoginNext('/sala')).toBe('/sala')
    expect(safeLoginNext(`/sala#${'a'.repeat(43)}`)).toBe('/sala')
    expect(safeLoginNext('/sala/x')).toBeNull()
    for (const value of [
      undefined,
      null,
      '',
      '/',
      '/bilhete/',
      '//evil.example/bilhete',
      'https://evil.example/bilhete',
      '\\bilhete',
    ])
      expect({ value, next: safeLoginNext(value) }).toEqual({ value, next: null })
    expect(loginWithNext('/bilhete')).toBe('/login?next=%2Fbilhete')
  })

  test('entrar com a volta aceita leva ao bilhete; com uma volta torta, ao Início', async () => {
    for (const [next, destination] of [
      ['/bilhete', '/boas-vindas?next=%2Fbilhete'],
      ['/ajuda?canal=financeiro', '/boas-vindas?next=%2Fajuda%3Fcanal%3Dfinanceiro'],
      ['//evil.example', '/'],
      [null, '/'],
    ] as const) {
      const replaced: string[] = []
      window.location.replace = ((url: string) =>
        replaced.push(url)) as typeof window.location.replace
      globalThis.fetch = Object.assign(
        mock(async () => Response.json({ ok: true })),
        { preconnect: originalFetch.preconnect },
      )
      const view = render(<LoginForm next={next} />)
      fireEvent.change(screen.getByLabelText('E-mail'), {
        target: { value: 'adulto@example.invalid' },
      })
      fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senha-forte-123' } })
      fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
      await waitFor(() => expect(replaced).toEqual([destination]))
      view.unmount()
    }
  })
})

test('cursos avulsos preservam só o destino escolhido, sem segredos na URL', () => {
  for (const slug of [
    'transformando-o-vilao-em-aliado',
    'como-ajudar-seu-filho-autista-nas-frustracoes',
  ]) {
    const start = `/cursos/${slug}/comecar`
    expect(safeLoginNext(`${start}?email=privado#123456`)).toBe(start)
    expect(safeLoginNext(`${start}/outro`)).toBeNull()
  }
  expect(safeLoginNext('/cursos/outro/comecar')).toBeNull()
})
test('quem solicitou o código na compra pode usar a senha ou trocar o e-mail', () => {
  const view = render(<LoginForm curso emailInicial="teste@example.org" />)
  expect(screen.getByText('Confira seu e-mail')).toBeTruthy()
  fireEvent.click(screen.getByText('Usar outro e-mail'))
  expect(screen.getByText('Enviar código')).toBeTruthy()
  fireEvent.click(screen.getByText('Já tenho senha'))
  expect(screen.getByText('Entre com sua senha')).toBeTruthy()
  view.unmount()
})
