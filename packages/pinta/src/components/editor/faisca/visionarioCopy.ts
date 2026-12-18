/**
 * As frases do Pinta do Visionário (18/12/2026, prancha 3 do canvas "Pinta e Molda para o
 * Visionário"). Módulo próprio, FORA do `COPY` (o `regionPlayer.generated.ts` embute o `COPY`
 * inteiro e não pode mudar nesta entrega). As frases que o Visionário divide com o Arquiteto vêm do
 * `ARQUITETO_COPY`; aqui só o que é dele.
 *
 * ⚠️ Funções que recebem texto da pessoa (critérios, rótulos de teste, marcos, referências) devolvem
 * frases que NUNCA vão à voz da plataforma: a tela as marca como `fixa: false`.
 * Sem travessão em texto visível.
 */
import type { ArquitetoReferenciaTipo } from '@sistemazero/core/creations/arquiteto-work'
import type {
  VisionarioBate,
  VisionarioMarcoEstado,
  VisionarioPergunta,
} from '@sistemazero/core/creations/visionario-work'

const plural = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`)

export const VISIONARIO_COPY = {
  dicaInicial:
    'Teste com uma pessoa: mostre por 5 segundos, esconda e pergunte sem dar a resposta.',
  projeto: (objetivo: string, publico: string) =>
    publico ? `Projeto: ${objetivo || 'sem objetivo'} · para ${publico}` : `Projeto: ${objetivo}`,
  tarefas: {
    desenhar: 'Desenhar',
    comparar: 'Comparar',
    testar: 'Testar',
    estados: 'Estados',
  },
  tarefaFala: {
    desenhar: 'Protótipo ou arte final. Toque numa parte para escolher.',
    comparar: 'Duas formas da mesma ideia, julgadas pelos critérios da Proposta.',
    testar: 'Contextos, pessoas e custo: o que o projeto prometeu, conferido.',
    estados: 'Cada estado tem uma intenção. As setas dizem quando um vira o outro.',
  },
  colunaDa: {
    desenhar: 'Fase, camadas e composição',
    comparar: 'Comparar A e B',
    testar: 'Testar',
    estados: 'Estados e ritmo',
  },
  paineis: {
    proposta: 'Proposta',
    decisoes: 'Decisões',
    versoes: 'Versões',
    entrega: 'Entrega',
    apoios: 'Apoios',
  },
  painelFala: {
    proposta: 'A Proposta: objetivo, para quem, critérios, primeira versão e marcos.',
    decisoes: 'Decidi, por qual critério, o que vi e o que ainda não sei.',
    versoes: 'Cada versão guarda o porquê.',
    entrega: 'A ficha da entrega: para quem, como usar, créditos e limites.',
    apoios: 'Começar por aqui, Aprofundar e como a tela trabalha.',
  },
  // O trilho em grupos.
  grupos: {
    escolher: 'Escolher',
    desenhar: 'Desenhar',
    cor: 'Cor',
    combinar: 'Combinar',
  },
  novidade: {
    poligono: {
      titulo: 'Polígono',
      faz: 'Desenha uma forma de 3 a 12 lados iguais. Escolha os lados na carta e arraste no palco.',
      quando: 'Escudos, placas e pedras da fase, quando a forma precisa ser regular.',
    },
    estrela: {
      titulo: 'Estrela',
      faz: 'Desenha uma estrela com as pontas que você escolher.',
      quando: 'Brilhos, itens de pegar e marcas da interface do jogo.',
    },
  },
  lados: 'Lados',
  pontas: 'Pontas',
  menos: (nome: string) => `Menos ${nome.toLowerCase()}`,
  mais: (nome: string) => `Mais ${nome.toLowerCase()}`,
  // Desenhar: protótipo e arte final.
  faseAria: 'Fase do desenho',
  fases: { prototipo: 'Protótipo', arte: 'Arte final' },
  prototipoVerificar: 'O que este protótipo quer verificar',
  prototipoTexto:
    'Blocos e quatro cinzas, sem detalhe. A cor e o acabamento vêm depois do teste: assim a leitura da forma não depende deles.',
  prototipoSemCriterios: 'Escreva na Proposta o que precisa valer. O protótipo testa isso.',
  prototipoTestes: (validos: number, entenderam: number) =>
    validos === 0
      ? 'Ainda sem teste com pessoas.'
      : `Testado com ${plural(validos, 'pessoa', 'pessoas')}: ${entenderam} entendeu a intenção.`,
  arteTexto: 'A arte começou depois do teste do protótipo.',
  arteNota: 'O protótipo ficou em Versões. As barreiras do teste seguem abertas na Proposta.',
  passarParaArte: 'Passar para a arte final',
  verOsTestes: 'Ver os testes',
  voltarAoPrototipo: 'Voltar ao protótipo',
  nomeDoPrototipo: 'Protótipo',
  porqueDoPrototipo: 'testar a leitura antes da cor',
  passouParaArte: 'Arte final: o protótipo ficou guardado em Versões. Desfazer (Ctrl+Z) volta.',
  prototipoNaoCoube: 'Não deu para guardar o protótipo: as versões estão cheias.',
  voltouAoPrototipo: 'Protótipo de novo: formas e cinzas. A arte continua no desenho.',
  cinzas: [
    { nome: 'Claro', hex: '#D7DCE6' },
    { nome: 'Médio', hex: '#A9B1C1' },
    { nome: 'Escuro', hex: '#7D8799' },
    { nome: 'Traço', hex: '#2A3142' },
  ],
  cinzasRotulo: 'Cores do protótipo',
  cinzasNota: 'No protótipo, só quatro cinzas: a forma precisa funcionar sem cor.',
  // Composição: alinhar e distribuir.
  composicao: 'Composição',
  alinharDistribuir: 'Alinhar e distribuir',
  novaNestaFaixaSr: ', nova nesta faixa',
  alinharAria: 'Alinhar',
  distribuirAria: 'Distribuir',
  alinhar: {
    left: 'Pela esquerda',
    centerH: 'Pelo centro',
    right: 'Pela direita',
    top: 'Pelo topo',
    middleV: 'Pelo meio',
    bottom: 'Pela base',
  },
  distribuir: { horizontal: 'Espaço igual na horizontal', vertical: 'Espaço igual na vertical' },
  alinharNota:
    'Com uma parte escolhida, alinha pela folha; com várias, pela caixa delas. Distribuir pede três ou mais.',
  alinharEscolha: 'Escolha as partes para alinhar.',
  alinhado: 'Alinhado. Desfazer (Ctrl+Z) volta.',
  distribuirEscolha: 'Escolha três ou mais partes para distribuir o espaço.',
  distribuido: 'Espaço distribuído. Desfazer (Ctrl+Z) volta.',
  alinharFala: 'Alinhar e distribuir (nova): pelo centro, por uma borda, ou o espaço entre várias.',
  // Comparar.
  medidoNaoVotado: (a: string, b: string, meta: string) =>
    `Medido, não votado: A ${a}, B ${b}. Meta: ${meta}.`,
  // Testar.
  subsAria: 'Parte do teste',
  subs: { contextos: 'Contextos', pessoas: 'Pessoas', custo: 'Custo' },
  subFala: {
    contextos: 'Os contextos mostram o que você pode ver.',
    pessoas: 'Mostre por 5 segundos, esconda e pergunte sem dar a resposta.',
    custo: 'Números reais ao lado da meta da Proposta.',
  },
  contextosNota:
    'Os mesmos contextos do Arquiteto. Eles mostram o que você pode ver; o que a pessoa entende você só sabe perguntando a ela.',
  // Pessoas.
  antesDeMostrar: 'Antes de mostrar',
  topou: 'A pessoa topou ajudar',
  podeParar: 'Ela sabe que pode parar quando quiser',
  preparoNota: 'Isto fica só nesta tela. Nada sobre a pessoa é guardado.',
  intencao: 'A sua intenção (só você vê)',
  intencaoDica: 'uma guardiã que protege a torre',
  guardarIntencao: 'Guardar a intenção',
  intencaoGuardada: 'Intenção guardada. A pessoa não vê.',
  mostrar: 'Mostrar por 5 s',
  mostrarDeNovo: 'Mostrar de novo',
  mostrarAntes:
    'Antes de mostrar: a pessoa precisa topar ajudar e saber que pode parar quando quiser.',
  mostrando: 'Mostrando. A tela esconde sozinha em 5 segundos.',
  escondido: 'Escondido. Agora a pergunta, e anote o que a pessoa disser.',
  telaParaMostrar: 'Tela para mostrar, sem nome, sem dica, sem a sua intenção',
  desenhoParaMostrar: 'O desenho no tamanho do jogo',
  seloMostrar: {
    pronto: 'pronto para mostrar',
    mostrando: 'mostrando: 5 s',
    escondido: 'escondido',
  },
  escondidoTexto: 'Escondido. Agora a pergunta.',
  mostrarNota: 'No tamanho do jogo. A tela esconde sozinha; a pessoa responde com o que lembra.',
  comoPerguntar: 'Como perguntar',
  perguntaAria: 'Jeito de perguntar',
  perguntas: { aberta: 'Pergunta aberta', tarefa: 'Uma tarefa', escrita: 'Escrever a minha' },
  perguntaAberta: 'O que você acha que isso faz no jogo?',
  perguntaAbertaNota:
    'Pergunta aberta: a pessoa responde com o que viu, sem saber o que você esperava.',
  tarefaDica: 'leve ela até o alto da torre',
  tarefaNota: 'Uma tarefa mostra o que a pessoa entende fazendo. Observe onde ela hesita.',
  escritaDica: 'a pergunta, como você vai fazer',
  perguntaTexto: 'O texto da pergunta',
  induz: (palavras: string) =>
    `A pergunta usa ${palavras}, palavras da sua intenção: a pessoa só confirma. Pergunte sem elas. Um registro com ela fica fora da conta.`,
  naoInduz: 'A pergunta não repete a sua intenção.',
  semIntencao: 'Escreva a sua intenção acima: a tela confere se a pergunta já dá a resposta.',
  oQueEntenderam: 'O que as pessoas entenderam',
  novoRegistro: 'Novo registro',
  quem: 'Quem (um rótulo, sem nome)',
  quemDica: 'colega da turma, alguém de casa',
  entendeu: 'O que entendeu, nas palavras dela',
  entendeuDica: 'o que a pessoa disse',
  bateu: 'Bateu com a intenção?',
  bate: { sim: 'Entendeu', parcial: 'Em parte', nao: 'Outra coisa' } satisfies Record<
    VisionarioBate,
    string
  >,
  barreira: 'Barreira que apareceu (se houve)',
  barreiraDica: 'o que travou',
  criterioDoTeste: 'Critério que o teste responde',
  semCriterio: 'Nenhum',
  guardarRegistro: 'Guardar o registro',
  registroIncompleto: 'Um registro precisa do que a pessoa entendeu e se bateu com a intenção.',
  registroGuardado: 'Registro guardado no projeto, sem dado pessoal.',
  registroInduz: 'Registro guardado, marcado como pergunta que induz: ele não entra na conta.',
  registrosCheios: 'Já são 40 registros. Junte os parecidos numa decisão.',
  tipoDaPergunta: {
    aberta: 'pergunta aberta',
    tarefa: 'tarefa',
    induz: 'pergunta que induz',
  } satisfies Record<VisionarioPergunta, string>,
  semRegistros: 'Nenhum registro ainda.',
  barreiraRotulo: 'Barreira:',
  resumo: (entenderam: number, validos: number, induzidos: number, barreiras: number) =>
    `${entenderam} de ${validos} entenderam a intenção${
      induzidos
        ? ` (${plural(induzidos, 'com pergunta que induz fica', 'com pergunta que induz ficam')} fora da conta)`
        : ''
    }. ${barreiras ? plural(barreiras, 'barreira registrada.', 'barreiras registradas.') : 'Nenhuma barreira.'}`,
  semDadoPessoal: 'Sem nome, foto ou voz de ninguém.',
  poucosTestes: 'Poucos testes mostram uma barreira; não provam que todo mundo entende.',
  virarDecisao: 'Virar decisão',
  decidiDoTeste: 'Resolver o que travou no teste com pessoas',
  viDoTeste: (entenderam: number, validos: number, barreiras: string) =>
    `${entenderam} de ${validos} entenderam.${barreiras ? ` Barreiras: ${barreiras}` : ''}`,
  abertoDoTeste: 'Testar de novo depois da mudança.',
  viraDecisaoSemTestes: 'Guarde um registro antes de virar decisão.',
  viraDecisaoSemCriterio: 'Escreva um critério na Proposta: a decisão precisa de um.',
  virouDecisao: 'O teste virou decisão no diário. Faça a mudança e teste de novo.',
  // Custo.
  custoTitulo: 'O desenho agora',
  formas: 'Formas',
  pontos: 'Pontos',
  peso: 'Peso do arquivo',
  pesoNota: 'O .pinta.json, com todos os quadros e as versões.',
  metaDaProposta: 'Meta da Proposta',
  metaTexto: (meta: string) => `Até ${meta} por desenho.`,
  semMeta: 'A Proposta não tem meta de peso. Um critério como "Até 40 KB" vira a meta.',
  naMeta: 'na meta',
  acimaDaMeta: 'acima da meta',
  medirAntes: 'Medir antes de otimizar',
  medirAntesNota:
    'Simplificar tira pontos das curvas e pode tirar detalhe. Só vale se o peso for o problema.',
  simplificar: 'Simplificar num estudo',
  simplificarTitulo: 'Simplificar curvas',
  simplificarNota: 'Tira pontos das curvas numa cópia, para você comparar antes e depois.',
  simplificado: (
    antesPontos: number,
    depoisPontos: number,
    antesPeso: string,
    depoisPeso: string,
  ) =>
    `No estudo: ${antesPontos} para ${depoisPontos} pontos, ${antesPeso} para ${depoisPeso}. Compare e volte ao desenho quando quiser.`,
  nadaASimplificar: 'Nada para simplificar: o desenho não tem curvas de traço.',
  estudoSimplificar: 'Estudo de simplificar: compare antes e depois. O desenho não mudou.',
  // Estados.
  intencaoDoEstado: 'Intenção deste estado',
  intencaoDoEstadoDica: 'vigiando, calma',
  intencaoDoEstadoNota: (fps: number) =>
    `${fps} quadros por segundo, ${Math.round(1000 / fps)} ms cada. O ritmo combina com a intenção?`,
  intencaoDoEstadoGuardada: 'Intenção guardada neste estado.',
  intencoesCheias: 'Já são 24 intenções guardadas.',
  // Proposta.
  propostaTitulo: 'Proposta do projeto',
  objetivo: 'Objetivo',
  objetivoDica: 'um jogo curto para o intervalo',
  publico: 'Para quem',
  publicoDica: 'a turma do 7º ano, no celular da escola',
  guardarProposta: 'Guardar objetivo e público',
  propostaGuardada: 'Objetivo e público guardados na Proposta.',
  daParte: 'Da parte da aula',
  daParteNota: 'Objetivo, público e critérios vêm da aula: dá para ler, não para mudar.',
  criterios: 'Critérios que dá para observar',
  semCriteriosNaProposta: 'Nenhum critério ainda. Escreva o que dá para observar.',
  origem: { parte: 'da aula', meu: 'meu' },
  novoCriterio: 'Novo critério',
  novoCriterioDica: 'reconhece a heroína em 5 segundos',
  guardarCriterio: 'Guardar critério',
  criterioNaProposta: 'Critério novo na Proposta. Confira em Testar.',
  criteriosCheios: 'Já são 12 critérios. Junte dois parecidos.',
  criterioSemNome: 'Um critério precisa dizer o que dá para observar.',
  onde: { pessoas: (n: number, de: number) => `Pessoas: ${n} de ${de}` },
  primeira: 'Primeira versão',
  fora: 'Fora desta versão',
  tirarDaVersao: 'Tirar desta versão',
  trazerParaVersao: 'Trazer para a primeira versão',
  novoItem: 'O que entra na primeira versão',
  novoItemDica: 'Parado e Andando',
  guardarItem: 'Guardar item',
  itemSaiu: (texto: string) => `${texto} saiu desta versão.`,
  itemEntrou: (texto: string) => `${texto} entrou na primeira versão.`,
  itensCheios: 'A versão já tem 30 itens.',
  marcos: 'Marcos',
  semMarcos: 'Nenhum marco ainda. Um marco é um ponto do caminho com data em encontros.',
  marcoEstado: { afazer: 'a fazer', fazendo: 'fazendo', feito: 'feito' } satisfies Record<
    VisionarioMarcoEstado,
    string
  >,
  marcoConta: (estimativa: number, real: number | null, estado: VisionarioMarcoEstado) =>
    estado === 'feito' && real !== null
      ? `estimei ${plural(estimativa, 'encontro', 'encontros')}, levou ${real}`
      : `estimei ${plural(estimativa, 'encontro', 'encontros')}`,
  avancarMarco: (estado: VisionarioMarcoEstado) =>
    estado === 'afazer' ? 'Começar' : estado === 'fazendo' ? 'Terminar' : 'Reabrir',
  levouMais: 'Levou mais um encontro',
  levouMenos: 'Levou menos um encontro',
  novoMarco: 'Novo marco',
  nomeDoMarco: 'Nome do marco',
  nomeDoMarcoDica: 'protótipo testado',
  estimativa: 'Encontros estimados',
  guardarMarco: 'Guardar marco',
  marcoSemNome: 'Um marco precisa de nome.',
  marcosCheios: 'Já são 12 marcos.',
  marcoGuardado: 'Marco guardado na Proposta.',
  marcoAvancou: (nome: string, estado: VisionarioMarcoEstado) =>
    `${nome}: ${estado === 'feito' ? 'feito' : estado === 'fazendo' ? 'fazendo' : 'a fazer'}.`,
  estimativas: (folga: number | null) =>
    folga === null
      ? 'Quando um marco terminar, a tela compara o que você estimou com o que levou.'
      : folga > 0
        ? `Suas estimativas: os marcos levaram em média ${String(folga).replace('.', ',')} encontro(s) a mais que o previsto. Na próxima parte parecida, vale estimar um pouco a mais do que parece.`
        : folga < 0
          ? `Suas estimativas: os marcos levaram em média ${String(-folga).replace('.', ',')} encontro(s) a menos que o previsto.`
          : 'Suas estimativas bateram com o que os marcos levaram.',
  renegociar: 'Renegociar',
  renegociarNota:
    'Renegociar não é falhar: a tela mostra o que muda e pede um recado curto para quem depende da entrega.',
  novaEstimativa: 'Nova estimativa',
  recado: 'Recado para quem depende da entrega',
  recadoDica: 'chega no dia 22, com a lança corrigida',
  guardarRenegociacao: 'Guardar a renegociação',
  renegociacaoSemRecado: 'A renegociação precisa de um recado curto.',
  renegociado: 'Renegociado. O recado ficou no marco.',
  recadoRotulo: 'Recado:',
  // Entrega.
  entregaTitulo: 'Entrega',
  fichaNota: 'A ficha nasce do que você já registrou. Mude o que quiser antes de entregar.',
  paraQuem: 'Para quem',
  semPublico: 'Escreva o público na Proposta.',
  comoUsar: 'Como usar',
  comoUsarTexto: (dimensao: string, estados: string, fps: number | null) =>
    fps === null
      ? `${dimensao}, um cenário.`
      : `${dimensao}, ${estados}, ${fps} quadros por segundo.`,
  creditos: 'Créditos e licença',
  semCreditos: 'Nenhum crédito ainda. Diga de onde veio cada coisa.',
  tipos: {
    mim: 'Feito por mim',
    reuso: 'Referência',
    ajuda: 'Contribuição',
    zappy: 'Sugestão de IA',
  } satisfies Record<ArquitetoReferenciaTipo, string>,
  licenca: 'Licença',
  comoEntrou: 'Como entrou e o que mudei',
  comoEntrouDica: 'olhei o formato; não copiei a imagem',
  guardarComo: 'Guardar',
  comoGuardado: 'Anotado no crédito.',
  licencaFala: (nome: string, licenca: string) => `${nome}: licença ${licenca.toLowerCase()}.`,
  novoCredito: 'Novo crédito',
  nomeDoCredito: 'De onde veio',
  nomeDoCreditoDica: 'um livro, um colega, uma ideia',
  tipoDoCredito: 'Tipo do crédito',
  creditoSemNome: 'Um crédito precisa dizer de onde veio.',
  creditosCheios: 'Já são 20 créditos.',
  creditoGuardado: 'Crédito guardado no projeto.',
  limites: 'Limites conhecidos',
  semLimites: 'Nenhum limite anotado.',
  novoLimite: 'Um limite que você já conhece',
  novoLimiteDica: 'a lança some em telas pequenas',
  guardarLimite: 'Guardar limite',
  tirarLimite: 'Tirar o limite',
  trazerLimites: 'Trazer do que registrei',
  limitesTrazidos: 'As barreiras dos testes e o que ficou fora da versão viraram limites.',
  nadaATrazer: 'Nada novo para trazer: as barreiras e o que ficou fora já estão aqui.',
  limitesCheios: 'Já são 12 limites.',
  limiteGuardado: 'Limite anotado na ficha.',
  muralNota: 'Mostrar no Mural é uma escolha sua, depois da entrega. Entregar não publica nada.',
  // Apoios.
  apoiosTitulo: 'Apoios',
  comecar: 'Começar por aqui',
  comecarNota: 'Estudos curtos numa cópia, para quem ainda não fez isso. Nada muda no desenho.',
  estudos: [
    { nome: 'Forma e silhueta', faz: 'reconhecer um personagem só pela forma' },
    { nome: 'Cor e contraste', faz: 'separar figura e fundo, com e sem cor' },
    { nome: 'Camadas e grupos', faz: 'organizar para poder rever depois' },
    { nome: 'Quadros e ritmo', faz: 'uma ação em poucos quadros' },
  ],
  aprofundar: 'Aprofundar',
  aprofundarNota: 'Um desafio a mais vira um critério novo na Proposta.',
  desafios: [
    'Uma restrição real: só 4 cores',
    'Outro público: quem joga sem cor',
    'Outro critério: ler em 32 px',
  ],
  desafioEntrou: 'Entrou como critério novo na Proposta.',
  aprender: 'O que eu quero aprender',
  semAprender: 'Nada anotado ainda.',
  aprenderDica: 'curvas com a Caneta',
  anotar: 'Anotar',
  anotado: 'Anotado. O Como fazer abre no fundamento, quando você quiser.',
  aprenderCheio: 'Já são 12 coisas para aprender.',
  orientacaoNota:
    'A orientação vai para os Recados, com o link do projeto. Pedir ajuda faz parte do trabalho.',
  comoATelaTrabalha: 'Como a tela trabalha',
  apoio: {
    zappySoQuandoPedir: {
      nome: 'O Zappy só quando eu pedir',
      nota: 'A dica aparece no rodapé quando você pede. Desligado, ela fica sempre ali.',
    },
    ouvir: { nome: 'Ouvir as frases da tela', nota: 'O botão Ouvir no rodapé.' },
  },
  // Rodapé.
  pedirDica: 'Pedir uma dica',
  fecharDica: 'Fechar a dica',
  dicas: {
    desenhar: 'Teste o protótipo antes de pintar: se a forma não se lê em cinza, a cor não salva.',
    comparar: 'Um critério pode valer mais que os outros. Diga qual na decisão.',
    testar: 'Não explique antes de mostrar. Se precisar explicar, isso já é uma resposta.',
    estados: 'Olhe o primeiro e o último quadro juntos: é ali que o salto aparece.',
  },
  // Versões.
  versoesNota: 'Cada versão guarda o porquê. O protótipo fica aqui quando a arte começa.',
} as const

export type VisionarioCopy = typeof VISIONARIO_COPY
