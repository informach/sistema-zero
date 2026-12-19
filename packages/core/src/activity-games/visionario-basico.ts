/**
 * O Básico da Matemática do Visionário (15 a 17 anos) visto pelo simulado: os 25 jogos do mapa
 * (`docs/aulas-interativas/visionario/matematica-olimpica/bibliotecas/mapa-basico.json`), a tabela
 * que leva cada aula do curso (42 aulas, `visionario-aula-NN`) ao jogo que treina o mesmo tema (pelas
 * chaves das rodadas de cada jogo) e uma ideia para casa por jogo, que o relatório do responsável
 * mostra em "O que fazer agora".
 */
export const JOGOS_DO_VISIONARIO: Readonly<Record<number, string>> = {
  1: 'Códigos e posições',
  2: 'Somar e equilibrar',
  3: 'Produtos em partes',
  4: 'Divisão e ciclos',
  5: 'Medidas e lotes',
  6: 'Pares e escolhas',
  7: 'Rotas e coordenadas',
  8: 'Grupos e garantias',
  9: 'Dados e chances',
  10: 'Condições e lógica',
  11: 'Máquinas e funções',
  12: 'Equações e sistemas',
  13: 'Potências e raízes',
  14: 'Polinômios e zeros',
  15: 'Inclinação e escala',
  16: 'Progressões',
  17: 'Sequências em uso',
  18: 'Indução e padrões',
  19: 'Ângulos e retas',
  20: 'Áreas e polígonos',
  21: 'Círculos e setores',
  22: 'Triângulos e razões',
  23: 'Rampas e distâncias',
  24: 'Sólidos e diagonais',
  25: 'Oficina de sólidos',
}

export const JOGO_DA_AULA_DO_VISIONARIO: Readonly<Record<number, number>> = {
  1: 1, // contar e comparar → Códigos e posições (decimal, fila)
  2: 5, // frações → Medidas e lotes
  3: 16, // padrões → Progressões
  4: 15, // proporção → Inclinação e escala
  5: 4, // fatores e primos → Divisão e ciclos (divisibilidade)
  6: 12, // equações → Equações e sistemas
  7: 11, // funções → Máquinas e funções
  8: 14, // polinômios → Polinômios e zeros
  9: 17, // recorrências → Sequências em uso
  10: 18, // indução → Indução e padrões
  11: 6, // combinações → Pares e escolhas
  12: 6, // contagem de casos → Pares e escolhas
  13: 8, // gavetas → Grupos e garantias
  14: 20, // geometria plana → Áreas e polígonos
  15: 15, // semelhança → Inclinação e escala
  16: 22, // Pitágoras → Triângulos e razões
  17: 7, // coordenadas → Rotas e coordenadas
  18: 24, // espaço → Sólidos e diagonais
  19: 23, // trigonometria → Rampas e distâncias
  20: 9, // probabilidade → Dados e chances
  21: 10, // lógica → Condições e lógica
  22: 10, // invariantes → Condições e lógica (rodadas de invariante)
  23: 10, // argumentação → Condições e lógica
  24: 11, // funções e funcionais → Máquinas e funções
  25: 24, // geometria analítica no espaço → Sólidos e diagonais
  26: 25, // volumes → Oficina de sólidos
  27: 1, // códigos → Códigos e posições
  28: 9, // estatística → Dados e chances
  29: 5, // inteiros e racionais → Medidas e lotes
  30: 8, // conjuntos → Grupos e garantias
  31: 12, // sistemas → Equações e sistemas
  32: 11, // algoritmos → Máquinas e funções
  33: 6, // repetição na contagem → Pares e escolhas
  34: 13, // radicais → Potências e raízes
  35: 3, // operações → Produtos em partes
  36: 5, // medidas e unidades → Medidas e lotes
  37: 4, // calendário → Divisão e ciclos
  38: 1, // extremos → Códigos e posições (rodadas de extremos)
  39: 2, // trocas posicionais → Somar e equilibrar
  40: 3, // multiplicar decompondo → Produtos em partes
  41: 4, // divisão euclidiana → Divisão e ciclos
  42: 2, // quadrados mágicos → Somar e equilibrar
}

