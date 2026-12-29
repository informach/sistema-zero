import { defineExplorador, xnotYet, xok } from '../base'
import { fatos, oQueFalta, passosDaMissao } from './conferencia'
import { marcaDe, type SimConfig, simConfig, simPlay, simSolution } from './contrato'
import { estatistico, geometrico } from './laboratorios'
import { casasDoDesenho, coresDaMissao, iniciar, quantosSlides, reproduzir } from './maquina'
import { painelDe } from './painel'

export * from './busca'
export * from './conferencia'
export * from './contrato'
export * from './digitacao'
export * from './estudos'
export * from './experimentos'
export * from './fluxograma'
export * from './laboratorios'
export * from './maquina'
export * from './painel'

/** O Zappy, quando todos os passos já foram feitos. */
export const PRONTO_PARA_CONFERIR = 'Pronto! Agora toque em Conferir.'

/** A missão inteira é uma rodada de digitação. */
const soDigitar = (c: SimConfig) =>
  c.apps.length === 1 && c.apps[0] === 'Digitação' && c.typing !== undefined

type Falha = [string[], string]
const LUGARES = ['pc', 'lixo', 'nuvem']

/** O programa em que o laboratório aparece. */
function programaDoPainel(c: SimConfig): SimConfig['apps'][number] | null {
  const p = painelDe(c)
  if (!p) return null
  if (p.tipo === 'tabela') return 'Planilha'
  if (p.tipo === 'jornal') return 'Jornal'
  if (p.tipo === 'momentos') return 'Investimentos'
  if (p.tipo === 'historia') return 'Slides'
  if (['compra', 'lojas', 'carrinhos'].includes(p.tipo)) return 'Mercado'
  if (['cofre', 'notas', 'pix', 'faltam', 'semanas'].includes(p.tipo)) return 'Banco'
  if (p.tipo === 'periodos') return c.apps.includes('Investimentos') ? 'Investimentos' : 'Banco'
  return 'Laboratório'
}

function problemaDoPainel(c: SimConfig): Falha | null {
  const p = c.panel
  const pergunta = c.fields.find((f) => f.inside)
  const respostas = (n: number): Falha | null =>
    pergunta && pergunta.choices.length !== n
      ? [['fields'], 'A pergunta de dentro do programa precisa de uma resposta por desenho.']
      : null
  // Sem painel, quem responde são as páginas, lado a lado no Navegador.
  if (!p) return respostas(c.apps.includes('Navegador') ? c.pages.length : 0)
  switch (p.tipo) {
    case 'clima':
      if (p.modo === 'faixas' && p.dias.some((d) => d.min === undefined || d.max === undefined))
        return [['panel'], 'Informe a mínima e a máxima de cada dia.']
      if (p.modo === 'faixas' && p.dias.some((d) => (d.min ?? 0) > (d.max ?? 0)))
        return [['panel'], 'A mínima passou da máxima.']
      if (p.modo !== 'faixas' && p.dias.some((d) => !d.tempo))
        return [['panel'], 'Informe o tempo de cada dia.']
      return p.modo === 'figuras' ? respostas(p.dias.length) : null
    case 'votos':
      if (p.fila.some((voto) => !p.opcoes[voto.opcao]) || p.ja.length > p.opcoes.length)
        return [['panel'], 'Há voto para uma opção que não existe.']
      return p.modo === 'figuras' && !p.fila.length ? respostas(p.opcoes.length) : null
    case 'compra':
      return respostas(p.itens.length)
    case 'lojas':
      return respostas(p.lojas.length)
    case 'carrinhos':
      return p.lojas.some((l) =>
        l.linhas.some(
          (x, i) =>
            (x.valor === undefined) === (x.porcento === undefined) ||
            (!i && x.porcento !== undefined),
        ),
      )
        ? [['panel'], 'Cada linha do carrinho tem um valor ou uma porcentagem.']
        : null
    case 'faltam':
      return p.tem >= p.preco ? [['panel'], 'Já tem o bastante para comprar.'] : null
    case 'tabela':
      if (p.linhas.some((l) => l.valores.length !== p.colunas.length - 1))
        return [['panel'], 'Cada linha precisa de um valor por coluna.']
      if (p.coluna > p.colunas.length - 1) return [['panel'], 'A coluna do gráfico não existe.']
      if (p.comandos.includes('filtro') && !p.filtro)
        return [['panel'], 'Diga o que o filtro mostra.']
      return p.filtro?.linhas.some((i) => i >= p.linhas.length)
        ? [['panel'], 'O filtro mostra uma linha que não existe.']
        : null
    default:
      return null
  }
}

