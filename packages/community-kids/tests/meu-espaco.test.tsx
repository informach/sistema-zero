import { afterEach, describe, expect, mock, test } from 'bun:test'
import { AGE_BANDS, type AgeBand, ageBandIndex } from '@sistemazero/core/age-bands'
import { CENA_ICONS } from '@sistemazero/core/cena-art/icons'
import { PALETTES } from '@sistemazero/core/palette'
import { studioEssentialPackage } from '@sistemazero/studio/essential-packages'
import { SERVER_BLOCK_CATALOG } from '@sistemazero/studio/server-catalog'
import { proximosDias } from '@sistemazero/ui/kids'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Adesivos } from '../src/components/kids/espaco/adesivos'
import { Conquistas, ConquistasNaFaisca } from '../src/components/kids/espaco/conquistas'
import { DiarioCurto, MeuDiario } from '../src/components/kids/espaco/diario'
import { DoMeuJeito, DoMeuJeitoNaFaisca } from '../src/components/kids/espaco/do-meu-jeito'
import { MeusBlocos } from '../src/components/kids/espaco/ferramentas'
import { Percurso } from '../src/components/kids/espaco/percurso'
import { PortaDoRanking, Portas } from '../src/components/kids/espaco/portas'
import { PlatformSupports } from '../src/components/kids/platform-supports'
import { CONQUISTAS } from '../src/lib/conquistas'
import { chaveDoDiario } from '../src/lib/diario-de-testes'
import { blocosDoPerfil } from '../src/server/meus-blocos'
import { fingirNavegacao } from './support/rota'

const refresh = mock(() => {})
await fingirNavegacao({
  useRouter: () => ({ refresh, push: () => {}, replace: () => {}, prefetch: () => {} }),
})
const { DiasSeguidos, FogoNaFaisca } = await import('../src/components/kids/espaco/dias')

/** O Meu espaço nas sete faixas: o que cada parte promete a quem abre. */

const fetchOriginal = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = fetchOriginal
  window.localStorage.clear()
  refresh.mockClear()
})

const montar = (faixa: AgeBand, tela: ReactNode) =>
  render(
    <PlatformSupports viewerId="ana" band={faixa} readOnly={false}>
      {tela}
    </PlatformSupports>,
  )

/** Só as gravações: o seletor de cor também lê a cor guardada. */
function ouvirGravacoes(status = 200) {
  const pedidos: { url: string; corpo: unknown }[] = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.body) pedidos.push({ url: String(input), corpo: JSON.parse(String(init.body)) })
      return new Response('{}', { status })
    }),
    { preconnect: fetchOriginal.preconnect },
  )
  return pedidos
}

const medalhas = (...ganhas: string[]) =>
  Object.keys(CONQUISTAS).map((slug) => ({
    slug,
    unlockedAt: ganhas.includes(slug) ? '2026-12-01T00:00:00Z' : null,
  })) as never

describe('Minhas conquistas', () => {
  const tela = (faixa: AgeBand, ganhas: string[]) =>
    montar(
      faixa,
      <Conquistas
        medalhas={medalhas(...ganhas)}
        comDias
        dias={5}
        trilhas={[{ id: 't', nome: 'Criação de Jogos · Faísca' }]}
        faltaPouco="Falta pouco para a próxima: mais 2 dias seguidos!"
      />,
    )

  test('"Para descobrir" começa com quatro e "Ver todas" abre as outras no lugar', () => {
    const view = tela('construtor', ['first-lesson'])
    const parte = view.getByRole('region', { name: /Para descobrir/ })
    expect(within(parte).getAllByRole('heading', { level: 3 })).toHaveLength(4)
    fireEvent.click(within(parte).getByRole('button', { name: 'Ver todas' }))
    expect(within(parte).getAllByRole('heading', { level: 3 }).length).toBeGreaterThan(20)
    expect(within(parte).queryByRole('button', { name: 'Ver todas' }) === null).toBe(true)
  })
  test('selos de trilha e a barra de quanto falta entram no Construtor', () => {
    for (const faixa of ['explorador', 'construtor', 'realizador'] as const) {
      const view = tela(faixa, ['first-lesson'])
      fireEvent.click(view.getByRole('button', { name: 'Ver todas' }))
      const com = faixa !== 'explorador'
      expect(view.queryByText('Selos de trilha') !== null).toBe(com)
      expect(view.queryAllByRole('progressbar').length > 0).toBe(com)
      cleanup()
    }
  })
  test('sem nenhuma, o convite para a primeira aula; "falta pouco" não aparece junto', () => {
    const view = tela('explorador', [])
    expect(view.getByText('Sua primeira conquista está perto')).toBeTruthy()
    expect(view.queryByText(/Falta pouco/) === null).toBe(true)
  })
  test('na Faísca, cinco desenhos e "Ver mais"; a que falta se diz para o leitor de tela', () => {
    const view = montar('faisca', <ConquistasNaFaisca medalhas={medalhas()} comDias />)
    expect(view.getAllByRole('listitem')).toHaveLength(5)
    expect(view.getAllByText(/ainda não ganhou/)).toHaveLength(5)
    fireEvent.click(view.getByRole('button', { name: 'Ver mais' }))
    expect(view.getAllByRole('listitem').length).toBeGreaterThan(5)
  })
})

