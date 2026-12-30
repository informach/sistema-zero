import { describe, expect, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { Gamepad2 } from 'lucide-react'
import { renderToStaticMarkup as html } from 'react-dom/server'
import {
  ApoiosDaGaleriaContexto,
  EscolhaCurta,
  Escolhas,
  EscolhasPorNivel,
  QualPasso,
} from '../../src/kids'
import {
  AltoDaGaleria,
  ASSUNTO,
  type FerramentaDeCriar,
  frasesDaGaleria,
  Galeria,
  type ItemDaGaleria,
  JanelaCheia,
  JanelaDePasso,
  JanelaDoZappy,
  JanelaNaoCriou,
  PacoteSendoFeito,
  type PropsDaGaleria,
  regrasDaGaleria,
} from '../../src/kids/galeria'

/** A galeria das ferramentas: o que aparece em cada faixa. O toque é provado nas ferramentas. */
const FERRAMENTAS = Object.keys(ASSUNTO) as FerramentaDeCriar[]
const nada = () => {}
const item = (id: string, nome: string, resto: Partial<ItemDaGaleria> = {}): ItemDaGaleria => ({
  id,
  nome,
  updatedAt: Date.now(),
  figura: <i data-figura={id} />,
  tema: 'personagem',
  ...resto,
})
const ITENS = [item('a', 'Dragão'), item('b', 'Castelo')]

function galeria(
  faixa: AgeBand,
  props: Partial<PropsDaGaleria> = {},
  ferramenta: FerramentaDeCriar = 'pinta',
) {
  return html(
    <Galeria
      ferramenta={ferramenta}
      faixa={faixa}
      alto={null}
      itens={ITENS}
      falhou={false}
      aoTentar={nada}
      comecos={[
        {
          id: 'novo',
          icone: Gamepad2,
          nome: 'Desenhar',
          frase: 'Um personagem',
          arte: null,
          aoEscolher: nada,
        },
      ]}
      aoComecar={nada}
      nomesEmUso={new Set()}
      aoAbrir={nada}
      aoRenomear={async () => {}}
      aoCopiar={async () => null}
      aoTirar={async () => {}}
      {...props}
    />,
  )
}
const quantas = (texto: string, parte: string) => texto.split(parte).length - 1

describe('A galeria nas sete faixas', () => {
  test('todas mostram as criações, com nome no botão de abrir', () => {
    for (const faixa of AGE_BANDS) {
      const tela = galeria(faixa)
      expect([faixa, tela.includes('Abrir Dragão') || tela.includes('Abrir: Dragão')]).toEqual([
        faixa,
        true,
      ])
      expect([faixa, tela.includes(`data-band="${faixa}"`)]).toEqual([faixa, true])
    }
  })

  test('no máximo um botão amarelo por tela', () => {
    for (const ferramenta of FERRAMENTAS)
      for (const faixa of AGE_BANDS)
        for (const itens of [ITENS, []])
          expect([
            ferramenta,
            faixa,
            quantas(galeria(faixa, { itens }, ferramenta), 'kz-botao--seguir') <= 1,
          ]).toEqual([ferramenta, faixa, true])
  })

  test('até o Explorador há "Continuar" e os começos; depois, o botão de criar', () => {
    for (const faixa of ['faisca', 'explorador'] as const) {
      const tela = galeria(faixa)
      expect([faixa, tela.includes('Continuar'), tela.includes('Desenhar')]).toEqual([
        faixa,
        true,
        true,
      ])
      expect(tela).not.toContain('Novo projeto')
    }
    expect(galeria('construtor')).toContain('Novo projeto')
    expect(galeria('arquiteto')).toContain('Criar novo')
    expect(galeria('arquiteto')).not.toContain('Continuar')
  })

  test('tabela no Construtor e no Inventor, cartões nas outras', () => {
    for (const faixa of AGE_BANDS)
      expect([faixa, galeria(faixa).includes('<table')]).toEqual([
        faixa,
        faixa === 'construtor' || faixa === 'inventor',
      ])
  })

  test('o fone toca sem abrir: na foto dos cartões e do Continuar, e na tabela com a palavra', () => {
    // O Continuar usa a criação mais recente. Duas leituras do relógio podem mudar a ordem.
    const agora = Date.now()
    const itens = [
      item('b', 'Chuva', { updatedAt: agora - 1000, tocar: { tocando: false, aoTocar: nada } }),
      item('a', 'Festa', { updatedAt: agora, tocar: { tocando: true, aoTocar: nada } }),
    ]
    for (const faixa of AGE_BANDS) {
      const tela = galeria(faixa, { itens }, 'sonora')
      const emTabela = faixa === 'construtor' || faixa === 'inventor'
      expect([faixa, quantas(tela, 'aria-label="Ouvir a música Chuva"')]).toEqual([faixa, 1])
      // Na Faísca o Continuar também tem o fone.
      expect([faixa, quantas(tela, 'aria-label="Parar a música Festa"')]).toEqual([
        faixa,
        faixa === 'faisca' ? 2 : 1,
      ])
      expect([faixa, tela.includes('kz-tocar--na-foto')]).toEqual([faixa, !emTabela])
      expect([faixa, tela.includes('>Som<')]).toEqual([faixa, emTabela])
    }
    expect(galeria('arquiteto', {}, 'sonora')).toContain('Mais antigas')
    expect(galeria('arquiteto')).not.toContain('kz-tocar')
  })

  test('a lista que não veio não vira "a primeira vez": tentar de novo e uma saída', () => {
    for (const faixa of AGE_BANDS) {
      const tela = galeria(faixa, { itens: [], falhou: true })
      expect([faixa, tela.includes(frasesDaGaleria('pinta').naoVieram)]).toEqual([faixa, true])
      expect([faixa, quantas(tela, 'Tentar de novo')]).toEqual([faixa, 1])
    }
  })

  test('enquanto carrega, espera; a criação que sumiu leva de volta à galeria', () => {
    expect(galeria('explorador', { itens: null })).toContain('Abrindo os seus desenhos')
    const sumiu = galeria('explorador', { sumiu: { aoEsquecer: nada } })
    expect(sumiu).toContain('Este desenho não está mais aqui')
    expect(sumiu).toContain('Ver meus desenhos')
  })

  test('as criações de um jogo ficam juntas, depois das avulsas', () => {
    const tela = galeria('arquiteto', {
      itens: [
        item('a', 'Dragão', {
          grupo: { id: 'j', nome: 'Do jogo “Nave”', icone: Gamepad2, cor: 'azul' },
        }),
        item('b', 'Castelo'),
      ],
    })
    expect(tela.indexOf('data-figura="b"')).toBeLessThan(tela.indexOf('Do jogo “Nave”'))
    expect(tela.indexOf('Do jogo “Nave”')).toBeLessThan(tela.indexOf('data-figura="a"'))
  })
})

describe('Palavras e regras', () => {
  test('muitas criações: 60 de cada vez do Construtor em diante, seis até o Explorador', () => {
    const itens = Array.from({ length: 61 }, (_, i) => item(`m${i}`, `Modelo ${i}`))
    for (const [faixa, cabem] of [
      ['explorador', 6],
      ['construtor', 60],
      ['realizador', 60],
    ] as const) {
      const tela = galeria(faixa, { itens })
      expect([faixa, quantas(tela, 'Abrir Modelo ')]).toEqual([faixa, cabem])
      expect(tela).toContain('Ver mais')
    }
    expect(galeria('realizador')).not.toContain('Ver mais')
  })

  test('o que não abriu tira o recado da primeira vez, mas deixa começar', () => {
    for (const faixa of ['explorador', 'realizador'] as const) {
      const props = { itens: [], naoAbriram: <p>Estas continuam guardadas</p> }
      const tela = galeria(faixa, props)
      expect(tela).toContain('Estas continuam guardadas')
      const semNada = galeria(faixa, { itens: [] })
      expect(quantas(tela, 'kz-recado--pagina') <= quantas(semNada, 'kz-recado--pagina')).toBe(true)
      expect(quantas(tela, 'kz-balao')).toBe(0)
    }
  })

  test('a ideia é feminina em todas as frases', () => {
    const pensa = frasesDaGaleria('pensa')
    expect([pensa.titulo, pensa.sumiu, pensa.tirou]).toEqual([
      'Minhas ideias',
      'Esta ideia não está mais aqui',
      'Tirei esta ideia daqui.',
    ])
    expect(pensa.guardadas(2, true)).toBe('2 ideias guardadas na sua conta')
    expect(frasesDaGaleria('molda').guardadas(1, false)).toBe('1 criação guardada neste aparelho')
  })

  test('a Faísca não vê a caixa nem a busca, e o Pensa segue sem busca', () => {
    expect(regrasDaGaleria('pinta', 'faisca')).toMatchObject({ caixa: false, busca: null })
    for (const faixa of ['construtor', 'realizador'] as const)
      expect(regrasDaGaleria('pensa', faixa).busca).toBe(null)
  })
})

describe('As escolhas das janelas de criar', () => {
  test('a frase embaixo do nome e o botão da própria opção, fora do botão de escolher', () => {
    const tela = html(
      <Escolhas
        rotulo="Onde vai ser?"
        opcoes={[
          {
            id: 'a',
            texto: 'No palco',
            frase: 'Um jogo 2D',
            acao: <button type="button">Ver</button>,
          },
          { id: 'b', texto: 'Na mesa' },
        ]}
        escolhidas={['a']}
        onEscolher={nada}
      />,
    )
    expect(quantas(tela, 'aria-pressed="true"')).toBe(1)
    expect(tela).toContain('Um jogo 2D')
    expect(tela).toContain('</button><button type="button">Ver</button>')
  })

  test('a escolha curta é um grupo de opções e pode começar sem resposta', () => {
    const tela = html(
      <EscolhaCurta
        titulo="Em que linguagem?"
        opcoes={[
          { id: 'js', nome: 'JavaScript', desligada: true },
          { id: 'py', nome: 'Python' },
        ]}
        escolhida={null}
        onEscolher={nada}
      />,
    )
    expect(tela).toContain('role="radiogroup" aria-label="Em que linguagem?"')
    expect(quantas(tela, 'aria-checked="false"')).toBe(2)
    // Sem resposta, o Tab entra na primeira que dá para escolher.
    expect(quantas(tela, 'tabindex="0"')).toBe(1)
    expect(tela).toMatch(/tabindex="0"[^>]*>Python/)
  })

  test('os níveis dos modelos prontos: um grupo por nível, com uma escolhida só', () => {
    const opcao = (id: string) => ({ id, texto: id })
    const tela = html(
      <EscolhasPorNivel
        niveis={[
          { nome: 'Primeiras formas', opcoes: [opcao('Carro'), opcao('Árvore')] },
          { nome: 'Cores', opcoes: [opcao('Casa')] },
        ]}
        escolhida="Casa"
        onEscolher={nada}
      />,
    )
    expect(quantas(tela, '<h3')).toBe(2)
    expect(quantas(tela, 'aria-pressed="true"')).toBe(1)
    expect(quantas(tela, 'aria-label="Primeiras formas"')).toBe(1)
  })

  test('em que passo a pessoa está', () => {
    const tela = html(<QualPasso atual={2} total={3} />)
    expect(tela.replaceAll('<!-- -->', '')).toContain('Passo 2 de 3')
    expect(quantas(tela, 'data-feito="true"')).toBe(2)
  })

  test('uma pergunta por vez: o principal primeiro, e Voltar só quando há passo anterior', () => {
    const passo = (aoVoltar?: () => void) =>
      html(
        <JanelaDePasso
          titulo="Que tamanho?"
          passo={[2, 3]}
          dica="A Média é um bom começo."
          aoContinuar={nada}
          aoVoltar={aoVoltar}
          onFechar={nada}
        >
          <i />
        </JanelaDePasso>,
      )
    expect(passo()).not.toContain('Voltar')
    const tela = passo(nada)
    expect(tela.indexOf('Continuar') < tela.indexOf('Voltar')).toBe(true)
    expect(tela).toContain('A Média é um bom começo.')
  })

  test('não criou, não cabe e o pacote sendo feito dizem o próximo passo', () => {
    const naoCriou = html(
      <JanelaNaoCriou ferramenta="molda" guardouONome aoTentar={nada} onFechar={nada} />,
    )
    expect(naoCriou).toContain('Não deu para criar o modelo agora')
    expect(naoCriou).toContain('O nome que você escolheu ficou guardado.')
    expect(naoCriou).toContain('Tentar de novo')
    expect(
      html(<JanelaCheia ferramenta="pinta" faixa="explorador" aoEscolher={nada} onFechar={nada} />),
    ).toContain('Seu espaço está cheio')
    const pacote = html(<PacoteSendoFeito feito={2} total={8} cor="teal" onParar={nada} />)
    expect(pacote).toContain('role="progressbar"')
    expect(pacote).toContain('Parar')
  })
})

test('A festa reserva um lugar para o Zappy e a transferência mostra só a criação', () => {
  const janela = (somenteFoto: boolean) =>
    html(
      <JanelaDoZappy
        titulo="Modelo pronto"
        frase="Seu modelo foi guardado."
        foto={<img src="/modelo.png" alt="Modelo" />}
        somenteFoto={somenteFoto}
        onFechar={nada}
      />,
    )
  const festa = janela(false)
  expect(festa).toContain('kz-janela__pronta')
  expect(festa).toContain('kz-janela__foto')
  expect(festa).toContain('kz-figura')
  const transferencia = janela(true)
  expect(transferencia).toContain('kz-janela__foto')
  expect(transferencia).not.toContain('kz-figura')
})

test('a galeria original do Realizador usa os apoios do perfil quando o Kids os fornece', () => {
  for (const ferramenta of ['estudio', 'pinta', 'molda', 'pensa'] as const) {
    for (const faixa of AGE_BANDS) {
      const cabecalho = (
        <AltoDaGaleria
          ferramenta={ferramenta}
          faixa={faixa}
          apoios={<button>Da ferramenta</button>}
        />
      )
      const tela = html(
        <ApoiosDaGaleriaContexto.Provider value={<button>Do perfil</button>}>
          {cabecalho}
        </ApoiosDaGaleriaContexto.Provider>,
      )
      const perfil = faixa === 'realizador' && ferramenta !== 'pensa'
      expect(tela.includes('Do perfil')).toBe(perfil)
      expect(tela.includes('Da ferramenta')).toBe(!perfil)
      expect(html(cabecalho)).toContain('Da ferramenta')
    }
  }
})
