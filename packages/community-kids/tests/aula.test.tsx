import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import type { SectionProgressView } from '@sistemazero/core/learning'
import type { LessonGame } from '@sistemazero/member-shell/components/lesson-player-context'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { type ComponentProps, type ReactNode, useState } from 'react'
import { fingirNavegacao } from './support/rota'

await fingirNavegacao({ useRouter: () => ({ push: () => {} }) })
const { BotaoDeAjuda } = await import('@sistemazero/member-shell/components/lesson-section-nav')
const { PecasDoKids } = await import('@sistemazero/ui/kids')
const { AltoDaAula } = await import('../src/components/kids/aula/alto')
const { Conte } = await import('../src/components/kids/aula/conte')
const { FimDaAula } = await import('../src/components/kids/aula/fim')
const { RespostaDoProjeto } = await import('../src/components/kids/aula/resposta')
const { FaixaDaAula } = await import('../src/components/kids/moldura/faixa')
const { estadosDasPartes, estrelasDestaAula, partesFeitas } = await import(
  '../src/lib/andamento-da-aula'
)
const { casosQueBatem, respostaDoProjeto } = await import('../src/lib/resposta-do-projeto')

/** O alto, a resposta e o fim da aula: uma tela só para as sete faixas. */

const fetchDeVerdade = globalThis.fetch
beforeEach(() => {
  window.localStorage.clear()
})
afterEach(() => {
  cleanup()
  globalThis.fetch = fetchDeVerdade
})
const servidor = (responder: (corpo: Record<string, unknown> | null) => Promise<Response>) => {
  const corpos: unknown[] = []
  globalThis.fetch = Object.assign(
    async (_url: RequestInfo | URL, init?: RequestInit) => {
      const corpo = init?.body ? JSON.parse(String(init.body)) : null
      if (corpo) corpos.push(corpo)
      return responder(corpo)
    },
    { preconnect() {} },
  )
  return corpos
}
const guarda = async (corpo: Record<string, unknown> | null) =>
  Response.json(
    corpo
      ? { note: { ...corpo, updatedAt: '2026-12-11T12:00:00.000Z' } }
      : { lessonId: AULA, drawing: null },
  )

const na = (faixa: AgeBand, tela: ReactNode) => <FaixaDaAula band={faixa}>{tela}</FaixaDaAula>
const AULA = '33333333-3333-4333-8333-333333333333'
const curso = { href: '/cursos/gato', titulo: 'Oi, Gato!' }

describe('o andamento', () => {
  const parte = (id: string, status: 'available' | 'completed') => ({
    id,
    title: id,
    status,
    pending: [],
    pendingItems: [],
  })
  const progress: SectionProgressView = {
    revision: 'r',
    completed: 1,
    total: 2,
    percent: 50,
    sections: [parte('a', 'completed'), parte('b', 'available')],
  }

  test('um pedaço por parte, e a que está na tela é a de agora mesmo já feita', () => {
    const partes = [{ id: 'a' }, { id: 'b' }]
    expect(estadosDasPartes(partes, progress, { index: 1, total: 2 })).toEqual(['feito', 'agora'])
    expect(estadosDasPartes(partes, progress, { index: 0, total: 2 })).toEqual(['agora', 'depois'])
    expect(estadosDasPartes(undefined, undefined, null)).toEqual([])
  })

  test('a parte de agora conta pela metade, e a aula concluída enche a barra', () => {
    expect(partesFeitas(progress, { index: 1, total: 2 })).toBe(75)
    expect(partesFeitas(undefined, { index: 0, total: 2 })).toBe(25)
    expect(partesFeitas(undefined, null, true)).toBe(100)
  })

  test('as estrelas seguem os fatos confirmados', () => {
    const cumpriu = { passed: true, objectives: [] }
    expect(estrelasDestaAula({ progress, resposta: null, concluida: false })).toBe(1)
    expect(estrelasDestaAula({ progress, resposta: cumpriu, concluida: false })).toBe(2)
    expect(estrelasDestaAula({ progress, resposta: null, concluida: true })).toBe(3)
  })
})

