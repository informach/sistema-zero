import { describe, expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  JanelaDoPedidoDeJogo,
  janelaDoPedido,
  situacaoFinal,
} from '../src/components/multiplayer-pedido'

// As três janelas da criança enquanto o pedido para a sala de outra família anda (canvas
// "Multiplayer: convites, outra família e convidados", 22/12/2026). O acompanhamento do pedido de
// verdade roda num DOM próprio, em `fixtures/multiplayer-pedido.fixture.tsx`.

const janela = (tipo: Parameters<typeof JanelaDoPedidoDeJogo>[0]['janela']) =>
  renderToStaticMarkup(<JanelaDoPedidoDeJogo janela={tipo} onBotao={() => {}} />)

describe('a janela de cada situação do pedido', () => {
  test('a situação escolhe a janela; aprovado não tem janela', () => {
    expect(janelaDoPedido('guardian_pending')).toBe('esperando-responsavel')
    expect(janelaDoPedido('pending')).toBe('esperando-sala')
    expect(janelaDoPedido('approved')).toBeNull()
    for (const status of ['denied', 'expired', 'revoked'] as const)
      expect(janelaDoPedido(status)).toBe('nao-deu')
    // MP-45: o pedido que a própria criança cancelou não abre janela nenhuma.
    expect(janelaDoPedido('cancelled')).toBeNull()
    expect(situacaoFinal('pending')).toBe(false)
    expect(situacaoFinal('expired')).toBe(true)
    expect(situacaoFinal('cancelled')).toBe(true)
  })

  test('esperando o responsável: "Pedido enviado"', () => {
    const html = janela('esperando-responsavel')
    expect(html).toContain('Pedido enviado')
    expect(html).toContain(
      'Quem cuida de você na sua conta precisa deixar você jogar com quem abriu a sala. Avisamos agora.',
    )
    expect(html).toContain('Pode continuar criando enquanto espera. Você vê a resposta aqui.')
    expect(html).toContain('Cancelar o pedido')
    expect(html).toContain('role="dialog"')
  })

  test('esperando quem abriu a sala: "Seu responsável deixou"', () => {
    const html = janela('esperando-sala')
    expect(html).toContain('Seu responsável deixou')
    expect(html).toContain(
      'Agora quem abriu a sala precisa abrir a porta da sala. Quando abrir, o jogo começa aqui.',
    )
    expect(html).toContain('Na sala, você conversa com reações prontas.')
    expect(html).toContain('Cancelar o pedido')
  })

  test('recusado: "Desta vez não deu", sem dizer quem recusou', () => {
    const html = janela('nao-deu')
    expect(html).toContain('Desta vez não deu')
    expect(html).toContain(
      'Você não vai entrar nesta sala agora. Pode jogar sozinho ou chamar alguém da sua família.',
    )
    expect(html).toContain('Se quiser, peça outro convite mais tarde.')
    expect(html).toContain('Voltar para o meu jogo')
    expect(html).not.toContain('quem abriu a sala')
    expect(html).not.toMatch(/responsável/)
  })
})

test('acompanha o pedido de verdade (DOM próprio)', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      'test',
      resolve(import.meta.dirname, 'fixtures/multiplayer-pedido.fixture.tsx'),
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const timer = setTimeout(() => child.kill(), 40_000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    expect(code, out + err).toBe(0)
    expect(out + err).toMatch(/7 pass/)
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
  }
}, 45_000)
