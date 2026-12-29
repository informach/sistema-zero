import { describe, expect, test } from 'bun:test'
import {
  type AcessoDaFerramenta,
  type Experimento,
  etiquetaDaFerramenta,
  experimentosMaisNovos,
  type FerramentaComCriacoes,
  type FerramentaDeCriar,
  ferramentasQueFalharam,
  type ItemCriado,
  juntarRecentes,
  linhaDoExperimento,
  molduraDoEditor,
  mudouEm,
  novaCriacao,
  RECENTES_POR_VEZ,
  type ResumoDaFerramenta,
  type ResumosDeCriar,
  recentesDoFiltro,
  seloDoJogo,
  soComAssinatura,
  ultimoDaFerramenta,
} from '@/lib/criar'
import { FALHOU, lido } from '@/lib/home-data'
import {
  jogosAteAgora,
  linhaDoJogoDoTema,
  MURAL_DO_TEMA_HREF,
  mesDoTema,
  PASSOS_DO_TEMA,
  sobretituloDoTema,
} from '@/lib/tema-do-mes'

// Terça-feira, 15/12/2026, 15h em São Paulo.
const AGORA = new Date('2026-12-15T18:00:00Z')

const resumo = (total: number, extra: Partial<ResumoDaFerramenta> = {}): ResumoDaFerramenta => ({
  total,
  mais: false,
  itens: [],
  ...extra,
})

const item = (ferramenta: FerramentaComCriacoes, nome: string, mudouEm: string): ItemCriado => ({
  ferramenta,
  id: `${ferramenta}-${nome}`,
  nome,
  mudouEm,
  href: `/${ferramenta}`,
})

describe('a etiqueta da ferramenta', () => {
  test('conta no singular e no plural', () => {
    expect(etiquetaDaFerramenta('pensa', resumo(3))).toBe('3 planos')
    expect(etiquetaDaFerramenta('molda', resumo(1))).toBe('1 modelo')
  })

  test('sem nada criado, diz que não há nenhum (e não "0")', () => {
    expect(etiquetaDaFerramenta('pinta', resumo(0))).toBe('Nenhum desenho ainda')
    expect(etiquetaDaFerramenta('estudio', resumo(0, { publicados: 0 }))).toBe('Nenhum jogo ainda')
  })

  test('acima da primeira página, "mais de N"', () => {
    expect(etiquetaDaFerramenta('pinta', resumo(24, { mais: true }))).toBe('mais de 24 desenhos')
  })

  test('as músicas de quem não tem lugar na conta ficam só no aparelho', () => {
    expect(etiquetaDaFerramenta('sonora', resumo(8))).toBe('8 músicas')
    expect(etiquetaDaFerramenta('sonora', resumo(0))).toBe('Nenhuma música ainda')
    expect(etiquetaDaFerramenta('sonora', resumo(0, { soNoAparelho: true }))).toBe(
      'Músicas neste aparelho',
    )
  })

  test('o Estúdio diz os publicados só com a leitura deles', () => {
    expect(etiquetaDaFerramenta('estudio', resumo(2, { publicados: 1 }))).toBe(
      '2 jogos, 1 publicado',
    )
    expect(etiquetaDaFerramenta('estudio', resumo(3, { publicados: 0 }))).toBe(
      '3 jogos, nenhum publicado',
    )
    expect(etiquetaDaFerramenta('estudio', resumo(3, { publicados: 2 }))).toBe(
      '3 jogos, 2 publicados',
    )
    expect(etiquetaDaFerramenta('estudio', resumo(2, { publicados: null }))).toBe('2 jogos')
    expect(etiquetaDaFerramenta('estudio', resumo(2))).toBe('2 jogos')
  })
})

describe('o último da ferramenta', () => {
  test('o mais novo da página, com quando foi', () => {
    const value = resumo(2, {
      itens: [item('pensa', 'Jogo da hora de dormir', '2026-12-15T00:05:00Z')],
    })
    expect(ultimoDaFerramenta(value, AGORA)).toBe('Último: “Jogo da hora de dormir”, ontem')
  })

  test('sem criação, a linha sai', () => {
    expect(ultimoDaFerramenta(resumo(0), AGORA)).toBeNull()
  })
})

describe('a coluna Mudou em', () => {
  test('hoje e ontem com a hora, no fuso de São Paulo', () => {
    expect(mudouEm('2026-12-15T17:20:00Z', AGORA)).toBe('Hoje, 14:20')
    // 00:05 em UTC ainda é 14/12 em São Paulo.
    expect(mudouEm('2026-12-15T00:05:00Z', AGORA)).toBe('Ontem, 21:05')
  })

  test('na última semana, o dia da semana com a hora', () => {
    expect(mudouEm('2026-12-12T13:12:00Z', AGORA)).toBe('Sábado, 10:12')
  })

  test('antes disso, o dia por extenso', () => {
    expect(mudouEm('2026-12-02T15:00:00Z', AGORA)).toBe('2 de dezembro')
    expect(mudouEm('2025-11-30T15:00:00Z', AGORA)).toBe('30 de novembro de 2025')
  })

  test('data torta não vira texto inventado', () => {
    expect(mudouEm('não é data', AGORA)).toBe('')
  })
})

