/**
 * As frases da galeria "Meus modelos" da Faísca (19/12/2026, canvas "Galerias do Pensa e do Molda
 * da Faísca (5–6 anos): proposta"). Todas são da plataforma (vão à voz do Zappy pelo Ouvir). Nome
 * de modelo nunca entra aqui: ele pode ter sido escrito por alguém e só a voz do aparelho o lê.
 */
export const FAISCA_GALERIA = {
  titulo: 'Meus modelos',
  zappy: 'Toque num modelo para continuar. Ou monte um novo!',
  primeiraVez: 'Vamos montar o seu primeiro modelo?',
  continuar: 'Continuar',
  montar: 'Montar',
  montarFrase: 'Junte peças e faça um modelo novo',
  montando: 'Abrindo a mesa…',
  modelo: 'Começar de um modelo',
  modeloFrase: 'Um modelo pronto para mudar',
  comecar: 'Começar um modelo',
  todos: 'Todos os meus modelos',
  verMais: 'Ver mais modelos',
  copiar: 'Fazer uma cópia',
  tirar: 'Tirar daqui',
  tirou: 'Tirei este modelo daqui.',
  naoTirou: 'Não deu para tirar agora. O modelo continua aqui.',
  copiou: 'Pronto! Fiz uma cópia.',
  naoCopiou: 'Não deu para fazer a cópia agora.',
  naoMontou: 'Não deu para abrir a mesa agora. Tente de novo.',
  desfazer: 'Desfazer',
  fecharAviso: 'Fechar o aviso',
  naoVeio: 'Seus modelos não vieram agora. Eles continuam guardados.',
  tentar: 'Tentar de novo',
  montarMesmoAssim: 'Montar mesmo assim',
  abrindo: 'Abrindo…',
  esperando: 'Buscando seus modelos',
  chegouUm: 'Chegou um modelo que um adulto mandou para você.',
  chegaram: (quantos: number) => `Chegaram ${quantos} modelos que um adulto mandou para você.`,
  ver: 'Ver',
  mais: (nome: string) => `Mais coisas para ${nome}`,
  ouvirNome: (nome: string) => `Ouvir ${nome}`,
  selo: {
    modelo: 'Modelo',
    outro: 'Outra criação',
  },
  /** A janela "Começar de um modelo". */
  modelos: {
    titulo: 'Escolha um modelo pronto para mudar',
    escolha: 'Escolha um modelo',
    comecarCom: (nome: string) => `Começar com ${nome}`,
    abrindo: 'Abrindo…',
    voltar: 'Voltar',
    falhou: 'Não deu para abrir o modelo agora. Tente de novo.',
    /** Uma frase por modelo pronto (o título vem do `COPY.templates`). */
    fala: {
      personagem: 'Alguém para entrar no seu jogo.',
      carro: 'Um carro para andar pela fase.',
      cristal: 'Um cristal para pegar e guardar.',
      arvore: 'Uma árvore para enfeitar o lugar.',
      casa: 'Uma casa com porta e telhado.',
      nave: 'Uma nave para voar longe.',
    } as Record<string, string>,
  },
} as const
