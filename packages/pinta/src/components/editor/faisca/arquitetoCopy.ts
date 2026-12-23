/**
 * As frases do Pinta do Arquiteto (17/12/2026, prancha 3 do canvas "Pinta e Molda para o
 * Arquiteto"). Módulo próprio, FORA do `COPY` (o `regionPlayer.generated.ts` embute o `COPY`
 * inteiro e não pode mudar nesta entrega).
 *
 * ⚠️ Funções que recebem texto da criança (nomes de critérios, cores, versões, decisões) devolvem
 * frases que NUNCA vão à voz da plataforma: a tela as marca como `fixa: false`.
 * Sem travessão em texto visível.
 */
import type {
  ArquitetoContexto,
  ArquitetoReferenciaTipo,
} from '@sistemazero/core/creations/arquiteto-work'

export const ARQUITETO_COPY = {
  voltar: 'Voltar para Minhas criações',
  dicaInicial: 'Toque numa parte para escolher. Camadas e grupos ficam na coluna.',
  tarefa: 'Tarefa',
  tarefas: {
    desenhar: 'Desenhar',
    comparar: 'Comparar',
    conferir: 'Conferir',
    estados: 'Estados',
  },
  tarefaFala: {
    desenhar: 'Toque numa parte para escolher. Camadas e grupos ficam na coluna.',
    comparar: 'Duas formas da mesma ideia. Julgue cada critério; quem escolhe é você.',
    conferir: 'Ligue os contextos que respondem a cada critério.',
    estados: 'Cada estado é uma animação. As setas dizem quando um vira o outro.',
  },
  colunaDa: {
    desenhar: 'Camadas e composição',
    comparar: 'Comparar A e B',
    conferir: 'Conferir em contextos',
    estados: 'Estados e ritmo',
  },
  paineis: {
    decisoes: 'Decisões',
    versoes: 'Versões',
    arquivo: 'Arquivo',
    apoios: 'Apoios',
  },
  painelFala: {
    decisoes: 'Decidi, por qual critério, o que vi e o que ainda não sei.',
    versoes: 'Cada versão guarda o porquê. Uma alternativa é uma versão que você compara.',
    arquivo: 'Referências e créditos dizem como cada coisa entrou no desenho.',
    apoios: 'Apoios: números, graus, atalhos, menos movimento.',
  },
  ferramentas: 'Ferramentas',
  ferramentaTitulo: (nome: string, tecla: string | null) => (tecla ? `${nome} (${tecla})` : nome),
  ferramentaFala: (nome: string, tecla: string | null) =>
    tecla ? `${nome} (${tecla}).` : `${nome}.`,
  novaNestaFaixa: 'Nova nesta faixa',
  novaSr: ', nova nesta faixa',
  tool: {
    formas: 'Formas',
    degrade: 'Degradê',
    misturar: 'Misturar',
  },
  novidade: {
    pontos: {
      titulo: 'Pontos e curvas',
      faz: 'Mexe nos pontos de uma forma, um por um, e transforma uma ponta em curva.',
      quando: 'Quando a forma está quase certa e só uma ponta ou uma dobra precisa mudar.',
    },
    caneta: {
      titulo: 'Caneta',
      faz: 'Desenha uma forma ponto a ponto, com curvas quando você arrasta.',
      quando: 'Para uma forma que nenhuma das prontas dá, como a dobra de uma capa ao vento.',
    },
    texto: {
      titulo: 'Texto',
      faz: 'Escreve no desenho com as fontes do Pinta.',
      quando: 'Placas, nomes e números que fazem parte da arte do jogo.',
    },
    degrade: {
      titulo: 'Degradê',
      faz: 'Pinta uma forma passando de uma cor para outra.',
      quando: 'Brilho no metal ou o céu de uma fase. Confira sem cor depois: o degradê pode sumir.',
    },
    misturar: {
      titulo: 'Misturar formas',
      faz: 'Une duas formas, tira uma da outra ou guarda só o pedaço em comum.',
      quando: 'Para recortar uma janela ou uma viseira sem desenhar o recorte à mão.',
    },
  },
  oQueFaz: 'O que faz',
  quandoUsar: 'Quando usar',
  fechar: 'Fechar',
  experimentar: 'Experimentar num estudo',
  usarNoDesenho: 'Usar no desenho',
  novaFala: (titulo: string) =>
    `${titulo}: nova nesta faixa. Dá para experimentar numa cópia antes.`,
  usarFala: 'Pronto para usar no desenho. Desfazer (Ctrl+Z) volta qualquer passo.',
  estudoAberto: 'Estudo aberto: uma cópia do desenho. Experimente à vontade; nada muda no desenho.',
  estudoFaixa: (titulo: string) => `Estudo de ${titulo}: uma cópia. Nada aqui muda o desenho.`,
  voltarAoDesenho: 'Voltar ao desenho',
  estudoSaiu: 'De volta ao desenho. O estudo fica em Versões, se quiser rever.',
  estudoNaoAbriu: 'Não deu para abrir o estudo agora: as versões estão cheias.',
  antesDoEstudo: (titulo: string) => `Antes do estudo de ${titulo}`,
  nomeDoEstudo: (titulo: string) => `Estudo de ${titulo}`,
  porqueDoEstudo: 'versão temporária para experimentar',
  // Cartas das ferramentas novas.
  degradePresets: {
    horizontal: 'Para o lado',
    vertical: 'Para baixo',
    radial: 'Do meio',
  },
  semDegrade: 'Cor lisa',
  degradeAria: 'Jeito do degradê',
  degradeEscolha: 'Escolha uma forma para pintar com degradê.',
  degradeFeito: 'Degradê aplicado. Confira sem cor depois: o degradê pode sumir.',
  misturarAria: 'Jeito de misturar',
  misturar: {
    unir: 'Unir',
    'menos-frente': 'Tirar a da frente',
    intersecao: 'Só o comum',
    excluir: 'Tirar o comum',
  },
  misturarEscolha: 'Escolha duas formas que se encostam para misturar.',
  misturarFeito: 'Formas misturadas. Desfazer (Ctrl+Z) volta.',
  // Barra do palco.
  guiasEmTercos: 'Guias em terços',
  tamanhoDoQuadro: 'Tamanho do quadro',
  dimensao: (w: number, h: number) => `${w} × ${h}`,
  testarNoJogo: 'Testar as duas no jogo',
  papelDeSeda: 'Papel de seda',
  verMexer: 'Ver mexer',
  parar: 'Parar',
  proximoQuadro: 'Próximo quadro',
  // Cores do projeto.
  coresDoProjeto: 'Cores do projeto',
  coresNota: 'Cada forma usa uma cor com nome. A variação troca a paleta inteira.',
  semCores: 'Nenhuma cor com nome ainda. Dê nome à cor de agora.',
  variacaoAria: 'Variação de cores',
  variacaoBase: 'Base',
  novaCor: 'Nova cor',
  nomeDaCor: 'Nome da cor',
  nomeDaCorDica: 'pele, capa, pedra',
  guardarCor: 'Guardar',
  corSemNome: 'Uma cor do projeto precisa de nome.',
  coresCheias: 'O projeto já tem 16 cores com nome.',
  corGuardada: (nome: string) => `A cor ${nome} entrou no projeto.`,
  usarCor: (nome: string) => `Usar ${nome}`,
  trocarCor: (nome: string) => `Trocar a cor ${nome}`,
  corTrocada: (nome: string) =>
    `A cor ${nome} mudou em todas as formas dela. Desfazer (Ctrl+Z) volta.`,
  corEscolhida: (nome: string) => `Pintando com ${nome}.`,
  novaVariacao: 'Nova variação',
  nomeDaVariacao: 'Nome da variação',
  nomeDaVariacaoDica: 'noite, chefe, inverno',
  variacaoBaseFala: 'Variação Base: as cores de antes. Desfazer (Ctrl+Z) volta.',
  variacoesCheias: 'O projeto já tem 6 variações.',
  variacaoSemCores: 'Dê nome a uma cor antes de criar uma variação.',
  variacaoCriada: (nome: string) => `Variação ${nome}: mesmas formas, troque as cores dela.`,
  variacaoFala: (nome: string) =>
    `Variação ${nome}: mesmas formas, outra paleta. As conferências marcadas antes pedem conferir de novo.`,
  // Desenhar.
  conferirDeNovo: (n: number) =>
    n === 1 ? '1 critério pede conferir de novo.' : `${n} critérios pedem conferir de novo.`,
  // Comparar.
  duasFormas: 'Duas formas da mesma ideia',
  duasFormasNota:
    'A é a versão guardada em "Fazer uma alternativa". B é o desenho de agora: mude o que quiser nele.',
  semAlternativa: 'Ainda não há uma alternativa. Guarde o desenho de agora como A e mude a cópia.',
  fazerAlternativa: 'Fazer uma alternativa',
  alternativaFeita:
    'Alternativa criada a partir do desenho de agora. Mude o que quiser e compare em Comparar.',
  alternativaNaoCoube: 'Não deu para guardar a alternativa: as versões estão cheias.',
  nomeDaAlternativa: 'Antes da alternativa',
  porqueDaAlternativa: 'guardada para comparar com uma alternativa',
  letraNome: { A: 'A', B: 'B' },
  desenhoDeAgora: 'O desenho de agora',
  noDesenho: 'No desenho',
  alternativa: 'Alternativa',
  alternativaAria: (letra: string) => `Alternativa ${letra}`,
  ganhouNenhum: 'Ainda não venceu em nenhum critério',
  criteriosDaComparacao: 'Critérios desta comparação',
  semCriterios: 'Escreva um critério para julgar as duas.',
  opcoes: { A: 'A', E: 'Empate', B: 'B' },
  votoFala: (criterio: string, nota: 'A' | 'B' | 'E') =>
    `${criterio}: ${nota === 'E' ? 'empate' : `vale a ${nota}`}.`,
  placar: (a: number, b: number, e: number, faltam: number) =>
    `A vence em ${a}, B em ${b}${e ? `, empate em ${e}` : ''}${faltam ? `. Falta julgar ${faltam}.` : '.'}`,
  placarFaltam:
    'Julgue todos os critérios antes de escolher. Um critério pode valer mais que os outros: diga qual na decisão.',
  placarEmpate: 'Empate. Para desempatar, reveja os votos ou acrescente outro critério.',
  placarJaE: 'A escolhida é a que já está no desenho.',
  placarTroca: (letra: string) =>
    `Escolher a versão ${letra} troca o desenho. A outra fica em Versões, com o porquê.`,
  placarFica: (letra: string) => `Escolher a versão ${letra} mantém o desenho de agora.`,
  ficarCom: (letra: string) => `Ficar com a versão ${letra}`,
  jaEDesenho: (letra: string) => `A versão ${letra} já está em uso`,
  ficarComUma: 'Ficar com uma delas',
  faltaJulgar: (n: number) =>
    n === 1 ? 'Ainda falta julgar 1 critério.' : `Ainda falta julgar ${n} critérios.`,
  nadaATrocar: 'Nada a trocar agora.',
  ficouFala: (letra: string) =>
    `Você escolheu a versão ${letra}. A outra ficou em Versões, e a decisão foi para o diário.`,
  decidiFicar: (letra: string) => `Ficar com a versão ${letra}`,
  viComparacao: (jogo: boolean) => `Comparação lado a lado${jogo ? ', no tamanho do jogo' : ''}.`,
  abertoComparacao: (letra: string) => `Procurar um caso em que a versão ${letra} perde.`,
  contraexemplo: 'Procurar um caso em que a escolhida perde',
  contraexemploFala:
    'Procure onde a escolhida perde: liguei a noite e a deuteranopia, os casos mais difíceis.',
  testarFala: 'As duas no tamanho do jogo, ao lado do herói. Alguma parte some?',
  testarSaiu: 'De volta ao tamanho de desenhar.',
  heroi: 'herói',
  // Conferir.
  contextosNoPalco: 'Contextos no palco',
  contextosNota:
    'Uma vista ou um tamanho sozinho não prova nada. Ligue os contextos que respondem ao critério.',
  contexto: {
    dia: 'No jogo, dia',
    noite: 'No jogo, noite',
    icone: 'Ícone 32 px',
    semcor: 'Sem cor',
    deuteranopia: 'Deuteranopia',
    protanopia: 'Protanopia',
    tritanopia: 'Tritanopia',
    silhueta: 'Silhueta',
    longe: 'De longe',
    // As vistas do Molda (um critério conferido "de frente"): no Pinta, só o nome.
    frente: 'De frente',
    lado: 'De lado',
    cima: 'De cima',
    perspectiva: 'Em perspectiva',
  } satisfies Record<ArquitetoContexto, string>,
  contextoAria: (nome: string) => `O desenho: ${nome}`,
  nenhumContexto: 'Ligue um contexto na coluna para ver o desenho nele.',
  selo: {
    passa: 'passa',
    naoPassa: 'não passa',
    confira: 'confira',
    olhar: 'olhar',
  },
  nada: 'Nada para medir ainda: desenhe uma forma cheia.',
  notaCeu: (noite: boolean, razao: string) =>
    `Contraste da cor principal com o céu ${noite ? 'da noite' : 'do dia'}: ${razao}. Pedi 3 : 1.`,
  notaIcone: 'Do tamanho de um ícone: o que ainda se reconhece?',
  notaSemCorOk: 'Sem cor, as duas cores principais ainda se separam pelo tom.',
  notaSemCorParecido: 'Sem cor, as duas cores principais ficam com tons parecidos.',
  notaSemCorUma: 'Só uma cor no desenho: sem cor, quem fala é a forma.',
  notaDaltonismo: (tipo: string, razao: string) =>
    `Como alguém com ${tipo} pode ver: a cor principal contra o chão, ${razao}.`,
  notaSilhueta: 'Só a forma. O que diz quem é sem nenhuma cor?',
  notaLonge: 'Desfocado, como visto de longe: o que se destaca primeiro?',
  meusCriterios: 'Meus critérios',
  semMeusCriterios: 'Nenhum critério ainda. Escreva o que precisa valer ou toque numa sugestão.',
  criterioEstado: {
    hipotese: 'Hipótese',
    conferido: 'Conferido',
    mudou: 'Mudou depois',
    naoPassou: 'Não passou',
  },
  evidencia: 'Evidência:',
  aindaNaoOlhei: 'ainda não olhei.',
  marcarConferido: 'Marcar como conferido',
  conferido: 'Conferido',
  conferirDeNovoBotao: 'Conferir de novo',
  naoPassouBotao: 'Não passou',
  ligueOContexto: (nome: string) => `Para conferir isso, ligue o contexto ${nome}.`,
  passouFala: (nome: string) => `${nome}: conferido, com a evidência anotada.`,
  naoPassouFala: (nome: string) => `${nome}: não passou. Isso é informação: vale uma decisão nova.`,
  evidenciaOlhei: (contexto: string) => `Olhei no contexto ${contexto}.`,
  evidenciaSemContexto: 'Olhei o desenho.',
  semImpressao: 'Não deu para medir o desenho agora. Tente de novo.',
  novoCriterio: 'Novo critério',
  nomeDoCriterio: 'O que precisa valer',
  nomeDoCriterioDica: 'a capa aparece de noite',
  contextoDoCriterio: 'Contexto que responde',
  semContexto: 'Nenhum',
  guardarCriterio: 'Guardar critério',
  criterioSemNome: 'Um critério precisa dizer o que precisa valer.',
  criteriosCheios: 'Já são 12 critérios. Junte dois parecidos.',
  criterioGuardado: 'Critério guardado como hipótese. Confira num contexto.',
  sugestoes: 'Sugestões',
  sugestao: [
    { nome: 'A cor principal aparece de noite', contexto: 'noite' },
    { nome: 'Lê-se no tamanho de ícone', contexto: 'icone' },
    { nome: 'As partes se distinguem sem cor', contexto: 'semcor' },
    { nome: 'Reconhece-se só pela silhueta', contexto: 'silhueta' },
  ] as const satisfies ReadonlyArray<{ nome: string; contexto: ArquitetoContexto }>,
  // Estados.
  mapaDosEstados: 'Mapa dos estados',
  estadoInfo: (quadros: number, fps: number) =>
    `${quadros} ${quadros === 1 ? 'quadro' : 'quadros'} · ${fps}/s`,
  estadoFala: (nome: string, quadros: number) =>
    `${nome}: ${quadros} ${quadros === 1 ? 'quadro' : 'quadros'}.`,
  estadosNota:
    'Cada estado é uma animação do personagem. As setas são o plano do movimento: dizem quando um vira o outro.',
  novoEstado: 'Novo estado',
  nomeDoEstado: 'Nome do estado',
  nomeDoEstadoDica: 'parado, andando, pulando',
  estadoSemNome: 'Um estado precisa de nome.',
  estadoCriado: (nome: string) => `Estado ${nome} criado com um quadro.`,
  estadosCheios: 'Não cabe mais nenhum estado neste personagem.',
  setas: 'Setas',
  semSetas: 'Nenhuma seta ainda. Diga quando um estado vira o outro.',
  novaSeta: 'Nova seta',
  de: 'De',
  para: 'Para',
  quando: 'Quando',
  quandoDica: 'quando pula',
  guardarSeta: 'Guardar seta',
  setaSemQuando: 'Uma seta precisa de dois estados diferentes e do "quando".',
  setaGuardada: 'Seta guardada no desenho.',
  setaTirada: 'Seta tirada do desenho.',
  tirarSeta: 'Tirar a seta',
  setasNota: 'As setas vão junto com o desenho, no arquivo.',
  continuidade: 'Continuidade e ritmo',
  semSalto: 'O último quadro volta ao primeiro sem salto.',
  salto: (de: number, para: number) =>
    `Do quadro ${de} para o ${para}, uma parte salta de uma vez.`,
  saltoSelo: 'salto',
  irAoSalto: (n: number) => `Ir ao quadro ${n}`,
  suavizar: (n: number) => `Suavizar o quadro ${n}`,
  suavizado: (n: number, passou: boolean) =>
    passou
      ? `Quadro ${n} suavizado: a parte que saltava ficou no meio do caminho. A continuidade passou.`
      : `Quadro ${n} suavizado, mas ainda há um salto. Confira os quadros vizinhos.`,
  nadaASuavizar: 'Nada para suavizar: a parte que salta não aparece nos quadros vizinhos.',
  ritmo: (fps: number) =>
    `${fps} quadros por segundo: cada quadro fica ${Math.round(1000 / fps)} ms.`,
  umQuadro: 'Com um quadro só, o estado é uma pose parada.',
  cenarioSemEstados: 'Estados são do personagem. O cenário não se mexe.',
  // Decisões e pendências.
  decisoesTitulo: 'Decisões e pendências',
  diario: 'Diário de decisões',
  novaDecisao: 'Nova decisão',
  decidi: 'Decidi',
  decidiDica: 'o que você escolheu',
  porQualCriterio: 'Por qual critério',
  outroCriterio: 'Outro critério',
  outroCriterioDica: 'o que importa para essa escolha',
  oQueEuVi: 'O que eu vi',
  oQueEuViDica: 'a evidência: um contexto, um teste',
  aindaNaoSei: 'Ainda não sei',
  aindaNaoSeiDica: 'a dúvida que fica',
  guardar: 'Guardar',
  falarDecisao: 'Falar em vez de escrever',
  decisaoIncompleta:
    'Uma decisão precisa de "decidi" e do critério. "O que vi" e "ainda não sei" podem vir depois.',
  decisaoGuardada: 'Decisão guardada no projeto. Ela vai junto no arquivo.',
  decisoesCheias: 'O diário está cheio (60 decisões).',
  semDecisoes: 'Nenhuma decisão ainda.',
  criterioRotulo: 'Critério:',
  viRotulo: 'O que vi:',
  abertoRotulo: 'Ainda não sei:',
  aindaNaoConferi: 'ainda não conferi.',
  nadaPorEnquanto: 'nada por enquanto.',
  pendencias: 'Pendências',
  minima: 'Entrega mínima',
  depois: 'Depois',
  mandarDepois: 'Mandar para depois',
  trazerEntrega: 'Trazer para a entrega',
  pendenciasNota:
    'Toque numa pendência para trocá-la de lado. As partes do plano do Inventor viram pendências aqui.',
  novaPendencia: 'Nova pendência',
  guardarPendencia: 'Guardar',
  guardarPendenciaAria: 'Guardar pendência',
  pendenciasCheias: 'Já são 30 pendências.',
  pendenciaFoi: (texto: string, lado: 'minima' | 'depois') =>
    lado === 'depois'
      ? `${texto} foi para depois. A entrega mínima ficou menor.`
      : `${texto} entrou na entrega mínima.`,
  trazerDoPlano: 'Trazer as partes do plano',
  planoTrazido: 'As partes do plano viraram pendências da entrega mínima.',
  // Versões.
  versoesNota:
    'Até 12 versões, cada uma com o porquê. Uma alternativa é uma versão que você compara em Comparar.',
  // Arquivo.
  arquivoTitulo: 'Arquivo',
  referencias: 'Referências e créditos',
  semReferencias: 'Nenhuma referência ainda.',
  tipos: {
    mim: 'Feito por mim',
    reuso: 'Reutilizado',
    ajuda: 'Ajuda recebida',
    zappy: 'Sugestão do Zappy',
  } satisfies Record<ArquitetoReferenciaTipo, string>,
  tipoDaReferencia: 'De onde veio',
  comoInformou: 'Como informou:',
  nomeDaReferencia: 'Referência',
  nomeDaReferenciaDica: 'um livro, uma aula, uma ideia',
  comoDica: 'como isso mudou o desenho',
  referenciaSemNome: 'Uma referência precisa de nome.',
  referenciasCheias: 'Já são 20 referências.',
  referenciaGuardada: 'Referência guardada no projeto.',
  // Apoios.
  apoioTritanopia: {
    nome: 'Tritanopia no Conferir',
    nota: 'Mostra também como alguém com tritanopia pode ver.',
  },
  // Usar no jogo (no fim do Conferir).
  usarNoJogo: 'Usar no jogo',
  usarSemCriterios: 'Antes de usar no jogo, escreva um critério e confira o desenho nele.',
  usarFaltam: (n: number) =>
    n === 1
      ? 'Ainda falta conferir 1 critério antes de usar no jogo.'
      : `Ainda falta conferir ${n} critérios antes de usar no jogo.`,
  usarNaoPassou: (nomes: string) =>
    `Não passou: ${nomes}. Mude o desenho e confira de novo antes de usar no jogo.`,
  usarNota: 'Vai para o jogo quando todos os seus critérios estiverem conferidos.',
  // Rodapé.
  todosAtalhos: 'todos os atalhos',
  zappy: 'Zappy',
  enviado: 'Desenho enviado.',
} as const

export type ArquitetoCopy = typeof ARQUITETO_COPY