describe('Recentes', () => {
  const resumos = (parcial: Partial<ResumosDeCriar>): ResumosDeCriar => ({
    pensa: lido(resumo(0)),
    pinta: lido(resumo(0)),
    molda: lido(resumo(0)),
    estudio: lido(resumo(0)),
    sonora: lido(resumo(0)),
    ...parcial,
  })

  test('junta as ferramentas lidas, da mais nova para a mais antiga', () => {
    const itens = juntarRecentes(
      resumos({
        pensa: lido(resumo(1, { itens: [item('pensa', 'Plano', '2026-12-14T10:00:00Z')] })),
        estudio: lido(resumo(1, { itens: [item('estudio', 'Jogo', '2026-12-15T10:00:00Z')] })),
        molda: FALHOU,
      }),
    )
    expect(itens.map((linha) => linha.nome)).toEqual(['Jogo', 'Plano'])
  })

  test('cada ferramenta entra com no máximo uma tabela cheia', () => {
    const muitos = Array.from({ length: 10 }, (_, index) =>
      item('pinta', `Desenho ${index}`, `2026-12-${String(10 - index).padStart(2, '0')}T10:00:00Z`),
    )
    const itens = juntarRecentes(resumos({ pinta: lido(resumo(10, { itens: muitos })) }))
    expect(itens).toHaveLength(RECENTES_POR_VEZ)
    expect(recentesDoFiltro(itens, 'pinta')).toHaveLength(RECENTES_POR_VEZ)
    expect(recentesDoFiltro(itens, 'molda')).toEqual([])
  })

  test('as ferramentas que falharam são ditas, nunca contadas como zero', () => {
    expect(
      ferramentasQueFalharam(resumos({ pinta: FALHOU, estudio: FALHOU })).map((f) => f.nome),
    ).toEqual(['Pinta', 'Estúdio'])
  })
})

describe('Nova criação', () => {
  const acesso = (
    parcial: Partial<Record<FerramentaDeCriar, AcessoDaFerramenta>>,
  ): Record<FerramentaDeCriar, AcessoDaFerramenta> => ({
    pensa: { kind: 'aberta' },
    pinta: { kind: 'aberta' },
    molda: { kind: 'aberta' },
    estudio: { kind: 'aberta' },
    sonora: { kind: 'aberta' },
    'meu-computador': { kind: 'aberta' },
    ...parcial,
  })

  test('abre a primeira ferramenta aberta, na ordem da prancha', () => {
    expect(novaCriacao(acesso({}))?.key).toBe('pensa')
    expect(novaCriacao(acesso({ pensa: { kind: 'fechada', motivo: 'plan' } }))?.key).toBe('pinta')
  })

  test('sem a assinatura, as quatro fecham e o Sonora continua aberto', () => {
    const fechada = { kind: 'fechada', motivo: 'plan' } as const
    const semAssinatura = acesso({
      pensa: fechada,
      pinta: fechada,
      molda: fechada,
      estudio: fechada,
    })
    expect(soComAssinatura(semAssinatura)).toBe(true)
    expect(novaCriacao(semAssinatura)?.key).toBe('sonora')
    expect(soComAssinatura(acesso({ pensa: fechada }))).toBe(false)
  })

  test('sem a leitura do acesso, o botão sai', () => {
    const consultando = { kind: 'consultando' } as const
    expect(
      novaCriacao(
        acesso({
          pensa: consultando,
          pinta: consultando,
          molda: consultando,
          estudio: consultando,
          sonora: consultando,
          'meu-computador': consultando,
        }),
      ),
    ).toBeNull()
  })
})

