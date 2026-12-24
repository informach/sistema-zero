import { describe, expect, mock, test } from 'bun:test'
import type { MoradaRoomControls } from '@sistemazero/member-shell/components/cosmetics/room/morada-room-controls'
import { RoomBuilderViewExplorador } from '@sistemazero/member-shell/components/cosmetics/room/room-builder-view-explorador'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { Certificados } from '../src/components/kids/explorador/espaco/certificados'
import { LigaDoExplorador } from '../src/components/kids/explorador/espaco/liga'
import { Agenda } from '../src/components/kids/explorador/espaco/oficinas'
import type { LeagueMeView } from '../src/lib/types'
import { renderNoExplorador } from './support/no-explorador'

const nada = () => {}

describe('liga do Explorador', () => {
  const liga: LeagueMeView = {
    tier: 'bronze',
    weekKey: 'w:2026-12-21',
    promotionCount: 5,
    relegationCount: 0,
    myPosition: 11,
    entries: Array.from({ length: 12 }, (_, i) => ({
      position: i + 1,
      weeklyXp: 200 - i,
      isMe: i === 10,
      firstName: i === 10 ? 'Lia' : `Colega${i + 1}`,
    })),
  }
  test('abre na liga, com a própria linha à vista mesmo fora das primeiras', () => {
    renderNoExplorador(<LigaDoExplorador estado="ok" ranking={null} liga={liga} podePublicar />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Bronze')
    expect(screen.getByText('Você está em 11º!')).toBeDefined()
    expect(screen.getByText(/^Lia/)).toBeDefined()
    expect(screen.queryByText('Colega12') === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: /Ver todos/ }))
    expect(screen.getByText('Colega12')).toBeDefined()
  })
  test('sem o Mural liberado, não fala dele como jeito de ganhar XP', () => {
    const { container } = renderNoExplorador(
      <LigaDoExplorador estado="ok" ranking={null} liga={liga} podePublicar={false} />,
    )
    expect(container.textContent).not.toContain('jogo no Mural')
  })
  test('desligada pela família, não mostra placar nem posição', () => {
    const { container } = renderNoExplorador(
      <LigaDoExplorador estado="desligada" ranking={null} liga={null} podePublicar={false} />,
    )
    expect(container.textContent).not.toMatch(/\d+º/)
    expect(container.textContent).not.toMatch(/\bpais\b/i)
  })
})

describe('oficinas do Explorador', () => {
  const encontro = (state: string) =>
    ({
      id: state,
      title: 'Um jogo de pular',
      when: 'Hoje, às 16h',
      day: 'Hoje',
      teacher: 'Helena',
      state,
      recordingPublished: false,
      href: '/oficinas/aulas/a',
    }) as never
  const abrir = (state: string) =>
    renderNoExplorador(
      <Agenda
        agenda={
          {
            meetings: [encontro(state)],
            error: null,
            hasMore: false,
            loadingMore: false,
            reload: nada,
            loadMore: nada,
          } as never
        }
      />,
    )
  test('"Entrar na sala" só existe com a sala aberta', () => {
    const { unmount } = abrir('upcoming')
    expect(screen.queryByText('Entrar na sala') === null).toBe(true)
    unmount()
    abrir('live')
    expect(screen.getByText('Entrar na sala')).toBeDefined()
  })
})

test('sem certificado, a tela leva para o curso', async () => {
  const antes = globalThis.fetch
  globalThis.fetch = (async () =>
    Response.json({
      certificates: [],
      nextCursor: null,
      legacyState: 'known',
    })) as unknown as typeof fetch
  try {
    renderNoExplorador(
      <Certificados
        capas={{}}
        proximo={{ titulo: 'O sapo na lagoa', faltam: 2, href: '/cursos/sapo' }}
      />,
    )
    await waitFor(() =>
      expect(screen.queryByText('Seu primeiro certificado está perto.') !== null).toBe(true),
    )
    expect(screen.getByRole('link', { name: 'Continuar o curso' }).getAttribute('href')).toBe(
      '/cursos/sapo',
    )
  } finally {
    globalThis.fetch = antes
  }
})

