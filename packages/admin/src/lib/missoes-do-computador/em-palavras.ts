/** As regras e o exemplo de uma missão do computador, em frases para a equipe. */
import {
  type Command,
  decisao,
  eixos,
  estudos,
  executar,
  iniciar,
  lerRede,
  lerVersao,
  type Machine,
  painelDe,
  projeto,
  type RegraDaMissao,
  rotulosFluxo,
  type SimConfig,
  testar,
  usaNumero,
} from '@sistemazero/core/activity-games/simulador'

const CRIADO: Record<string, string> = {
  slides: 'uma apresentação',
  texto: 'um texto',
  projeto: 'um desenho',
}
const apelido = (nome: string) =>
  nome
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
const juntar = (itens: readonly string[]) =>
  itens.length < 2
    ? (itens[0] ?? '')
    : `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`
const reais = (v: string) =>
  Number(v).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: Number.isInteger(Number(v)) ? 0 : 2,
  })
const curto = (texto: string) => (texto.length > 70 ? `${texto.slice(0, 67).trimEnd()}…` : texto)

/** Os nomes que a pessoa vê na tela no lugar dos identificadores da missão. */
function nomes(c: SimConfig, s: Machine | null) {
  const p = painelDe(c)
  const daLista = (lista: readonly { nome: string }[] | undefined, i: string) =>
    lista?.[Number(i)]?.nome ?? `item ${Number(i) + 1}`
  return {
    /** Dois arquivos com o mesmo nome vão com a data: "Programa (ontem, 18:00)". */
    arquivo: (id: string) => {
      const f = c.files.find((x) => x.id === id)
      if (!f) return s?.files.find((x) => x.id === id)?.name ?? 'o arquivo novo'
      const quando = f.info?.when ?? f.folder
      return c.files.some((x) => x.id !== id && x.name === f.name)
        ? `${f.name} (${quando})`
        : f.name
    },
    /** "em Este PC", "na pasta Fotos". Com `para`, o lugar de chegada: "para a pasta Fotos". */
    lugar: (k = '', para = false) => {
      const fixo = { pc: 'Este PC', nuvem: 'a Nuvem', lixo: 'a Lixeira' }[k]
      const pasta = [...c.files, ...(s?.files ?? [])].find(
        (f) => f.kind === 'pasta' && (f.id === k || apelido(f.name) === k),
      )
      const nome = fixo ?? `a pasta ${pasta?.name ?? k}`
      return para ? `para ${nome}` : nome.startsWith('a ') ? `n${nome}` : `em ${nome}`
    },
    escrito: (k: string) => s?.files.find((f) => apelido(f.name) === k)?.name ?? k,
    pagina: (id: string) => c.pages.find((x) => x.id === id)?.title ?? id,
    pergunta: (id: string) => c.fields.find((f) => f.id === id)?.label ?? id,
    /** O dia, a edição ou o momento que se abre para ler. */
    linha: (i: string) =>
      p?.tipo === 'clima'
        ? daLista(p.dias, i)
        : p?.tipo === 'jornal'
          ? daLista(p.edicoes, i)
          : `item ${Number(i) + 1}`,
    momento: (n: string) =>
      p?.tipo === 'momentos' ? daLista(p.itens, String(Number(n) - 1)) : `momento ${n}`,
    loja: (i: string) =>
      p?.tipo === 'lojas'
        ? daLista(p.lojas, i)
        : `${p?.tipo === 'carrinhos' ? p.nome : 'Loja'} ${'ABC'[Number(i)] ?? i}`,
    contato: (i: string) => (p?.tipo === 'pix' ? daLista(p.contatos, i) : `contato ${i}`),
    quadro: (i: string) => (p?.tipo === 'historia' ? daLista(p.quadros, i) : `quadro ${i}`),
    opcao: (i: string) => (p?.tipo === 'votos' ? daLista(p.opcoes, i) : `opção ${i}`),
    coluna: (n: string) => (p?.tipo === 'tabela' ? (p.colunas[Number(n)] ?? n) : n),
    celula: (i: string) => (p?.tipo === 'tabela' ? daLista(p.linhas, i) : `linha ${i}`),
    dias: (lista: string) =>
      juntar(lista.split(',').map((i) => daLista(p?.tipo === 'clima' ? p.dias : undefined, i))),
    periodo: p?.tipo === 'periodos' ? p.nome.toLowerCase() : 'semanas',
    quantidade: p?.tipo === 'carrinhos' ? (p.quantidade?.nome ?? 'Quantidade') : 'Quantidade',
    /** O botão da Planilha, com o nome que aparece na tela. */
    planilha: {
      soma: 'Somar',
      media: 'Média',
      ordem: 'Maior primeiro',
      filtro: p?.tipo === 'tabela' && p.filtro ? `Só ${p.filtro.nome}` : 'Filtrar',
    } as Record<string, string | undefined>,
    unidade: p?.tipo === 'canteiro' ? (p.unidade ?? 'm') : 'm',
    comeco: (i: string) => c.write?.lines?.[Number(i)]?.trim() ?? `linha ${Number(i) + 1}`,
  }
}

