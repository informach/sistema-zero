import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { FAMILY_PACKAGE_BOARD } from '@sistemazero/core/family-commerce'
import {
  assinarHref,
  PORTAS,
  precoDoQuadro,
  QUADRO_DO_PACOTE,
} from '../../src/content/familia-portas'
import { EnvSchema } from '../../src/lib/env'

// As duas portas do pacote da família (proposta Família, 03/12/2026): "Conteúdo e ordem
// diferentes; o quadro do pacote e o preço são idênticos nas duas."

const SRC = join(import.meta.dir, '..', '..', 'src')
const ler = (caminho: string) => readFileSync(join(SRC, caminho), 'utf8')

function frases(valor: unknown): string[] {
  if (typeof valor === 'string') return [valor]
  if (valor && typeof valor === 'object') return Object.values(valor).flatMap(frases)
  return []
}

describe('o quadro do pacote', () => {
  test('os preços e as vagas vêm do Core (a tabela do Catalog), escritos como a proposta', () => {
    expect(precoDoQuadro(FAMILY_PACKAGE_BOARD.monthlyCents)).toBe('R$ 297')
    expect(precoDoQuadro(FAMILY_PACKAGE_BOARD.annualCents)).toBe('R$ 3.190')
    expect(precoDoQuadro(4990)).toBe('R$ 49,90')
    expect(QUADRO_DO_PACOTE.planos.map((p) => [p.plano, p.preco, p.periodo])).toEqual([
      ['mensal', 'R$ 297', 'por mês'],
      ['anual', 'R$ 3.190', 'por 12 meses'],
    ])
    expect(QUADRO_DO_PACOTE.quem).toBe(
      '2 adultos responsáveis e 2 crianças, cada pessoa com a própria conta.',
    )
    expect(QUADRO_DO_PACOTE.extras).toContain('até 3 extras')
    expect(QUADRO_DO_PACOTE.extras).toContain('R$ 49,90 por mês ou R$ 539 por 12 meses')
  })

  test('o que está incluído e o que fica à parte, sem promessa de cadência', () => {
    const texto = frases(QUADRO_DO_PACOTE).join(' ')
    expect(texto).toContain('Todo o catálogo digital publicado')
    expect(texto).toContain('bibliotecas de atividades')
    expect(texto).toContain('Oficinas ao vivo e presenciais são vendidas à parte')
    expect(texto).toContain('Avisamos 30 e 7 dias antes do fim')
    for (const proibida of [/todo mês um curso/i, /vital[ií]ci/i, /últimas vagas/i, /só hoje/i])
      expect(proibida.test(texto)).toBe(false)
  })

  test('as duas portas montam o MESMO quadro: o componente não recebe texto nem preço da porta', () => {
    const porta = ler('components/familia/PortaDaFamilia.astro')
    expect(porta).toContain('<QuadroDoPacote links={links} />')
    const quadro = ler('components/familia/QuadroDoPacote.astro')
    expect(quadro).toContain('QUADRO_DO_PACOTE')
    expect(quadro).toMatch(/interface Props \{\n {2}links: [^\n]+\n\}/)
  })
})

describe('as duas portas', () => {
  test('ordem e mensagem diferentes: pais por cursos e comunidade, Kids pelas faixas', () => {
    expect(PORTAS.pais.secoes.map((s) => s.id)).toEqual([
      'cursos',
      'duvidas',
      'comunidade',
      'criar',
    ])
    expect(PORTAS.kids.secoes.map((s) => s.id)).toEqual([
      'faixas',
      'ferramentas',
      'aparelho',
      'para-voce',
    ])
    expect(PORTAS.kids.secoes.at(-1)?.titulo).toBe('E tem mais: o pacote também é para você')
    expect(PORTAS.kids.secoes[0]?.titulo).toBe('Trilhas por faixa')
    expect(PORTAS.kids.secoes.find((section) => section.id === 'ferramentas')?.texto).toContain(
      'Pensa ajuda a planejar a partir do Construtor',
    )
    for (const frase of frases(PORTAS))
      expect(/jornada|\bpostos\b|\blenda\b/i.test(frase)).toBe(false)
    expect(PORTAS.pais.texto).toContain('mesmo sem filho cadastrado')
    expect(PORTAS.pais.botao).toBe('Ver o pacote da família')
    expect(PORTAS.kids.botao).toBe('Ver o pacote da família')
  })

  test('as guardas de cópia: sem travessão, sem "IA", sem "em breve" e sem preço fora do quadro', () => {
    for (const frase of [...frases(PORTAS), ...frases(QUADRO_DO_PACOTE)]) {
      expect(frase.includes('—')).toBe(false)
      expect(/\bIA\b/.test(frase)).toBe(false)
      expect(/em breve|em preparação/i.test(frase)).toBe(false)
    }
    for (const frase of frases(PORTAS)) expect(frase.includes('R$')).toBe(false)
  })

  test('o botão de cada condição leva à assinatura no Família, só com a condição e a porta', () => {
    expect(
      assinarHref({ communityUrl: 'https://familia.example//', porta: 'kids', plano: 'anual' }),
    ).toBe('https://familia.example/conta/assinar?plano=anual&porta=kids')
    expect(
      assinarHref({ communityUrl: 'https://familia.example', porta: 'pais', plano: 'mensal' }),
    ).toBe('https://familia.example/conta/assinar?plano=mensal&porta=pais')
    expect(() =>
      assinarHref({
        communityUrl: 'https://familia.example',
        porta: 'pais',
        plano: 'vitalicio' as never,
      }),
    ).toThrow()
  })

  test('as páginas ficam fechadas (404) até o pacote ser liberado', () => {
    for (const [arquivo, porta] of [
      ['pages/familia/index.astro', 'pais'],
      ['pages/kids/familia.astro', 'kids'],
    ] as const) {
      const pagina = ler(arquivo)
      expect(pagina).toContain(
        'if (!env.FAMILY_COMMERCE_ENABLED) return new Response(null, { status: 404 })',
      )
      expect(pagina).toContain(`<PortaDaFamilia porta="${porta}"`)
    }
    const base = {
      DATABASE_URL: 'postgres://x',
      GATEWAY_URL: 'http://gateway',
      FUNNEL_HMAC_SECRET: 'x',
      FUNNEL_INTERNAL_TOKEN: 'x',
    }
    expect(EnvSchema.parse(base).FAMILY_COMMERCE_ENABLED).toBe(false)
    expect(
      EnvSchema.parse({ ...base, FAMILY_COMMERCE_ENABLED: 'true' }).FAMILY_COMMERCE_ENABLED,
    ).toBe(true)
  })
})