describe('quarto do Explorador', () => {
  const controles = (extra: Partial<MoradaRoomControls> = {}): MoradaRoomControls => ({
    carga: 'ready',
    abrirDeNovo: nada,
    porGravar: false,
    recado: '',
    limparRecado: nada,
    naoCoube: null,
    versoes: null,
    naMao: null,
    largar: nada,
    desfazer: null,
    peca: null,
    escolher: nada,
    soltar: nada,
    mover: nada,
    virar: nada,
    maisUma: nada,
    guardar: nada,
    subir: nada,
    descer: nada,
    paraOChao: nada,
    pintar: nada,
    loja: {
      pecas: [],
      temFiltro: false,
      filtro: 'todos',
      filtrar: nada,
      busca: '',
      buscar: nada,
      pegar: nada,
      semBichinho: null,
    },
    clima: 'dia' as MoradaRoomControls['clima'],
    mudarClima: nada,
    mudarTema: nada,
    revestir: nada,
    revestido: { piso: null, parede: null },
    pegarConstrucao: nada,
    noQuarto: [],
    guardarTudo: nada,
    compra: null,
    desistir: nada,
    comprar: nada,
    guia: false,
    fecharGuia: nada,
    girarVista: nada,
    tirarFoto: async () => null,
    ...extra,
  })
  const quarto = (
    extra: Partial<MoradaRoomControls> = {},
    props: Partial<ComponentProps<typeof RoomBuilderViewExplorador>> = {},
  ) => (
    <RoomBuilderViewExplorador
      wallet={{ balance: 20, unlimited: false }}
      saving={false}
      ready
      onSave={nada}
      tab="moveis"
      onTab={nada}
      stage={<div>O quarto</div>}
      actions={null}
      pieces={null}
      extras={null}
      tray={null}
      notice={null}
      saveState="saved"
      onSair={nada}
      controls={controles(extra)}
      {...props}
    />
  )
  const compra = { nome: 'Cama nave', figura: '/x.webp', preco: 12, ocupado: false }

  test('comprar pergunta antes e diz o preço', () => {
    const comprar = mock(nada)
    renderNoExplorador(quarto({ compra, comprar }))
    const janela = within(screen.getByRole('dialog'))
    expect(janela.getByText('Cama nave custa 12 moedas do jogo.')).toBeDefined()
    expect(comprar).not.toHaveBeenCalled()
    fireEvent.click(janela.getByRole('button', { name: 'Quero!' }))
    expect(comprar).toHaveBeenCalledTimes(1)
  })
  test('sem moedas, diz quanto falta e não oferece a troca', () => {
    renderNoExplorador(quarto({ compra: { ...compra, preco: 30 } }))
    const janela = within(screen.getByRole('dialog'))
    expect(janela.getByText('Faltam 10 moedas. Cada aula feita dá 5.')).toBeDefined()
    expect(janela.queryByRole('button', { name: 'Quero!' }) === null).toBe(true)
  })
  test('com duas versões, a escolha é da criança', () => {
    const escolher = mock((_daqui: boolean) => {})
    renderNoExplorador(quarto({ versoes: { nova: null, daqui: null, escolher } }))
    const janela = within(screen.getByRole('dialog'))
    fireEvent.click(janela.getByRole('button', { name: /O que está aqui/ }))
    fireEvent.click(janela.getByRole('button', { name: 'Ficar com este' }))
    expect(escolher).toHaveBeenCalledWith(true)
  })
  test('"Pronto" guarda o que falta antes de sair', () => {
    const onSair = mock(nada)
    const onSave = mock(nada)
    const { rerender } = renderNoExplorador(
      quarto({ porGravar: true }, { onSair, onSave, saveState: 'idle' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Pronto' }))
    expect(onSave).toHaveBeenCalledTimes(1)
    expect(onSair).not.toHaveBeenCalled()
    rerender(quarto({ porGravar: false }, { onSair, onSave, saveState: 'saved' }))
    expect(onSair).toHaveBeenCalledTimes(1)
  })
  test('a peça na mão que não cabe mostra o motivo na frase da faixa', () => {
    renderNoExplorador(
      quarto({ naMao: { nome: 'cama', onde: 'floor', problema: 'Ocupa o lugar de mesa.' } }),
    )
    expect(screen.getByText('Aqui não cabe. No lugar já tem: mesa.')).toBeDefined()
  })
})
