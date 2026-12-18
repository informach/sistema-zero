/**
 * As frases da tela de cada faixa no desenho em PIXEL (`FAIXA_NO_PIXEL`, 17/12/2026). Moram aqui, e
 * não no `COPY` (`core/copy.ts`): o `regionPlayer.generated.ts` embute o `COPY` inteiro, e uma frase
 * nova lá pede regenerar o player regional.
 *
 * Os nomes e as letras das ferramentas NÃO estão aqui: vêm do dicionário comum
 * (`@sistemazero/core/creator-tools/tool-names`, `PINTA_PIXEL_TOOL_NAMES`), igual em toda faixa.
 *
 * ⚠️ Todas são frases fixas da plataforma: podem ir à voz do Zappy (`renderPlatformListen`). Texto da
 * criança (nome de camada, de cor, de estado, decisão) nunca entra numa frase daqui.
 */
import type { PintaPixelToolNameId } from '@sistemazero/core/creator-tools/tool-names'
import type { ContextoDoPixel } from './contasDoArquiteto'

export const PIXEL_FAIXA_COPY = {
  ferramentas: 'Ferramentas',
  ajustes: 'Ajustes da folha',
  grade: 'Grade',
  espelho: 'Espelho',
  cheia: 'Cheia',
  grossura: 'Grossura',
  grossuras: { 1: 'Fina', 2: 'Média', 3: 'Grossa' } as Record<number, string>,
  cores: 'Cores',
  // A fala de cada ferramenta (o balão do Zappy).
  fala: {
    pencil: 'Toque nos quadradinhos para pintar.',
    eraser: 'Passe o dedo para apagar os quadradinhos.',
    fill: 'Toque num espaço para encher de cor.',
    recolor: 'Toque numa cor do desenho para trocar por outra em todo lugar.',
    select: 'Arraste para escolher um pedaço. Depois arraste o pedaço para mover.',
    line: 'Arraste para fazer uma linha reta.',
    rect: 'Arraste para fazer um retângulo.',
    ellipse: 'Arraste para fazer um círculo.',
    picker: 'Toque no desenho para pegar a cor de lá.',
  } satisfies Record<PintaPixelToolNameId, string>,
  falaGrade: (ligada: boolean) =>
    ligada ? 'A grade mostra cada quadradinho.' : 'Sem a grade, você vê o desenho limpo.',
  falaEspelho: (ligado: boolean) =>
    ligado ? 'Espelho ligado: o que você pinta de um lado aparece do outro.' : 'Espelho desligado.',
  falaCor: 'Cor escolhida. Agora pinte!',
  // Quadros.
  quadros: 'Quadros',
  quadro: (n: number) => `Quadro ${n}`,
  novoQuadro: 'Novo quadro',
  papelDeSeda: 'Papel de seda',
  verMexer: 'Ver mexer',
  parar: 'Parar',
  quadrosDe: (n: number, max: number) => `${n} de ${max}`,
  falaQuadro: (n: number) => `Você está no quadro ${n}.`,
  falaNovoQuadro: 'Quadro novo! Ele é uma cópia: mude só um pouquinho.',
  falaQuadrosCheios: 'Esses são todos os quadros desta faixa.',
  falaUmQuadro: 'Faça mais um quadro para ver mexer.',
  falaMexendo: 'Olhe o desenho mexer!',
  falaParou: 'Parou. Escolha um quadro para mudar.',
  tocandoAria: 'O desenho mexendo',
  // Estados (Arquiteto): as animações com nome.
  estados: 'Estados',
  estadoNome: 'Nome do estado',
  escolherEstado: 'Mostrar este estado',
  novoEstado: 'Novo estado',
  falaNovoEstado: 'Estado novo. Dê um nome que diga quando ele aparece no jogo.',
  falaEstadosCheios: 'Já são todos os estados que cabem.',
  falaEstado: 'Agora você desenha este estado.',
  // Camadas (Construtor em diante).
  camadas: 'Camadas',
  camadaNome: 'Nome da camada',
  escolherCamada: 'Desenhar nesta camada',
  novaCamada: 'Nova camada',
  mostrarCamada: 'Mostrar a camada',
  esconderCamada: 'Esconder a camada',
  camadasDe: (n: number, max: number) => `${n} de ${max}`,
  falaNovaCamada: 'Camada nova em cima das outras. O que você pinta agora vai nela.',
  falaCamadasCheias: 'Já são todas as camadas que cabem.',
  falaCamada: 'Agora você pinta nesta camada.',
  // Escolher (Construtor em diante) e os giros (Inventor em diante).
  escolherDica: 'Escolha um pedaço e use a barra em cima dele para copiar, espelhar ou tirar.',
  girosDica:
    'Com um pedaço escolhido, girar e espelhar mudam só o pedaço. Sem pedaço, o quadro todo.',
  giros: 'Girar e espelhar o quadro',
  girosPedaco: 'Girar e espelhar o pedaço',
  falaGirouPedaco: 'O pedaço girou um quarto de volta. Arraste para ajeitar o lugar.',
  falaEspelhouPedaco: 'O pedaço espelhou.',
  pedacoTravado: 'Destranque a camada para girar ou espelhar o pedaço.',
  pedacoNaoCabe: 'Girado, este pedaço não cabe no quadro. Escolha um pedaço menor.',
  espelharLado: 'Espelhar de lado',
  espelharCima: 'Espelhar de cima para baixo',
  girar: 'Girar',
  giroTravado: 'Destranque as camadas para girar ou espelhar o quadro.',
  falaGirou: 'Girou um quarto de volta.',
  falaEspelhou: 'Espelhou.',
  // A barra.
  plano: 'Plano',
  conferir: 'Conferir no jogo',
  contextos: 'Contextos',
  comparar: 'Comparar',
  arquivo: 'Arquivo',
  decisoes: 'Decisões',
  apoios: 'Apoios',
  fechar: 'Fechar',
  // Plano.
  planoIntro: 'As partes do desenho. Toque numa parte para passar de Fazer para Fazendo e Feito.',
  planoVazio: 'Ainda não tem parte no plano.',
  planoNova: 'Nome da parte',
  planoPor: 'Pôr no plano',
  planoCheio: 'O plano já está cheio.',
  planoParteVazia: 'Escreva o nome da parte.',
  planoParte: (nome: string, estado: string) => `${nome}: ${estado}. Passar adiante`,
  falaPlano: 'Parte guardada no plano.',
  falaParteAndou: 'A parte andou no plano.',
  // Conferir no jogo (Inventor e Arquiteto).
  dia: 'Dia',
  noite: 'Noite',
  fundoDaFase: 'Fundo da fase',
  previaAria: 'O desenho no tamanho do jogo, na frente do céu',
  falaConferido: 'Conferido. Isso agora é algo que você viu.',
  // Contextos (Arquiteto).
  contextosIntro:
    'Veja o desenho em outros lugares e com outros olhos. A simulação é aproximada: serve para comparar.',
  contextoEscolhido: 'Contexto',
  contexto: {
    dia: 'Dia',
    noite: 'Noite',
    icone: 'Ícone 32',
    semcor: 'Sem cor',
    deuteranopia: 'Deuteranopia',
    protanopia: 'Protanopia',
    tritanopia: 'Tritanopia',
    silhueta: 'Silhueta',
    longe: 'De longe',
  } satisfies Record<ContextoDoPixel, string>,
  contextoComo: {
    dia: 'O desenho no céu do dia.',
    noite: 'O desenho no céu da noite.',
    icone: 'O desenho do tamanho de um ícone de 32 pontos.',
    semcor: 'Só a claridade de cada cor, sem a cor.',
    deuteranopia: 'Como alguém com deuteranopia pode ver as cores.',
    protanopia: 'Como alguém com protanopia pode ver as cores.',
    tritanopia: 'Como alguém com tritanopia pode ver as cores.',
    silhueta: 'Só a forma: dá para saber o que é?',
    longe: 'O desenho visto de longe, desfocado.',
  } satisfies Record<ContextoDoPixel, string>,
  leituraDoContexto: 'O que o contexto mostra',
  contrasteNoContexto: (valor: string, ok: boolean) =>
    ok
      ? `A cor principal tem contraste de ${valor} com o fundo: aparece bem.`
      : `A cor principal tem contraste de ${valor} com o fundo: pode sumir. O mínimo é 3 : 1.`,
  semCorPrincipal: 'O desenho ainda não tem cor para medir.',
  contextoAria: (nome: string) => `O desenho no contexto ${nome}`,
  falaContexto: 'Compare: o desenho continua claro neste contexto?',
  apoioTritanopia: {
    nome: 'Tritanopia nos contextos',
    texto: 'Mostra também como alguém com tritanopia pode ver as cores.',
  },
  apoioSeda: {
    nome: 'Papel de seda',
    texto: 'O quadro anterior aparece clarinho por baixo.',
  },
  // Cores com nome (Arquiteto).
  coresComNome: 'Cores com nome',
  nomeDaCor: 'Nome desta cor',
  guardarNome: 'Guardar nome',
  falaNomeDaCor: 'Cor com nome guardada. Agora ela tem nome no projeto todo.',
  coresCheias: 'Já são todas as cores com nome que cabem.',
  // Decisões (Arquiteto).
  decisoesIntro: 'O que você decidiu, o que viu para decidir e o que ainda está aberto.',
  decidi: 'Decidi',
  vi: 'O que vi',
  aberto: 'O que ficou aberto',
  guardarDecisao: 'Guardar decisão',
  decisaoVazia: 'Escreva o que você decidiu.',
  decisoesVazio: 'Ainda não tem decisão escrita.',
  decisoesCheias: 'O diário de decisões está cheio.',
  falaDecisao: 'Decisão guardada.',
  // Critérios (Arquiteto, no painel Contextos).
  // As falas abaixo vão ao balão e ao Ouvir (a voz do Zappy): nunca levam o nome do critério.
  falaCriterioPassou: 'Conferido, com a evidência anotada.',
  falaCriterioNaoPassou: 'Não passou. Isso é informação: vale uma decisão nova.',
  falaVoto: 'Voto guardado. Julgue os outros critérios também.',
  falaBaixado: 'O arquivo foi para Downloads. Ele abre de novo no Pinta.',
  falaImagem: (dimensao: string) => `A imagem do quadro foi para Downloads: ${dimensao}.`,
  criteriosIntro:
    'Escreva o que precisa valer e o contexto que responde. Para conferir, escolha esse contexto aqui em cima.',
  contextoDoCriterio: (nome: string) => `Contexto: ${nome}`,
  // Comparar (Arquiteto).
  compararIntro:
    'A é o desenho guardado quando você fez a alternativa. B é o desenho de agora: mude o que quiser nele.',
  alternativaNesteAparelho: 'A alternativa A fica guardada neste aparelho.',
  alternativaNoutroAparelho:
    'A alternativa A ficou em outro aparelho. Dá para votar, mas só ficar com a B aqui.',
  votosDe: (criterio: string) => `Qual vale mais em: ${criterio}`,
  placarTroca: 'Escolher a A troca o desenho pelo guardado. Desfazer (Ctrl+Z) volta.',
  ficouFala: (letra: string) =>
    `A ${letra} virou o desenho, e a decisão foi para o diário. Desfazer (Ctrl+Z) volta.`,
  // Arquivo (Arquiteto).
  arquivoIntro: 'Baixe a imagem do quadro de agora ou o arquivo para abrir no Pinta de novo.',
  // Usar no jogo (Arquiteto).
  usarNota: 'Com as três conferências feitas, o desenho vai para o jogo no Estúdio.',
  // Festa do "Pronto!" na aula (o bloco foi enviado).
  festaAula: 'Enviado! A equipe vai ver o seu desenho.',
  // Visionário no pixel (18/12/2026). As frases dos painéis são as do vetor (`visionarioCopy.ts`).
  testar: 'Testar',
  falaArte:
    'Arte final: a paleta inteira de volta e o protótipo guardado em Versões. Desfazer (Ctrl+Z) volta.',
  // Versões no pixel (18/12/2026): dentro do desenho, como no vetor.
  miniaturaDaVersao: 'Primeiro quadro desta versão',
  cinzasNota:
    'No protótipo, só as quatro cores da paleta mais perto do cinza: a forma precisa funcionar sem cor.',
  custoPintados: 'Quadradinhos pintados',
  custoCores: 'Cores usadas',
  custoQuadros: 'Quadros',
  custoPesoNota: 'O .pinta.json, com todos os quadros e todas as camadas.',
  custoMedido: 'Medido agora, com a aba aberta. Menos cores e menos quadros pesam menos.',
} as const
