import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import {
  linhasVisiveis,
  listarFontes,
  literaisVisiveis,
  naoETextoDeTela,
  varrerCopy,
} from './helpers/copy-scan'

/**
 * A voz da casa é humana e **sem travessão** (—): ele é marca registrada de texto de IA, e
 * a plataforma fala com criança. A regra já existia, mas foi violada em ~20 lugares porque
 * ninguém a verificava — cada componente novo trazia mais um.
 *
 * Este teste é o freio. Ele lê o código, DESCARTA os comentários (esses são nossos, e podem
 * ter travessão à vontade) e falha se sobrar um travessão no que o usuário lê: texto JSX,
 * string de copy, `aria-label` (o leitor de tela fala) e `<title>` (a aba mostra).
 *
 * Deu falso positivo? Trocar por vírgula, ponto ou "que" resolve em um minuto — e é
 * exatamente a reescrita que a regra pede.
 */

const comTravessao = (texto: string) => texto.includes('—')

// Só construir a árvore de sintaxe se houver um sinal possível. O parser também
// interpreta escapes Unicode nas strings. Manter entidades JSX na varredura.
function travessoesVisiveis(texto: string, fonte: string) {
  if (!comTravessao(texto) && !texto.includes('\\u') && !/&(?:#|mdash;)/.test(texto)) return []
  return literaisVisiveis(texto, fonte).filter((l) => !naoETextoDeTela(l) && comTravessao(l.texto))
}

describe('copy do aluno: sem travessão', () => {
  test('nenhum travessão fora de comentário em src/', () => {
    // ⚠️ Sem isto o teste passaria VAZIO se o caminho quebrasse (pasta renomeada, `src/`
    // movido) — um guarda que não lê nada aprova tudo, e em silêncio.
    expect(listarFontes().length).toBeGreaterThan(100)

    expect(varrerCopy(comTravessao)).toEqual([])
  })

  /**
   * O que a criança lê nas aulas mora no member-shell desde 06/10/2026: o vocabulário dela
   * (`lib/lesson-copy-kids.ts`), os componentes das telas de aula e as frases das rotas que chegam
   * à tela. Lá a varredura é pelo PARSER (`literaisVisiveis`), porque o código compartilhado tem
   * travessão legítimo fora do texto de tela (o "—" de data ausente do `format.ts`, por exemplo, é
   * símbolo e não fica no alcance). O Estúdio e o core ficam de fora: são do adulto também, e o
   * texto de lá tem dono próprio.
   */
  test('nem o texto do member-shell que aparece nas aulas', () => {
    const pacotes = join(import.meta.dir, '..', '..')
    const fontes = [
      ...listarFontes(join(pacotes, 'member-shell', 'src', 'components')),
      ...listarFontes(join(pacotes, 'member-shell', 'src', 'routes')),
      join(pacotes, 'member-shell', 'src', 'lib', 'lesson-copy-kids.ts'),
    ].filter((f) => !/\.test\.tsx?$/.test(f))
    expect(fontes.length).toBeGreaterThan(60)
    const achados = fontes.flatMap((fonte) =>
      travessoesVisiveis(readFileSync(fonte, 'utf8'), fonte).map(
        (l) => `${relative(pacotes, fonte).replaceAll('\\', '/')}:${l.linha}`,
      ),
    )
    expect(achados).toEqual([])
  })

  test('a leitura rápida preserva travessões escritos e escapados na frase', () => {
    for (const sinal of ['—', '\\u2014', '\\u{2014}']) {
      const fonte = `const aviso = "Muito bem ${sinal} vamos continuar!"`
      expect(travessoesVisiveis(fonte, 'aviso.ts')).toHaveLength(1)
    }
    expect(travessoesVisiveis('// dica — comentário', 'aviso.ts')).toEqual([])
  })

  test('o detector realmente pega copy e realmente ignora comentário', () => {
    // Sem estes dois casos o teste acima passaria mesmo com o detector quebrado.
    const achar = (fonte: string) => linhasVisiveis(fonte).filter((l) => comTravessao(l.texto))
    expect(achar('const a = "oi — tudo bem"')).toHaveLength(1)
    expect(achar('// comentário — com travessão')).toEqual([])
    expect(achar('/* bloco — com travessão */')).toEqual([])
    expect(achar('{/* JSX\n   multi — linha */}')).toEqual([])
    expect(achar('const url = "https://x.com" // nota\nconst b = "a — b"')).toHaveLength(1)
  })
})
