import { afterEach, describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { cleanup, fireEvent } from '@testing-library/react'
import { Ajuda } from '../src/components/kids/ajuda/ajuda'
import { Explicacao, type PassoDaAjuda } from '../src/components/kids/ajuda/explicacao'
import { ExplicacoesDoAssunto } from '../src/components/kids/ajuda/explicacoes'
import { sobreAFerramenta } from '../src/components/kids/ajuda/ferramenta'
import { backToSection, HELP_NAV, NAV_ITEMS } from '../src/components/kids/nav'
import { nomeDoAssunto } from '../src/lib/ajuda'
import { dicasDaFaixa } from '../src/lib/dicas-de-uso'
import { COLECOES, colecao, EXPLICACOES } from './support/ajuda'
import { renderNaFaixa } from './support/plataforma'

afterEach(cleanup)

/**
 * O que a biblioteca de ajuda PROMETE e não pode regredir:
 * 1. o aviso da ferramenta é FACTUAL: sem oferta, sem pedir para comprar, sem "peça para os seus
 *    pais"; liberada = o botão que abre, não liberada = frase e só;
 * 2. a busca leva à explicação exata, e sem resposta oferece a equipe;
 * 3. do Explorador em diante, toda explicação termina com o caminho para a equipe;
 * 4. as páginas do `/como-fazer` NÃO tocam em progresso, conclusão nem matrícula.
 */
describe('o que se diz da ferramenta', () => {
  const frase = (...dados: Parameters<typeof sobreAFerramenta>) => {
    const dela = sobreAFerramenta(...dados)
    return dela && !dela.abre ? `${dela.oQueHouve} ${dela.frase}` : dela
  }

  it('liberada, abre', () => {
    expect(sobreAFerramenta('pinta', { state: 'available', opensAt: null })).toEqual({
      abre: true,
      tool: 'pinta',
    })
  })

  it('não incluída no perfil: frase factual, sem pitch', () => {
    const texto = frase('pinta', { state: 'not-included', opensAt: null })
    expect(texto).toContain('ainda não está liberado neste perfil')
    expect(texto).toContain('ler o passo a passo mesmo assim')
    expect(texto).not.toMatch(/Comunidade dos Criadores|assin|compr|pai|mãe|responsável/i)
  })

  it('chega numa próxima faixa: a faixa pelo nome, e só quando a política a oferece', () => {
    expect(frase('molda', { state: 'band-locked', opensAt: 'construtor' })).toContain(
      'O Molda chega na faixa Construtor.',
    )
    const semFaixa = frase('pensa', { state: 'band-locked', opensAt: null })
    expect(semFaixa).toContain('ainda não está liberado neste perfil')
    expect(semFaixa).not.toContain('chega na faixa')
  })

  it.each([
    'empty',
    'unavailable',
  ] as const)('Estúdio conquistado com currículo %s: não promete abrir', (studioCurriculum) => {
    const texto = frase('estudio-completo', {
      state: 'available',
      opensAt: null,
      studioCurriculum,
    })
    expect(texto).toContain('O Estúdio já faz parte das suas ferramentas')
    expect(texto).toContain(
      studioCurriculum === 'empty' ? 'blocos para criar vêm' : 'Não foi possível consultar',
    )
  })

  it('consulta que falhou não diz nada (um soluço de rede não tira ferramenta)', () => {
    expect(sobreAFerramenta('pensa', { state: 'unavailable', opensAt: null })).toBeNull()
    expect(sobreAFerramenta('pensa', null)).toBeNull()
    expect(sobreAFerramenta(undefined, null)).toBeNull()
  })
})

const abrir = (faixa: AgeBand, props: Partial<Parameters<typeof Ajuda>[0]> = {}) =>
  renderNaFaixa(faixa)(
    <Ajuda
      titulo="Como fazer"
      frase="Procure a parte que precisa resolver."
      collections={COLECOES}
      tutorials={EXPLICACOES}
      {...props}
    />,
  )
type Tela = ReturnType<typeof abrir>
const buscar = (view: Tela, value: string) =>
  fireEvent.change(view.getByLabelText('O que você quer fazer?'), { target: { value } })
const sumiu = (view: Tela, texto: string) => expect(view.queryByText(texto) === null).toBe(true)

describe('a primeira página', () => {
  it('do Construtor em diante: a busca, os assuntos com a contagem e a equipe', () => {
    const view = abrir('construtor')
    const jogo = view.getByRole('link', { name: /Fazer um jogo/ })
    expect(jogo.getAttribute('href')).toBe('/como-fazer/colecao/jogo')
    expect(jogo.textContent).toContain('12 tutoriais')
    expect(view.getByRole('link', { name: /Ter uma ideia/ }).textContent).toContain('1 tutorial')
    expect(view.getByRole('link', { name: 'Falar com a equipe' }).getAttribute('href')).toBe(
      '/recados',
    )
    sumiu(view, 'Precisa de alguém?')
    sumiu(view, 'Veja como se faz')
  })

  it('até o Explorador: gente primeiro, e o assunto nas palavras da criança', () => {
    const explorador = abrir('explorador')
    expect(explorador.getByRole('button', { name: 'Chamar um adulto' })).toBeTruthy()
    expect(explorador.getByRole('link', { name: 'Falar com a equipe' })).toBeTruthy()
    expect(explorador.getByRole('link', { name: 'Meu jogo' })).toBeTruthy()
    expect(explorador.getByRole('heading', { name: 'Veja como se faz' })).toBeTruthy()
    sumiu(explorador, 'Não achou o que precisava?')
    cleanup()
    const faisca = abrir('faisca')
    expect(faisca.getByRole('button', { name: 'Chamar um adulto' })).toBeTruthy()
    expect(faisca.queryByLabelText('O que você quer fazer?') === null).toBe(true)
    sumiu(faisca, 'Falar com a equipe')
    expect(faisca.getByRole('link', { name: 'Brincar nas ilhas' }).getAttribute('href')).toBe(
      '/como-fazer?dica=brincar-nas-ilhas',
    )
  })

  it('as dicas de uso aparecem no Realizador', () => {
    expect(
      abrir('realizador')
        .getByRole('link', { name: /simulado de Matemática/ })
        .getAttribute('href'),
    ).toBe('/como-fazer?dica=simulado-de-matematica')
    cleanup()
    sumiu(abrir('visionario'), 'Dicas para o que você está fazendo')
  })

  it('sem nenhum assunto: a equipe continua por perto', () => {
    const view = abrir('arquiteto', { collections: [], tutorials: [] })
    expect(view.getByText('Os primeiros tutoriais estão a caminho')).toBeTruthy()
    expect(view.getByRole('link', { name: 'Falar com a equipe' })).toBeTruthy()
  })
})

describe('procurar', () => {
  for (const [faixa, termo] of [
    ['construtor', 'regra'],
    ['inventor', 'hipotese'],
  ] as const) {
    it(`${faixa}: mostra a orientação da trilha na ajuda e encontra os passos mesmo sem tutoriais`, () => {
      const view = abrir(faixa, { tutorials: [] })
      const link = () => view.getByRole('link', { name: /Como aprender nesta trilha/ })
      const href = '/como-fazer?dica=aprender-na-trilha'
      expect(link().getAttribute('href')).toBe(href)
      expect(dicasDaFaixa(faixa).find((d) => d.id === 'aprender-na-trilha')?.passos).toHaveLength(3)
      for (const q of ['trilha', termo]) {
        buscar(view, q)
        expect(link().getAttribute('href')).toBe(href)
        expect(view.getByRole('status').textContent).toBe('1 explicação')
      }
    })
  }

  it('"pre visualizacao" e "prévia" abrem a explicação exata, e dizem o assunto dela', () => {
    const view = abrir('construtor')
    for (const palavra of ['pre visualizacao', 'prévia']) {
      buscar(view, palavra)
      const link = view.getByRole('link', { name: /Como ver meu jogo na Pré-visualização/ })
      expect(link.getAttribute('href')).toBe('/como-fazer/ver-o-jogo')
      expect(link.textContent).toContain('Em Fazer um jogo')
      expect(view.getByRole('status').textContent).toBe('1 explicação')
    }
    sumiu(view, 'Ou escolha por assunto')
  })

  it('sem resposta oferece a equipe; "Ver os assuntos" volta; uma letra não busca', () => {
    const view = abrir('explorador')
    buscar(view, 'foguete')
    expect(view.getByText('Não achei essa resposta')).toBeTruthy()
    expect(view.getByRole('link', { name: 'Perguntar para a equipe' }).getAttribute('href')).toBe(
      '/recados',
    )
    fireEvent.click(view.getByRole('button', { name: 'Ver os assuntos' }))
    expect(view.getByRole('link', { name: 'Meu jogo' })).toBeTruthy()
    buscar(view, 'c')
    expect(view.getByRole('link', { name: 'Meu jogo' })).toBeTruthy()
  })

  it('no Explorador a caixa sobe para o alto sem tirar o foco de quem escreve', () => {
    const view = abrir('explorador')
    const campo = view.getByLabelText('O que você quer fazer?')
    campo.focus()
    buscar(view, 'balde')
    expect(view.getByLabelText('O que você quer fazer?') === campo).toBe(true)
    expect(document.activeElement === campo).toBe(true)
    expect(view.getByRole('link', { name: 'Pintar com o balde' })).toBeTruthy()
  })

  it('a seta para baixo leva ao primeiro resultado, e Esc limpa', () => {
    const view = abrir('construtor')
    const campo = view.getByLabelText('O que você quer fazer?') as HTMLInputElement
    buscar(view, 'formas')
    fireEvent.keyDown(campo, { key: 'ArrowDown' })
    expect(document.activeElement?.getAttribute('href')).toBe('/como-fazer/formas')
    fireEvent.keyDown(campo, { key: 'Escape' })
    expect(campo.value).toBe('')
  })
})

describe('um assunto', () => {
  const doDesenho = EXPLICACOES.filter(({ collectionId }) => collectionId === 'desenhar')
  const links = (view: Tela) => view.getAllByRole('link').length

  it('no Explorador vêm seis por vez; nas outras, todas', () => {
    const explorador = renderNaFaixa('explorador')(<ExplicacoesDoAssunto itens={doDesenho} />)
    expect(links(explorador)).toBe(6)
    fireEvent.click(explorador.getByRole('button', { name: 'Ver mais' }))
    expect(links(explorador)).toBe(7)
    cleanup()
    const construtor = renderNaFaixa('construtor')(<ExplicacoesDoAssunto itens={doDesenho} />)
    expect(links(construtor)).toBe(7)
    expect(construtor.getByText('Círculos, retângulos e linhas.')).toBeTruthy()
  })

  it('o convite e as ilustrações acompanham a faixa sem trocar a ordem do assunto', () => {
    const itens = EXPLICACOES.filter((t) => ['mover', 'versao', 'usar-num-jogo'].includes(t.slug))
    for (const faixa of [
      'faisca',
      'explorador',
      'construtor',
      'inventor',
      'arquiteto',
      'visionario',
      'realizador',
    ] as const) {
      const view = renderNaFaixa(faixa)(<ExplicacoesDoAssunto itens={itens} />)
      const crianca = faixa === 'faisca' || faixa === 'explorador'
      if (crianca)
        expect(
          view.getByText(
            faixa === 'faisca' ? 'Qual você quer ver?' : 'Toque no que você quer fazer.',
          ),
        ).toBeTruthy()
      const capas = [...view.container.querySelectorAll('img[src*="/ilustra/explorador/d-"]')].map(
        (img) => img.getAttribute('src')?.split('/').pop(),
      )
      expect(capas).toEqual(
        crianca
          ? ['d-gato.svg', 'd-monstro.svg', 'd-estrela.svg']
          : ['d-gatoheroi.svg', 'd-slime.svg', 'd-fase.svg'],
      )
      cleanup()
    }
  })

  it('vazio: na Faísca, um adulto; nas outras, os assuntos', () => {
    const faisca = renderNaFaixa('faisca')(<ExplicacoesDoAssunto itens={[]} />)
    expect(faisca.getByText('Esta ajuda ainda não chegou')).toBeTruthy()
    expect(faisca.getByRole('button', { name: 'Chamar um adulto' })).toBeTruthy()
    cleanup()
    const inventor = renderNaFaixa('inventor')(<ExplicacoesDoAssunto itens={[]} />)
    expect(inventor.getByRole('link', { name: 'Ver os assuntos' }).getAttribute('href')).toBe(
      '/como-fazer',
    )
  })

  it('a página usa o mesmo nome do bloco que a pessoa tocou', () => {
    const jogo = colecao('jogo', 'Fazer um jogo', { tone: 'estudio' })
    expect(nomeDoAssunto([jogo], jogo, 'explorador')).toBe('Meu jogo')
    expect(nomeDoAssunto([jogo], jogo, 'construtor')).toBe('Fazer um jogo')
  })
})

describe('uma explicação', () => {
  const PASSOS: PassoDaAjuda[] = ['Escolha o balde.', 'Escolha a cor.', 'Toque no desenho.'].map(
    (titulo) => ({ id: titulo, titulo, fala: '', figura: null }),
  )
  const explicar = (faixa: AgeBand, props: Partial<Parameters<typeof Explicacao>[0]> = {}) =>
    renderNaFaixa(faixa)(
      <Explicacao
        titulo="Pintar com o balde"
        resumo="Preencha uma parte de uma vez."
        voltar={{ href: '/como-fazer/colecao/desenhar', label: 'Voltar para Desenhar' }}
        ferramenta={{ abre: true, tool: 'pinta' }}
        passos={PASSOS}
        vejaTambem={EXPLICACOES.slice(1, 3)}
        {...props}
      />,
    )

  it.each([
    'explorador',
    'construtor',
    'inventor',
    'arquiteto',
    'visionario',
    'realizador',
  ] as const)('%s: os passos à vista, a ferramenta, o "Veja também" e a equipe', (faixa) => {
    const view = explicar(faixa)
    for (const { titulo } of PASSOS) expect(view.getByText(titulo)).toBeTruthy()
    expect(view.getByRole('link', { name: 'Abrir o Pinta' }).getAttribute('href')).toBe('/pinta')
    expect(view.getByRole('link', { name: 'Desenhar formas' })).toBeTruthy()
    expect(view.getByRole('heading', { name: 'Ainda tem dúvida?' })).toBeTruthy()
    expect(view.getByRole('link', { name: 'Falar com a equipe' }).getAttribute('href')).toBe(
      '/recados',
    )
  })

  it('Faísca: um passo por tela e, no fim, a vez da criança', () => {
    const view = explicar('faisca')
    expect(view.getByText('Escolha o balde.')).toBeTruthy()
    sumiu(view, 'Escolha a cor.')
    fireEvent.click(view.getByRole('button', { name: 'Próximo' }))
    fireEvent.click(view.getByRole('button', { name: 'Voltar' }))
    expect(view.getByText('Escolha o balde.')).toBeTruthy()
    for (const _ of PASSOS) fireEvent.click(view.getByRole('button', { name: 'Próximo' }))
    expect(view.getByText('Agora é com você!')).toBeTruthy()
    expect(view.getByRole('link', { name: 'Ir desenhar' }).getAttribute('href')).toBe('/pinta')
    fireEvent.click(view.getByRole('button', { name: 'Ver de novo' }))
    expect(view.getByText('Escolha o balde.')).toBeTruthy()
  })

  it('a ferramenta que ainda não abre: o aviso, os passos e nenhum botão para ela', () => {
    const view = explicar('construtor', {
      ferramenta: { abre: false, oQueHouve: 'O Pinta ainda não está liberado.', frase: 'Leia.' },
    })
    expect(view.getByRole('note').textContent).toContain('O Pinta ainda não está liberado.')
    expect(view.queryByRole('link', { name: 'Abrir o Pinta' }) === null).toBe(true)
    expect(view.getByText('Escolha o balde.')).toBeTruthy()
  })
})

describe('a ajuda e a volta', () => {
  it('fica FORA das cinco seções e ganha a setinha pelo mapa', () => {
    expect(NAV_ITEMS.some((item) => item.href === HELP_NAV.href)).toBe(false)
    expect(backToSection('/como-fazer')).toBeNull()
    expect(backToSection('/como-fazer/pinta-camada')).toEqual({
      href: '/como-fazer',
      label: 'Voltar para Como fazer',
    })
    expect(backToSection('/como-fazer/colecao/pinta')?.href).toBe('/como-fazer')
    expect(backToSection('/como-fazerx')).toBeNull()
  })
})

describe('as páginas do Como fazer não tocam em progresso', () => {
  const raiz = join(import.meta.dir, '..', 'src', 'app', '(app)', 'como-fazer')

  it.each([
    'page.tsx',
    'colecao/[slug]/page.tsx',
    '[slug]/page.tsx',
  ])('%s não importa conclusão, progresso, posição, matrícula nem oferta', (arquivo) => {
    const fonte = readFileSync(join(raiz, arquivo), 'utf8')
    for (const proibido of [
      'markLessonComplete',
      'saveVideoPosition',
      'learning-progress',
      'submitQuizAttempt',
      'LessonPlayerProvider',
      'COMUNIDADE_OFERTA_URL',
      'KidsLockedProduct',
    ]) {
      expect(fonte).not.toContain(proibido)
    }
  })
})
