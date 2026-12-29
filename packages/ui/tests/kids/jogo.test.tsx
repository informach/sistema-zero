import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup as html } from 'react-dom/server'
import { Balao, Placa } from '../../src/kids'
import {
  AberturaDoJogo,
  BarraDoJogo,
  ContaDoMapa,
  LugarDoJogo,
  NomesDasRodadas,
  Palco,
  ParaOAdulto,
  PeDoJogo,
  Rodadas,
  TelaDoJogo,
  TelaDoMapa,
  Telinha,
} from '../../src/kids/jogo'
import { alternativasDoJogo } from '../../src/kids/moldura'

describe('a tela do jogo', () => {
  test('barra, fala, palco e pé, nesta ordem', () => {
    const tela = html(
      <TelaDoJogo barra={<i>barra</i>} fala={<i>fala</i>} pe={<i>pe</i>}>
        <i>palco</i>
      </TelaDoJogo>,
    )
    const ordem = ['barra', 'fala', 'palco', 'pe'].map((nome) => tela.indexOf(`<i>${nome}</i>`))
    expect(ordem).toEqual([...ordem].sort((a, b) => a - b))
    expect(ordem[0]).toBeGreaterThan(-1)
    // Nos jogos o Ouvir aparece em todas as faixas.
    expect(tela).toContain('data-ouvir="sempre"')
  })

  test('cada estrela diz a rodada dela e leva até lá', () => {
    const tela = html(
      <Rodadas
        feitas={[true, false, false]}
        agora={2}
        abrir={(rodada) => ({ 'data-go': `rodada:${rodada}` })}
      />,
    )
    expect(tela).toContain('Rodada 2 de 3')
    expect(tela).toContain('aria-label="Rodada 1, com estrela"')
    expect(tela).toMatch(/data-go="rodada:2"[^>]*aria-current="step"/)
    // Sem para onde ir, as estrelas só mostram.
    expect(html(<Rodadas feitas={[true, false, false]} />)).not.toContain('<button')
  })

  test('no desafio final cada parte é uma história, com o número no lugar da estrela', () => {
    const tela = html(
      <Rodadas
        historias
        feitas={[true, false, false]}
        agora={2}
        abrir={(historia) => ({ 'data-go': `historia:${historia}` })}
      />,
    )
    expect(tela).toContain('História 2 de 3')
    expect(tela).toContain('aria-label="História 1, pronta"')
    expect(tela).not.toContain('kz-estrela')
    expect(html(<Rodadas historias feitas={[true, false, false]} />)).toContain(
      'aria-label="1 de 3 histórias prontas"',
    )
  })

  test('Ver exemplo aparece uma vez na barra e uma vez no pé: a largura escolhe', () => {
    const apoio = (lugar: 'barra' | 'pe') => (lugar === 'pe' ? 'Exemplo' : 'Ver exemplo')
    expect(html(<BarraDoJogo voltar={null} placa={null} rodadas={null} apoio={apoio} />)).toContain(
      '<span class="kz-jogo__na-barra">Ver exemplo</span>',
    )
    expect(html(<PeDoJogo apoio={apoio} />)).toContain(
      '<span class="kz-jogo__no-pe">Exemplo</span>',
    )
  })

  test('no Realizador o botão do adulto é o registro da própria pessoa', () => {
    expect(html(<ParaOAdulto />)).toContain('aria-label="Para o adulto"')
    expect(html(<ParaOAdulto registro />)).toContain('aria-label="Meu registro"')
    // Na abertura da Faísca há lugar para a palavra.
    expect(html(<ParaOAdulto />)).not.toContain('data-com-palavra')
    expect(html(<ParaOAdulto comPalavra />)).toContain('data-com-palavra')
  })

  test('a placa pode levar o número da parada, e o balão, a história antes da pergunta', () => {
    expect(html(<Placa nome="Mercadinho" numero={2} />)).toMatch(/kz-placa__numero">2<.*Mercadinho/)
    expect(html(<Placa nome="Mercadinho" />)).not.toContain('kz-placa__numero')
    const fala = html(
      <Balao figura={null} antes="Chegaram mais dois sapos.">
        Quantos são?
      </Balao>,
    )
    expect(fala.indexOf('Chegaram')).toBeLessThan(fala.indexOf('Quantos'))
  })

  test('o lugar desenhado atrás não é lido', () => {
    expect(html(<Palco lugar="feira">peças</Palco>)).toMatch(
      /kz-palco__lugar"[^>]*aria-hidden="true"/,
    )
    expect(html(<LugarDoJogo materia="Matemática" faixa="Construtor" nivel="Básico" />)).toBe(
      'Matemática<span class="kz-placa__faixa"> · Construtor</span> · Básico',
    )
  })
})

describe('a tela do mapa', () => {
  test('a conta some quando as estrelas não vieram, em vez de zerar', () => {
    expect(html(<ContaDoMapa materia="Matemática" estrelas={37} total={96} />)).toContain(
      'aria-label="37 de 96 estrelas"',
    )
    const semConta = html(
      <ContaDoMapa
        materia="Matemática"
        estrelas={null}
        total={96}
        finais={{ feitos: 2, total: 25 }}
      />,
    )
    expect(semConta).not.toContain('estrelas"')
    expect(semConta).not.toContain('desafios finais')
  })

  test('o alto só tem a segunda linha quando há o que pôr nela', () => {
    const linhas = (tela: string) => tela.split('kz-alto-do-mapa"')[1]?.split('mapa aqui')[0] ?? ''
    const comum = { materia: 'financas', barra: null, convite: <a href="/x">Continuar</a> } as const
    expect(
      linhas(html(<TelaDoMapa {...comum}>mapa aqui</TelaDoMapa>)).match(/<div>/g),
    ).toHaveLength(1)
    expect(
      linhas(
        html(
          <TelaDoMapa {...comum} linhas={[[null], [<b key="x">x</b>]]}>
            mapa aqui
          </TelaDoMapa>,
        ),
      ).match(/<div>/g),
    ).toHaveLength(2)
  })
})

describe('a abertura do jogo', () => {
  const abertura = (chamando: boolean) =>
    html(
      <AberturaDoJogo
        convite={<i>convite</i>}
        telinha={<i>telinha</i>}
        acao={<button type="button">Vamos!</button>}
        mao={<i>mão</i>}
        chamando={chamando}
      >
        <i>rodadas</i>
      </AberturaDoJogo>,
    )

  test('o botão vem depois da telinha e só chama quando ela acaba', () => {
    const antes = abertura(false)
    expect(antes.indexOf('Vamos!')).toBeGreaterThan(antes.indexOf('telinha</i>'))
    expect(antes).not.toContain('data-chamando')
    expect(antes).not.toContain('<i>mão</i>')
    const depois = abertura(true)
    expect(depois).toContain('data-chamando')
    expect(depois).toMatch(/kz-abertura__mao" aria-hidden="true"><i>mão<\/i>/)
  })

  test('a telinha tem nome e Ver de novo', () => {
    const tela = html(
      <Telinha legenda="Toque no ninho." deNovo={() => undefined}>
        <i>jogo</i>
      </Telinha>,
    )
    expect(tela).toContain('aria-label="Veja como joga"')
    expect(tela).toContain('Ver de novo')
    expect(tela).toContain('Toque no ninho.')
  })

  test('ao voltar, a lista mostra as rodadas feitas e onde a pessoa parou', () => {
    const nomes = ['Dois sacos', 'Melões', 'Três bolas']
    const nova = html(<NomesDasRodadas nomes={nomes} />)
    expect(nova).not.toContain('Feita')
    expect(nova).not.toContain('Você parou aqui')
    const volta = html(<NomesDasRodadas nomes={nomes} feitas={[true, false, false]} />)
    expect(volta.match(/Feita/g)).toHaveLength(1)
    expect(volta).toMatch(/Melões<\/b><span class="kz-apoio">Você parou aqui/)
  })
})

test('as alternativas da rodada mantêm letras, ações e seleção ao virar HTML', () => {
  const tela = alternativasDoJogo(
    'Quanto sobrou?',
    ['R$ 10', 'R$ 20', 'Menos de R$ 5'],
    1,
    (indice) => `why:${indice}`,
    'choices',
  )
  expect(tela).toContain('aria-label="Quanto sobrou?"')
  expect(tela).toContain('aria-label="B: R$ 20"')
  expect(tela.match(/aria-pressed="true"/g)).toHaveLength(1)
  expect(tela.match(/kz-alternativa__letra/g)).toHaveLength(3)
  expect(tela.match(/data-do="why:\d"/g)).toEqual([
    'data-do="why:0"',
    'data-do="why:1"',
    'data-do="why:2"',
  ])
})
