/**
 * O Básico da Matemática do Realizador (adultos, 18+) visto pelo simulado: os 25 jogos do mapa
 * (`docs/aulas-interativas/realizador/matematica-olimpica/bibliotecas/mapa-basico.json`), a tabela
 * que leva cada aula do curso (68 aulas, `realizador-aula-NN`) ao jogo que treina o mesmo tema (pelas
 * chaves das rodadas de cada jogo, `mo.realizador.<tema>.basic.N`) e uma ideia por jogo para usar a
 * conta no dia a dia, que o relatório mostra em "O que fazer agora".
 */
export const JOGOS_DO_REALIZADOR: Readonly<Record<number, string>> = {
  1: 'Códigos e posições',
  2: 'Somas e saldos',
  3: 'Produtos e lotes',
  4: 'Divisão e sobras',
  5: 'Horários e ciclos',
  6: 'Medidas e cortes',
  7: 'Frações e descontos',
  8: 'Razões e escalas',
  9: 'Pisos e contornos',
  10: 'Leitura de dados',
  11: 'Pares e escolhas',
  12: 'Distribuições',
  13: 'Probabilidade',
  14: 'Condições e regras',
  15: 'Rotas e posições',
  16: 'Funções e custos',
  17: 'Equações e sistemas',
  18: 'Potências e raízes',
  19: 'Valores de polinômios',
  20: 'Sequências e somas',
  21: 'Ângulos e divisões',
  22: 'Áreas circulares',
  23: 'Triângulos e cabos',
  24: 'Volume e distância',
  25: 'Oficina 3D',
}

export const JOGO_DA_AULA_DO_REALIZADOR: Readonly<Record<number, number>> = {
  1: 1, // contar e comparar → Códigos e posições (decimal, fila)
  2: 5, // sequências iniciais → Horários e ciclos (rodadas de ciclo: blocos que se repetem e passo fixo)
  3: 21, // formas e posições → Ângulos e divisões (polígonos: lados e cantos)
  4: 2, // problemas com desenho → Somas e saldos (igualdade: o número escondido nos dois lados)
  5: 6, // medir e comparar → Medidas e cortes (régua, unidades)
  6: 15, // orientação espacial → Rotas e posições (coordenadas, giros)
  7: 11, // contagem inicial → Pares e escolhas
  8: 10, // tabelas → Leitura de dados
  9: 2, // balanças → Somas e saldos (igualdade)
  10: 15, // caminhos → Rotas e posições
  11: 9, // composição de figuras → Pisos e contornos (área e contorno)
  12: 20, // padrões iniciais → Sequências e somas (sem rodada de padrão; a regra do próximo termo)
  13: 12, // gavetas → Distribuições
  14: 6, // tempo e medidas → Medidas e cortes (unidades; o relógio sozinho seria Horários e ciclos)
  15: 7, // frações → Frações e descontos
  16: 15, // simetria → Rotas e posições (transformações)
  17: 9, // área e perímetro → Pisos e contornos
  18: 11, // contagem → Pares e escolhas
  19: 14, // lógica → Condições e regras
  20: 7, // porcentagem → Frações e descontos
  21: 8, // proporção → Razões e escalas
  22: 4, // restos → Divisão e sobras (divisibilidade)
  23: 4, // paridade → Divisão e sobras (a paridade como resto da divisão por 2)
  24: 4, // fatores e primos → Divisão e sobras (divisibilidade)
  25: 17, // equações → Equações e sistemas
  26: 20, // padrões → Sequências e somas (sem rodada de padrão; a regra do termo)
  27: 15, // coordenadas → Rotas e posições
  28: 22, // geometria plana → Áreas circulares (o único jogo de círculo; ângulos e polígonos têm as aulas 3 e 57)
  29: 25, // espaço (construções e vistas) → Oficina 3D
  30: 11, // contagem de casos → Pares e escolhas
  31: 13, // probabilidade → Probabilidade
  32: 14, // invariantes → Condições e regras (rodadas de invariante)
  33: 17, // equações e restrições → Equações e sistemas
  34: 7, // porcentagens em sequência → Frações e descontos
  35: 16, // funções → Funções e custos
  36: 8, // semelhança → Razões e escalas
  37: 23, // Pitágoras → Triângulos e cabos
  38: 11, // combinações → Pares e escolhas
  39: 14, // dedução e procedimentos → Condições e regras
  40: 19, // polinômios → Valores de polinômios
  41: 20, // recorrências → Sequências e somas
  42: 20, // indução → Sequências e somas (rodadas de indução)
  43: 15, // coordenadas no plano → Rotas e posições
  44: 23, // trigonometria → Triângulos e cabos
  45: 13, // probabilidade condicional → Probabilidade
  46: 14, // quantificadores e conectivos → Condições e regras
  47: 14, // argumentação → Condições e regras
  48: 1, // códigos → Códigos e posições
  49: 3, // operações → Produtos e lotes
  50: 6, // medidas e unidades → Medidas e cortes
  51: 5, // calendário → Horários e ciclos
  52: 1, // extremos → Códigos e posições (rodadas de extremos)
  53: 10, // conjuntos → Leitura de dados
  54: 2, // trocas posicionais → Somas e saldos
  55: 3, // multiplicar decompondo → Produtos e lotes
  56: 4, // divisão euclidiana → Divisão e sobras
  57: 21, // polígonos → Ângulos e divisões
  58: 10, // estatística → Leitura de dados
  59: 7, // inteiros e racionais → Frações e descontos (sem rodada de inteiros; as frações)
  60: 2, // quadrados mágicos → Somas e saldos
  61: 14, // algoritmos → Condições e regras
  62: 18, // reais e potências → Potências e raízes
  63: 17, // sistemas → Equações e sistemas
  64: 16, // equações funcionais → Funções e custos (rodadas de funcional)
  65: 24, // analítica no espaço → Volume e distância
  66: 24, // área e volume dos sólidos → Volume e distância
  67: 11, // repetição na contagem → Pares e escolhas
  68: 18, // radicais → Potências e raízes
}

