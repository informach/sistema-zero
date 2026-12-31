import type { FerramentaDeCriar, IdeiaDeCriar } from '@/lib/criar'

type Proposta = {
  ferramenta: FerramentaDeCriar
  titulo: string
  texto: string
  passos: string[]
  papel?: string[]
  convite: string
  imagem?: string
}
export const propostas: Record<IdeiaDeCriar, Proposta> = {
  juntos: {
    ferramenta: 'pinta',
    titulo: 'Uma pista para você, outra para mim',
    texto:
      'Uma pessoa esconde o tesouro no mapa. A outra desenha um obstáculo no caminho. Como vocês chegariam lá?',
    passos: [
      'Desenhem o lugar de partida e o esconderijo do tesouro.',
      'Quem escolheu o esconderijo dá uma pista. A outra pessoa desenha um rio ou uma montanha no caminho.',
      'Tentem chegar ao tesouro. Depois, troquem de papel.',
    ],
    convite: 'Qual pista ajudou mais? O que vocês mudariam no mapa?',
    imagem: '/entrada/71001c507c76fc2c.svg',
  },
  helena: {
    ferramenta: 'estudio',
    titulo: 'E se a porta só abrir com a chave?',
    texto:
      'Inventem uma fase com uma porta e uma chave. Uma pessoa monta o caminho e a outra tenta passar sem pegar a chave.',
    passos: [
      'No papel, desenhem um caminho com a porta no fim. No Estúdio, escolham um cenário e um personagem.',
      'Coloquem a chave no percurso. Decidam o que precisa acontecer para a porta abrir.',
      'Testem duas rotas, uma com a chave e outra sem ela.',
    ],
    convite: 'O que mudaria se a chave ficasse depois da porta?',
    imagem: '/entrada/40a17f65ba556395.svg',
    papel: [
      'Desenhem uma porta, uma chave e dois caminhos no papel.',
      'Usem uma moeda como personagem. Combinem que a moeda só passa pela porta se buscar a chave antes.',
      'Experimentem os dois caminhos e vejam em qual deles a porta abre.',
    ],
  },
  vivi: {
    ferramenta: 'pinta',
    titulo: 'Agora é brincar. E depois?',
    texto: 'Desenhe dois cartões para mostrar que a brincadeira vai acabar e o que vem em seguida.',
    passos: [
      'Escolha algo que a criança reconheça, como o carrinho favorito.',
      'No primeiro cartão, desenhe o carrinho. No segundo, desenhe o próximo momento, como o jantar.',
      'Mostre os cartões antes de guardar os brinquedos. Diga o que acontece agora e o que vem depois.',
    ],
    convite: 'O que a criança reconheceu nos cartões? Deixe que ela mostre do jeito dela.',
    imagem: '/entrada/2afe5a1e78386536.svg',
  },
  rotina: {
    ferramenta: 'pinta',
    titulo: 'Sua manhã em três desenhos',
    texto: 'Escolha três momentos de uma manhã e desenhe um objeto que represente cada um.',
    passos: [
      'Pense na primeira hora do seu dia. Escolha três ações.',
      'Desenhe um símbolo simples para cada ação, como uma xícara, uma escova e uma bolsa.',
      'Coloque os desenhos em ordem e conte como começa o dia.',
    ],
    convite: 'Qual parte da rotina ficou mais fácil de explicar?',
    imagem: '/entrada/2afe5a1e78386536.svg',
  },
  projeto: {
    ferramenta: 'pensa',
    titulo: 'Quem pegou o último pedaço de bolo?',
    texto:
      'Invente um mistério com três pistas. Um prato vazio, uma pegada e uma colher com chocolate já dão um bom começo.',
    passos: [
      'Escolha quem pegou o bolo e por quê.',
      'Escreva uma pista que leva à resposta e duas que deixam uma dúvida.',
      'Organize as pistas em três cartões. Experimente trocar a ordem.',
    ],
    convite: 'Qual pista você guardaria para o final?',
  },
  casa: {
    ferramenta: 'molda',
    titulo: 'Sua casa vista de outro ângulo',
    texto:
      'Comece com uma caixa para as paredes e uma peça menor para a porta. Depois, experimente formas diferentes para o telhado.',
    passos: [
      'Monte as paredes com uma caixa.',
      'Escolha onde encaixar uma porta e duas janelas.',
      'Gire o modelo. Se preferir trabalhar com as mãos, use embalagens vazias.',
    ],
    convite: 'O que só dá para perceber olhando a casa por trás?',
    papel: [
      'Separe duas embalagens vazias de tamanhos diferentes.',
      'Use uma como base e a outra para o telhado. Desenhe uma porta e as janelas.',
      'Gire a casa para olhar de outro ângulo.',
    ],
  },
  musica: {
    ferramenta: 'sonora',
    titulo: 'Um som para abrir o seu dia',
    texto:
      'Escolha três notas para criar uma chamada curta. Repita a sequência, mude só o final e ouça de novo.',
    passos: [
      'Escolha um instrumento e coloque três notas em sequência.',
      'Deixe um espaço e repita as notas. Na segunda vez, mude a última.',
      'Escute as duas versões. Qual delas combina com o seu dia?',
    ],
    convite: 'O que muda quando você dá mais espaço entre as notas?',
    papel: [
      'Escolha três sons que você consiga fazer com as mãos.',
      'Repita a sequência, mudando apenas o último som.',
      'Experimente deixar uma pausa antes de repetir.',
    ],
  },
}
