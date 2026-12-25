import { describe, expect, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { Gamepad2 } from 'lucide-react'
import { renderToStaticMarkup as html } from 'react-dom/server'
import { EscolhaCurta, Escolhas } from '../../src/kids'
import {
  ASSUNTO,
  type FerramentaDeCriar,
  frasesDaGaleria,
  Galeria,
  type ItemDaGaleria,
  type PropsDaGaleria,
  regrasDaGaleria,
} from '../../src/kids/galeria'

/** A galeria das quatro ferramentas: o que aparece em cada faixa. O toque é provado nas ferramentas. */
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
})
