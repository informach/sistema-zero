import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import {
  type InteractiveBlock,
  isInteractiveBlock,
  publicInteractiveBlock,
} from '@sistemazero/core/learning'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { renderToReadableStream, renderToStaticMarkup } from 'react-dom/server'
import { InteractiveLessonBlock } from '../src/components/learning-activity'
import { InteractiveLessonBlock as Pratica } from '../src/components/lesson-interactive'
import { partirSecao } from '../src/lib/lesson-split'

/** O "Faça você" das aulas da Faísca: dois momentos do jogo da Faísca dentro da aula. */
function rodada(start: number, options: number[], answer: number) {
  return {
    version: 1 as const,
    kind: 'faisca_game' as const,
    prompt: `Havia ${start} sapos. Quantos ficam?`,
    hints: ['Conte os sapos do barco.'],
    config: {
      mechanic: 'barquinho' as const,
      start,
      moves: [{ dir: 'in' as const, count: 2 }],
      options,
    },
    solution: { mechanic: 'barquinho' as const, answer, explanation: 'Gabarito secreto!' },
  }
}
const completo: InteractiveBlock = {
  kind: 'interactive',
  title: 'Faça você',
  instructions: 'Agora é a sua vez.',
  hints: [],
  required: true,
  activity: {
    type: 'faisca-game',
    momentos: [
      {
        key: 'como-no-video',
        title: 'Como no vídeo',
        rever: 'Chegaram dois sapos.',
        interaction: rodada(3, [4, 5, 6], 5),
      },
      { key: 'outro-caso', title: 'Agora outro caso', interaction: rodada(4, [5, 6, 7], 6) },
    ],
  },
}
function marcacao(content: unknown) {
  return renderToStaticMarkup(
    <InteractiveLessonBlock
      block={{ id: 'faca', blockRevision: 'r1', kind: 'interactive', sortOrder: 0, content }}
    />,
  )
}

describe('o jogo da Faísca dentro da aula', () => {
  test('separa o vídeo e o jogo quando há os dois, sem criar uma coluna vazia na atividade avulsa', () => {
    const video = { id: 'video', kind: 'video' }
    const jogo = { id: 'faca', kind: 'interactive', content: publicInteractiveBlock(completo) }
    expect(partirSecao({ blocks: [video, jogo] })).toEqual({
      contentIds: ['video'],
      toolIds: ['faca'],
      podeDividir: true,
    })
    expect(partirSecao({ blocks: [jogo] }).podeDividir).toBe(false)
  })
  test('mostra o primeiro momento com a barra dos dois momentos e o Rever', () => {
    const html = marcacao(publicInteractiveBlock(completo))
    expect(html).toContain('data-chip="faisca-game"')
    expect(html).toContain('Faça você')
    expect(html).toContain('Como no vídeo')
    expect(html).toContain('Agora outro caso')
    expect(html).toContain('Rever')
    expect(html).toContain('data-momento="como-no-video"')
    expect(html).toContain('Havia 3 sapos. Quantos ficam?')
    // Sem o botão genérico de conferir: a rodada confere sozinha, como na biblioteca.
    expect(html).not.toContain('Conferir minha descoberta')
    expect(html).not.toContain('Gabarito secreto!')
  })

  test('a mesa da Faísca identifica os quatro ninhos vazios e mantém os alvos de arrastar', () => {
    const html = marcacao(
      publicInteractiveBlock({
        ...completo,
        activity: {
          type: 'faisca-game',
          momentos: [
            {
              key: 'como-no-video',
              title: 'Como no vídeo',
              interaction: {
                version: 1,
                kind: 'faisca_game',
                prompt: 'Leve cada passarinho para um ninho.',
                hints: ['Leve um de cada vez.'],
                config: {
                  mechanic: 'ninhos',
                  birds: 4,
                  nests: 4,
                  question: 'nos_ninhos',
                  options: [3, 4, 5],
                },
                solution: { mechanic: 'ninhos', answer: 4, explanation: 'Um para cada ninho.' },
              },
            },
          ],
        },
      }),
    )
    expect(html).toContain('data-ninhos="4"')
    expect(html).toContain('data-ninhos-aula')
    expect(html).toContain('Conferir')
    expect(html).toContain('Recomeçar')
    expect(html.match(/data-ocupado="false"/g)).toHaveLength(4)
    for (let i = 0; i < 4; i++) expect(html).toContain(`data-fg-drop="ninho-${i}"`)
    expect(html).toContain('data-fg-drop="chao"')
  })

  test('o bloco com a solução não chega ao player', () => {
    expect(marcacao(completo)).toContain('precisa de uma configuração válida')
  })
})

test('Oficina do Bairro também serve às formações com leitura e sem vídeo', () => {
  for (const role of ['pais', 'professores']) {
    const doc = JSON.parse(
      readFileSync(
        import.meta.dir +
          '/../../../docs/aulas-interativas/' +
          role +
          '/computacao/nativo/aula-1.manifesto.json',
        'utf8',
      ),
    )
    const block = doc.blocks[1].content
    if (!isInteractiveBlock(block)) throw Error('Prática ausente')
    const html = marcacao(publicInteractiveBlock(block))
    expect(html).toContain('Primeiro teste')
    expect(html).not.toContain('Como no vídeo')
    expect(html).toContain('Agora outro caso')
  }
})

test('a prática pode aguardar o vídeo e abrir com o conteúdo público da aula', async () => {
  const block = {
    id: 'faca',
    blockRevision: 'r1',
    kind: 'interactive' as const,
    sortOrder: 0,
    content: publicInteractiveBlock(completo),
  }
  expect(renderToStaticMarkup(<Pratica block={block} waitForVideo />)).toBe('')
  const stream = await renderToReadableStream(<Pratica block={block} />)
  await stream.allReady
  const html = await new Response(stream).text()
  expect(html).toContain('Como no vídeo')
  expect(html).not.toContain('Gabarito secreto!')
})

test('Digitação usa o único cabeçalho Faça você dentro do cartão com as três rodadas', async () => {
  const aula = JSON.parse(
    readFileSync(
      new URL(
        '../../../docs/aulas-interativas/construtor/digitacao/nativo/aula-1.manifesto.json',
        import.meta.url,
      ),
      'utf8',
    ),
  )
  const conteudo = aula.blocks.find((b: { key: string }) => b.key === 'faca-voce').content
  const saida = await renderToReadableStream(
    <PecasDoKids>
      <InteractiveLessonBlock
        previewContent={conteudo}
        block={{
          id: 'digitar',
          blockRevision: 'r1',
          kind: 'interactive',
          sortOrder: 0,
          content: publicInteractiveBlock(conteudo),
        }}
      />
    </PecasDoKids>,
  )
  await saida.allReady
  const html = await new Response(saida).text()
  expect(html.match(/data-chip="faisca-game"/g)).toHaveLength(1)
  expect(html.match(/Faça você/g)).toHaveLength(1)
  expect(html).not.toContain('Pratique')
  expect(html.match(/>Recomeçar</g)).toHaveLength(1)
  expect(html).toContain('kz-dig')
  expect(html).not.toContain('kz-computador')
  // As rodadas moram na linha do selo: sobra altura para o teclado aparecer inteiro.
  expect(html).toMatch(
    /<header[^>]*>.*Faça você.*Digitação.*Para começar.*Outra sequência.*Última rodada.*Rever.*Expandir.*<\/header>/s,
  )
  expect(html).not.toContain('>Conferir<')
})
