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
  giros: 'Girar e espelhar o quadro',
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
    icone: 'Ícone',
    semcor: 'Sem cor',
    deuteranopia: 'Deuteranopia',
    protanopia: 'Protanopia',
    tritanopia: 'Tritanopia',
    silhueta: 'Silhueta',
    longe: 'De longe',
  },
  contextoComo: {
    dia: 'O desenho no céu do dia.',
    noite: 'O desenho no céu da noite.',
    icone: 'O desenho bem pequeno.',
    semcor: 'Só a claridade de cada cor, sem a cor.',
    deuteranopia: 'Como alguém com deuteranopia pode ver as cores.',
    protanopia: 'Como alguém com protanopia pode ver as cores.',
    tritanopia: 'Como alguém com tritanopia pode ver as cores.',
    silhueta: 'Só a forma: dá para saber o que é?',
    longe: 'O desenho visto de longe.',
  },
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
  // Festa do "Pronto!" na aula (o bloco foi enviado).
  festaAula: 'Enviado! A equipe vai ver o seu desenho.',
} as const