describe('Meu percurso e as portas', () => {
  test('sem os dias seguidos e sem as trilhas, os outros números continuam', () => {
    const view = render(<Percurso dias={null} xp={1240} moedas="Sem limite de" trilhas={null} />)
    expect(view.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '1.240 XPDesde o começo',
      'Sem limite de moedasPara gastar aqui',
    ])
  })
  test('cada porta diz o que há lá dentro; a do ranking e a dos dias somem quando não há', () => {
    const portas = (ranking: string | null, recorde: number | null) =>
      render(
        <Portas
          hrefDasCriacoes="/criar#acervo"
          criacoes="24 criações"
          conquistas={{ ganhas: 8, total: 35 }}
          certificados="2 cursos"
          portaDoRanking={ranking ? <PortaDoRanking frase={ranking} /> : null}
          recorde={recorde}
        />,
      )
    const nomes = () => screen.getAllByRole('link').map((link) => link.getAttribute('href'))
    portas('4º na liga, 18º no mês', 12)
    expect(nomes()).toEqual([
      '/criar#acervo',
      '/perfil/conquistas',
      '/certificados',
      '/ranking',
      '/perfil/dias',
      '/perfil/do-meu-jeito',
    ])
    expect(screen.getByText('8 de 35')).toBeTruthy()
    expect(screen.getByText('Recorde: 12 dias')).toBeTruthy()
    cleanup()
    portas(null, null)
    expect(nomes()).toHaveLength(4)
  })
})

describe('Dias seguidos', () => {
  const fogo = {
    atual: 5,
    recorde: 9,
    semana: [true, true, true, false, false, false, false],
    protetores: 1,
    deFerias: false,
    feriasAte: null,
  }
  test('do Construtor em diante a viagem é marcada no calendário e vai com começo e fim', async () => {
    const pedidos = ouvirGravacoes()
    const view = montar('construtor', <DiasSeguidos fogo={fogo} somenteLeitura={false} />)
    const guardar = () => view.getByRole('button', { name: /Guardar meu fogo/ })
    expect((guardar() as HTMLButtonElement).disabled).toBe(true)
    const dias = view.getByRole('group', { name: 'Dias da viagem' }).querySelectorAll('button')
    expect(dias.length).toBe(14)
    const proximos = proximosDias(new Date(), 14)
    fireEvent.click(dias[2] as HTMLElement)
    fireEvent.click(dias[5] as HTMLElement)
    expect(guardar().textContent).toBe('Guardar meu fogo por 4 dias')
    fireEvent.click(guardar())
    await waitFor(() => expect(pedidos.length).toBe(1))
    expect(pedidos[0]).toEqual({
      url: '/api/members/gamification/vacation',
      corpo: { from: proximos[2], to: proximos[5] },
    })
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
  })
  test('no Explorador é uma quantidade de dias; de férias, dá para voltar antes', async () => {
    const pedidos = ouvirGravacoes()
    const view = montar('explorador', <DiasSeguidos fogo={fogo} somenteLeitura={false} />)
    fireEvent.click(view.getByRole('button', { name: '7 dias' }))
    expect(view.getByRole('button', { name: 'Guardar meu fogo por 7 dias' })).toBeTruthy()
    cleanup()
    const ferias = montar(
      'explorador',
      <DiasSeguidos
        fogo={{ ...fogo, deFerias: true, feriasAte: '2027-01-10' }}
        somenteLeitura={false}
      />,
    )
    expect(ferias.container.textContent).toContain('fica guardado até 10 de janeiro')
    fireEvent.click(ferias.getByRole('button', { name: 'Voltar antes' }))
    await waitFor(() => expect(pedidos.length).toBe(1))
    expect(pedidos[0]?.corpo).toEqual({ from: null, to: null })
  })
  test('na Faísca, guardar o fogo abre a janela "Boas férias!"', async () => {
    ouvirGravacoes()
    const view = montar('faisca', <FogoNaFaisca fogo={fogo} somenteLeitura={false} />)
    fireEvent.click(view.getByRole('button', { name: 'Guardar meu fogo' }))
    const janela = await view.findByRole('dialog', { name: 'Boas férias!' })
    fireEvent.click(within(janela).getByRole('button', { name: 'Continuar' }))
    await waitFor(() => expect(view.queryByRole('dialog') === null).toBe(true))
  })
  test('quem só acompanha a sessão não grava nada', () => {
    const view = montar('construtor', <DiasSeguidos fogo={fogo} somenteLeitura />)
    expect(
      (view.getByRole('button', { name: /Guardar meu fogo/ }) as HTMLButtonElement).disabled,
    ).toBe(true)
  })
})

