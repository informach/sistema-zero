import { expect, test } from 'bun:test'
import { observarContexto } from '../src/aventura/apresentacao/renderizador'

function ciclo(erro = false) {
  const canvas = new EventTarget(),
    sessao = new AbortController()
  const acoes: string[] = []
  observarContexto(
    canvas,
    sessao.signal,
    {
      perder() {
        acoes.push('perdeu')
      },
      restaurar() {
        if (erro) throw Error('GPU')
        acoes.push('voltou')
      },
      falhar() {
        acoes.push('erro')
      },
    },
    5,
  )
  return {
    acoes,
    sessao,
    perder: () => canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true })),
    voltar: () => canvas.dispatchEvent(new Event('webglcontextrestored')),
  }
}
test('cada geração restaura uma vez e ignora eventos depois de desmontar', async () => {
  const c = ciclo()
  c.voltar()
  for (let i = 0; i < 2; i++) {
    expect(c.perder()).toBe(false)
    c.perder()
    c.voltar()
    c.voltar()
  }
  c.perder()
  c.sessao.abort()
  c.voltar()
  await Bun.sleep(15)
  expect(c.acoes).toEqual(['perdeu', 'voltou', 'perdeu', 'voltou', 'perdeu'])
})
test('restauração falha ou ausente abre a recuperação da sessão uma vez', async () => {
  for (const erro of [true, false]) {
    const c = ciclo(erro)
    c.perder()
    if (erro) c.voltar()
    await Bun.sleep(15)
    c.voltar()
    expect(c.acoes).toEqual(['perdeu', 'erro'])
    c.sessao.abort()
  }
})
