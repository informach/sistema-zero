/**
 * Cursos para pais (docs/aulas-interativas/pais/, 15/11/2026): o manifesto passa no validador REAL
 * do core, não usa as ferramentas da criança (a mesma régua que recusa publicar no Admin) e os
 * textos seguem a régua de linguagem do curso. Os cursos das crianças continuam nos testes deles.
 */
import { describe, expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parentsLessonIssues } from '../../../packages/core/src/course/learner'
import { isLearningManifest } from '../../../packages/core/src/learning'
import { isSectionCompletion } from '../../../packages/core/src/learning/section-progression'
import {
  comPronome,
  faixaDaIdade,
  fraseDaPista,
  ideiaDoDia,
  lerIdades,
  lerIdeias,
  lerPistas,
  lerPlanoGeral,
} from '../recursos/transformando-o-vilao-em-aliado/ideias'
import { PASTA_CURSOS } from './caminhos'

const PASTA_PAIS = resolve(PASTA_CURSOS, 'pais')
const cursos = readdirSync(PASTA_PAIS, { withFileTypes: true })
  .filter((entrada) => entrada.isDirectory() && entrada.name !== 'bibliotecas')
  .map((entrada) => entrada.name)

/** Cursos apresentados pela Vivianne Lima, psicóloga da Laopa. */
const CURSOS_COM_A_VIVIANNE = new Set(['como-ajudar-seu-filho-autista-nas-frustracoes'])

type Manifesto = {
  courseSlug: string
  lessonSlug: string
  blocks: Array<{
    key: string
    plannedVideo?: string
    content?: { kind: string } & Record<string, unknown>
  }>
  sections: Array<{
    key: string
    blockKeys: string[]
    completion: unknown
    workspaceKey: unknown
    externalTool: unknown
  }>
}

