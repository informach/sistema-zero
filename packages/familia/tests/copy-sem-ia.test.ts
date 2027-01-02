import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { FAMILY_PACKAGE_BOARD_TEXT } from '@sistemazero/core/family-commerce'
// A MESMA máquina dos guardas de copy do Kids (só leitura): duas cópias do detector envelheceriam
// separadas.
import {
  listarFontes,
  literaisVisiveis,
  naoETextoDeTela,
} from '../../community-kids/tests/helpers/copy-scan'

/**
 * A comunidade adulta nomeia o recurso, não a tecnologia (pedido da dona, 20/10/2026): o Zappy (o
 * tutor do Estúdio), o Pensa e os créditos que pagam os dois, nunca "IA" solta ("tutor de IA",
 * "IA e voz", "Quanto resta da ajuda da IA").
 *
 * O guarda lê o texto de TELA pelo parser (comentário, identificador, `import`, log e erro que fica
 * no servidor não contam) e reprova "IA", "IAs" ou "inteligência artificial". Sobram o aviso de
 * transparência, o nome do curso "No Comando da IA" e o título da atividade que ensina os limites da
 * IA, pelo trecho EXATO e uma vez por arquivo.
 *
 * Alcance: o `src/` deste app e o member-shell que roda aqui. O Estúdio e o core têm texto com
 * "IA" que também aparece aqui (painel do Pro, medidor do Zappy); têm dono próprio.
 */

const PACOTES = join(import.meta.dir, '..', '..')

const RAIZES = [
  'familia/src',
  'member-shell/src/components',
  'member-shell/src/lib',
  'member-shell/src/routes',
  'member-shell/src/server',
]

const TEM_IA = (texto: string) =>
  /\bIAs?\b/.test(texto) || /intelig[êe]ncia artificial/i.test(texto)

const PERMITIDOS: readonly { arquivo: string; trecho: string; motivo: string }[] = [
  {
    arquivo: 'familia/src/components/familia/lesson-activities/da-pra-concluir-isso/index.tsx',
    trecho: 'Inteligência artificial',
    motivo:
      'A aula 7 ensina a comparar fontes. É o assunto estudado e identifica a terceira resposta.',
  },
  {
    arquivo: 'familia/src/components/familia/lesson-activities/da-pra-concluir-isso/index.tsx',
    trecho: 'Resposta de uma inteligência artificial',
    motivo: 'Título da terceira fonte no quadro de comparação da aula 7.',
  },
  {
    arquivo: 'familia/src/components/community/profile/ai-credits-panel.tsx',
    trecho:
      'O Zappy é um assistente virtual feito com inteligência artificial, disponível também na ajuda opcional do Pensa. Quem responde não é uma pessoa da equipe.',
    motivo: 'transparência: o que o Zappy e o Pensa são, e que não são uma pessoa',
  },
  {
    arquivo: 'member-shell/src/components/customer-helpdesk-content.tsx',
    trecho: 'Assistente de IA',
    motivo: 'transparência no atendimento: o autor da resposta automática, ao lado da equipe',
  },
  // Aqui a IA é o ASSUNTO da atividade (BNCC EM13CO10, Ensino Médio), não o nome de um recurso.
  {
    arquivo:
      'member-shell/src/components/activity-library/explorador-simulado/treino-computacao.tsx',
    trecho: 'Onde a IA falha',
    motivo: 'título de atividade do Visionário, no botão que leva da correção do simulado a ela',
  },
]

function achadosEm(raiz: string): { fontes: number; achados: string[] } {
  const fontes = listarFontes(join(PACOTES, raiz)).filter((f) => !/\.test\.tsx?$/.test(f))
  const achados: string[] = []
  for (const fonte of fontes) {
    const caminho = relative(PACOTES, fonte).replaceAll('\\', '/')
    const usados = new Set<string>()
    for (const literal of literaisVisiveis(readFileSync(fonte, 'utf8'), fonte)) {
      if (naoETextoDeTela(literal) || !TEM_IA(literal.texto)) continue
      const texto = literal.texto.replace(/\s+/g, ' ').trim()
      const permitido = PERMITIDOS.find(
        (p) => p.arquivo === caminho && p.trecho === texto && !usados.has(p.trecho),
      )
      if (permitido) {
        usados.add(permitido.trecho)
        continue
      }
      achados.push(`${caminho}:${literal.linha} → ${texto.slice(0, 100)}`)
    }
  }
  return { fontes: fontes.length, achados }
}

describe('copy adulta: o recurso tem nome, sem "IA" solta', () => {
  test('nenhum "IA" no texto de tela fora da transparência e do nome do curso', () => {
    const resultado = RAIZES.map(achadosEm)
    // Guarda que não lê nada aprova tudo, em silêncio.
    expect(resultado[0]?.fontes).toBeGreaterThan(100)
    expect(resultado.reduce((n, r) => n + r.fontes, 0)).toBeGreaterThan(300)
    expect(resultado.flatMap((r) => r.achados)).toEqual([])
    // Lê todas as telas do disco: passa dos 5 s padrão numa máquina ocupada.
  }, 30_000)

  test('cada trecho permitido ainda existe (entrada que não esconde nada reprova)', () => {
    for (const { arquivo, trecho } of PERMITIDOS) {
      const fonte = readFileSync(join(PACOTES, arquivo), 'utf8')
      const textos = literaisVisiveis(fonte, arquivo).map((l) =>
        l.texto.replace(/\s+/g, ' ').trim(),
      )
      expect({ arquivo, presente: textos.includes(trecho) }).toEqual({ arquivo, presente: true })
    }
  })

  test('o quadro do pacote que vem do core (itens, texto e preços do cadeado) também não diz "IA"', () => {
    const board = FAMILY_PACKAGE_BOARD_TEXT
    const textos = [
      board.texto,
      board.aParte,
      board.anualPorMes,
      ...board.planos.flatMap((plano) => Object.values(plano).map(String)),
      ...board.itensDoPacote.flatMap((item) => [item.titulo, item.detalhe]),
    ]
    expect(board.itensDoPacote.length).toBeGreaterThan(0)
    expect(textos.filter(TEM_IA)).toEqual([])
  })

  test('o detector pega "IA" de tela e deixa passar comentário e log', () => {
    const achar = (fonte: string) =>
      literaisVisiveis(fonte, 'x.tsx').filter((l) => !naoETextoDeTela(l) && TEM_IA(l.texto))
    expect(achar("const a = 'Com o tutor de IA no canto da tela.'")).toHaveLength(1)
    expect(achar('const b = <h2>IA e voz</h2>')).toHaveLength(1)
    expect(achar('// a IA do Pensa\nconst c = 1')).toEqual([])
    expect(achar("console.warn('IA indisponível')")).toEqual([])
  })
})
