import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { AGE_BANDS, type AgeBand, ageBandIndex } from '@sistemazero/core/age-bands'
import type { LiveRoomView } from '@sistemazero/core/live'
import { TELAS_DO_KIDS } from '@sistemazero/member-shell/components/live/kids/index'
import { LiveLearnerRoom } from '@sistemazero/member-shell/components/live/live-learner-room'
import { LiveRoomOptionsProvider } from '@sistemazero/member-shell/components/live/live-room-options'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { AltoDaPagina } from '../src/components/kids/moldura/alto-da-pagina'
import { RostoDaEquipe } from '../src/components/kids/recados/equipe'
import { AULA, type CenaDaSala, sala } from './fixtures/sala-de-mentira'
import { renderNaFaixa } from './support/plataforma'

/**
 * A sala da oficina com as telas do Kids, nas sete faixas. A regra da chamada é a mesma da
 * comunidade adulta (`live-onsite-room`, `live-classroom-*`); aqui é o que a criança lê e toca.
 */
const fetchDeVerdade = globalThis.fetch
let pedidos: [string, unknown][] = []
let entrou = 0
beforeEach(() => {
  pedidos = []
  entrou = 0
  globalThis.fetch = Object.assign(async () => Response.json({ sessions: [], nextCursor: null }), {
    preconnect: () => {},
  }) as typeof fetch
})
afterEach(() => {
  cleanup()
  window.localStorage.clear()
  globalThis.fetch = fetchDeVerdade
})

const nada = () => {}
type Sala = Partial<ComponentProps<typeof LiveLearnerRoom>>

function abrir(faixa: AgeBand, room: LiveRoomView | null, extra: Sala = {}) {
  return renderNaFaixa(faixa)(
    <PecasDoKids>
      <LiveRoomOptionsProvider
        value={{
          perguntaParaQuemConduz: faixa === 'inventor',
          telas: TELAS_DO_KIDS,
          kids: { faixa, avatarPhotoUrl: null, Alto: AltoDaPagina, Rosto: RostoDaEquipe },
        }}
      >
        <LiveLearnerRoom
          room={room}
          deviceId="aparelho"
          joined={false}
          takeover={false}
          stale={false}
          busy={false}
          error={null}
          connectionError={null}
          onDismissError={nada}
          onRetry={nada}
          onJoin={() => {
            entrou += 1
          }}
          perform={async (path, body) => {
            pedidos.push([path, body])
            return true
          }}
          onError={nada}
          currentSection="chave"
          onSectionReport={nada}
          outline={{
            sections: (AULA.sections ?? []).map(({ id, title }) => ({ id, title })),
            attachments: [{ id: 'mapa', label: 'O mapa da sala do robô', fileType: 'image/png' }],
          }}
          onOutline={nada}
          liveWorkspace={{} as Sala['liveWorkspace']}
          renderLesson={(slot) => <div data-testid="aula">{slot.stage}</div>}
          {...extra}
        />
      </LiveRoomOptionsProvider>
    </PecasDoKids>,
  )
}
const naSala = (faixa: AgeBand, extra: Sala = {}, mudar?: (room: LiveRoomView) => void) => {
  const room = sala('aberta', 'aparelho')
  mudar?.(room)
  return abrir(faixa, room, { joined: true, ...extra })
}
const ha = (texto: string | RegExp) => screen.queryAllByText(texto).length > 0
const botao = (name: string | RegExp) => screen.getByRole('button', { name })
const temBotao = (name: string | RegExp) => screen.queryAllByRole('button', { name }).length > 0
const desde = (faixa: AgeBand, primeira: AgeBand) => ageBandIndex(faixa) >= ageBandIndex(primeira)

// Em telas largas a conversa já vem aberta. Provar a abertura pelo botão nas
// duas disposições, sem fechar por engano o painel que o teste vai consultar.
function abrirConversa(controle: HTMLElement) {
  if (controle.getAttribute('aria-expanded') === 'true') {
    fireEvent.click(controle)
    expect(screen.queryByRole('complementary', { name: 'Conversa da turma' })).toBeNull()
  }
  expect(controle.getAttribute('aria-expanded')).toBe('false')
  fireEvent.click(controle)
  expect(controle.getAttribute('aria-expanded')).toBe('true')
}

