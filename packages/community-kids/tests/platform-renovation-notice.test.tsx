import { afterEach, beforeEach, describe, expect, it, spyOn } from 'bun:test'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { CelebrationWatcher } from '../src/components/kids/celebration-watcher'
import { ChildGuide } from '../src/components/kids/child-guide'
import { PlatformRenovationNotice } from '../src/components/kids/platform-renovation-notice'
import {
  endRenovationVisits,
  isRenovationDismissed,
  RENOVATION_CAMPAIGN,
  startRenovationVisit,
} from '../src/lib/platform-renovation-visit'

function notice(profileId: string | null = 'child-a', enabled = true) {
  return (
    <PlatformRenovationNotice enabled={enabled} profileId={profileId}>
      <main>Aula</main>
    </PlatformRenovationNotice>
  )
}

beforeEach(endRenovationVisits)
afterEach(() => {
  cleanup()
  endRenovationVisits()
})

describe('aviso temporário por visita da criança', () => {
  it.each([
    ['faisca', 'Jogos novos', 'Quero ver'],
    ['explorador', 'O caminho ganhou unidades', 'Continuar'],
    ['realizador', 'Trilhas em Aprender', 'Continuar'],
  ])('na faixa %s mostra "%s"', (faixa, novidade, botao) => {
    document.documentElement.dataset.band = faixa
    try {
      render(notice())
      expect(screen.getByText(novidade)).toBeTruthy()
      expect(screen.getByText(botao)).toBeTruthy()
    } finally {
      delete document.documentElement.dataset.band
    }
  })

  it('só aparece com a campanha ligada e um perfil selecionado', () => {
    const view = render(notice(null))
    expect(screen.queryByRole('dialog') === null).toBe(true)
    view.rerender(notice('child-a', false))
    expect(screen.queryByRole('dialog') === null).toBe(true)
    view.rerender(notice())
    expect(screen.getByRole('dialog', { name: 'Tem novidade por aqui!' })).toBeTruthy()
  })

  it('o X fecha e a navegação e remontagem preservam a dispensa', () => {
    const view = render(notice())
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog') === null).toBe(true)
    view.rerender(notice())
    expect(screen.queryByRole('dialog') === null).toBe(true)
    view.unmount()
    render(notice())
    expect(screen.queryByRole('dialog') === null).toBe(true)
    expect(screen.getByText('Aula')).toBeTruthy()
  })

  it('usa a dispensa salva pela mesma aba e não grava uma preferência permanente', () => {
    sessionStorage.setItem(`sz:kids:notice:${RENOVATION_CAMPAIGN}:restored-child`, 'dismissed')
    render(notice('restored-child'))
    expect(screen.queryByRole('dialog') === null).toBe(true)
    expect(localStorage.getItem(`sz:kids:notice:${RENOVATION_CAMPAIGN}:restored-child`)).toBeNull()
  })

  it('cada criança vê seu aviso e selecionar novamente inicia outra visita', () => {
    const view = render(notice())
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    view.rerender(notice('child-b'))
    expect(screen.getByRole('dialog')).toBeTruthy()
    // O Esc fecha o `<dialog>` no navegador; aqui vale o fechamento que ele provoca.
    act(() => screen.getByRole<HTMLDialogElement>('dialog').close())
    expect(screen.queryByRole('dialog') === null).toBe(true)
    view.unmount()
    startRenovationVisit('child-a')
    render(notice())
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(isRenovationDismissed('child-b')).toBe(true)
  })

  it('sair limpa as visitas sem apagar outros dados da aba', () => {
    sessionStorage.setItem('unrelated-setting', 'keep')
    const view = render(notice())
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    view.unmount()
    endRenovationVisits()
    render(notice())
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(sessionStorage.getItem('unrelated-setting')).toBe('keep')
  })

  it('continua dispensável quando o navegador bloqueia o armazenamento', () => {
    const read = spyOn(sessionStorage, 'getItem').mockImplementation(() => {
      throw new Error('Denied')
    })
    const write = spyOn(sessionStorage, 'setItem').mockImplementation(() => {
      throw new Error('Denied')
    })
    try {
      const view = render(notice())
      fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
      view.unmount()
      render(notice())
      expect(screen.queryByRole('dialog') === null).toBe(true)
    } finally {
      read.mockRestore()
      write.mockRestore()
    }
  })

  it('oferece ajuda sem impedir continuar a aula', () => {
    render(notice())
    expect(screen.getByText('Trilhas em Aprender')).toBeTruthy()
    expect(screen.getByText('Ferramentas em Criar')).toBeTruthy()
    const link = screen.getByRole('link', { name: 'Ver a ajuda' })
    expect(link.getAttribute('href')).toBe('/como-fazer')
    // Testa a dispensa; a navegação é responsabilidade do Link do Next.
    link.addEventListener('click', (event) => event.preventDefault(), { once: true })
    fireEvent.click(link)
    expect(screen.queryByRole('dialog') === null).toBe(true)
    expect(isRenovationDismissed('child-a')).toBe(true)
  })

  it('mostra aviso, guia e conquista em sequência, sem sobrepor nem perder a conquista', async () => {
    localStorage.clear()
    const fetchSpy = spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(null, { status: 204 }),
    )
    try {
      render(
        <PlatformRenovationNotice enabled profileId="overlay-child">
          <ChildGuide
            profileKey="overlay-child"
            childName="Ana"
            hasAvatar={false}
            hasCourseActivity={false}
            startAvailable
          />
          <CelebrationWatcher
            toolsRevision={null}
            ownsStudio={false}
            profileKey="overlay-child"
            name="Ana"
            bandCelebration={{
              band: 'inventor',
              source: 'age',
              coins: 100,
              at: new Date().toISOString(),
            }}
          />
        </PlatformRenovationNotice>,
      )
      expect(screen.getAllByRole('dialog')).toHaveLength(1)
      expect(screen.getByRole('dialog', { name: 'Tem novidade por aqui!' })).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
      await screen.findByRole('button', { name: /Vamos lá/ })
      expect(screen.getAllByRole('dialog')).toHaveLength(1)
      fireEvent.click(screen.getByRole('button', { name: /Vamos lá/ }))
      expect(await screen.findByRole('dialog', { name: 'Feliz aniversário, Ana!' })).toBeTruthy()
      expect(screen.getByText(/Você chegou na faixa Inventor/)).toBeTruthy()
      expect(screen.getAllByRole('dialog')).toHaveLength(1)
    } finally {
      fetchSpy.mockRestore()
      localStorage.clear()
    }
  })
})
