import { describe, expect, test } from 'bun:test'
import { faixaWorkSummary } from './faixa-work-summary'

const arquiteto = {
  criterios: [
    { id: 'c1', nome: 'Lê de longe', estado: 'conferido', evidencia: 'Contraste 4:1 à noite' },
    { id: 'c2', nome: 'Três cores', estado: 'hipotese', evidencia: '' },
  ],
  decisoes: [{ id: 'd1', decidi: 'Capa azul', criterio: 'c1', vi: 'Some no fundo', aberto: '' }],
  referencias: [
    { id: 'r1', nome: 'Meu esboço', tipo: 'mim', como: '' },
    { id: 'r2', nome: 'Paleta de um jogo', tipo: 'reuso', como: 'Tirei as cores' },
    { id: 'r3', nome: 'Ideia da Ana', tipo: 'ajuda', como: '' },
    { id: 'r4', nome: 'Pose sugerida', tipo: 'zappy', como: '' },
  ],
}

const visionario = {
  proposta: {
    objetivo: 'Personagem do jogo da turma',
    publico: 'a turma do 6º ano',
    criterios: [
      { id: 'p1', nome: 'Dá para ler de longe', origem: 'parte' },
      { id: 'p2', nome: 'Parece corajoso', origem: 'meu' },
    ],
    primeira: [{ id: 'i1', texto: 'Parado e andando' }],
    fora: [{ id: 'i2', texto: 'Pulo' }],
  },
  testes: [
    {
      id: 't1',
      quem: 'colega',
      pergunta: 'aberta',
      texto: 'O que você vê?',
      entendeu: 'Um herói',
      bate: 'sim',
      barreira: 'Botão pequeno',
      criterio: 'p2',
    },
    {
      id: 't2',
      quem: 'alguém de casa',
      pergunta: 'tarefa',
      texto: 'Ache a capa',
      entendeu: 'Achou depois',
      bate: 'parcial',
      barreira: 'Botão pequeno',
      criterio: '',
    },
    {
      id: 't3',
      quem: 'primo',
      pergunta: 'induz',
      texto: 'Ele parece corajoso?',
      entendeu: 'Sim',
      bate: 'sim',
      barreira: '',
      criterio: '',
    },
  ],
  licencas: { r1: 'minha', r2: 'referencia', r3: 'livre', r4: 'naosei' },
  mudei: { r4: 'Mudei a mão e as cores' },
  limites: [{ id: 'l1', texto: 'Sem animação de pulo' }],
  proximo: 'Desenhar o pulo',
  marcos: [
    { id: 'm1', nome: 'Protótipo', estimativa: 2, real: 3, estado: 'feito', recado: '' },
    { id: 'm2', nome: 'Arte final', estimativa: 3, real: null, estado: 'fazendo', recado: '' },
  ],
}

const secao = (doc: unknown, titulo: string) =>
  faixaWorkSummary(doc)?.secoes.find((s) => s.titulo === titulo)?.linhas ?? null