/** O que a regra pede, dito como um fato: "Há uma cópia de Mapa de hoje em Este PC". */
function parametros(c: SimConfig, dado: string) {
  const [valores = '', texto] = dado.split('|')
  const nums = valores.split(',').map(Number)
  return (
    (typeof c.workshop === 'string'
      ? eixos(c.workshop)
          .map(([nome, op], i) => `${nome} em ${op[nums[i] ?? 0]}`)
          .join(', ')
      : '') + (texto ? ` · ${texto}` : '')
  )
}
export function regraEmPalavras(c: SimConfig, regra: RegraDaMissao, s: Machine | null): string {
  const n = nomes(c, s)
  const [tipo = '', a = '', b = ''] = regra.key.split(':')
  const [v = ''] = regra.accept
  const nao = v === 'nao'
  const mais = regra.accept.length > 1
  if (n.planilha[tipo]) return `Usou “${n.planilha[tipo]}” na Planilha`
  switch (tipo) {
    case 'campo':
      return `“${n.pergunta(a)}”: ${regra.accept.join(' ou ')}`
    case 'respondeu':
      return 'Respondeu a todas as perguntas'
    /* arquivos */
    case 'em': {
      if (nao) return `${n.arquivo(a)} não está ${n.lugar(b)}`
      const original = c.files.some((f) => f.id === a && f.folder === b)
      return `${n.arquivo(a)} ${original ? 'continua' : 'está'} ${n.lugar(b)}`
    }
    case 'tem':
      return `${nao ? 'Não há' : 'Há'} um item chamado “${n.escrito(a)}” ${n.lugar(b)}`
    case 'nome':
      return v.startsWith('~')
        ? `O nome novo de ${n.arquivo(a)} tem ${v
            .slice(1)
            .split('|')
            .map((x) => `“${x}”`)
            .join(' ou ')}`
        : `${n.arquivo(a)} se chama “${n.escrito(apelido(v))}”`
    case 'versao': {
      const versao = c.files.find((f) => f.id === a)?.versions?.find((x) => x.id === v)
      return `${n.arquivo(a)} está na versão de ${versao?.when ?? v}`
    }
    case 'acesso':
      return `O acesso ${a ? `a ${n.arquivo(a)}` : 'escolhido'} é “${v}”`
    case 'pegou':
      return `Copiou ou recortou ${n.arquivo(a)}`
    case 'copiou':
      return `Copiou e colou ${n.arquivo(a)}`
    case 'moveu':
      return `Moveu ${n.arquivo(a)}`
    case 'voltou':
      return `Trouxe ${n.arquivo(a)} de volta da Lixeira`
    case 'abriu':
      return nao ? `Não abriu ${n.arquivo(a)}` : `Abriu ${n.arquivo(a)}`
    case 'aberto':
      return `${n.arquivo(v)} está aberto`
    case 'copiaLocal':
      return `Abriu a cópia de ${n.arquivo(a)} em Este PC com a internet desligada`
    case 'semRede':
      return `Abriu ${n.arquivo(a)} com a internet desligada`
    case 'baixou':
      return `Baixou a figura de ${n.pagina(a)}`
    case 'net':
      return `A internet está ${v === 'on' ? 'ligada' : 'desligada'}`
    case 'saida':
      return `O som sai por ${v}`
    /* páginas e recados */
    case 'viu':
      return `Leu ${n.pagina(a)}`
    case 'pagina':
      return `${n.pagina(v)} está aberta no Navegador`
    case 'busca':
      return `Procurou por “${v}”`
    case 'citar':
      return `Citou ${juntar(v.split(',').map(n.pagina))}`
    case 'fontes':
      return `Citou ${v} fontes`
    case 'independentes':
      return 'As duas fontes são de lugares diferentes'
    case 'enviadoDe':
      return `Enviou ${n.arquivo(v)} em Mensagens`
    case 'anexoDe':
      return `Anexou ${n.arquivo(v)} em Mensagens`
    case 'enviado':
      return mais ? 'Enviou um dos recados certos' : `Enviou o recado “${curto(v)}”`
    /* editores */
    case 'criou':
      return `Salvou ${CRIADO[a] ?? a}`
    case 'escreveu':
      return a ? `Completou “${n.comeco(a)}”` : 'Escreveu e salvou um texto'
    case 'escreveuOffline':
      return `Escreveu “${curto(v)}” com a internet desligada`
    case 'texto':
      return `O texto “${n.escrito(apelido(a))}” diz “${curto(v)}”`
    case 'frase':
      return `A frase ficou “${curto(v)}”`
    case 'slide':
      return `Fez o slide ${Number(a) + 1}`
    case 'apresentar':
      return 'Apresentou os slides'
    case 'rascunho':
      return a === 'Slides'
        ? `Os slides dizem ${juntar(v.split('~').map((x) => `“${curto(x)}”`))}`
        : a === 'Desenho'
          ? 'O desenho está igual ao modelo'
          : `O texto diz “${curto(v)}”`
    case 'igual':
      return 'O desenho está igual ao modelo'
    case 'pintou':
    case 'rabiscou':
      return 'Pintou alguma coisa no Desenho'
    case 'coloriu':
      return 'Usou duas cores ou mais'
    case 'cores':
      return `Usou ${mais ? `${v} cores ou mais` : `${v} cores`}`
    case 'exportou':
      return 'Exportou a imagem'
    /* laboratórios e dinheiro */
    case 'lado':
      return `A largura é ${v} ${n.unidade}`
    case 'altura':
      return `A altura é ${v} ${n.unidade}`
    case 'area':
      return `A área é ${v} quadrados`
    case 'volta':
      return `A volta é ${v} ${n.unidade}`
    case 'testou':
      return `Testou o formato ${a.replace('x', ' × ')}`
    case 'testes':
      return `Testou ${v} formatos`
    case 'plantou':
      return `Plantou ${v} flores`
    case 'flores':
      return mais
        ? 'As flores formam um dos desenhos certos'
        : `As flores estão nos quadrados ${juntar(v.split(',').map((x) => String(Number(x) + 1)))}`
    case 'linha':
      return a ? `Abriu ${n.linha(a)}` : `${n.linha(v)} ficou aberto no fim`
    case 'marcou':
      return `Marcou ${n.dias(v)}`
    case 'contou':
    case 'total':
      return 'Contou todos os votos'
    case 'porcento':
      return 'Mostrou as porcentagens'
    case 'cel':
      return `Na Planilha, ${n.celula(a)} vale ${v}`
    case 'tabela':
      return 'Passou todos os números para a Planilha'
    case 'grafico':
      return `Fez o gráfico de ${n.coluna(v)}`
    case 'quadro':
      return `O quadro ${Number(a) + 1} é ${n.quadro(v)}`
    case 'somou':
      return `Abriu o total de ${n.loja(a)}`
    case 'quantidade':
      return `${n.quantidade}: ${v}`
    case 'guardou':
      return `Guardou ${v} moedas`
    case 'juntou':
      return `Juntou ${reais(v)}`
    case 'separou':
      return `Separou ${reais(v)}`
    case 'notas':
      return mais ? 'Separou um dos grupos certos de notas' : 'Separou as notas certas'
    case 'periodos':
      return `Parou em ${v} ${n.periodo}`
    case 'mes':
      return a ? `Viu ${n.momento(a)}` : `Chegou até ${n.momento(v)}`
    case 'contato':
    case 'recebeu':
      return `Quem recebe é ${n.contato(v)}`
    case 'pix':
      return `Pagou ${reais(v)} no Pix`
    case 'ensaio':
      return `Testou ${parametros(c, a)}`
    case 'resultado':
      return `Entrada ${c.flow?.entradas[Number(a)]} devolve ${v}`
    case 'comparou':
      return 'Registrou duas versões que atendem às condições do desafio'
    case 'explicou':
      return 'Salvou a explicação da revisão'
    case 'estrutura':
      return c.flow?.exige
        ? `Executou o bloco ${rotulosFluxo[c.flow.exige]}`
        : 'Executou a estrutura pedida'
    case 'lista':
      return `Lista ${Number(a) + 1} produz [${v}]`
    case 'estado':
      return `Estado final na entrada ${Number(a) + 1} igual a ${v}`
    case 'revisou':
      return c.estudo && projeto(c.estudo)
        ? 'Enviou uma revisão que atende ao pedido'
        : 'Salvou uma revisão que atende ao pedido'
    case 'oficina':
      return 'Cumpriu o pedido da Oficina de Ideias'
    case 'caminhos':
      return 'Usou uma decisão no fluxo'
    case 'privado':
      return 'Testou o gravador com acesso mínimo e encerrou o uso'
    case 'publicado':
      return 'Testou e publicou a página no mural simulado'
    case 'revisou':
      return 'Registrou a primeira versão e salvou a revisão pedida'
    case 'copiaLocal':
      return `Abriu uma cópia de ${n.arquivo(a)} ${n.lugar('pc')} com a internet desligada`
    case 'revisao':
      return `Reabriu a cópia de ${n.arquivo(a)} com o nome ${v}`
    case 'digitou':
      return 'Completou a rodada de digitação'
    default:
      return regra.key
  }
}