for (const faixa of AGE_BANDS) {
  describe(faixa, () => {
    const crianca = !desde(faixa, 'construtor')

    test('dias antes: quanto falta, quem vai estar lá e o computador, sem botão de entrar', () => {
      abrir(faixa, sala('marcada'))
      expect(ha('Faltam 3 dias')).toBe(true)
      expect(ha('Quem vai estar lá')).toBe(true)
      expect(ha(/fica gravado para a turma rever por 30 dias/)).toBe(true)
      expect(temBotao('Já separei')).toBe(true)
      expect(temBotao(/Entrar na/)).toBe(false)
      expect(screen.getAllByRole('heading', { level: 1 }).length).toBe(1)
    })

    test('antes de entrar: testa, e entrar não depende do teste', () => {
      abrir(faixa, sala('aberta'))
      expect(ha('Tudo pronto para entrar?')).toBe(true)
      expect(ha('Nada do teste vai para a turma.')).toBe(true)
      // A musiquinha e o adulto por perto, até o Explorador; o fone, do Construtor em diante.
      expect(temBotao('Tocar a musiquinha')).toBe(crianca)
      expect(ha('Chame um adulto para ficar por perto no começo.')).toBe(crianca)
      expect(temBotao('Já separei')).toBe(!crianca)
      fireEvent.click(botao('Entrar na oficina'))
      expect(entrou).toBe(1)
    })

    test('na sala: os controles com nome, onde a turma está e a conversa', () => {
      naSala(faixa)
      const controles = within(screen.getByRole('navigation', { name: 'Controles da sala' }))
      for (const nome of ['Ligar o microfone', 'Ligar a câmera', 'Quero falar', 'Pedir ajuda'])
        expect(controles.queryAllByRole('button', { name: nome }).length).toBe(1)
      expect(ha('A turma está na parte 2 de 4')).toBe(true)
      expect(temBotao('Ir junto')).toBe(false)
      expect(ha('Ao vivo')).toBe(true)
      fireEvent.click(controles.getByRole('button', { name: 'Pedir ajuda' }))
      expect(pedidos).toEqual([['requests', { deviceId: 'aparelho', kind: 'help', raised: true }]])
      abrirConversa(controles.getByRole('button', { name: /^Conversa da turma/ }))
      const conversa = within(screen.getByRole('complementary', { name: 'Conversa da turma' }))
      expect(conversa.queryAllByText('O meu robô já anda!').length).toBe(1)
      // Só o Inventor pergunta sem a turma ver.
      expect(conversa.queryAllByText('Só para quem conduz').length).toBe(
        faixa === 'inventor' ? 1 : 0,
      )
    })

    test('a internet caiu: a tela diz uma vez só, e a sala volta sozinha', () => {
      naSala(faixa, { stale: true, connectionError: 'A conexão caiu.' })
      expect(ha('Reconectando')).toBe(true)
      expect(ha('A internet oscilou')).toBe(true)
      abrirConversa(botao(/^Conversa da turma/))
      expect(ha(/A conversa volta em instantes/)).toBe(true)
      expect(temBotao('Enviar')).toBe(false)
      expect(ha('O meu robô já anda!')).toBe(true)
      expect(screen.queryAllByRole('alert').length).toBe(0)
    })

    test('no fim: comemora e leva de volta ao projeto', () => {
      abrir(faixa, sala('terminou'))
      expect(ha('O encontro terminou. Que criação!')).toBe(true)
      expect(temBotao(crianca ? 'Abrir o jogo do encontro' : 'Continuar criando')).toBe(true)
      expect(ha('Próximo encontro')).toBe(!crianca)
    })

    test('sem gravação iniciada, o fim não promete um vídeo', () => {
      const encontro = sala('terminou')
      encontro.occurrence!.recording.state = 'not_started'
      abrir(faixa, encontro)
      expect(
        ha(crianca ? /Este encontro ficou sem gravação/ : /Você pode rever as partes da aula/),
      ).toBe(true)
      expect(ha(/ainda está ficando pronta|Fica pronta em breve/)).toBe(false)
    })

    test('a gravação em processamento continua sinalizada', () => {
      const encontro = sala('terminou')
      encontro.occurrence!.recording.state = 'processing'
      abrir(faixa, encontro)
      expect(ha(/ainda está ficando pronta|Fica pronta em breve/)).toBe(true)
    })

    test('com a gravação pronta, o vídeo vem antes do projeto', () => {
      abrir(faixa, sala('gravacao'))
      const aula = screen.getByTestId('aula')
      const projeto = screen.getByText('Seu projeto')
      const depois = aula.compareDocumentPosition(projeto) & Node.DOCUMENT_POSITION_FOLLOWING
      expect(depois > 0).toBe(true)
      expect(ha('O encontro terminou. Que criação!')).toBe(false)
    })
  })
}