describe('faixaWorkSummary', () => {
  test('sem trabalho da faixa (ou documento torto) é null e nunca lança', () => {
    expect(faixaWorkSummary(null)).toBeNull()
    expect(faixaWorkSummary('texto')).toBeNull()
    expect(faixaWorkSummary([])).toBeNull()
    expect(faixaWorkSummary({ id: 'x', kind: 'sprite' })).toBeNull()
    expect(faixaWorkSummary({ arquiteto: { criterios: 'não' }, visionario: 7 })).toBeNull()
    const hostil = {}
    Object.defineProperty(hostil, 'arquiteto', {
      enumerable: true,
      get() {
        throw new Error('getter')
      },
    })
    expect(faixaWorkSummary(hostil)).toBeNull()
    expect(
      faixaWorkSummary(
        new Proxy(
          {},
          {
            get: () => {
              throw new Error('proxy')
            },
          },
        ),
      ),
    ).toBeNull()
  })

  test('o Arquiteto sozinho: critérios com estado, decisões e créditos sem licença', () => {
    const resumo = faixaWorkSummary({ arquiteto })
    expect(resumo?.faixa).toBe('arquiteto')
    expect(resumo?.secoes.map((s) => s.titulo)).toEqual([
      'Critérios conferidos',
      'Decisões',
      'Créditos',
    ])
    expect(secao({ arquiteto }, 'Critérios conferidos')).toEqual([
      'Lê de longe: Conferido · Viu: Contraste 4:1 à noite',
      'Três cores: Hipótese',
    ])
    expect(secao({ arquiteto }, 'Decisões')).toEqual([
      'Decidiu: Capa azul · Critério: Lê de longe · Viu: Some no fundo',
    ])
    expect(secao({ arquiteto }, 'Créditos')).toEqual([
      'Meu esboço · Feito por mim',
      'Paleta de um jogo · Referência · Como ajudou: Tirei as cores',
      'Ideia da Ana · Contribuição',
      'Pose sugerida · Sugestão de IA',
    ])
  })

  test('o Visionário: Proposta, testes, créditos com licença, limites e marcos, na ordem', () => {
    const doc = { kind: 'sprite', arquiteto, visionario }
    const resumo = faixaWorkSummary(doc)
    expect(resumo?.faixa).toBe('visionario')
    expect(resumo?.secoes.map((s) => s.titulo)).toEqual([
      'Proposta',
      'Critérios conferidos',
      'Testes com pessoas',
      'Decisões',
      'Créditos',
      'Limites conhecidos',
      'Marcos',
    ])
    expect(secao(doc, 'Proposta')).toEqual([
      'Objetivo: Personagem do jogo da turma',
      'Público: a turma do 6º ano',
      'Critério: Dá para ler de longe (da parte)',
      'Critério: Parece corajoso (da pessoa)',
      'Na primeira versão: Parado e andando',
      'Fora desta versão: Pulo',
    ])
    expect(secao(doc, 'Testes com pessoas')).toEqual([
      '2 testes contam: 1 entendeu, 1 em parte.',
      '1 teste ficou fora da conta (a pergunta já dava a resposta).',
      'Barreiras: Botão pequeno',
      'colega · Pergunta aberta · Perguntou: O que você vê? · Entendeu: Um herói · Bateu com a intenção · Critério: Parece corajoso',
      'alguém de casa · Tarefa · Perguntou: Ache a capa · Entendeu: Achou depois · Bateu em parte',
      'primo · Pergunta que induz (fora da conta) · Perguntou: Ele parece corajoso? · Entendeu: Sim · Bateu com a intenção',
    ])
    expect(secao(doc, 'Créditos')).toEqual([
      'Meu esboço · Feito por mim · Licença: Minha',
      'Paleta de um jogo · Referência · Licença: Só referência · Como ajudou: Tirei as cores',
      'Ideia da Ana · Contribuição · Licença: Livre com crédito',
      'Pose sugerida · Sugestão de IA · Licença: Não sei · O que mudou: Mudei a mão e as cores',
    ])
    expect(secao(doc, 'Limites conhecidos')).toEqual([
      'Sem animação de pulo',
      'Próximo passo: Desenhar o pulo',
    ])
    expect(secao(doc, 'Marcos')).toEqual([
      'Protótipo · Feito · Estimou 2 encontros · Levou 3 encontros',
      'Arte final · Fazendo · Estimou 3 encontros',
      'Os marcos feitos levaram, em média, 1 encontro a mais que o estimado.',
    ])
  })

  test('o Visionário sem o Arquiteto ainda lê; o que está fora da régua não aparece', () => {
    const doc = {
      visionario: {
        proposta: { objetivo: 'Só o objetivo', publico: '', criterios: [], primeira: [], fora: [] },
        testes: [{ id: 'bad id', quem: 'x', pergunta: 'aberta', entendeu: 'y', bate: 'sim' }],
        marcos: [{ id: 'm', nome: 'Um', estimativa: 99, estado: 'feito' }],
      },
    }
    const resumo = faixaWorkSummary(doc)
    expect(resumo?.faixa).toBe('visionario')
    expect(resumo?.secoes).toEqual([{ titulo: 'Proposta', linhas: ['Objetivo: Só o objetivo'] }])
  })
})
