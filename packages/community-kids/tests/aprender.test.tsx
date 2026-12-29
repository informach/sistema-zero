import { afterEach, describe, expect, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import type { LearnerTracksView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import { composeParaFazer } from '@sistemazero/member-shell/lib/para-fazer'
import { cleanup, fireEvent } from '@testing-library/react'
import { ComoAprender } from '../src/components/kids/aprender/como-aprender'
import { Aprender, type DadosDoAprender } from '../src/components/kids/aprender/tela'
import { ParaFazer } from '../src/components/kids/para-fazer/tela'
import {
  areaDaTrilha,
  capaDaTrilha,
  coresDasTrilhas,
  faltaNaTrilha,
  hrefDaTrilha,
  outrasTrilhas,
  trilhaDeAgora,
} from '../src/lib/aprender'
import { etapasFalada, etapasLine, proximaEtapa } from '../src/lib/band-tracks'
import { diaDoPrazo, schoolHomeHref } from '../src/lib/pedidos'
import { dadosDoAprender, ID, paraFazerDe, trilhasDa } from './fixtures/jornada-dados'
import { learningTrack, learningTrackItem, learningTracks } from './fixtures/learning-track'
import { renderNaFaixa } from './support/plataforma'
import { ComRota } from './support/rota'

/** Aprender e "Para fazer" nas sete faixas: a mesma ordem, um botão amarelo e as contas. */
afterEach(cleanup)

const trilha = (id: string, done: number, total: number, areaSlug = 'arte'): LearnerTrackView => ({
  ...learningTrack(),
  id,
  name: id,
  areaSlug,
  done,
  total,
  items: Array.from({ length: total }, (_, i) => ({
    ...learningTrackItem(i),
    id: `${id}-${i}`,
    done: i < done,
  })),
})
const visao = (...official: LearnerTrackView[]): LearnerTracksView => ({
  ...learningTracks('faisca'),
  official,
})
const aprender = (faixa: AgeBand, cena: string, extra: Partial<DadosDoAprender> = {}) =>
  renderNaFaixa(faixa)(<Aprender {...dadosDoAprender(faixa, cena)} {...extra} />)
const paraFazer = (faixa: AgeBand, view = paraFazerDe(faixa, 'cheia')) =>
  renderNaFaixa(faixa)(
    <ComRota>
      <ParaFazer faixa={faixa} view={view} cursos={new Map()} />
    </ComRota>,
  )
type Tela = ReturnType<typeof aprender>
const titulos = (view: Tela) =>
  view.getAllByRole('heading', { level: 2 }).map((h) => h.textContent?.trim() ?? '')
const amarelos = (view: Tela) => Array.from(view.container.querySelectorAll('.kz-botao--seguir'))
/** Botão dentro de link é endereço que a criança não consegue abrir nem ouvir. */
const botaoDentroDeLink = (view: Tela) => view.container.querySelectorAll('a button').length

describe('as contas', () => {
  test('a trilha de agora: em andamento, a principal que falta, a primeira que falta, a feita', () => {
    const jogos = 'criacao-de-jogos'
    expect(trilhaDeAgora(visao(trilha('a', 0, 3), trilha('b', 1, 3)))?.id).toBe('b')
    expect(trilhaDeAgora(visao(trilha('a', 0, 3), trilha('j', 0, 3, jogos)))?.id).toBe('j')
    expect(trilhaDeAgora(visao(trilha('j', 3, 3, jogos), trilha('a', 0, 3)))?.id).toBe('a')
    expect(trilhaDeAgora(visao(trilha('j', 3, 3, jogos)))?.id).toBe('j')
    expect(trilhaDeAgora(visao())).toBeNull()
  })

  test('as outras: as que faltam primeiro, as terminadas no fim', () => {
    const view = visao(trilha('a', 1, 3), trilha('b', 3, 3), trilha('c', 0, 3))
    expect(outrasTrilhas(view, trilhaDeAgora(view)).map((track) => track.id)).toEqual(['c', 'b'])
  })

  test('a capa é a da próxima etapa; sem ela, a primeira que houver', () => {
    const com = (capas: (string | null)[]) => ({
      items: trilha('k', 1, 3).items.map((item, i) => ({
        ...item,
        coverImageUrl: capas[i] ?? null,
      })),
    })
    expect(capaDaTrilha(com(['/a.png', '/b.png', '/c.png']))).toBe('/b.png')
    expect(capaDaTrilha(com(['/a.png', null, '/c.png']))).toBe('/a.png')
    expect(capaDaTrilha(com([null, null, null]))).toBeNull()
  })

  test('o que falta, a etapa seguinte e a contagem, escritos e falados', () => {
    expect(faltaNaTrilha(trilha('x', 0, 3))).toBe('Vamos começar?')
    expect(faltaNaTrilha(trilha('x', 2, 3))).toBe('Falta 1 curso!')
    expect(faltaNaTrilha(trilha('x', 3, 3))).toBe('Você terminou a trilha!')
    expect(
      proximaEtapa({ items: [{ ...learningTrackItem(1), kind: 'library', title: 'Sequências' }] }),
    ).toBe('A seguir: Sequências · biblioteca inteira')
    expect(proximaEtapa({ items: [{ ...learningTrackItem(0), done: true }] })).toBeNull()
    expect(etapasLine(3, 6)).toBe('3 de 6 etapas')
    expect(etapasLine(1, 1)).toBe('1 de 1 etapa')
    // A voz ouve uma frase inteira, com os números por extenso ("0 de 8" saía embolado).
    expect(etapasFalada(0, 8)).toBe('Esta trilha tem oito etapas. Você ainda não começou.')
    expect(etapasFalada(2, 8)).toBe('Você já fez duas de oito etapas.')
    expect(etapasFalada(21, 32)).toBe('Você já fez vinte e uma de trinta e duas etapas.')
    expect(etapasFalada(8, 8)).toBe('Você fez todas as oito etapas.')
    expect(etapasFalada(0, 1)).toBe('Esta trilha tem uma etapa.')
    expect(etapasFalada(0, 0)).toBe('')
  })

  test('cada matéria tem a sua cor e vizinhas não repetem', () => {
    const areas = ['criacao-de-jogos', 'matematica', 'computacao', 'arte'].map((areaSlug) => ({
      areaSlug,
    }))
    expect(new Set(coresDasTrilhas(areas)).size).toBe(areas.length)
    expect(areaDaTrilha('digitacao').cor).toBe('teal')
    expect(areaDaTrilha('materia-nova').cor).toBe('azul')
  })

  test('com tudo feito, o botão abre o caminho; senão, a próxima etapa', () => {
    expect(hrefDaTrilha(trilha('t', 3, 3))).toBe('/trilhas/t')
    expect(hrefDaTrilha(trilha('t', 1, 3))).toContain('/cursos/curso-1')
  })

  test('para onde o pedido da escola abre em casa', () => {
    const [aberta, naSala] = [true, false].map(
      (mayContinueAtHome) =>
        ({
          kind: 'biblioteca_atividade',
          contentId: ID(2),
          contentRevisionId: ID(3),
          parentId: ID(4),
          mayContinueAtHome,
        }) as Parameters<typeof schoolHomeHref>[0],
    )
    if (!aberta || !naSala) throw new Error('sem pedidos')
    const aula = { ...aberta, kind: 'jornada_aula' as const }
    const cursos = new Map([[ID(4), 'a-chave-do-farol']])
    expect(schoolHomeHref(aula, cursos)).toBe(`/cursos/a-chave-do-farol/aulas/${ID(2)}`)
    expect(schoolHomeHref(aula, new Map())).toBeNull()
    expect(schoolHomeHref(naSala, new Map())).toBeNull()
    expect(schoolHomeHref(aberta, new Map())).toBe(
      `/bibliotecas/atividade/${ID(2)}?revisao=${ID(3)}&biblioteca=${ID(4)}`,
    )
    expect(diaDoPrazo('2027-03-16')).toBe('terça')
  })
})

describe('Aprender', () => {
  for (const faixa of AGE_BANDS)
    test(`${faixa}: a trilha de agora, os pedidos, as outras, o desafio e o que rever`, () => {
      const view = aprender(faixa, 'pedidos')
      const ordem = titulos(view)
      const onde = (parte: RegExp) => ordem.findIndex((titulo) => parte.test(titulo))
      const partes = [
        onde(/Guarda-estrelas/),
        onde(/^Para fazer/),
        onde(/^(Mais|Outras) trilhas/),
        ...(faixa === 'realizador' ? [] : [onde(/desafio|^Criação de Jogos/i)]),
      ]
      expect(partes.every((posicao) => posicao >= 0)).toBe(true)
      expect(partes).toEqual([...partes].sort((a, b) => a - b))
      expect(view.queryByText('Para relembrar') !== null).toBe(faixa !== 'faisca')
      // Um só botão amarelo: o que segue a trilha, direto na etapa de agora.
      expect(amarelos(view)).toHaveLength(1)
      expect(amarelos(view)[0]?.getAttribute('href')).toContain('/cursos/curso-4')
      expect(botaoDentroDeLink(view)).toBe(0)
      // O nome da trilha sem a faixa, que é a da própria pessoa.
      expect(view.queryByRole('heading', { name: /Matemática ·/ }) === null).toBe(true)
      expect(view.queryByText(/Missões|Liga|Para o adulto/) === null).toBe(true)
    })

  test('Faísca e Explorador: um convite só para os desafios; depois, um por trilha', () => {
    const faisca = aprender('faisca', 'cheia')
    expect(faisca.getByRole('link', { name: 'Tentar' }).getAttribute('href')).toBe(
      '/trilhas/desafio',
    )
    expect(faisca.queryByText(/XP|faixa/i) === null).toBe(true)
    faisca.unmount()
    const construtor = aprender('construtor', 'cheia')
    expect(construtor.getByText('Desafio · faixa Inventor')).toBeTruthy()
    expect(construtor.getByText('XP em dobro')).toBeTruthy()
    expect(
      construtor
        .getByRole('link', { name: 'Começar o desafio de Criação de Jogos' })
        .getAttribute('href'),
    ).toBe(`/trilhas/desafio?trilha=${ID(110)}`)
  })

  test('até o Explorador o cartão abre a trilha e depois o resumo e o botão têm destinos próprios', () => {
    const crianca = aprender('explorador', 'cheia')
    expect(crianca.container.querySelectorAll(`a[href="/trilhas/${ID(101)}"]`)).toHaveLength(1)
    crianca.unmount()
    const inventor = aprender('inventor', 'cheia')
    const resumo = inventor.getByRole('link', { name: 'Matemática' })
    expect(resumo.getAttribute('href')).toBe(`/trilhas/${ID(101)}`)
    expect(resumo.querySelector('h3')?.textContent).toBe('Matemática')
    expect(resumo.querySelector('.kz-apoio')).toBeTruthy()
    expect(resumo.querySelector('a, button')).toBeNull()
    expect(
      inventor.getByRole('link', { name: 'Continuar: Matemática' }).getAttribute('href'),
    ).toContain('/cursos/')
  })

  test('tudo feito: comemora e o botão diz "Rever"', () => {
    const view = aprender('faisca', 'pronto')
    expect(view.getByText('Você terminou a trilha!')).toBeTruthy()
    expect(amarelos(view)[0]?.textContent).toContain('Rever')
  })

  test('sem trilha: o Zappy dormindo e o caminho para criar', () => {
    for (const faixa of ['faisca', 'realizador'] as const) {
      const view = aprender(faixa, 'sem')
      expect(view.getByRole('heading', { name: 'Logo chegam trilhas novas' })).toBeTruthy()
      expect(amarelos(view).map((a) => a.getAttribute('href'))).toEqual(['/criar'])
      view.unmount()
    }
  })

  test('curso só aparece dentro de trilha: nada de "Para todas as idades" nem curso solto', () => {
    const base = trilhasDa('construtor')
    const view = aprender('construtor', 'cheia', {
      trilhas: {
        ...base,
        free: [{ ...trilha('livre', 1, 3), name: 'Jornada para todas as idades', ageBand: null }],
        allAges: [{ ...learningTrackItem(1), title: 'Curso solto para todos' }],
      },
    })
    expect(view.getByRole('heading', { name: 'Jornada para todas as idades' })).toBeTruthy()
    expect(view.queryByText('Curso solto para todos') === null).toBe(true)
  })

  test('"Como aprender" abre e fecha, do Arquiteto em diante', () => {
    const view = renderNaFaixa('visionario')(<ComoAprender faixa="visionario" />)
    expect(view.container.querySelector('details')?.open).toBe(true)
    expect(view.container.querySelectorAll('li')).toHaveLength(3)
    expect(
      view.getByRole('link', { name: 'Ver exemplos e pedir ajuda' }).getAttribute('href'),
    ).toBe('/como-fazer')
    view.unmount()
    const inventor = aprender('inventor', 'cheia')
    expect(inventor.container.querySelector('details') === null).toBe(true)
  })
})

describe('Para fazer', () => {
  test('Faísca oferece ajuda sem abrir o pedido exclusivo da escola', () => {
    const view = paraFazer('faisca')
    expect(view.queryByRole('link', { name: /A vila dos comandos/ })).toBeNull()
    fireEvent.click(view.getByRole('button', { name: 'Me ajuda: A vila dos comandos' }))
    expect(view.getByText('Este pedido não abre agora')).toBeTruthy()
    expect(view.getByRole('button', { name: 'Chamar um adulto' })).toBeTruthy()
    fireEvent.click(view.getByRole('button', { name: 'Voltar' }))
    expect(view.queryByText('Este pedido não abre agora')).toBeNull()
  })
  test('da escola, da família e o que começou; o que é só da escola não abre', () => {
    const view = paraFazer('construtor')
    expect(titulos(view).slice(0, 3)).toEqual(['Da escola', 'Da família', 'Continuar'])
    expect(view.getAllByText(/Professora Ana, 4º ano B/)).toHaveLength(2)
    expect(view.getByText('1 recado novo')).toBeTruthy()
    expect(view.getByText('Fazer na escola')).toBeTruthy()
    expect(view.queryByRole('link', { name: /A vila dos comandos/ }) === null).toBe(true)
    expect(view.getByRole('link', { name: 'Começar: Contar e comparar' })).toBeTruthy()
    expect(amarelos(view)).toHaveLength(1)
  })

  test('só o Explorador vê o que terminou', () => {
    const explorador = paraFazer('explorador')
    expect(titulos(explorador)).toContain('Você já fez')
    expect(explorador.getByRole('link', { name: 'Rever: O peixe vai e volta' })).toBeTruthy()
    explorador.unmount()
    expect(titulos(paraFazer('construtor'))).not.toContain('Você já fez')
  })

  test('Realizador: "Da turma", "Fazer em sala" e nunca "Da família"', () => {
    const view = paraFazer('realizador')
    expect(titulos(view)[0]).toBe('Da turma')
    expect(view.getByText('Fazer em sala')).toBeTruthy()
    expect(view.queryByText(/família/) === null).toBe(true)
  })

  test('sem pedido nenhum, o caminho é a trilha; e no Aprender a parte some', () => {
    const vazio = composeParaFazer({
      school: [],
      suggestions: [],
      attempts: [],
      withFamily: true,
    })
    const pequena = paraFazer('faisca', vazio)
    expect(pequena.getByRole('heading', { name: 'Você já fez tudo!' })).toBeTruthy()
    expect(pequena.getByRole('link', { name: 'Ver minha trilha' }).getAttribute('href')).toBe(
      '/trilhas',
    )
    expect(pequena.queryByText('Criar do meu jeito')).toBeNull()
    pequena.unmount()
    const explorador = paraFazer('explorador', vazio)
    expect(explorador.getByRole('link', { name: 'Criar do meu jeito' }).getAttribute('href')).toBe(
      '/criar',
    )
    explorador.unmount()
    const view = paraFazer('arquiteto', vazio)
    expect(view.getByRole('heading', { name: 'Nada para fazer agora' })).toBeTruthy()
    expect(amarelos(view).map((a) => a.getAttribute('href'))).toEqual(['/trilhas'])
    view.unmount()
    const noAprender = aprender('arquiteto', 'cheia', { paraFazer: vazio })
    expect(titulos(noAprender)).not.toContain('Para fazer')
  })

  test('Faísca mostra a falha da página só se nenhuma atividade chegou', () => {
    const erro = paraFazer('faisca', paraFazerDe('faisca', 'falhou'))
    expect(erro.getByRole('alert').textContent).toContain('Os pedidos não vieram agora')
    expect(erro.getByRole('button', { name: 'Chamar um adulto' })).toBeTruthy()
    expect(erro.queryByText('Você já fez tudo!')).toBeNull()
    erro.unmount()
    const parcial = paraFazer('faisca', paraFazerDe('faisca', 'faltou'))
    expect(parcial.getByRole('alert').textContent).toContain(
      'Os pedidos da escola não vieram agora',
    )
    expect(parcial.getByText('O sapo e o robô')).toBeTruthy()
  })

  test('a parte que não veio diz isso, e o resto continua', () => {
    const view = paraFazer('inventor', paraFazerDe('inventor', 'faltou'))
    expect(view.getByText('Os pedidos da escola não vieram agora')).toBeTruthy()
    expect(view.getByText('O que você já fez continua guardado.')).toBeTruthy()
    expect(view.queryByText(/Comece pelo que tem data/)).toBeNull()
    expect(view.getByRole('link', { name: 'Continuar: O robô e o foguete' })).toBeTruthy()
  })

  test('no Aprender: até três, dois no Explorador, com "Ver tudo"', () => {
    const quantos = (faixa: AgeBand) => {
      const view = aprender(faixa, 'pedidos')
      const parte = view.container.querySelector('section[aria-labelledby="aprender-para-fazer"]')
      const n = parte?.querySelectorAll('li').length
      expect(parte?.querySelector('a[href="/atividades"]')?.textContent).toContain('Ver tudo')
      view.unmount()
      return n
    }
    expect(quantos('faisca')).toBe(3)
    expect(quantos('explorador')).toBe(2)
  })
})