describe('o alto', () => {
  const alto = (faixa: AgeBand, mais: Partial<ComponentProps<typeof AltoDaAula>> = {}) =>
    render(
      na(
        faixa,
        <AltoDaAula
          curso={curso}
          aula="O gato e a estrela"
          partes={['feito', 'agora', 'depois']}
          percentual={50}
          estrelas={1}
          moedas={120}
          aulas={{ aberta: false, onAbrir: () => {} }}
          {...mais}
        />,
      ),
    )

  test('sair volta ao curso nas sete faixas', () => {
    for (const faixa of AGE_BANDS) {
      const { getByRole, unmount } = alto(faixa)
      const sair = getByRole('link', { name: 'Sair da aula e voltar ao curso Oi, Gato!' })
      expect(sair.getAttribute('href')).toBe('/cursos/gato')
      unmount()
    }
  })

  test('a Faísca vê a barra inteira e as estrelas; as outras, um pedaço por parte', () => {
    const faisca = alto('faisca')
    expect(faisca.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('50')
    expect(faisca.getByRole('img', { name: '1 de 3 estrelas' })).toBeTruthy()
    expect(faisca.queryByRole('list') === null).toBe(true)
    faisca.unmount()
    for (const faixa of AGE_BANDS.slice(1)) {
      const { getByRole, queryByRole, unmount } = alto(faixa)
      const partes = getByRole('list', { name: 'Parte 2 de 3' })
      expect(partes.querySelectorAll('li')).toHaveLength(3)
      expect(partes.querySelector('[aria-current="step"]')?.textContent).toBe('Parte 2, agora')
      expect(queryByRole('progressbar') === null).toBe(true)
      unmount()
    }
  })

  test('com uma parte só, a barra é inteira em todas', () => {
    for (const faixa of AGE_BANDS) {
      const { getByRole, unmount } = alto(faixa, { partes: ['agora'] })
      expect(getByRole('progressbar', { name: 'Quanto da aula você já fez' })).toBeTruthy()
      unmount()
    }
  })

  test('o nome da aula entra no Construtor, e a parte em palavras no Arquiteto', () => {
    const textos = AGE_BANDS.map((faixa) => {
      const { container, unmount } = alto(faixa)
      const texto = container.textContent ?? ''
      unmount()
      return [texto.includes('O gato e a estrela'), texto.includes('Parte 2 de 3')]
    })
    expect(textos).toEqual([
      [false, false],
      [false, false],
      [true, false],
      [true, false],
      [true, true],
      [true, true],
      [true, true],
    ])
  })

  test('as moedas vão do Explorador ao Inventor, e o XP da aula é do Arquiteto', () => {
    const vistos = AGE_BANDS.map((faixa) => {
      const { container, unmount } = alto(faixa)
      const texto = container.textContent ?? ''
      unmount()
      return `${texto.includes('120') ? 'moedas' : ''}${texto.includes('+10 XP') ? 'xp' : ''}`
    })
    expect(vistos).toEqual(['', 'moedas', 'moedas', 'moedas', 'xp', '', ''])
    const semSaldo = alto('explorador', { moedas: null })
    expect(semSaldo.queryByText(/moedas/) === null).toBe(true)
  })

  test('na tela menor, "Aulas" abre a lista do curso nas sete faixas', () => {
    for (const faixa of AGE_BANDS) {
      const abrir = mock(() => {})
      const { getByRole, unmount } = alto(faixa, { aulas: { aberta: false, onAbrir: abrir } })
      const aulas = getByRole('button', { name: 'Aulas' })
      expect(aulas.getAttribute('aria-expanded')).toBe('false')
      expect(aulas.getAttribute('aria-controls')).toBe('kids-lesson-outline')
      expect(aulas.className).toContain('kz-botao--em-pe-no-celular')
      fireEvent.click(aulas)
      expect(abrir).toHaveBeenCalledTimes(1)
      unmount()
    }
  })

  test('pedir ajuda mora no pé nas sete faixas; os jovens têm o Como fazer no alto', () => {
    const nomes = AGE_BANDS.map((faixa) => {
      const noAlto = alto(faixa)
      expect(noAlto.queryByRole('button', { name: /ajuda/i }) === null).toBe(true)
      noAlto.unmount()
      const abrir = mock(() => {})
      const { getByRole, unmount } = render(
        <PecasDoKids>
          <BotaoDeAjuda faixa={faixa} aberta={false} onClick={abrir} />
        </PecasDoKids>,
      )
      const botao = getByRole('button', { name: /ajuda/i })
      fireEvent.click(botao)
      expect(abrir).toHaveBeenCalledTimes(1)
      // A palavra curta, do celular, vem depois da inteira.
      const nome = botao.textContent?.replace(/Ajuda$/, '')
      unmount()
      return nome
    })
    expect(nomes).toEqual([
      'Me ajuda',
      'Me ajuda',
      ...Array.from({ length: 5 }, () => 'Preciso de ajuda'),
    ])
    for (const faixa of ['arquiteto', 'visionario', 'realizador'] as const) {
      const jovem = alto(faixa)
      const link = jovem.getByRole('link', { name: 'Como fazer' })
      expect(link.getAttribute('href')).toBe('/como-fazer')
      expect(link.getAttribute('target')).toBe('_blank')
      jovem.unmount()
    }
  })
})

const verificacao = (passou: boolean) => ({
  passed: passou,
  objectives: [
    { label: 'Sem a chave, a porta fica fechada', hint: null, optional: false, passed: true },
    {
      label: 'Com a chave, a porta abre',
      hint: 'Olhe o bloco "perto da porta".',
      optional: false,
      passed: passou,
    },
    { label: 'Mude a cor da porta', hint: null, optional: true, passed: false },
  ],
})

describe('a resposta da verificação', () => {
  test('na prática opcional, o avanço livre não esconde o desafio que falta', () => {
    for (const faixa of ['arquiteto', 'visionario', 'realizador'] as const) {
      const objectives = verificacao(false).objectives.map((o) => ({ ...o, optional: true }))
      expect(respostaDoProjeto(faixa, { passed: true, objectives })).toEqual({
        titulo: 'Prática opcional · 1 de 3',
        porque: 'Olhe o bloco "perto da porta".',
      })
      for (const objetivo of objectives) objetivo.passed = true
      expect(respostaDoProjeto(faixa, { passed: true, objectives }).titulo).toBe(
        'Prática concluída!',
      )
    }
  })
  test('cada faixa ouve o resultado do jeito dela', () => {
    expect(casosQueBatem(verificacao(false))).toEqual({ certos: 1, total: 2 })
    expect(AGE_BANDS.map((faixa) => respostaDoProjeto(faixa, verificacao(true)).titulo)).toEqual([
      'Isso! Com a chave, a porta abre',
      'Isso! Com a chave, a porta abre',
      'Isso! 2 de 2 casos batem.',
      'O projeto passou nos testes!',
      'Objetivos cumpridos!',
      'Objetivos cumpridos!',
      'Objetivos cumpridos!',
    ])
    expect(AGE_BANDS.map((faixa) => respostaDoProjeto(faixa, verificacao(false)).titulo)).toEqual([
      'Quase! Olhe o bloco "perto da porta".',
      'Quase! Olhe o bloco "perto da porta".',
      'Quase! 1 de 2 casos batem.',
      'Ainda não: 1 de 2 casos batem',
      'Ainda falta um objetivo',
      'Ainda falta um objetivo',
      'Ainda falta um objetivo',
    ])
  })

  test('a dica do que falta aparece em todas, e o botão tenta de novo', () => {
    for (const faixa of AGE_BANDS) {
      const fechar = mock(() => {})
      const { getByRole, unmount } = render(
        na(
          faixa,
          <RespostaDoProjeto resposta={verificacao(false)} onFechar={fechar} seguir={null} />,
        ),
      )
      expect(getByRole('status').textContent).toContain('perto da porta')
      fireEvent.click(getByRole('button', { name: /^(Tentar|Testar) de novo$/ }))
      expect(fechar).toHaveBeenCalledTimes(1)
      unmount()
    }
  })

  test('seguir usa a ação do pé, com as travas dela, e não fecha a resposta', () => {
    let seguiu = 0
    const fechar = mock(() => {})
    const tela = (parado: boolean) =>
      na(
        'construtor',
        <RespostaDoProjeto
          resposta={verificacao(true)}
          onFechar={fechar}
          seguir={
            <button type="button" disabled={parado} onClick={() => seguiu++}>
              Próxima parte
            </button>
          }
        />,
      )
    const view = render(tela(true))
    fireEvent.click(view.getByRole('button', { name: 'Próxima parte' }))
    expect(seguiu).toBe(0)
    view.rerender(tela(false))
    fireEvent.click(view.getByRole('button', { name: 'Próxima parte' }))
    expect(seguiu).toBe(1)
    expect(fechar).not.toHaveBeenCalled()
    expect(view.getByRole('status').textContent).toContain('Isso!')
  })
})

const ganhos = {
  xpAwarded: 10,
  totalXp: 380,
  streak: { current: 5, best: 5, extended: true },
  badgesUnlocked: [],
  unitCompleted: false,
  coinsAwarded: 20,
}
type PropsDoFim = ComponentProps<typeof FimDaAula>
const padrao: PropsDoFim = {
  aula: 'O gato e a estrela',
  curso,
  ganhos,
  mostrarDias: true,
  mostrarLiga: false,
  previsoes: { certos: 1, total: 1 },
  casos: { certos: 3, total: 3 },
  investigacao: { certos: 1, total: 2 },
  feitos: ['O gato chegou na estrela'],
  conte: <p>A pergunta do fim</p>,
  jogo: null,
  faltaPublicar: false,
  progresso: 40,
  proximaHref: '/cursos/gato/aulas/2',
  depois: null,
  onFechar() {},
}
const fim = (faixa: AgeBand, mais: Partial<PropsDoFim> = {}) =>
  render(na(faixa, <FimDaAula {...padrao} {...mais} />))

describe('o fim', () => {
  test('o placar de cada faixa', () => {
    const placares = AGE_BANDS.map((faixa) => {
      const { container, unmount } = fim(faixa)
      const itens = [...container.querySelectorAll('.kz-ganhos > li')].map((item) =>
        item.textContent?.trim(),
      )
      unmount()
      return itens
    })
    const [xp, moedas, dias] = ['+10 XP nesta aula', '+20 moedas', '5 dias seguidos']
    expect(placares).toEqual([
      [],
      [xp, moedas, '1 de 1 previsão certa'],
      [xp, moedas, '3 de 3 casos testados', dias],
      [
        xp,
        moedas,
        '3 de 3 casos testados',
        '2 testes feitos',
        '1 de 2 hipóteses confirmadas',
        dias,
      ],
      [xp, dias],
      [xp, moedas, dias],
      [xp, moedas, dias],
    ])
  })

  test('a Faísca tem três estrelas e o que fez; a pergunta vai do Explorador ao Inventor', () => {
    const vistos = AGE_BANDS.map((faixa) => {
      const { queryByRole, queryByText, unmount } = fim(faixa)
      const visto = [
        queryByRole('img', { name: '3 de 3 estrelas' }) !== null,
        queryByText('O que você fez') !== null,
        queryByText('A pergunta do fim') !== null,
      ]
      unmount()
      return visto
    })
    const [pergunta, feito] = [
      [false, false, true],
      [false, true, false],
    ]
    expect(vistos).toEqual([
      [true, true, false],
      pergunta,
      pergunta,
      pergunta,
      feito,
      feito,
      feito,
    ] as boolean[][])
  })

  test('sem objetivo cumprido não há "O que você fez", e sem teste o Inventor só concluiu a aula', () => {
    const semProjeto = fim('visionario', { feitos: [] })
    expect(semProjeto.queryByText('O que você fez') === null).toBe(true)
    semProjeto.unmount()
    const comTeste = fim('inventor')
    expect(comTeste.getByRole('dialog', { name: 'Investigação concluída!' })).toBeTruthy()
    comTeste.unmount()
    const semTeste = fim('inventor', { investigacao: { certos: 0, total: 0 } })
    expect(semTeste.getByRole('dialog', { name: 'Aula concluída!' })).toBeTruthy()
  })

  test('a família escondeu os dias: nem no placar, nem na conquista', () => {
    const comDias = {
      ...ganhos,
      badgesUnlocked: [
        { slug: 'streak-7', unlockedAt: '2026-11-28T12:00:00.000Z' },
        { slug: 'first-lesson', unlockedAt: '2026-11-28T12:00:00.000Z' },
      ],
    }
    const mostra = fim('visionario', { ganhos: comDias })
    expect(mostra.container.textContent).toContain('5 dias')
    expect(mostra.container.textContent).toContain('Semana em chamas')
    mostra.unmount()
    for (const faixa of AGE_BANDS) {
      const { container, unmount } = fim(faixa, { ganhos: comDias, mostrarDias: false })
      expect(container.textContent).not.toMatch(/dias|chamas/)
      unmount()
    }
  })

  test('o próximo lugar: a próxima aula ou, na última, o curso', () => {
    for (const faixa of AGE_BANDS) {
      const jovem = AGE_BANDS.indexOf(faixa) >= 4
      const meio = fim(faixa)
      const seguinte = meio.getByRole('link', { name: jovem ? 'Próxima aula' : 'Continuar' })
      expect(seguinte.getAttribute('href')).toBe('/cursos/gato/aulas/2')
      meio.unmount()
      const ultima = fim(faixa, { proximaHref: null })
      const volta = ultima.getByRole('link', { name: jovem ? 'Voltar ao curso' : 'Continuar' })
      expect(volta.getAttribute('href')).toBe('/cursos/gato')
      ultima.unmount()
    }
  })

  test('Visionário e Realizador: o progresso do curso, o baú da trilha e ficar na aula', () => {
    for (const faixa of ['visionario', 'realizador'] as const) {
      const fechar = mock(() => {})
      const { getByRole, getByText, unmount } = fim(faixa, {
        ganhos: { ...ganhos, unitCompleted: true, coinsCapped: true },
        onFechar: fechar,
      })
      const barra = getByRole('progressbar', { name: 'Progresso do curso' })
      expect(barra.getAttribute('aria-valuenow')).toBe('40')
      expect(getByText(/Tem um baú esperando na trilha/)).toBeTruthy()
      expect(getByText(/máximo de moedas de hoje/)).toBeTruthy()
      fireEvent.click(getByRole('button', { name: 'Ficar nesta aula' }))
      expect(fechar).toHaveBeenCalledTimes(1)
      unmount()
    }
  })

  test('falta o Mural: o aviso tem o caminho, e o amarelo é só ele', () => {
    for (const faixa of AGE_BANDS) {
      const { container, getByRole, unmount } = fim(faixa, {
        faltaPublicar: true,
        proximaHref: null,
      })
      const publicar = getByRole('link', { name: /no Mural$|publicação do projeto$/ })
      expect(publicar.getAttribute('href')).toBe('/cursos/gato#publicar')
      expect(container.querySelectorAll('.kz-botao--seguir')).toHaveLength(1)
      expect(container.textContent).not.toContain('adulto')
      unmount()
    }
  })

  const jogo = {
    project: { id: 'p', name: 'Oi, Gato!', kind: 'classic', installedExtensions: [], ir: null },
  } as unknown as LessonGame

  test('aula com jogo oferece "Ver meu jogo" até o Arquiteto; sem jogo, não manda mostrar', () => {
    const comJogo = AGE_BANDS.map((faixa) => {
      const { queryByRole, unmount } = fim(faixa, { jogo })
      const visto = queryByRole('button', { name: 'Ver meu jogo' }) !== null
      unmount()
      return visto
    })
    expect(comJogo).toEqual([true, true, true, true, true, false, false])
    for (const faixa of AGE_BANDS) {
      const { container, unmount } = fim(faixa)
      expect(container.textContent).not.toMatch(/Ver meu jogo|Quer mostrar/)
      unmount()
    }
  })

  test('o jogo abre por cima e o Voltar devolve o fim da aula', async () => {
    const view = fim('explorador', { jogo })
    fireEvent.click(view.getByRole('button', { name: 'Ver meu jogo' }))
    await waitFor(() =>
      expect(view.queryByRole('dialog', { name: 'Meu jogo' }) !== null).toBe(true),
    )
    fireEvent.click(await view.findByRole('button', { name: 'Voltar' }))
    await waitFor(() =>
      expect(view.queryByRole('dialog', { name: 'Meu jogo' }) === null).toBe(true),
    )
    expect(view.queryByRole('button', { name: 'Ver meu jogo' }) !== null).toBe(true)
  })

  test('o foco entra no diálogo, o Esc fecha e devolve ao botão', () => {
    function Aula() {
      const [aberto, setAberto] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setAberto(true)}>
            Concluir aula
          </button>
          {aberto
            ? na('faisca', <FimDaAula {...padrao} onFechar={() => setAberto(false)} />)
            : null}
        </>
      )
    }
    const view = render(<Aula />)
    const gatilho = view.getByRole('button', { name: 'Concluir aula' })
    gatilho.focus()
    fireEvent.click(gatilho)
    const dialogo = view.getByRole('dialog', { name: 'Você conseguiu!' })
    expect(document.activeElement === dialogo).toBe(true)
    const continuar = view.getByRole('link', { name: 'Continuar' })
    continuar.focus()
    fireEvent.keyDown(continuar, { key: 'Tab' })
    expect(dialogo.contains(document.activeElement)).toBe(true)
    fireEvent.keyDown(dialogo, { key: 'Escape' })
    expect(view.queryByRole('dialog') === null).toBe(true)
    expect(document.activeElement === gatilho).toBe(true)
  })

  test('a liga é do Arquiteto: some com o ranking escondido e ao trocar de sessão', async () => {
    let pedidos = 0
    servidor(async () => {
      pedidos++
      return Response.json({ league: { tier: 'ouro', position: 4 } })
    })
    const view = fim('arquiteto', { mostrarLiga: true })
    expect(await view.findByText('Liga Ouro')).toBeTruthy()
    view.rerender(na('arquiteto', <FimDaAula {...padrao} mostrarLiga={false} />))
    expect(view.queryByText('Liga Ouro') === null).toBe(true)
    view.unmount()
    let responder: (resposta: Response) => void = () => {}
    servidor(
      () =>
        new Promise((resolve) => {
          responder = resolve
        }),
    )
    const outra = fim('arquiteto', { mostrarLiga: true })
    await act(async () => {
      window.dispatchEvent(new Event('sz:session-changed'))
      responder(Response.json({ league: { tier: 'ouro', position: 4 } }))
    })
    expect(outra.queryByText('Liga Ouro') === null).toBe(true)
    outra.unmount()
    fim('realizador', { mostrarLiga: true })
    expect(pedidos).toBe(1)
  })
})