describe.each(cursos)('curso para pais %s', (curso) => {
  const pasta = resolve(PASTA_PAIS, curso)
  const pacotePath = resolve(pasta, 'nativo/curso.json')
  const pacote = existsSync(pacotePath)
    ? (JSON.parse(readFileSync(pacotePath, 'utf8')) as {
        courseSlug: string
        learner: string
        lessonFiles: string[]
      })
    : null
  const pastaManifestos = pacote ? resolve(pasta, 'nativo') : pasta
  const arquivos = readdirSync(pasta, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .concat(
      pacote
        ? readdirSync(resolve(pasta, 'roteiros'))
            .filter((nome) => /\.(roteiro\.md|elevenlabs\.txt)$/.test(nome))
            .map((nome) => `roteiros/${nome}`)
        : [],
    )
  const manifestos = readdirSync(pastaManifestos)
    .filter((nome) => nome.endsWith('.manifesto.json'))
    .sort()

  const conteudoDaApostila = resolve(import.meta.dir, `../recursos/${curso}/caderno-conteudo.json`)

  // A apostila pode vir numa segunda etapa: ela é cobrada quando o conteúdo dela já existe.
  test('tem aulas, módulos, fontes e, quando há conteúdo de apostila, o PDF', () => {
    expect(manifestos.length).toBeGreaterThan(0)
    const obrigatorios = ['README.md', pacote ? 'nativo/modulos.md' : 'modulos.md', 'fontes.md']
    if (existsSync(conteudoDaApostila)) obrigatorios.push('apostila.pdf')
    for (const nome of obrigatorios) expect(existsSync(resolve(pasta, nome))).toBe(true)
    if (pacote) {
      expect(pacote.learner).toBe('parents')
      expect([...pacote.lessonFiles].sort()).toEqual(manifestos)
    }
  })

  test.each(manifestos)('%s passa no validador do core', (nome) => {
    const manifesto = JSON.parse(readFileSync(resolve(pastaManifestos, nome), 'utf8')) as Manifesto
    expect(isLearningManifest(manifesto)).toBe(true)
    expect(manifesto.courseSlug).toBe(pacote?.courseSlug ?? curso)
    // O arquivo do simulado identifica a formação. O identificador da aula
    // termina em -simulado-final, como nos demais simulados para adultos.
    const base = nome.replace('.manifesto.json', '')
    const sufixo = base === 'simulado-final-formacao' ? 'simulado-final' : base
    expect(manifesto.lessonSlug).toBe(pacote ? `${pacote.courseSlug}-${sufixo}` : base)
    for (const secao of manifesto.sections) {
      expect(isSectionCompletion(secao.completion)).toBe(true)
      expect(secao.workspaceKey).toBeNull()
      expect(secao.externalTool).toBeNull()
    }
    const colocados = manifesto.sections.flatMap((secao) => secao.blockKeys)
    expect([...colocados].sort()).toEqual(manifesto.blocks.map((bloco) => bloco.key).sort())
    expect(new Set(colocados).size).toBe(colocados.length)
  })

  test.each(manifestos)('%s não usa Estúdio nem Pinta (régua de publicação)', (nome) => {
    const manifesto = JSON.parse(readFileSync(resolve(pastaManifestos, nome), 'utf8')) as Manifesto
    const blocos = manifesto.blocks
      .filter((bloco) => bloco.content)
      .map((bloco) => ({ id: bloco.key, content: { kind: String(bloco.content?.kind) } }))
    expect(parentsLessonIssues(blocos)).toEqual([])
  })

  test('sem travessão e com a fala para o ElevenLabs de cada aula', () => {
    for (const nome of arquivos.filter((n) => /\.(md|json)$/.test(n))) {
      const texto = readFileSync(resolve(pasta, nome), 'utf8')
      expect({ nome, travessao: /[—–]/.test(texto) }).toEqual({ nome, travessao: false })
    }
    for (const nome of arquivos.filter((n) => n.endsWith('.roteiro.md'))) {
      const roteiro = readFileSync(resolve(pasta, nome), 'utf8')
      // Desde 19/11/2026 a voz é gerada no ElevenLabs e quem apresenta é um avatar.
      expect(roteiro).toContain('**Fala para ElevenLabs:**')
      expect(roteiro).not.toContain('**Fala da Helena:**')
      const copiavel = nome.replace('.roteiro.md', '.elevenlabs.txt')
      expect({ copiavel, existe: arquivos.includes(copiavel) }).toEqual({ copiavel, existe: true })
      const texto = readFileSync(resolve(pasta, copiavel), 'utf8')
      // Só fala, tags e pausas: nada de título, rótulo ou nota de produção.
      expect({ copiavel, producao: /^(#|\*\*|Na tela|Clipe|Depoimento)/m.test(texto) }).toEqual({
        copiavel,
        producao: false,
      })
      expect({ copiavel, travessao: /[—–]/.test(texto) }).toEqual({ copiavel, travessao: false })
    }
  })

  // Decisão da dona (15/11/2026): o curso da Helena não cita mais ninguém. Nos cursos em que a
  // Vivianne é a apresentadora (19/11/2026), o nome dela aparece. Nenhum curso fala do evento que
  // serviu de fonte. O `fontes.md` é interno e registra de onde veio o conteúdo.
  test('o que os pais leem não cita outra autora nem a palestra de origem', () => {
    const textoDoCurso = arquivos
      .filter((n) => /\.(roteiro\.md|manifesto\.json)$/.test(n) || /-aula-\d+\.md$/.test(n))
      .concat([
        'README.md',
        pacote ? 'nativo/modulos.md' : 'modulos.md',
        ...manifestos.map((nome) => (pacote ? `nativo/${nome}` : nome)),
      ])
      .map((nome) => ({ nome, texto: readFileSync(resolve(pasta, nome), 'utf8') }))
    if (existsSync(conteudoDaApostila))
      textoDoCurso.push({
        nome: 'caderno-conteudo.json',
        texto: readFileSync(conteudoDaApostila, 'utf8'),
      })
    for (const { nome, texto } of textoDoCurso) {
      if (!CURSOS_COM_A_VIVIANNE.has(curso))
        expect({ nome, citaVivianne: /viviann?e/i.test(texto) }).toEqual({
          nome,
          citaVivianne: false,
        })
      expect({
        nome,
        citaPalestra: /palestra de|na palestra|aula aberta|a plateia/i.test(texto),
      }).toEqual({
        nome,
        citaPalestra: false,
      })
    }
  })
})

describe('Aula 10 do Vilão encerra a aprendizagem em família', () => {
  const pasta = resolve(PASTA_PAIS, 'transformando-o-vilao-em-aliado')
  const base = 'transformando-o-vilao-em-aliado-aula-10'
  const manifesto = JSON.parse(
    readFileSync(resolve(pasta, `${base}.manifesto.json`), 'utf8'),
  ) as Manifesto
  const fala = readFileSync(resolve(pasta, `${base}.elevenlabs.txt`), 'utf8')

  test('conclusão com certificado e sem resgate comercial', () => {
    expect(manifesto.blocks.some((b) => b.content?.kind === 'gift')).toBe(false)
    const certificate = manifesto.blocks.find((b) => b.content?.kind === 'certificate')
    expect(certificate?.key).toBe('certificado')
    const last = manifesto.sections.at(-1)?.completion as { blockIds: string[] }
    expect(last.blockIds).toContain('certificado')
    expect(manifesto.blocks.filter((bloco) => bloco.plannedVideo)).toHaveLength(3)
  })

  test('a criação é um jogo na tela e antecede o plano da família', () => {
    const jogo = readFileSync(
      resolve(pasta, 'transformando-o-vilao-em-aliado-aula-9.elevenlabs.txt'),
      'utf8',
    )
    expect(jogo).toContain('Três tocas')
    expect(jogo).toContain('O esconderijo do filhote')
    expect(jogo).not.toContain('certificado')
    // Desde 31/12/2026 o plano é só ferramenta, na página do curso. A atividade da última aula é “Antes de ir”.
    expect(fala).toContain('Ele abre na página do curso quando você concluir esta aula')
    expect(fala).toContain('faça a atividade Antes de ir')
    expect(fala).not.toContain('Meu combinado da semana')
    expect(fala).toContain('emitir o seu certificado')
    expect(fala).not.toMatch(/ativar|presente|resgatar|assinar/i)
  })
})

describe('Banco de ideias do Vilão', () => {
  const ideias = lerIdeias()

  test('cada ideia diz o que a tela permite, sem repetir outra', () => {
    expect(ideias.length).toBe(425)
    for (const campo of ['fala', 'fazer', 'sinal', 'permite'] as const) {
      expect({ campo, vazias: ideias.filter((i) => !i[campo]).length }).toEqual({
        campo,
        vazias: 0,
      })
      expect({ campo, distintas: new Set(ideias.map((i) => i[campo])).size }).toEqual({
        campo,
        distintas: 425,
      })
    }
  })

  test('a versão com “ela” muda o filho e deixa o resto como está', () => {
    expect(comPronome('Ele vê o gato e aposta que ~ele vai pular.', 'ela')).toBe(
      'Ela vê o gato e aposta que ele vai pular.',
    )
    expect(comPronome('Seu filho junta com a dele.', 'ela')).toBe('Sua filha junta com a dela.')
    for (const { fala, fazer, sinal, permite } of ideias) {
      expect(fala).not.toContain('~')
      // O sinal é sempre sobre a criança: começa com “Ele” e vira “Ela”.
      expect(sinal.startsWith('Ele ')).toBe(true)
      for (const texto of [fazer, sinal, permite]) {
        expect(comPronome(texto, 'ela')).not.toMatch(/~|\bseu filho\b/i)
        expect(texto).not.toMatch(/\ba criança\b/)
      }
    }
  })
})

describe('Frases do dia corrido', () => {
  const ideias = lerIdeias()
  const pistas = lerPistas()

  test('há uma frase pra cada ideia, na mesma ordem e sem repetir outra', () => {
    expect(pistas.map((p) => `${p.assunto}|${p.uso}`)).toEqual(
      ideias.map((i) => `${i.assunto}|${i.uso}`),
    )
    for (const campo of ['olhar', 'sinal'] as const) {
      expect({ campo, distintas: new Set(pistas.map((p) => p[campo])).size }).toEqual({
        campo,
        distintas: 425,
      })
    }
    const habilidades = new Set(ideias.map((i) => i.habilidade))
    expect(pistas.filter((p) => !p.permite || !habilidades.has(p.habilidade))).toEqual([])
  })

  test('a frase tem onde olhar e me conta depois, com um lugar só pra hora', () => {
    for (const p of pistas) {
      const onde = `${p.assunto} ${p.uso}`
      expect({ onde, horas: p.depois.split('{quando}').length - 1 }).toEqual({ onde, horas: 1 })
      expect({ onde, hora: p.olhar.includes('{') }).toEqual({ onde, hora: false })
      const frase = fraseDaPista(p, 'no jantar')
      expect({ onde, comprida: frase.length > 135 }).toEqual({ onde, comprida: false })
      expect(frase).not.toMatch(/[—–{}~|]|\s\s|\bpais\b|\baluno|tempo de tela|\bestá\b/i)
      // Quando quem fala faz a segunda parte (“e eu tento adivinhar”), a vírgula separa as duas.
      if (/^(e|que) eu /.test(p.depois)) expect(p.olhar.endsWith(',')).toBe(true)
    }
    expect(
      fraseDaPista(
        pistas.find((p) => p.assunto === 'janelas' && p.uso === 'Assistir') ?? pistas[0],
        'no jantar',
      ),
    ).toBe('Repara em quem empurra o avião antes do voo e me explica no jantar.')
  })

  test('a fala não muda com filho ou filha', () => {
    for (const p of pistas) {
      for (const texto of [p.olhar, p.depois])
        expect(comPronome(texto, 'ela')).toBe(comPronome(texto, 'ele'))
      expect(comPronome(`${p.sinal} ${p.permite}`, 'ela')).not.toMatch(/~|\bseu filho\b/i)
    }
  })
})

describe('Ideias pra cada idade', () => {
  const ideias = lerIdeias()
  const idades = lerIdades()
  const habilidades = new Set(ideias.map((i) => i.habilidade))
  const usos = ['Assistir', 'Jogar', 'Comunicar', 'Pesquisar', 'Criar']

  test('cada assunto tem os cinco usos pra até 7 anos e pra 12 ou mais', () => {
    const assuntos = [...new Set(ideias.map((i) => i.assunto))]
    expect(idades.map((i) => `${i.assunto}|${i.faixa}|${i.uso}`)).toEqual(
      assuntos.flatMap((a) => ['7', '12'].flatMap((f) => usos.map((u) => `${a}|${f}|${u}`))),
    )
    expect(idades.filter((i) => Object.values(i).some((campo) => !campo.trim()))).toEqual([])
    expect(idades.filter((i) => !habilidades.has(i.habilidade))).toEqual([])
    for (const campo of ['convite', 'frase'] as const) {
      expect({ campo, distintas: new Set(idades.map((i) => i[campo])).size }).toEqual({
        campo,
        distintas: 850,
      })
    }
  })

  test('com os pequenos a conversa vem na hora, e a hora escolhida é só dos maiores', () => {
    for (const i of idades) {
      const onde = `${i.assunto} ${i.faixa} ${i.uso}`
      const texto = Object.values(i).join(' ')
      expect({
        onde,
        horas: i.frase.split('{quando}').length - 1 <= (i.faixa === '7' ? 0 : 1),
      }).toEqual({ onde, horas: true })
      if (i.faixa === '7')
        expect({ onde, chama: i.frase.endsWith('!') }).toEqual({ onde, chama: true })
      expect({ onde, comprida: i.frase.length > 128 }).toEqual({ onde, comprida: false })
      expect(texto).not.toMatch(/[—–]|\bpais\b|\baluno|tempo de tela|\bestão\b/i)
      expect(comPronome(texto, 'ela')).not.toMatch(/~|\bseu filho\b/i)
    }
  })

  test('o plano acha a ideia do dia pra qualquer idade, com a frase pronta', () => {
    expect([5, 7, 8, 11, 12, 16].map(faixaDaIdade)).toEqual(['7', '7', '8', '8', '12', '12'])
    expect(ideiaDoDia('janelas', 'Assistir', 9, 'corrido', 'no jantar').frase).toBe(
      'Repara em quem empurra o avião antes do voo e me explica no jantar.',
    )
    expect(ideiaDoDia('janelas', 'Assistir', 6, 'corrido', 'no jantar').frase).toBe(
      'Quem tá empurrando esse avião? Vem me mostrar!',
    )
    expect(ideiaDoDia('gato', 'Criar', 13, 'corrido', '').frase).toBe(
      'Cria um cartaz pra ajudar um bicho a ser adotado e me mostra?',
    )
    for (const anos of [6, 9, 13]) {
      for (const dia of ['tempo', 'corrido'] as const) {
        const ideia = ideiaDoDia('coracao', 'Criar', anos, dia, 'amanhã')
        expect(ideia.frase).not.toMatch(/[{}]|\s\s/)
        expect(ideia.fazer !== '').toBe(dia === 'tempo')
      }
    }
  })

  test('o que serve pra qualquer assunto cobre as três idades e os cinco usos', () => {
    const geral = lerPlanoGeral()
    const frases = geral.get('frases') ?? []
    const prontas = geral.get('prontas') ?? []
    for (const faixa of ['7', '8', '12']) {
      for (const uso of usos) {
        const quantas = (dia: string) =>
          frases.filter(([f, d, u]) => f === faixa && d === dia && u === uso).length
        expect({ faixa, uso, corrido: quantas('corrido'), tempo: quantas('tempo') }).toEqual({
          faixa,
          uso,
          corrido: 2,
          tempo: 1,
        })
        expect(prontas.some(([f, u]) => f === faixa && u === uso)).toBe(true)
      }
    }
    expect(JSON.stringify([...geral])).not.toMatch(/[—–]|\bpais\b|\baluno|tempo de tela/i)
  })
})