/** `realizador-aula-NN` é a aula NN do curso do Realizador (1–68). */
export function realizadorLessonOf(skillKey: string | null | undefined): number | null {
  const found = /^realizador-aula-(\d{1,2})$/.exec(skillKey ?? '')
  const lesson = found ? Number(found[1]) : 0
  return lesson >= 1 && lesson <= 68 ? lesson : null
}

/** O jogo do Básico do Realizador para a aula do curso; fora da tabela, nada. */
export function jogoDaAulaDoRealizador(aula: number | null | undefined): number | null {
  if (typeof aula !== 'number') return null
  return JOGO_DA_AULA_DO_REALIZADOR[aula] ?? null
}

/** Uma ideia por jogo para usar a conta no dia a dia (adulto, sem "para casa"). */
export const CASA_DO_JOGO_DO_REALIZADOR: Readonly<Record<number, string>> = {
  1: 'confira os dígitos de um código de barras ou de um boleto e veja o que cada posição indica.',
  2: 'monte o saldo de um mês: o que entra, o que sai e o que sobra, e confira de dois jeitos.',
  3: 'no mercado, arredonde cada preço para o real mais próximo, some de cabeça e compare com o total do caixa.',
  4: 'divida uma conta entre pessoas e decida o que fazer com os centavos que sobram.',
  5: 'calcule em que dia da semana cai uma data daqui a 100 dias, e confira no calendário.',
  6: 'antes de comprar um móvel, meça o espaço e a largura da porta em cm e compare com as medidas do anúncio.',
  7: 'compare um desconto de 20% com dois de 10% seguidos num preço de verdade.',
  8: 'meça um cômodo e desenhe a planta na escala de 1 cm para 1 m.',
  9: 'calcule quantas placas de piso cobrem um cômodo, com 10% a mais para os recortes.',
  10: 'leia um gráfico de jornal e procure a fonte, a escala do eixo e de quem são os dados.',
  11: 'conte de quantos jeitos dá para combinar três roupas, e o que muda se duas não combinam.',
  12: 'pense quantas pessoas precisam estar numa sala para ter certeza de que duas fazem aniversário no mesmo mês, e explique por que 12 não bastam.',
  13: 'anote por 20 dias se o ônibus atrasou e compare com a chance que você imaginava.',
  14: 'escreva uma regra do trabalho no formato "se…, então…" e procure o que ela não garante.',
  15: 'trace no mapa do bairro dois caminhos e compare as distâncias.',
  16: 'compare dois planos de celular (fixo mais preço por uso) numa tabela de alguns meses.',
  17: 'numa lanchonete, salgado a R$ 6 e suco a R$ 8: 7 itens deram R$ 48. Quantos de cada? Resolva por tabela e por equação.',
  18: 'ache na fatura ou no extrato os juros ao mês e monte, em 6 linhas, uma dívida parada com juros simples e com juros compostos.',
  19: 'num orçamento de frete ou de serviço (fixo mais por unidade), calcule o custo de 3 quantidades e veja quanto cada unidade a mais acrescenta.',
  20: 'o desafio das 52 semanas: guardar R$ 5, depois R$ 10, R$ 15… Quanto junta em 52 semanas? Some de dois jeitos.',
  21: 'confira se um canto é reto como o pedreiro: marque 60 cm numa parede e 80 cm na outra; a diagonal deve dar 1 m.',
  22: 'compare a área de uma pizza grande com a de duas médias, pelo raio.',
  23: 'calcule o comprimento de uma escada ou de um cabo pela altura e pela distância.',
  24: 'meça uma caixa-d’água ou um baú e calcule quantos litros cabem; confira com o rótulo.',
  25: 'encha um cone de papel com arroz e veja quantos enchem um copo de mesma base e altura.',
}

/** O jogo como parada, para o "O que fazer agora" do relatório (o número é o do jogo). */
export function paradaDoJogoDoRealizador(
  jogo: number,
): Readonly<{ number: number; title: string; home: string }> | null {
  const title = JOGOS_DO_REALIZADOR[jogo]
  const home = CASA_DO_JOGO_DO_REALIZADOR[jogo]
  return title && home ? { number: jogo, title, home } : null
}