describe('Do meu jeito', () => {
  test('cada escolha grava na hora; ajuda no Inventor, liga no Arquiteto', async () => {
    for (const faixa of AGE_BANDS.slice(1)) {
      const pedidos = ouvirGravacoes()
      const view = montar(faixa, <DoMeuJeito viewerId="ana" paleta={null} />)
      fireEvent.click(view.getByRole('switch', { name: 'Menos movimento' }))
      await waitFor(() => expect(pedidos.length).toBe(1))
      const inicio = view.getByRole('group', { name: 'Quando eu abro o Início' })
      await waitFor(() => {
        const opcao = within(inicio).getByRole('button', { name: 'Ver minhas criações' })
        expect((opcao as HTMLButtonElement).disabled).toBe(false)
      })
      fireEvent.click(within(inicio).getByRole('button', { name: 'Ver minhas criações' }))
      await waitFor(() => expect(pedidos.length).toBe(2))
      expect(pedidos.map((pedido) => pedido.corpo)).toEqual([
        { platform: { version: 1, reducedMotion: true } },
        { platform: { version: 1, goal: 'explore' } },
      ])
      const desde = (primeira: AgeBand) => ageBandIndex(faixa) >= ageBandIndex(primeira)
      expect(view.queryByRole('switch', { name: 'Primeiro um exemplo' }) !== null).toBe(
        desde('inventor'),
      )
      expect(view.queryByRole('group', { name: 'Minha posição na liga' }) !== null).toBe(
        desde('arquiteto'),
      )
      expect(view.queryByRole('group', { name: 'O que você já criou até aqui?' }) !== null).toBe(
        faixa === 'arquiteto',
      )
      cleanup()
    }
  })
  test('"Como prefiro receber ajuda" começa com o que está guardado', async () => {
    const pedidos = ouvirGravacoes()
    const view = render(
      <PlatformSupports
        viewerId="ana"
        band="inventor"
        readOnly={false}
        initial={{ version: 1, helpPrivate: true }}
      >
        <DoMeuJeito viewerId="ana" paleta={null} />
      </PlatformSupports>,
    )
    const chave = (nome: string) => view.getByRole('switch', { name: nome })
    expect(chave('Ajuda só por mensagem').getAttribute('aria-checked')).toBe('true')
    fireEvent.click(chave('Primeiro um exemplo'))
    await waitFor(() => expect(pedidos.length).toBe(1))
    expect(pedidos[0]?.corpo).toEqual({ platform: { version: 1, helpExampleFirst: true } })
  })
  test('os cartões seguem a proposta e marcam a cor padrão sem salvar uma preferência', () => {
    const pedidos = ouvirGravacoes()
    const view = montar('arquiteto', <DoMeuJeito viewerId="ana" paleta={null} />)
    const grupo = view.getByRole('radiogroup')
    const ordem = within(grupo)
      .getAllByRole('radio')
      .map((item) => item.closest('label')?.textContent)
    expect(ordem).toEqual(['Azul', 'Roxo', 'Verde', 'Rosa', 'Laranja', 'Turquesa'])
    expect(within(grupo).getByRole('radio', { name: 'Azul', checked: true })).toBeTruthy()
    expect(pedidos).toHaveLength(0)
  })
  test('as cores são rádios com o nome; na Faísca, só a bola de cada cor', () => {
    ouvirGravacoes()
    for (const [faixa, Tela] of [
      ['construtor', DoMeuJeito],
      ['faisca', DoMeuJeitoNaFaisca],
    ] as const) {
      const view = montar(faixa, <Tela viewerId="ana" paleta="blue" />)
      const grupo = view.getByRole('radiogroup')
      expect(within(grupo).getAllByRole('radio')).toHaveLength(PALETTES.length)
      const azul = within(grupo).getByRole('radio', { name: 'Azul' }) as HTMLInputElement
      expect(azul.checked).toBe(true)
      expect(grupo.hasAttribute('data-bolas')).toBe(faixa === 'faisca')
      cleanup()
    }
  })
})