test('quem ficou para trás tem o Ir junto', () => {
  naSala('explorador', { currentSection: 'partida' })
  expect(temBotao('Ir junto')).toBe(true)
})

test('é a sua vez de falar: a frase aparece em cima da barra', () => {
  naSala('construtor', {}, (room) => {
    const [bia] = room.occurrence?.participants ?? []
    if (bia) bia.helpAt = new Date().toISOString()
  })
  expect(ha('Seu pedido de ajuda chegou para Helena.')).toBe(true)
  expect(temBotao('Já consegui')).toBe(true)
})

test('a recepção: antes de a sala abrir, a frase no lugar do botão', () => {
  const room = sala('recepcao')
  if (room.occurrence) room.occurrence.state = 'scheduled'
  abrir('explorador', room)
  expect(temBotao('Entrar na oficina')).toBe(false)
  expect(ha(/Quando a sala abrir, o botão para entrar aparece aqui/)).toBe(true)
})

test('aberta em outro computador: diz, e continuar aqui entra', () => {
  abrir('construtor', sala('aberta'), { takeover: true })
  expect(ha(/Esta oficina está aberta em outro computador/)).toBe(true)
  fireEvent.click(botao('Continuar aqui'))
  expect(entrou).toBe(1)
})

const CAMINHOS: [CenaDaSala, string][] = [
  ['cancelada', 'Este encontro foi cancelado'],
  ['venceu', 'O prazo deste encontro terminou'],
]
for (const [cena, titulo] of CAMINHOS)
  test(`${cena}: diz o que houve e que a criação continua guardada`, () => {
    abrir('explorador', sala(cena))
    expect(ha(titulo)).toBe(true)
    expect(ha(/continua(m)? guardad/)).toBe(true)
  })

test('presencial: sem câmera, sem microfone e sem teste do computador', () => {
  abrir('construtor', sala('presencial'))
  expect(ha('Encontro presencial')).toBe(true)
  expect(temBotao(/câmera|microfone/)).toBe(false)
})

test('a sala não veio: diz, e tentar de novo pede outra vez', () => {
  let tentou = 0
  abrir('faisca', null, {
    connectionError: 'Sem conexão com a internet agora.',
    onRetry: () => {
      tentou += 1
    },
  })
  expect(ha('A sala não abriu agora')).toBe(true)
  fireEvent.click(botao('Tentar de novo'))
  expect(tentou).toBe(1)
  // Sair da sala é navegação completa, por um <a>.
  const voltar = screen.getByRole('link', { name: 'Voltar para Oficinas' })
  expect(voltar.getAttribute('href')).toBe('/oficinas')
})

test('enquanto a sala abre, o Voltar já está na tela: no celular não há menu', () => {
  abrir('faisca', null)
  const voltar = screen.getByRole('link', { name: 'Voltar para Oficinas' })
  expect(voltar.getAttribute('href')).toBe('/oficinas')
})

test('encerrar a chamada preserva o projeto já aberto, inclusive quando chega a gravação', () => {
  const { Moldura } = TELAS_DO_KIDS
  const projeto = (revisao?: 'fim' | 'gravacao') => (
    <Moldura alto={null} revisao={revisao}>
      <input aria-label="Criação" />
    </Moldura>
  )
  const { container, rerender } = renderNaFaixa('inventor')(projeto())
  const campo = screen.getByRole('textbox')
  fireEvent.change(campo, { target: { value: 'Minha ideia' } })
  for (const etapa of ['fim', 'gravacao'] as const) {
    rerender(projeto(etapa))
    expect(container.querySelector('.kz-sala__corpo')?.hasAttribute('data-revisao')).toBe(false)
    expect(screen.getByDisplayValue('Minha ideia')).toBe(campo)
  }
})