export const simLogica = defineExplorador(
  { config: simConfig, play: simPlay, solution: simSolution },
  {
    label: 'Computador das atividades',
    guide: {
      skill: 'Testar uma estratégia e conferir o resultado.',
      home: 'Use os controles da missão e compare as tentativas.',
    },
    configIssue(c) {
      if (
        c.estudo &&
        (c.apps[0] !== 'Laboratório' ||
          c.apps.length !== 1 ||
          c.lab ||
          c.flow ||
          c.workshop ||
          c.model !== 'desktop')
      )
        return [['estudo'], 'O estudo requer uma janela exclusiva do Laboratório.']
      if (new Set(c.apps).size !== c.apps.length || c.data.some((x) => !Number.isFinite(x)))
        return [['apps'], 'Revise os aplicativos.']
      if (
        c.lab &&
        c.apps[0] !==
          (geometrico(c.lab) ? 'Geometria' : estatistico(c.lab) ? 'Planilha' : 'Laboratório')
      )
        return [['apps'], 'Selecione o aplicativo correspondente ao laboratório.']
      if (c.treinoLivre && c.typing)
        return [['typing'], 'O treino livre e a digitação avaliada usam modos diferentes.']
      if (c.apps.includes('Fluxograma') !== Boolean(c.flow))
        return [['flow'], 'Inclua o programa e as entradas do fluxograma juntos.']
      if (typeof c.workshop === 'object' && c.workshop.round > 3 && c.band !== 'arquiteto')
        return [['workshop'], 'Pedido exclusivo do Arquiteto.']
      if (c.comparacaoOrientada && !c.lab)
        return [['comparacaoOrientada'], 'A comparação exige um laboratório.']
      if (c.lab && (c.flow || c.workshop))
        return [['lab'], 'Escolha apenas um ambiente por missão.']
      if (c.typing && !c.apps.includes('Digitação'))
        return [['apps'], 'Inclua o aplicativo Digitação.']
      if (typeof c.workshop === 'object' && !c.apps.includes('Oficina de Ideias'))
        return [['apps'], 'Inclua a Oficina de Ideias.']
      const alvo = c.typing?.phrase
      if (alvo && c.band === 'faisca' && !/^(?:[aeiou]+|[123]+)$/.test(alvo))
        return [['typing', 'phrase'], 'Use apenas vogais ou apenas os números de 1 a 3.']
      if (alvo && c.band === 'explorador' && alvo !== alvo.toLowerCase())
        return [['typing', 'phrase'], 'Use letras minúsculas.']
      if (!c.panel) {
        if (
          c.model === 'temperatura' &&
          (!c.labels.length || c.data.length !== c.labels.length * 2)
        )
          return [['data'], 'Informe mínima e máxima por dia.']
        if (c.model === 'tabela' && (!c.labels.length || c.labels.length !== c.data.length))
          return [['data'], 'Informe um valor por linha.']
        if (c.model === 'votos' && (!c.data.length || c.data.some((x) => !c.labels[x])))
          return [['data'], 'Revise as respostas.']
        if (c.model === 'jornal' && c.labels.length < 2)
          return [['labels'], 'Inclua pelo menos duas edições.']
        const minimo: Partial<Record<SimConfig['model'], number>> = {
          loja: 3,
          bolsa: 3,
          orcamento: 2,
          juros: 2,
          banco: 1,
        }
        if (c.data.length < (minimo[c.model] ?? 0))
          return [['data'], 'Faltam valores para executar esta simulação.']
      }
      if (c.fields.some((f) => new Set(f.choices).size !== f.choices.length))
        return [['fields'], 'Diferencie as alternativas.']
      if (c.fields.some((f) => f.art && f.art.length !== f.choices.length))
        return [['fields'], 'Cada resposta precisa da sua figura.']
      const programa = programaDoPainel(c)
      if (programa && !c.apps.includes(programa))
        return [['apps'], `Inclua o aplicativo ${programa}.`]
      const ids = [...c.files, ...c.pages, ...c.fields].map((x) => x.id)
      const pasta = (k: string | undefined) =>
        k === 'pc' || k === 'nuvem' || c.files.some((d) => d.id === k && d.kind === 'pasta')
      if (
        c.card ||
        new Set(ids).size !== ids.length ||
        ids.some((i) => LUGARES.includes(i) || i.startsWith('novo-')) ||
        c.files.some((f) =>
          f.folder === 'lixo' ? !pasta(f.from ?? 'pc') : !pasta(f.folder) || f.from !== undefined,
        ) ||
        // Uma pasta mora direto num lugar: não há pasta dentro de pasta.
        c.files.some((f) => f.kind === 'pasta' && !LUGARES.includes(f.folder))
      )
        return [['id'], 'Revise as identidades e as pastas.']
      if (c.model === 'pesquisa' && (!c.apps.includes('Navegador') || c.pages.length < 2))
        return [['pages'], 'Faltam fontes para a pesquisa.']
      const casas = casasDoDesenho(c)
      const cores = coresDaMissao(c).length
      if (
        [c.draw?.model, c.draw?.start].some(
          (d) =>
            d !== undefined && (d.length !== casas || [...d].some((x) => !(Number(x) <= cores))),
        )
      )
        return [['draw'], 'O desenho não cabe na folha ou usa uma cor que a missão não tem.']
      if (c.slides?.ready && c.slides.ready.length > quantosSlides(c))
        return [['slides'], 'Há mais textos prontos do que slides.']
      // A configuração é pública: um passo nunca diz qual é a resposta de uma pergunta.
      if (
        c.steps?.some((p) => p.done.some((d) => d.key.startsWith('campo:') && d.is !== undefined))
      )
        return [['steps'], 'O passo não pode trazer a resposta da pergunta.']
      if (c.steps?.some((p) => p.app && !c.apps.includes(p.app)))
        return [['steps'], 'Um passo usa um programa que a missão não tem.']
      const inicio = iniciar(c)
      if (c.steps && passosDaMissao(c, inicio).atual !== 0)
        return [['steps'], 'O primeiro passo já começa feito.']
      return problemaDoPainel(c)
    },
    solutionIssue(c, s) {
      const final = reproduzir(c, s.example)
      if (s.card || c.id !== s.id || !final || oQueFalta(c, final, s.rules))
        return 'O exemplo não resolve esta missão.'
      if (c.steps && passosDaMissao(c, final).atual !== c.steps.length)
        return 'O exemplo resolve a missão e deixa um passo sem fazer.'
      return null
    },
    initialPlay: (c) => ({ mechanic: 'simulador', id: c.id, steps: [] }),
    playIssue: (c, p) =>
      p.id !== c.id || JSON.stringify(p).length > 7400 || !reproduzir(c, p.steps)
        ? 'A tentativa não pertence a este cenário.'
        : null,
    // Só uma frase para digitar: a última letra certa já confere.
    hasCheckButton: (c) => !soDigitar(c),
    decides: (c, antes, agora) => soDigitar(c) && agora.steps.length > antes.steps.length,
    answered: (_, p) => p.steps.length > 0,
    evaluate(c, s, p) {
      const estado = reproduzir(c, p.steps)
      const falta = estado && oQueFalta(c, estado, s.rules)
      if (!estado || falta)
        return xnotYet(falta?.hint ?? 'Revise a tentativa.', 'Revise a missão.', [
          'ajustar',
          ...(estado && falta ? marcasDoEngano(c, estado, falta) : []),
        ])
      return xok(s.explanation, c.title)
    },
  },
)

/** O que a tela destaca em amarelo: a resposta escolhida ou o arquivo que não era o pedido. */
function marcasDoEngano(
  c: SimConfig,
  s: NonNullable<ReturnType<typeof reproduzir>>,
  falta: NonNullable<ReturnType<typeof oQueFalta>>,
): string[] {
  const { key = '', tem } = falta
  if (key.startsWith('campo:') && tem !== undefined) return [marcaDe('campo', key.slice(6))]
  const v = fatos(c, s)
  // O arquivo aberto, copiado ou anexado no lugar do pedido.
  const mexido = v.enviadoDe ?? v.abertoDe ?? s.files.find((f) => f.id === v.chegou)?.origin
  const daMissao = /^(em|abriu|semRede|pegou|copiou|moveu|enviadoDe|anexoDe|abertoDe)(:|$)/.test(
    key,
  )
  return daMissao && mexido && c.files.some((f) => f.id === mexido) && !key.includes(`:${mexido}`)
    ? [marcaDe('arquivo', mexido)]
    : []
}

export * from './realizador'
