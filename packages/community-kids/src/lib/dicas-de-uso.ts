import type { AgeBand } from '@sistemazero/core/age-bands'
import { kidsLearningGuidance } from '@sistemazero/core/kids-platform'
import type { CorDeFuncao } from '@sistemazero/member-shell/components/kids'

/** Uma explicação da própria plataforma, que não vem da lista de tutoriais da equipe. */
export interface DicaDeUso {
  id: string
  titulo: string
  /** Na Faísca, o nome do bloco. */
  curto?: string
  frase: string
  cor: CorDeFuncao
  icone: 'aprender' | 'criar' | 'dinheiro' | 'conta'
  passos: readonly string[]
}

function aprenderNaTrilha(faixa: 'construtor' | 'inventor'): DicaDeUso {
  const guia = kidsLearningGuidance(faixa)
  return {
    id: 'aprender-na-trilha',
    titulo: 'Como aprender nesta trilha',
    frase: guia.title,
    cor: 'verde',
    icone: 'aprender',
    passos: guia.steps,
  }
}

const DICAS: Partial<Record<AgeBand, readonly DicaDeUso[]>> = {
  faisca: [
    {
      id: 'brincar-nas-ilhas',
      titulo: 'Quero brincar nas ilhas',
      curto: 'Brincar nas ilhas',
      frase: 'Três passos, em Aprender.',
      cor: 'verde',
      icone: 'aprender',
      passos: [
        'Abra Aprender. Se aparecer Computação, abra a trilha e procure as ilhas.',
        'Toque numa parada. Para ouvir de novo, toque em Ouvir.',
        'Cada rodada que você termina vale uma estrela. Tente ganhar as três!',
      ],
    },
    {
      id: 'criar',
      titulo: 'Quero criar',
      curto: 'Criar',
      frase: 'Seis passos, em Criar.',
      cor: 'roxo',
      icone: 'criar',
      passos: [
        'Abra Criar. Escolha o que quer fazer.',
        'Quer desenhar? Clique em Desenhar no Pinta. Escolha Personagem ou Cenário.',
        'Quer montar? Clique em Montar no Molda.',
        'Quer inventar uma história? Clique em Nova ideia no Pensa.',
        'Para continuar outro dia, abra a mesma ferramenta e toque no que você fez.',
        'Tocou em Tirar daqui sem querer? Toque logo em Desfazer. Se o botão sumiu, chame um adulto.',
      ],
    },
  ],
  construtor: [aprenderNaTrilha('construtor')],
  inventor: [aprenderNaTrilha('inventor')],
  realizador: [
    {
      id: 'mostra-de-cinema',
      titulo: 'Como comparar planos para a mostra de cinema',
      frase: 'Três passos, em Educação financeira',
      cor: 'verde',
      icone: 'dinheiro',
      passos: [
        'Se o Avançado de Educação financeira estiver disponível, abra a biblioteca e escolha Meu projeto.',
        'Escolha a sala, o preço e a procura. Guarde o plano A. Mude uma escolha e guarde o plano B.',
        'Em Comparar, reduza a procura. Qual plano ainda atinge a meta? Confira se há caixa para pagar o aluguel antes de receber as vendas.',
      ],
    },
    {
      id: 'simulado-de-matematica',
      titulo: 'Como escolher um simulado de Matemática',
      frase: 'Três passos, em Matemática',
      cor: 'azul',
      icone: 'conta',
      passos: [
        'Em Aprender, abra a trilha de Matemática. Se o simulado estiver disponível, use a sondagem para escolher entre os percursos de base, intermediário e olímpico.',
        'A sugestão não é uma nota. Você pode escolher outro percurso.',
        'O resumo é privado. Se você gerar um link, qualquer pessoa com ele pode ver o que você escolheu mostrar por até 30 dias. Para interromper o acesso antes, use Desfazer o link.',
      ],
    },
  ],
}

/** As dicas disponíveis na ajuda desta faixa. */
export const dicasDaFaixa = (faixa: AgeBand | null): readonly DicaDeUso[] =>
  (faixa && DICAS[faixa]) || []