describe('Meus experimentos', () => {
  const experimento = (
    demoId: string,
    criadoEm: string,
    biblioteca: string | null = null,
  ): Experimento => ({
    demoId,
    titulo: demoId,
    biblioteca,
    criadoEm,
    href: `/aprender/bibliotecas/experimentar?revisao=${demoId}`,
  })

  test('os mais novos de todas as crianças, sem repetir', () => {
    const lista = experimentosMaisNovos([
      [experimento('a', '2026-12-10T10:00:00Z'), experimento('b', '2026-12-14T10:00:00Z')],
      [experimento('b', '2026-12-14T10:00:00Z'), experimento('c', '2026-12-12T10:00:00Z')],
      [experimento('d', '2026-12-01T10:00:00Z')],
    ])
    expect(lista.map((item) => item.demoId)).toEqual(['b', 'c', 'a'])
  })

  test('a linha tem a biblioteca só quando ela foi lida', () => {
    expect(
      linhaDoExperimento(experimento('a', '2026-12-11T15:00:00Z', 'Biblioteca de lógica'), AGORA),
    ).toBe('Biblioteca de lógica · sexta-feira')
    expect(linhaDoExperimento(experimento('a', '2026-12-08T15:00:00Z'), AGORA)).toBe(
      '8 de dezembro',
    )
    expect(linhaDoExperimento(experimento('a', '2026-12-15T15:00:00Z'), AGORA)).toBe('Hoje')
  })
})

test('o selo do jogo do Mural da família', () => {
  expect(seloDoJogo({ autor: 'adulto', nome: 'Mariana' })).toBe('Adulto · Mariana')
  expect(seloDoJogo({ autor: 'crianca', nome: 'Sofia' })).toBe('Criança · Sofia')
})

describe('o Tema do mês', () => {
  test('o mês vem da chave do tema', () => {
    expect(mesDoTema('m:2026-12')).toBe('dezembro')
    expect(mesDoTema('m:2027-03')).toBe('março')
    expect(mesDoTema('2026-12')).toBeNull()
    expect(mesDoTema('m:2026-13')).toBeNull()
    expect(sobretituloDoTema('m:2026-12')).toBe('Tema do mês · dezembro')
    expect(sobretituloDoTema('outra')).toBe('Tema do mês')
  })

  test('o total do tema, sem zero escrito', () => {
    expect(jogosAteAgora(9)).toBe('9 jogos até agora')
    expect(jogosAteAgora(1)).toBe('1 jogo até agora')
    expect(jogosAteAgora(0)).toBe('Nenhum jogo ainda')
  })

  test('a linha do jogo só com o que veio', () => {
    expect(linhaDoJogoDoTema({ autor: 'Rafa Inventa', jogadas: 22 })).toBe(
      'Rafa Inventa · 22 jogadas',
    )
    expect(linhaDoJogoDoTema({ autor: null, jogadas: 1 })).toBe('1 jogada')
    expect(linhaDoJogoDoTema({ autor: 'Céu de Abril', jogadas: null })).toBe('Céu de Abril')
    expect(linhaDoJogoDoTema({ autor: null, jogadas: null })).toBeNull()
  })

  test('os passos são verdadeiros: o jogo já publicado não entra no tema de agora', () => {
    const texto = PASSOS_DO_TEMA.map((passo) => `${passo.titulo} ${passo.texto}`).join(' ')
    expect(PASSOS_DO_TEMA).toHaveLength(3)
    expect(texto).not.toMatch(/já tem/)
    expect(PASSOS_DO_TEMA[1]?.texto).toContain('durante o mês do tema')
    expect(PASSOS_DO_TEMA[1]?.texto).toContain('Atualizar um jogo já publicado não muda o mês dele')
  })

  test('"Ver todos" leva ao Mural com o filtro do tema', () => {
    expect(MURAL_DO_TEMA_HREF).toBe('/comunidade/mural?desafio=1')
  })
})

describe('molduraDoEditor: a moldura dos editores sai das mesmas ferramentas do Criar', () => {
  test('as seis ferramentas, na ordem do Criar, com coleção e ação de cada uma', () => {
    const moldura = molduraDoEditor('molda')
    expect(moldura.tool).toBe('molda')
    expect(moldura.tools.map((item) => item.key)).toEqual([
      'pensa',
      'pinta',
      'molda',
      'estudio',
      'sonora',
      'meu-computador',
    ])
    const porChave = Object.fromEntries(moldura.tools.map((item) => [item.key, item]))
    expect(porChave.pensa?.acao).toEqual({ nome: 'Montar plano de jogo', icone: 'plano' })
    expect(porChave.pinta?.acao).toEqual({ nome: 'Ver desenho', icone: 'olho' })
    expect(porChave.molda?.acao).toEqual({ nome: 'Ver modelo', icone: 'olho' })
    expect(porChave.estudio?.acao).toEqual({ nome: 'Testar jogo', icone: 'jogar' })
    expect(porChave.pinta?.colecao).toBe('Meus desenhos')
    expect(porChave.estudio?.colecao).toBe('Meus jogos')
    for (const item of moldura.tools) expect(item.href.startsWith('/')).toBe(true)
  })

  test('só dados: nenhuma função vai da página do servidor para o cliente', () => {
    const moldura = molduraDoEditor('pinta')
    expect(JSON.parse(JSON.stringify(moldura))).toEqual(moldura)
  })
})