/** As ações que se repetem muito viram uma linha só, com a conta: "Pintar 24 quadrados". */
const EM_GRUPO: Record<string, (n: number) => string> = {
  traco: (n) => `Pintar ${n} ${n === 1 ? 'quadrado' : 'quadrados'}`,
  voto: (n) => `Registrar ${n} ${n === 1 ? 'voto' : 'votos'}`,
  planta: (n) => `Plantar em ${n} ${n === 1 ? 'quadrado' : 'quadrados'}`,
  moeda: (n) => `Guardar ${n} ${n === 1 ? 'moeda' : 'moedas'}`,
  nota: (n) => `Separar ${n} ${n === 1 ? 'nota' : 'notas'}`,
  bloco: (n) => `Montar a frase com ${n} ${n === 1 ? 'pedaço' : 'pedaços'}`,
  digitou: () => 'Completar a rodada de digitação',
  tecla: () => 'Completar a rodada de digitação',
}

/** O registro no laboratório, com os nomes dos botões e dos controles da tela. */
function registro(c: SimConfig, s: Machine, dado: string) {
  const versao = c.estudo && lerVersao(c.estudo, dado)
  if (!c.estudo || !versao) return 'Registrar no laboratório'
  const revisao = !!s.values.referencia
  const botao = projeto(c.estudo)
    ? `Enviar a ${revisao ? 'revisão' : 'proposta'}`
    : revisao
      ? 'Salvar a revisão'
      : 'Registrar o início'
  const valores = estudos[c.estudo].controles.map(
    ({ nome, opcoes }, i) => `${nome} em ${opcoes?.[versao.dados[i] ?? 0] ?? versao.dados[i]}`,
  )
  const escrito = curto(versao.texto.split('\n')[0] ?? '')
  return `${botao} · ${valores.join(', ')}${escrito ? ` · “${escrito}”` : ''}`
}

