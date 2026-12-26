import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import {
  BarraDaFerramenta,
  LugarDaFerramenta,
  LugarDoFim,
  LugarDoPainel,
} from '@sistemazero/ui/kids'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Archive, Download, SmilePlus } from 'lucide-react'
import type { ComponentProps } from 'react'

type Props = ComponentProps<typeof BarraDaFerramenta>

const voltar = mock(() => {})
const plano = mock(() => {})
const carinhas = mock(() => {})
const pronto = mock(() => {})

/** A largura que o vigia conta para a barra: no happy-dom ninguém mede nada. */
let largura = 1280
const vigias = new Set<() => void>()
const deAntes = globalThis.ResizeObserver
class Vigia {
  constructor(private readonly avisar: () => void) {}
  observe(caixa: Element) {
    Object.defineProperty(caixa, 'clientWidth', { configurable: true, get: () => largura })
    vigias.add(this.avisar)
    this.avisar()
  }
  unobserve() {}
  disconnect() {
    vigias.delete(this.avisar)
  }
}

beforeEach(() => {
  largura = 1280
  globalThis.ResizeObserver = Vigia as unknown as typeof ResizeObserver
  for (const m of [voltar, plano, carinhas, pronto]) m.mockClear()
})
afterEach(() => {
  cleanup()
  globalThis.ResizeObserver = deAntes
})

const abrir = (props: Partial<Props> = {}, comLugarDoFim = false) =>
  render(
    <LugarDaFerramenta>
      <BarraDaFerramenta
        faixa="construtor"
        voltar={{ rotulo: 'Meus desenhos', onClick: voltar }}
        nome="Sapinho"
        onMudarNome={() => {}}
        estado="guardado"
        comandos={[
          { id: 'carinhas', nome: 'Carinhas', icone: SmilePlus, cor: 'amarelo', onClick: carinhas },
        ]}
        paineis={{ ids: ['plano'], aberto: null, trocar: plano }}
        ajuda={{ label: 'Como fazer', href: '/como-fazer' }}
        desfazer={{ pode: true, onClick: () => {} }}
        refazer={{ pode: false, onClick: () => {} }}
        fim={{ rotulo: 'Pronto!', onClick: pronto }}
        {...props}
      />
      {comLugarDoFim ? <LugarDoFim /> : null}
      <LugarDoPainel />
    </LugarDaFerramenta>,
  )
const nomes = () =>
  [...document.querySelectorAll('.kz-barra-da-ferramenta :is(button, a)')].map(
    (item) => item.getAttribute('aria-label') ?? item.textContent?.trim(),
  )

