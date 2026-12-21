/**
 * As frases da galeria do Pinta da Faísca (19/12/2026, canvas "Galeria do Pinta da Faísca (5–6
 * anos): proposta"). Ficam FORA do `COPY` de propósito: o `regionPlayer.generated.ts` embute o
 * `COPY` inteiro, e frase nova ali pediria gerar o player de novo.
 *
 * Todas são da plataforma (vão à voz do Zappy pelo Ouvir). Nome de desenho nunca entra aqui: ele é
 * escrito pela criança e só a voz do aparelho o lê.
 */
export const FAISCA_GALERIA = {
  titulo: 'Meus desenhos',
  zappy: 'Toque num desenho para continuar. Ou faça um novo!',
  primeiraVez: 'Vamos fazer o seu primeiro desenho?',
  continuar: 'Continuar',
  desenhar: 'Desenhar',
  desenharFrase: 'Um personagem ou um cenário',
  modelo: 'Começar de um modelo',
  modeloFrase: 'Um desenho pronto para mudar',
  comecar: 'Começar um desenho',
  todos: 'Todos os meus desenhos',
  verMais: 'Ver mais desenhos',
  copiar: 'Fazer uma cópia',
  tirar: 'Tirar daqui',
  tirou: 'Tirei este desenho daqui.',
  naoTirou: 'Não deu para tirar agora. O desenho continua aqui.',
  usado: 'Este desenho é usado por um mapa. Ele fica aqui.',
  copiou: 'Pronto! Fiz uma cópia.',
  naoCopiou: 'Não deu para fazer a cópia agora.',
  desfazer: 'Desfazer',
  fecharAviso: 'Fechar o aviso',
  naoVeio: 'Seus desenhos não vieram agora. Eles continuam guardados.',
  tentar: 'Tentar de novo',
  desenharMesmoAssim: 'Desenhar mesmo assim',
  abrindo: 'Abrindo…',
  esperando: 'Abrindo os seus desenhos',
  chegouUm: 'Chegou um desenho que um adulto mandou para você.',
  chegaram: (quantos: number) => `Chegaram ${quantos} desenhos que um adulto mandou para você.`,
  ver: 'Ver',
  mais: (nome: string) => `Mais coisas para ${nome}`,
  ouvirNome: (nome: string) => `Ouvir ${nome}`,
  selo: {
    personagem: 'Personagem',
    cenario: 'Cenário',
    outro: 'Outro desenho',
  },
  /** A janela "Desenhar" (a que já existe, no jeito da Faísca). */
  desenharJanela: {
    pergunta: 'O que você vai desenhar?',
    personagem: 'Personagem',
    personagemFrase: 'Alguém que vai entrar no jogo',
    cenario: 'Cenário',
    cenarioFrase: 'O lugar onde o jogo acontece',
    abrindo: 'Abrindo a folha…',
    voltar: 'Voltar',
  },
  /** A janela "Começar de um modelo". */
  modelos: {
    titulo: 'Começar de um modelo',
    fala: 'Escolha um desenho pronto para mudar.',
    escolha: 'Escolha um desenho',
    comecarCom: (nome: string) => `Começar com ${nome}`,
    abrindo: 'Abrindo…',
    voltar: 'Voltar para Meus desenhos',
    falhou: 'Não deu para abrir o desenho agora. Tente de novo.',
  },
} as const
