// O caderno (words) do AVANÇADO dos jogos de finanças do Realizador trocado na revisão de 22/12/2026 (aplicado
// por jogos_dicas_avancado_20261222.ts). Cada entrada é [posição, texto de antes, texto novo]; a posição é
// "jogo.words.índice". O registro recusa rodar se o texto de antes não estiver lá. No avançado, words[3] é a
// lâmpada das justificativas do jogo todo e words[0..2] são o caderno (palavra, definição e exemplo).
//
// PORTADOS: o avançado do Realizador era o do Visionário de antes da revisão, com o mesmo caderno. A revisão do
// Visionário (docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/jogos_textos_20261222.ts)
// já tinha trocado estes textos, que davam a conta ou a resposta; aqui eles entram onde o texto era igual.
// PROPRIOS: textos do caderno do Realizador que davam a conta pronta ou ficaram presos aos números antigos.
// As dicas e as falas dos laboratórios ficam no registro deles (jogos_laboratorios_textos_avancado_20261222.ts),
// com o dinheiro na escala do jogo.
export type TrocaDoCaderno = [posicao: string, antes: string, depois: string]

export const PORTADOS: TrocaDoCaderno[] = [
  [
    '1.words.2',
    'Troque duas notas de R$ 10 por uma de R$ 20 e compare as somas.',
    'Exemplo: uma nota de R$ 10 e duas de R$ 5 têm o mesmo valor, com quantidades diferentes.',
  ],
  [
    '5.words.1',
    'O pacote custa 69, que é maior que 35. A necessidade é de apenas uma unidade.',
    'O menor preço por peça nem sempre é o menor gasto: depende de quantas peças você vai usar.',
  ],
  [
    '9.words.2',
    'Três juros de 10% da mesma base dão fator 1,30.',
    'Exemplo: R$ 50 a 10% ao mês, juros simples, por dois meses, viram R$ 60.',
  ],
  [
    '10.words.2',
    'Divida o saldo por 1,10 para voltar cada mês.',
    'Exemplo: R$ 50 a 10% ao mês, juros compostos, por dois meses, viram R$ 60,50.',
  ],
  [
    '10.words.3',
    'Para voltar um mês, divida o saldo por 1,10.',
    'Para voltar um mês, desfaça o fator de um mês de juros.',
  ],
  [
    '18.words.3',
    '110% de uma taxa equivale a 1,10 vezes essa taxa.',
    'O percentual do contrato vale sobre a referência, não sobre o capital. Use a nova referência.',
  ],
  [
    '19.words.3',
    'Para depósitos novos, o limite entre as regras é 8,5% ao ano.',
    'Confira a regra de cada depósito com a meta nova.',
  ],
  [
    '31.words.1',
    'Poder retirar não significa receber integralmente um ciclo ainda não encerrado.',
    'Um saldo pode crescer por dinheiro novo ou por rendimento. São coisas diferentes.',
  ],
  [
    '40.words.3',
    'Multiplique o repasse aprovado pela quantidade de ações.',
    'O repasse aprovado vale por ação. O que muda com o número de ações?',
  ],
  [
    '41.words.3',
    'Eleve 1,005 à potência 12 antes de descontar a unidade.',
    'Leve a taxa mensal para o ano, mês a mês, antes de comparar.',
  ],
  [
    '42.words.1',
    'R$ 1.000.000 − R$ 900.000 = R$ 100.000. No modelo, esse saldo da janela é menor que o teto ordinário. Não transfira o resultado para uma situação real sem conferir todos os requisitos.',
    'O FGC tem dois limites ao mesmo tempo: o teto ordinário por grupo e o teto global da janela de quatro anos. Vale o que estiver mais apertado.',
  ],
  [
    '43.words.2',
    'Divida o que falta pelo prazo. A soma de lazer e aporte não pode exceder R$ 400.',
    'Divida o que falta pelo prazo. Lazer e aporte juntos não podem passar do que sobra depois dos compromissos.',
  ],
]

export const PROPRIOS: TrocaDoCaderno[] = [
  // O resultado do laboratório 4.1 do Realizador (R$ 1.520 − R$ 760 = R$ 760, e a compra de R$ 765).
  [
    '4.words.1',
    'Depois do compromisso restam 760. A nova compra supera esse valor em 5.',
    'Um compromisso já assumido sai do caixa antes de qualquer compra nova.',
  ],
  // Preso aos R$ 20 do Arquiteto (os laboratórios do Realizador têm R$ 500 e o relatório tem outro caso).
  [
    '6.words.2',
    'Some o reajuste à meta e conserve os R$ 20 iniciais.',
    'Some o reajuste à meta e conserve o que já estava guardado.',
  ],
  // A conta pronta do ganho real (a mesma que a revisão trocou nas dicas dos laboratórios 25.1 e 25.2).
  [
    '12.words.2',
    'Divida o saldo final pelo preço da cesta. Subtraia 1 e multiplique por 100.',
    'Exemplo: se o saldo compra 1,02 vez a cesta de antes, o ganho real foi de 2%.',
  ],
  [
    '25.words.2',
    'Divida o saldo final pelo preço da cesta. Subtraia 1 e multiplique por 100.',
    'Exemplo: se o saldo compra 1,03 vez a cesta nova, o poder de compra cresceu 3%.',
  ],
]
