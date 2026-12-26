import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup as html } from 'react-dom/server'
import {
  BarraDoJogo,
  ContaDoMapa,
  LugarDoJogo,
  Palco,
  ParaOAdulto,
  PeDoJogo,
  Rodadas,
  TelaDoJogo,
  TelaDoMapa,
} from '../../src/kids/jogo'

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