describe('BarraDaFerramenta', () => {
  test('com espaço, tudo está à vista e o último botão é o Pronto!', () => {
    abrir()
    const ordem = nomes()
    expect(ordem[0]).toBe('Meus desenhos')
    expect(ordem.slice(-6)).toEqual([
      'Carinhas',
      'Plano',
      'Como fazer',
      'Desfazer',
      'Refazer',
      'Pronto!',
    ])
    expect(ordem).not.toContain('Mais opções')
  })

  test('no tablet em pé, os painéis e a ajuda entram em "Mais opções"', () => {
    largura = 768
    abrir()
    expect(nomes()).not.toContain('Plano')
    expect(nomes()).toContain('Carinhas')
    fireEvent.click(screen.getByRole('button', { name: 'Mais opções' }))
    expect(screen.getByRole('button', { name: /Como fazer/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Plano/ }))
    expect(plano).toHaveBeenCalledTimes(1)
    // Escolher fecha o painel.
    expect(screen.queryByRole('button', { name: /Plano/ }) === null).toBe(true)
  })

  test('no celular ficam Voltar, o nome, Desfazer, "Mais opções" e o Pronto!', () => {
    largura = 390
    abrir()
    expect(nomes()).not.toContain('Carinhas')
    expect(nomes()).not.toContain('Refazer')
    expect(nomes().slice(-3)).toEqual(['Desfazer', 'Mais opções', 'Pronto!'])
    fireEvent.click(screen.getByRole('button', { name: 'Mais opções' }))
    fireEvent.click(screen.getByRole('button', { name: /Carinhas/ }))
    expect(carinhas).toHaveBeenCalledTimes(1)
  })

  test('no celular, Carinhas e Pronto! vão para perto do trabalho quando há lugar marcado', () => {
    largura = 390
    abrir({}, true)
    const lugar = document.querySelector('.kz-lugar-do-fim')
    expect([...(lugar?.children ?? [])].map((item) => item.textContent?.trim())).toEqual([
      'Carinhas',
      'Pronto!',
    ])
    expect(nomes().slice(-2)).toEqual(['Desfazer', 'Mais opções'])
    fireEvent.click(screen.getByRole('button', { name: 'Mais opções' }))
    expect(screen.getAllByRole('button', { name: /Carinhas/ }).length).toBe(1)
  })

  test('quando a janela cresce, o que estava guardado volta para a barra', () => {
    largura = 390
    abrir()
    largura = 1280
    act(() => {
      for (const avisar of vigias) avisar()
    })
    expect(nomes()).toContain('Plano')
    expect(nomes()).not.toContain('Mais opções')
  })

  test('na Faísca o Desfazer tem a palavra à vista e não há Refazer', () => {
    abrir({ faixa: 'faisca', paineis: undefined, refazer: undefined })
    expect(screen.getByRole('button', { name: 'Desfazer' }).textContent).toContain('Desfazer')
    expect(nomes()).not.toContain('Refazer')
  })

  test('sem guardar, o aviso abaixo da barra oferece "Tentar de novo"', () => {
    const tentar = mock(() => {})
    abrir({
      estado: 'falhou',
      naoGuardou: { frases: ['O desenho ainda não foi guardado.', 'Não feche esta tela.'], tentar },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(tentar).toHaveBeenCalledTimes(1)
  })

  test('uma ação fica ao lado dos painéis e, sem espaço, vai para "Mais opções"', () => {
    const baixar = mock(() => {})
    const acoes = [{ id: 'baixar', nome: 'Baixar', icone: Download, onClick: baixar }]
    abrir({ acoes })
    expect(nomes().slice(-6)).toEqual([
      'Plano',
      'Baixar',
      'Como fazer',
      'Desfazer',
      'Refazer',
      'Pronto!',
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Baixar' }))
    cleanup()
    largura = 768
    abrir({ acoes })
    expect(nomes()).not.toContain('Baixar')
    fireEvent.click(screen.getByRole('button', { name: 'Mais opções' }))
    fireEvent.click(screen.getByRole('button', { name: 'Baixar' }))
    expect(baixar).toHaveBeenCalledTimes(2)
  })

  test('o que mora em "Mais opções" está lá em qualquer largura, e só isso com espaço', () => {
    const tirar = mock(() => {})
    abrir({ mais: [{ id: 'tirar', nome: 'Tirar daqui', icone: Archive, onClick: tirar }] })
    fireEvent.click(screen.getByRole('button', { name: 'Mais opções' }))
    expect(screen.queryByText('Ajuda e apoios') === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Tirar daqui' }))
    expect(tirar).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: 'Tirar daqui' }) === null).toBe(true)
  })

  test('no Realizador, Desfazer, Refazer e Mais têm a palavra ao lado do desenho', () => {
    const mais = [{ id: 'tirar', nome: 'Tirar daqui', icone: Archive, onClick: () => {} }]
    abrir({ faixa: 'realizador', mais })
    for (const [name, palavra] of [
      ['Desfazer', 'Desfazer'],
      ['Refazer', 'Refazer'],
      ['Mais opções', 'Mais'],
    ])
      expect(screen.getByRole('button', { name }).textContent).toBe(palavra ?? '')
  })

  test('com a criação indo para outro lugar, nada muda aqui', () => {
    abrir({ parada: true })
    for (const name of ['Meus desenhos', 'Desfazer', 'Pronto!'])
      expect(screen.getByRole('button', { name }).hasAttribute('disabled')).toBe(true)
  })
})