describe('a pergunta do fim', () => {
  const conte = (faixa: AgeBand, mais: Partial<ComponentProps<typeof Conte>> = {}) =>
    render(
      na(
        faixa,
        <Conte
          lessonId={AULA}
          viewerId="v"
          contexto="Aula"
          voz={false}
          textoDe={() => ''}
          aoGuardar={() => {}}
          {...mais}
        />,
      ),
    )
  const caixa = (view: ReturnType<typeof conte>, nome: string) =>
    view.getByLabelText(nome) as HTMLTextAreaElement

  test('existe do Explorador ao Inventor, e só com perfil', () => {
    servidor(guarda)
    const titulos = AGE_BANDS.map((faixa) => {
      const { queryByRole, unmount } = conte(faixa)
      const titulo = queryByRole('heading')?.textContent ?? null
      unmount()
      return titulo
    })
    expect(titulos.slice(0, 3)).toEqual([
      null,
      'Conte o que você mudou',
      'O que você aprendeu a fazer?',
    ])
    expect(titulos.slice(4)).toEqual([null, null, null])
    expect(conte('explorador', { viewerId: null }).container.textContent).toBe('')
  })

  test('Explorador: a frase escolhida vai para a caixa, dá para completar e guarda na conta', async () => {
    const corpos = servidor(guarda)
    const view = conte('explorador')
    const guardar = view.getByRole('button', { name: 'Guardar' }) as HTMLButtonElement
    expect(guardar.disabled).toBe(true)
    const frases = [
      ...view
        .getByRole('group', { name: 'Escolha uma frase' })
        .querySelectorAll('button[aria-pressed]'),
    ].map((botao) => botao.textContent)
    expect(frases).toEqual([
      'Troquei um bloco',
      'Mudei o número',
      'Aconteceu outra coisa',
      'Errei e descobri',
    ])
    const errei = view.getByRole('button', { name: 'Errei e descobri' })
    fireEvent.click(errei)
    expect(caixa(view, 'Conte com as suas palavras').value).toBe('Errei e descobri')
    expect(errei.getAttribute('aria-pressed')).toBe('true')
    fireEvent.change(caixa(view, 'Conte com as suas palavras'), {
      target: { value: 'Errei e descobri que o gato vira.' },
    })
    expect(errei.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(guardar)
    await waitFor(() => expect(view.getByRole('status').textContent).toBe('Guardado.'))
    expect(corpos).toEqual([
      {
        kind: 'reflexao',
        sectionId: null,
        text: 'Errei e descobri que o gato vira.',
        spoken: false,
      },
    ])
  })

  test('Construtor: mostra o que já está na conta; sem a conta, fica no aparelho e a tela diz', async () => {
    const jaContou = conte('construtor', {
      textoDe: (kind) => (kind === 'aprendi' ? 'Já contei.' : ''),
    })
    expect(caixa(jaContou, 'Escreva').value).toBe('Já contei.')
    jaContou.unmount()
    servidor(async () => new Response('{}', { status: 503 }))
    const view = conte('construtor')
    fireEvent.change(caixa(view, 'Escreva'), { target: { value: 'Usar o "e".' } })
    fireEvent.click(view.getByRole('button', { name: 'Guardar' }))
    await waitFor(() =>
      expect(view.getByRole('status').textContent).toContain('Ficou neste aparelho'),
    )
    expect(window.localStorage.getItem(`sz:aprendi:v:${AULA}`)).toBe('Usar o "e".')
  })

  test('Inventor: três partes num Guardar só, e o que estava no aparelho sobe para a conta', async () => {
    window.localStorage.setItem(`sz:aprendi:v:${AULA}:sei`, 'Velocidade alta pula a checagem.')
    const corpos = servidor(guarda)
    const guardados: string[] = []
    const view = conte('inventor', { aoGuardar: (nota) => guardados.push(nota.kind) })
    await waitFor(() => expect(view.queryByLabelText('Sei') !== null).toBe(true))
    expect(corpos).toHaveLength(1)
    expect(corpos[0]).toMatchObject({ kind: 'aprendi_sei' })
    expect(window.localStorage.getItem(`sz:aprendi:v:${AULA}:sei`)).toBe(null)
    fireEvent.change(caixa(view, 'Suponho'), { target: { value: 'O laço repete rápido' } })
    fireEvent.change(caixa(view, 'Vou verificar'), { target: { value: 'Com o pulo maior' } })
    fireEvent.click(view.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(view.getByRole('status').textContent).toBe('Guardado.'))
    expect(corpos.slice(1)).toMatchObject([
      { kind: 'aprendi_suponho', text: 'O laço repete rápido' },
      { kind: 'aprendi_verificar', text: 'Com o pulo maior' },
    ])
    expect(guardados).toEqual(['aprendi_sei', 'aprendi_suponho', 'aprendi_verificar'])
  })
})