describe('Meu diário', () => {
  const teste = (id: string, estado: string, caso: string, dia: number) => ({
    id,
    quando: `2026-12-${dia}T10:00:00Z`,
    onde: 'Aula',
    caso,
    esperava: '',
    hipotese: `Eu achava ${id}`,
    rotulo: 'suponho',
    mudanca: '',
    resultado: estado === 'aberta' ? '' : `Aconteceu ${id}`,
    estado,
  })
  const guardar = (quantos = 3) => {
    // Sem a conta, vale o que está no aparelho.
    ouvirGravacoes(503)
    window.localStorage.setItem(
      chaveDoDiario('ana') as string,
      JSON.stringify(
        [
          teste('a', 'confirmada', 'Drone 2 atravessa a parede', 20),
          teste('b', 'ainda-nao', 'Placar conta duas vezes', 19),
          teste('c', 'aberta', 'Robô pula alto demais', 18),
          teste('d', 'confirmada', 'O som toca antes', 17),
          teste('e', 'confirmada', 'A bola some no canto', 16),
        ].slice(0, quantos),
      ),
    )
  }
  test('no Meu espaço, os dois últimos e o caminho para o resto', async () => {
    guardar()
    const view = montar('inventor', <DiarioCurto viewerId="ana" />)
    await waitFor(() => expect(view.queryByText('Drone 2 atravessa a parede') !== null).toBe(true))
    expect(view.getByText('Placar conta duas vezes')).toBeTruthy()
    expect(view.queryByText('Robô pula alto demais') === null).toBe(true)
    expect(view.getByRole('link', { name: /Abrir o diário/ }).getAttribute('href')).toBe(
      '/perfil/diario',
    )
  })
  test('sem nenhum teste a parte não aparece no Meu espaço, e a página convida para as aulas', async () => {
    ouvirGravacoes(503)
    const curto = montar('inventor', <DiarioCurto viewerId="ana" />)
    await waitFor(() => expect(curto.container.textContent).toBe(''))
    cleanup()
    const view = montar('inventor', <MeuDiario viewerId="ana" />)
    await waitFor(() =>
      expect(view.queryByText('Seu diário começa na primeira investigação') !== null).toBe(true),
    )
    expect(view.getByRole('link', { name: 'Ir para as aulas' }).getAttribute('href')).toBe(
      '/trilhas',
    )
  })
  test('cartões no Inventor, com "Ver mais"; tabela do Arquiteto em diante', async () => {
    guardar(5)
    const view = montar('inventor', <MeuDiario viewerId="ana" />)
    await waitFor(() => expect(view.queryByText('Drone 2 atravessa a parede') !== null).toBe(true))
    expect(view.container.textContent).toContain('4 testes, 3 confirmados.')
    expect(view.getAllByText('O que eu achava')).toHaveLength(4)
    expect(view.getByText('Falta testar.')).toBeTruthy()
    fireEvent.click(view.getByRole('button', { name: 'Ver mais' }))
    expect(view.getAllByText('O que eu achava')).toHaveLength(5)
    cleanup()
    guardar(5)
    const tabela = montar('arquiteto', <MeuDiario viewerId="ana" />)
    await waitFor(() =>
      expect(tabela.queryByRole('table', { name: 'Meu diário' }) !== null).toBe(true),
    )
    expect(tabela.getByRole('columnheader', { name: 'O que testei' })).toBeTruthy()
    expect(tabela.queryByRole('button', { name: 'Ver mais' }) === null).toBe(true)
  })
})