/** `visionario-aula-NN` é a aula NN do curso do Visionário (1–42). */
export function visionarioLessonOf(skillKey: string | null | undefined): number | null {
  const found = /^visionario-aula-(\d{1,2})$/.exec(skillKey ?? '')
  const lesson = found ? Number(found[1]) : 0
  return lesson >= 1 && lesson <= 42 ? lesson : null
}

/** O jogo do Básico do Visionário para a aula do curso; fora da tabela, nada. */
export function jogoDaAulaDoVisionario(aula: number | null | undefined): number | null {
  if (typeof aula !== 'number') return null
  return JOGO_DA_AULA_DO_VISIONARIO[aula] ?? null
}

/** Uma ideia para casa por jogo, para o responsável (o mesmo tom das do Arquiteto). */
export const CASA_DO_JOGO_DO_VISIONARIO: Readonly<Record<number, string>> = {
  1: 'montem juntos um código de três dígitos com regras (sem repetir, começando por par) e contem as opções.',
  2: 'conferam o saldo de um mês da casa: o que entra, o que sai e o que equilibra.',
  3: 'calculem o total de uma compra grande de dois jeitos: por partes e de uma vez.',
  4: 'descubram em que dia da semana cai o aniversário de cada um daqui a 100 dias.',
  5: 'meçam objetos da casa em centímetros e convertam para metros e milímetros, conferindo a ordem de grandeza.',
  6: 'contem de quantos jeitos a família pode escolher quem lava e quem seca a louça.',
  7: 'marquem dois lugares num mapa quadriculado e achem o ponto do meio.',
  8: 'perguntem o mês de aniversário de 13 conhecidos e vejam se algum mês se repete.',
  9: 'joguem dois dados 36 vezes, anotem as somas e comparem com a chance calculada.',
  10: 'escrevam uma regra “se…, então…” da casa e procurem o que ela garante e o que não garante.',
  11: 'comparem dois planos de celular com taxa fixa e preço por uso, numa tabela.',
  12: 'inventem um problema de duas compras e resolvam de dois jeitos: tabela e sistema.',
  13: 'comparem um número dobrando e outro somando o mesmo valor, numa tabela de 10 linhas.',
  14: 'esbocem a altura de uma bola jogada para cima e marquem quando ela toca o chão.',
  15: 'meçam a subida de uma rampa ou escada e calculem a inclinação em porcentagem.',
  16: 'somem os números de 1 a 100 de dois jeitos e comparem.',
  17: 'simulem juros de 10% ao mês numa planilha e vejam quando o valor dobra.',
  18: 'contem os quadrados de uma malha 4 × 4 e procurem o padrão.',
  19: 'meçam ângulos em fotos de ruas ou telhados e confiram a soma num triângulo.',
  20: 'calculem quantas placas cobrem o piso de um cômodo, com e sem recortes.',
  21: 'meçam o raio de uma tampa e comparem a área com a de uma tampa do dobro do raio.',
  22: 'meçam a sombra de um objeto e a de uma pessoa na mesma hora e calculem uma altura.',
  23: 'meçam uma rampa e encontrem o ângulo de subida com o seno ou a tangente.',
  24: 'meçam uma caixa e confiram com a conta a maior vareta que cabe dentro dela.',
  25: 'encham um cone de papel com arroz e vejam quantos enchem um copo da mesma base e altura.',
}

/** O jogo como parada, para o "O que fazer agora" do relatório (o número é o do jogo). */
export function paradaDoJogoDoVisionario(
  jogo: number,
): Readonly<{ number: number; title: string; home: string }> | null {
  const title = JOGOS_DO_VISIONARIO[jogo]
  const home = CASA_DO_JOGO_DO_VISIONARIO[jogo]
  return title && home ? { number: jogo, title, home } : null
}