function acao(c: SimConfig, s: Machine, [chave, v]: Command): string {
  const n = nomes(c, s)
  const [tipo = '', a = ''] = chave.split(':')
  const varios = () => juntar(v.split(',').map(n.arquivo))
  if (n.planilha[tipo])
    return v ? `Usar “${n.planilha[tipo]}” na Planilha` : `Desligar “${n.planilha[tipo]}”`
  switch (tipo) {
    case 'campo':
      return `Responder “${v}”`
    case 'documentar':
      return registro(c, s, v)
    case 'prever':
      return 'Registrar uma hipótese inicial sem nota'
    case 'investigar':
      return `Registrar versão · ${c.lab ? (testar(c.lab, v) ?? 'Confira os dados') : c.title}`
    case 'documentar':
      return s.values.referencia
        ? 'Salvar a segunda versão com as mudanças pedidas'
        : 'Registrar a primeira versão no caderno'
    case 'revisarLab':
      return `Explicar a mudança · ${v}`
    case 'oficina':
      return `Testar o pedido ${c.title} e concluir após conferir o prazo e o custo`
    case 'ensaiar':
      return `Testar ${parametros(c, v)}`
    case 'fluxo':
      return (
        'Ligar os blocos · ' +
        lerRede(v)
          ?.map(([op, num, a, b], i) => {
            const bloco = `${i + 1}. ${rotulosFluxo[op]}${usaNumero(op) ? ` ${num}` : ''}`
            if (op === 'voltar' || op === 'somarRetorno') return bloco
            if (op === 'chamar') return `${bloco} → chamada ${a}, retorno ${b || 'fim'}`
            return `${bloco} → ${decisao(op) ? `sim ${a || 'fim'}, não ${b || 'fim'}` : a || 'fim'}`
          })
          .join(' / ')
      )
    case 'rodar':
      return `Executar com entrada ${c.flow?.entradas[Number(v)]}`
    case 'copiar':
      return `Copiar ${varios()}`
    case 'recortar':
      return `Recortar ${varios()}`
    case 'colar':
      return `Colar ${n.lugar(v)}`
    case 'mover':
      return `Levar ${varios()} ${n.lugar(a, true)}`
    case 'nova':
      return `Criar a pasta ${v}`
    case 'renomear':
      return `Mudar o nome de ${n.arquivo(a)} para “${v}”`
    case 'excluir':
      return `Excluir ${varios()}`
    case 'restaurar':
      return `Restaurar ${varios()}`
    case 'trocar':
      return `Ir ${n.lugar(v, true)}`
    case 'abrir':
      return `Abrir ${n.arquivo(v)}`
    case 'baixar':
      return `Baixar a figura de ${n.pagina(v)}`
    case 'versao': {
      const versao = c.files.find((f) => f.id === a)?.versions?.find((x) => x.id === v)
      return `Voltar ${n.arquivo(a)} para a versão de ${versao?.when ?? v}`
    }
    case 'acesso':
      return `Mudar o acesso${a ? ` a ${n.arquivo(a)}` : ''} para “${v}”`
    case 'net':
      return v === 'off' ? 'Desligar a internet' : 'Ligar a internet'
    case 'saida':
      return `Escolher ${v} para o som`
    case 'busca':
      return `Procurar por “${v}”`
    case 'pagina':
      return `Ler ${n.pagina(v)}`
    case 'citar':
      return `Citar ${n.pagina(v)}`
    case 'anexo':
      return v ? `Anexar ${n.arquivo(v)}` : 'Tirar o anexo'
    case 'enviar':
      return `Enviar o recado “${curto(v)}”`
    case 'rascunho':
      return a === 'Desenho'
        ? 'Fazer o desenho'
        : `Escrever “${curto(v.split(/[~\n]/)[0] ?? '')}”${/[~\n]/.test(v) ? ' e o resto' : ''}`
    case 'salvar':
      return `Salvar “${v.split('|')[1] ?? ''}” ${n.lugar(a)}`
    case 'apresentar':
      return 'Apresentar os slides'
    case 'exportar':
      return 'Exportar a imagem'
    case 'lado':
      return `Pôr a largura em ${v} ${n.unidade}`
    case 'altura':
      return `Pôr a altura em ${v} ${n.unidade}`
    case 'teste':
      return 'Guardar este formato nos testes'
    case 'linha':
      return `Abrir ${n.linha(v)}`
    case 'marca':
      return `Marcar ${n.dias(v)}`
    case 'porcento':
      return 'Mostrar as porcentagens'
    case 'cel':
      return `Pôr ${v} em ${n.celula(a)}`
    case 'grafico':
      return v ? `Fazer o gráfico de ${n.coluna(v)}` : 'Fechar o gráfico'
    case 'quadro':
      return `Pôr ${n.quadro(v)} no quadro ${Number(a) + 1}`
    case 'produto':
      return `Abrir o total de ${n.loja(v)}`
    case 'quantidade':
      return `Escolher ${v} em ${n.quantidade}`
    case 'periodos':
      return `Avançar até ${v} ${n.periodo}`
    case 'mes':
      return `Ver ${n.momento(v)}`
    case 'contato':
      return `Escolher ${n.contato(v)}`
    case 'pago':
      return `Digitar ${reais(v || '0')}`
    case 'pix':
      return `Pagar ${reais(v)} no Pix`
    default:
      return chave
  }
}

/** O caminho do exemplo, uma ação por linha, com os nomes de cada momento. */
export function exemploEmPalavras(c: SimConfig, exemplo: readonly Command[]): string[] {
  const s = iniciar(c)
  const linhas: string[] = []
  for (let i = 0; i < exemplo.length; i++) {
    const passo = exemplo[i] as Command
    const tipo = passo[0].split(':')[0] ?? ''
    const grupo = Object.hasOwn(EM_GRUPO, tipo) ? EM_GRUPO[tipo] : undefined
    let quantos = 1
    if (grupo) while (exemplo[i + quantos]?.[0].split(':')[0] === tipo) quantos++
    linhas.push(grupo ? grupo(quantos) : acao(c, s, passo))
    for (const x of exemplo.slice(i, i + quantos)) executar(c, s, x)
    i += quantos - 1
  }
  return linhas
}