describe('Meus blocos', () => {
  test('prioriza as extensões, com a mais cheia aberta, e conta cada conquista uma vez', () => {
    const grupos = blocosDoPerfil([
      'sz_jt_title',
      'sz_cv_andar',
      'sz_cv_andar',
      'sz_cv_pular',
      'antigo',
    ])
    const view = montar(
      'explorador',
      <MeusBlocos faixa="explorador" grupos={grupos} abreOEstudio />,
    )
    expect(view.getByText('3 blocos em 2 extensões')).toBeTruthy()
    const familias = view.container.querySelectorAll('details')
    expect([...familias].map((f) => f.open)).toEqual([true, false])
    expect(familias[0]?.textContent).toContain('Cena Viva2 blocos')
    expect(familias[1]?.textContent).toContain('Jogo de Treino1 bloco')
    expect(view.getAllByText('Andar')).toHaveLength(1)
    expect(view.getByText('Pular')).toBeTruthy()
    expect(view.queryByText('Carinha')).toBeNull()
    expect(view.getByRole('link', { name: /Abrir o Estúdio/ }).getAttribute('href')).toBe(
      '/estudio',
    )
  })
  test('gavetas com o mesmo nome ficam separadas e os blocos do núcleo não viram extensão', () => {
    const grupos = blocosDoPerfil(['sz_cv_nota', 'sz_g2d_play_fx', 'sz_val_number', 'sz_js_repeat'])
    const view = montar(
      'inventor',
      <MeusBlocos faixa="inventor" grupos={grupos} abreOEstudio={false} />,
    )
    expect(view.container.querySelectorAll('details')).toHaveLength(3)
    expect(view.getAllByText('Som')).toHaveLength(2)
    expect(view.getByText('Blocos do Estúdio')).toBeTruthy()
    expect(view.getByText('4 blocos')).toBeTruthy()
    expect(view.queryByRole('link')).toBeNull()
  })
  test('Faísca usa as figuras do editor sem contagem e sem controles nos blocos', () => {
    const grupos = blocosDoPerfil(['sz_cv_andar', 'sz_cv_pular', 'sz_cv_ir_ate', 'sz_cv_cara'])
    const view = montar('faisca', <MeusBlocos faixa="faisca" grupos={grupos} abreOEstudio />)
    const figuras = [...view.container.querySelectorAll('.kz-gaveta img')].map((img) =>
      img.getAttribute('src'),
    )
    expect(figuras).toEqual([
      CENA_ICONS.pegadas,
      CENA_ICONS.pular,
      CENA_ICONS.alvo,
      CENA_ICONS.feliz,
    ])
    expect(view.container.textContent).not.toContain('4 blocos')
    expect(view.container.querySelector('.kz-gaveta :is(button,a)')).toBeNull()
  })
  test('cada bloco inicial tem nome e figura em todas as faixas', () => {
    for (const faixa of AGE_BANDS) {
      const ids = studioEssentialPackage(faixa)?.blocks ?? []
      const grupos = blocosDoPerfil(ids)
      const blocos = grupos.flatMap((g) => g.gavetas.flatMap((row) => row.blocos))
      expect(blocos.length).toBeGreaterThan(0)
      expect(blocos).toHaveLength(ids.length)
      expect(blocos.filter((b) => !b.nome || !(b.figura || b.icone))).toEqual([])
    }
  })
  test('o catálogo inteiro conserva os ids e as gavetas de cada extensão', () => {
    const ids = SERVER_BLOCK_CATALOG.map((b) => b.type)
    const grupos = blocosDoPerfil(ids)
    expect(grupos).toEqual(blocosDoPerfil([...ids].reverse()))
    expect(grupos.map((g) => g.id).sort()).toEqual(
      [...new Set(SERVER_BLOCK_CATALOG.map((b) => b.extension ?? 'nucleo'))].sort(),
    )
    const todos = grupos.flatMap((g) => g.gavetas.flatMap((row) => row.blocos))
    expect(todos.map((b) => b.type).sort()).toEqual(ids.sort())
    expect(todos.filter((b) => !b.nome || b.nome === b.type || !(b.figura || b.icone))).toEqual([])
    for (const grupo of grupos) {
      for (const gaveta of grupo.gavetas) {
        expect(new Set(gaveta.blocos.map((b) => b.nome)).size).toBe(gaveta.blocos.length)
      }
    }
  })
  test('sem blocos conhecidos não ocupa espaço', () => {
    expect(
      render(<MeusBlocos faixa="explorador" grupos={blocosDoPerfil(['antigo'])} abreOEstudio />)
        .container.textContent,
    ).toBe('')
  })
})

test('na Faísca, os lugares vazios completam a fileira de seis adesivos', () => {
  const cursos = (feitos: number) =>
    Array.from({ length: 8 }, (_, i) => ({
      id: `curso-${i}`,
      title: `Curso ${i}`,
      done: i < feitos,
      coverImageUrl: null,
    })) as never
  for (const [feitos, vagos] of [
    [0, 6],
    [2, 4],
    [6, 1],
    [8, 1],
  ] as const) {
    const { container } = montar('faisca', <Adesivos cursos={cursos(feitos)} />)
    expect(container.querySelectorAll('.kz-adesivos > li')).toHaveLength(feitos + vagos)
    expect(container.querySelectorAll('.kz-adesivos > [data-falta]')).toHaveLength(vagos)
    cleanup()
  }
})
