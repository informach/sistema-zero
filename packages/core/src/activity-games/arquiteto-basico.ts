/**
 * O Básico da Matemática do Arquiteto (13 e 14 anos) visto pelo simulado: os 25 jogos do mapa
 * (`docs/aulas-interativas/arquiteto/matematica-olimpica/bibliotecas/mapa-basico.json`), a tabela
 * que leva cada aula do curso (38 aulas, `arquiteto-aula-NN`) ao jogo do mesmo tema e uma ideia
 * para casa por jogo, que o relatório do responsável mostra em "O que fazer agora".
 */
export const JOGOS_DO_ARQUITETO: Readonly<Record<number, string>> = {
  1: 'Casas e ordens',
  2: 'Trocas na soma',
  3: 'Produtos em partes',
  4: 'Divisão na prática',
  5: 'Restos e divisores',
  6: 'Medidas e cortes',
  7: 'Além dos 100%',
  8: 'Razão constante',
  9: 'Taxas e consumo',
  10: 'Escalas de projeto',
  11: 'Equações em teste',
  12: 'Somas e sistemas',
  13: 'Passos e ciclos',
  14: 'Máquina de funções',
  15: 'Potências e termos',
  16: 'Paridade e lógica',
  17: 'Lugares e caixas',
  18: 'Rotas e códigos',
  19: 'Grupos e duplas',
  20: 'Dados e chances',
  21: 'Plano cartesiano',
  22: 'Diagonais e lados',
  23: 'Ângulos e cortes',
  24: 'Área em movimento',
  25: 'Oficina de sólidos',
}

export const JOGO_DA_AULA_DO_ARQUITETO: Readonly<Record<number, number>> = {
  1: 19, // contar e comparar → Grupos e duplas
  2: 6, // frações → Medidas e cortes
  3: 13, // padrões → Passos e ciclos
  4: 18, // contagem de casos → Rotas e códigos
  5: 17, // gavetas → Lugares e caixas
  6: 1, // estruturas numéricas → Casas e ordens
  7: 5, // restos → Restos e divisores
  8: 16, // paridade → Paridade e lógica
  9: 11, // equações → Equações em teste
  10: 11, // equações em inteiros → Equações em teste
  11: 7, // porcentagem → Além dos 100%
  12: 8, // proporção → Razão constante
  13: 14, // funções → Máquina de funções
  14: 21, // coordenadas → Plano cartesiano
  15: 10, // semelhança → Escalas de projeto
  16: 22, // Pitágoras → Diagonais e lados
  17: 24, // geometria plana → Área em movimento
  18: 25, // espaço → Oficina de sólidos
  19: 19, // combinações → Grupos e duplas
  20: 20, // probabilidade → Dados e chances
  21: 16, // lógica → Paridade e lógica
  22: 16, // invariantes → Paridade e lógica
  23: 15, // reais e potências → Potências e termos
  24: 18, // códigos → Rotas e códigos
  25: 20, // estatística → Dados e chances
  26: 6, // inteiros e racionais → Medidas e cortes
  27: 19, // conjuntos → Grupos e duplas
  28: 12, // sistemas → Somas e sistemas
  29: 14, // algoritmos → Máquina de funções
  30: 12, // quadrados mágicos → Somas e sistemas
  31: 23, // polígonos → Ângulos e cortes
  32: 3, // operações → Produtos em partes
  33: 6, // medidas e unidades → Medidas e cortes
  34: 13, // calendário → Passos e ciclos
  35: 14, // extremos (procurar o maior com tabela) → Máquina de funções
  36: 1, // trocas posicionais → Casas e ordens
  37: 3, // multiplicar decompondo → Produtos em partes
  38: 4, // divisão euclidiana → Divisão na prática
}

/** `arquiteto-aula-NN` é a aula NN do curso do Arquiteto (1–38). */
export function arquitetoLessonOf(skillKey: string | null | undefined): number | null {
  const found = /^arquiteto-aula-(\d{1,2})$/.exec(skillKey ?? '')
  const lesson = found ? Number(found[1]) : 0
  return lesson >= 1 && lesson <= 38 ? lesson : null
}

/** O jogo do Básico do Arquiteto para a aula do curso; fora da tabela, nada. */
export function jogoDaAulaDoArquiteto(aula: number | null | undefined): number | null {
  if (typeof aula !== 'number') return null
  return JOGO_DA_AULA_DO_ARQUITETO[aula] ?? null
}

/** Uma ideia para casa por jogo, para o responsável (mesmo tom das paradas do Explorador). */
export const CASA_DO_JOGO_DO_ARQUITETO: Readonly<Record<number, string>> = {
  1: 'escrevam um número de quatro algarismos, troquem dois deles de lugar e expliquem por que o valor mudou tanto.',
  2: 'somem a conta do mercado de cabeça, juntando primeiro as unidades, e confiram no papel.',
  3: 'escolham uma multiplicação como 24 × 15 e façam de dois jeitos diferentes, partindo um dos números.',
  4: 'planejem quantos carros levam um grupo de 23 pessoas com 4 lugares cada e digam o que fazer com o resto.',
  5: 'procurem juntos o maior tamanho de grupo que divide 18 e 24 sem sobrar ninguém.',
  6: 'dividam uma fita ou um barbante em partes iguais e escrevam quanto mede cada parte.',
  7: 'comparem um desconto de 20% com dois descontos de 10% seguidos num preço de verdade.',
  8: 'dobrem uma receita e confiram se tudo dobra junto, ou se algo não segue a mesma razão.',
  9: 'comparem dois pacotes do mesmo produto pelo preço de cada 100 gramas.',
  10: 'meçam um cômodo e desenhem a planta numa escala, como 1 cm para 1 m.',
  11: 'inventem juntos uma equação de idades e resolvam testando valores numa tabela.',
  12: 'inventem um problema de carros e motos e resolvam de dois jeitos: tabela e conta.',
  13: 'escolham uma regra (somar 3, dobrar) e descubram o 10º termo sem escrever todos.',
  14: 'brinquem de máquina: um diz a entrada, o outro aplica a regra secreta, e quem descobre a regra ganha.',
  15: 'olhem o último algarismo das potências de 2 e procurem quando ele começa a se repetir.',
  16: 'peçam que explique, com uma tabela de verdade ou mentira, um enigma de quem mente.',
  17: 'com meias ou cartas de cores diferentes, descubram quantas tirar para garantir um par.',
  18: 'contem juntos os números de 1 a 99 com a soma dos algarismos igual a 10, organizando pela dezena.',
  19: 'contem quantas duplas diferentes dá para formar na família, e depois com líder e vice.',
  20: 'joguem dois dados 36 vezes, anotem as somas e comparem com a chance calculada.',
  21: 'marquem pontos num papel quadriculado e meçam a distância em linha reta com a régua.',
  22: 'meçam a diagonal de uma folha ou de uma porta com a trena e confiram com a conta dos lados.',
  23: 'desenhem um polígono, meçam os ângulos e confiram a soma pela regra.',
  24: 'recortem um quadrado, montem outra figura com as mesmas partes e confiram que a área não mudou.',
  25: 'empilhem cubinhos ou caixas e contem quantos ficam escondidos e quantos aparecem.',
}

/** O jogo como parada, para o "O que fazer agora" do relatório (o número é o do jogo). */
export function paradaDoJogoDoArquiteto(
  jogo: number,
): Readonly<{ number: number; title: string; home: string }> | null {
  const title = JOGOS_DO_ARQUITETO[jogo]
  const home = CASA_DO_JOGO_DO_ARQUITETO[jogo]
  return title && home ? { number: jogo, title, home } : null
}
