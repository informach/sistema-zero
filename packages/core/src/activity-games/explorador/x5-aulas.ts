import { figuras, historia, pecas, respostasDa, rodadaDoAno, textos } from './ano-rodadas'
import { type AulasExploradorDoGrupo, CRIE_O_SEU, DESAFIO, OUTRO_DESAFIO } from './aulas-tipos'

/**
 * Os momentos das aulas 19 a 32 do curso de matemática do Explorador: o conteúdo da BNCC do 2º
 * e do 3º ano e da prova que as aulas 1 a 18 não cobriam (direção de 24/12/2026). O momento 1 é o
 * exemplo do vídeo 2; o momento 2 traz o mesmo assunto com outro material ou outra pergunta.
 * Os seguintes trazem a pergunta da prova (OBMEP Mirim e Canguru) ou o problema que a criança inventa.
 */
export const X5_AULAS: AulasExploradorDoGrupo = {
  // E19 · Números até 1000
  19: [
    {
      prompt: 'Use o + de cada casa para montar 243. Depois, toque em Conferir.',
      hints: [
        'Quantas centenas há no 243? Toque no + da centena uma vez para cada uma.',
        'Veja em que casa está o 4: ele conta dezenas.',
      ],
      rever: 'No vídeo: cada casa vale dez vezes a casa da direita.',
      ...rodadaDoAno(
        { tipo: 'blocos', inicio: [0, 0, 0, 0], alvo: 243, casas: 3 },
        'Isso! 243 são 200 mais 40 mais 3. O 4 está na casa das dezenas: vale 40.',
        {
          depois: 'No número 243, quanto vale o algarismo 4?',
          cartas: [
            ['4', 'O 4 não está sozinho: ele está na casa das dezenas.'],
            ['40', ''],
            ['400', 'Na casa das centenas está o 2, não o 4.'],
          ],
        },
      ),
    },
    {
      prompt: 'Toque nos números do menor para o maior. Depois, toque em Conferir.',
      hints: [
        'Compare primeiro as centenas.',
        '399 mais 1: 10 unidades viram 1 dezena. E as 10 dezenas, viram o quê?',
      ],
      rever: 'No vídeo: para comparar, comece pela casa que vale mais.',
      ...rodadaDoAno(
        { tipo: 'ordenar', itens: textos('532', '325', '523', '352') },
        'Isso! 399 mais 1 dá 400: dez unidades viram dezena e dez dezenas viram centena.',
        {
          certo: [1, 3, 2, 0],
          depois: 'Que número vem logo depois do 399?',
          cartas: [
            ['390', 'O 390 vem antes do 399.'],
            ['400', ''],
            ['3910', 'Dez unidades viram 1 dezena. Não escreva o 10 numa casa só.'],
          ],
        },
      ),
    },
    // A casa do milhar (EF02MA01 e EF03MA01).
    {
      nome: DESAFIO,
      prompt: 'Monte mil trezentos e cinco. Deixe o zero nas casas vazias e toque em Conferir.',
      hints: [
        'Mil é 1 na casa do milhar. Trezentos são 3 centenas.',
        'Não há dezenas neste número. A casa delas fica com zero.',
      ],
      rever: 'No vídeo: o zero guarda a casa que está vazia.',
      ...rodadaDoAno(
        { tipo: 'blocos', inicio: [0, 0, 0, 0], alvo: 1305, casas: 4 },
        'Isso! Dois milhares e 4 dezenas: 2040. Os zeros guardam as casas vazias.',
        {
          depois: 'Você montou o 1305. E como se escreve dois mil e quarenta?',
          cartas: [
            ['240', 'Faltou o milhar: são dois mil.'],
            ['2040', ''],
            ['20040', 'São quatro casas. O 2 fica na casa do milhar.'],
          ],
        },
      ),
    },
  ],
  // E20 · A reta dos números
  20: [
    {
      prompt: 'Leve o pino até 340 com as setas de 100 e de 10. Toque em Conferir.',
      hints: [
        'A seta para a direita soma. Se passar de 340, volte com a seta para a esquerda.',
        'Compare a distância de 340 até 300 com a de 340 até 400.',
      ],
      rever: 'No vídeo: primeiro os saltos grandes, depois os pequenos.',
      ...rodadaDoAno(
        {
          tipo: 'reta',
          min: 0,
          max: 500,
          marcas: 100,
          inicio: 0,
          alvo: 340,
          saltos: [100, 10],
          mostraAlvo: false,
        },
        'Isso! De 340 até 300 são 40. De 340 até 400 são 60. O 300 está mais perto.',
        {
          depois: 'O 340 está mais perto de qual número?',
          cartas: [
            ['300', ''],
            ['400', 'Do 340 ao 400 faltam 60. E do 340 ao 300?'],
          ],
        },
      ),
    },
    {
      prompt: 'Leve o pino até a bandeira. Conte os saltos e toque em Conferir.',
      hints: ['Some os saltos de 100 que você deu.', 'Agora junte os saltos de 10.'],
      rever: 'No vídeo: os saltos contam o número.',
      ...rodadaDoAno(
        {
          tipo: 'reta',
          min: 0,
          max: 1000,
          marcas: 100,
          inicio: 0,
          alvo: 680,
          saltos: [100, 10],
          mostraAlvo: true,
        },
        'Isso! 6 saltos de 100 e 8 saltos de 10: 680.',
        {
          depois: 'Que número está na bandeira?',
          cartas: [
            ['608', 'Oito saltos de 10 são 80, não 8.'],
            ['680', ''],
            ['860', 'Foram 6 saltos de 100, não 8.'],
          ],
        },
      ),
    },
    // A conta de cabeça na reta (EF03MA04 e 05).
    {
      nome: DESAFIO,
      prompt: 'Quanto é 45 mais 19? Use as setas de 20 e de 1. Toque em Conferir.',
      hints: ['Um salto de 20 sai do 45 e chega ao 65.', 'Você andou 1 a mais que 19. Volte 1.'],
      rever: 'No vídeo: salto vinte e volto um.',
      ...rodadaDoAno(
        {
          tipo: 'reta',
          min: 40,
          max: 70,
          marcas: 5,
          inicio: 45,
          alvo: 64,
          saltos: [20, 1],
          mostraAlvo: false,
        },
        'Isso! 45 mais 30 são 75. Volte 1: 74.',
        {
          depois: 'Agora de cabeça: quanto é 45 mais 29?',
          cartas: [
            ['64', 'Esse é 45 mais 19. Agora salte 30 e volte 1.'],
            ['74', ''],
            ['75', 'Você saltou 30. Falta voltar 1.'],
          ],
        },
      ),
    },
  ],
  // E21 · Somar e tirar na conta armada
  21: [
    {
      prompt: '38 mais 25. Troque 10 das 13 unidades por 1 dezena. Depois toque em Conferir.',
      hints: [
        'Toque em Trocar 10, embaixo das unidades.',
        'Agora leia as dezenas e as unidades da conta.',
      ],
      rever: 'No vídeo: dez unidades viram uma dezena.',
      ...rodadaDoAno(
        {
          tipo: 'blocos',
          inicio: [0, 0, 5, 13],
          alvo: 63,
          casas: 2,
          conta: { a: 38, b: 25, op: '+' },
        },
        'Isso! 8 mais 5 dá 13: fica o 3 e vai 1 dezena. 38 mais 25 são 63.',
        {
          depois: 'Quanto é 38 mais 25?',
          cartas: [
            ['53', 'Faltou contar a dezena que veio da troca.'],
            ['63', ''],
            ['513', '13 unidades não cabem numa casa só. Troque 10.'],
          ],
        },
      ),
    },
    {
      prompt: '52 menos 27. Abra 1 dezena. Use o menos para tirar 7 unidades e 2 dezenas.',
      hints: [
        'Toque em Abrir 1. Tire uma peça por toque no menos. Se tirar demais, use o mais.',
        'Para conferir, junte de novo o que ficou e o que saiu.',
      ],
      rever: 'No vídeo: a conta de mais confere a conta de menos.',
      ...rodadaDoAno(
        {
          tipo: 'blocos',
          inicio: [0, 0, 5, 2],
          alvo: 25,
          casas: 2,
          conta: { a: 52, b: 27, op: '-' },
        },
        'Isso! Ficaram 25. E 25 mais 27 volta para 52: a conta está certa.',
        {
          depois: 'Que conta mostra que o resultado está certo?',
          cartas: [
            ['25 + 27 = 52', ''],
            ['52 + 27 = 79', 'Essa soma o que saiu com o total do começo.'],
            ['25 + 52 = 77', 'Junte o que ficou com o que saiu.'],
          ],
        },
      ),
    },
    // Inventar o problema (a BNCC pede resolver e elaborar), com os pedaços na tela.
    {
      prompt: 'Monte uma história de compra para 45 menos 18. Escolha um pedaço por vez.',
      hints: [
        'O número maior vem primeiro: é o dinheiro que a pessoa tinha.',
        'Quem compra gasta, e o dinheiro diminui.',
      ],
      rever: 'No vídeo: você também pode inventar um problema para a conta.',
      ...rodadaDoAno(
        {
          tipo: 'problema',
          partes: historia(
            ['A Debinha', 'O Dedé', 'A Helena'],
            'tinha',
            ['18 reais', '45 reais'],
            '.',
            ['Vendeu', 'Comprou'],
            ['um livro', 'uma bola', 'um boné'],
            'por',
            ['18 reais', '45 reais'],
            '.',
            ['Com quanto ficou?', 'Quanto tinha no começo?'],
          ),
        },
        'Isso! O problema é seu, e a conta 45 menos 18 resolve: 27 reais.',
        {
          aceita: [[0, 1, 2], [1], [1], [0, 1, 2], [0], [0]],
          porItem: [
            '',
            'A história começa com o valor que vem antes do menos.',
            'Quem vende recebe dinheiro. A conta é de menos.',
            '',
            'O preço é o número que vem depois do menos.',
            'Isso a história já diz. Pergunte com quanto a pessoa ficou.',
          ],
          depois: 'Qual é a resposta do seu problema?',
          cartas: [
            ['27 reais', ''],
            ['33 reais', 'Nas unidades, abra 1 dezena: 15 menos 8 dá 7.'],
            ['63 reais', 'Isso é juntar. Quem compra gasta uma parte.'],
          ],
        },
      ),
    },
  ],
  // E22 · Grupos iguais e tabuada
  22: [
    {
      prompt: 'Monte 4 fileiras com 5 lápis em cada uma.',
      hints: [
        'Cada fileira é um grupo. Ponha 4 fileiras.',
        'Conte de 5 em 5, uma vez por fileira.',
      ],
      rever: 'No vídeo: vezes conta grupos iguais.',
      ...rodadaDoAno(
        { tipo: 'grupos', figura: 'lapis', grupos: 4, cada: 5, mexe: 'ambos' },
        'Isso! 5, 10, 15, 20. Quatro vezes 5 são 20.',
        {
          depois: 'Quanto é 4 vezes 5?',
          cartas: [
            ['9', 'Você somou 4 mais 5. São 4 grupos de 5.'],
            ['20', ''],
            ['25', 'Esse é 5 vezes 5. Aqui são 4 grupos.'],
          ],
        },
      ),
    },
    {
      prompt: 'Monte 4 fileiras com 3 estrelas em cada uma.',
      hints: [
        'Conte de 3 em 3, uma vez por fileira.',
        'Imagine as fileiras de lado. O total de estrelas muda?',
      ],
      rever: 'No vídeo: trocar a ordem não muda o total.',
      ...rodadaDoAno(
        { tipo: 'grupos', figura: 'estrela', grupos: 4, cada: 3, mexe: 'ambos' },
        'Isso! 4 vezes 3 e 3 vezes 4 dão 12. A ordem muda, o total não.',
        {
          depois: 'Quatro vezes 3 são 12. E 3 vezes 4?',
          cartas: [
            ['7', 'Esse é 3 mais 4. São 3 grupos de 4.'],
            ['12', ''],
            ['16', 'Esse é 4 vezes 4. Aqui são 3 grupos.'],
          ],
        },
      ),
    },
    // Inventar o problema (a BNCC pede resolver e elaborar), com os pedaços na tela.
    {
      prompt: 'Monte uma história para 6 vezes 3. Escolha um trecho por vez.',
      hints: ['São 6 grupos iguais. O que cada grupo tem?', 'Pergunte pelo total.'],
      rever: 'No vídeo: você também pode inventar um problema para a conta.',
      ...rodadaDoAno(
        {
          tipo: 'problema',
          partes: historia(
            ['A Debinha', 'O Dedé', 'A Helena'],
            'tem',
            ['2 potes', '6 potes'],
            'com',
            ['3', '9'],
            ['figurinhas', 'bolinhas', 'conchas'],
            'em cada um.',
            ['Quantas são ao todo?', 'Quantas sobraram?'],
          ),
        },
        'Isso! O problema é seu: 6 grupos de 3 são 18.',
        {
          aceita: [[0, 1, 2], [1], [0], [0, 1, 2], [0]],
          porItem: [
            '',
            'A conta diz 6 vezes: são 6 grupos.',
            'O segundo número da conta diz quantas há em cada grupo.',
            '',
            'Nada saiu dos potes. Pergunte pelo total.',
          ],
          depois: 'Qual é a resposta do seu problema?',
          cartas: [
            ['9', 'Somou 6 e 3. São 6 grupos de 3.'],
            ['18', ''],
            ['63', 'Juntou os algarismos. Conte de 3 em 3, seis vezes.'],
          ],
        },
      ),
    },
  ],
  // E23 · Repartir em partes iguais
  23: [
    {
      prompt: 'Divida 12 maçãs igualmente entre os 3 pratos.',
      hints: ['Toque em cada prato ou use + 1 para cada.', 'Olhe quantas maçãs há num prato só.'],
      rever: 'No vídeo: repartir é dar o mesmo tanto para cada um.',
      ...rodadaDoAno(
        { tipo: 'partes', figura: 'maca', total: 12, partes: 3 },
        'Isso! 12 dividido por 3 dá 4. Quatro é a terça parte de 12.',
        {
          depois: 'Quanto é a terça parte de 12?',
          cartas: [
            ['3', 'Três são os pratos. Conte as maçãs de um prato.'],
            ['4', ''],
            ['9', 'Esse é 12 menos 3. Aqui você repartiu.'],
          ],
        },
      ),
    },
    {
      prompt: 'Divida as 14 estrelas igualmente entre os 2 pratos.',
      hints: [
        'Toque em + 1 para cada até repartir todas as estrelas.',
        'O dobro é duas vezes o mesmo tanto.',
      ],
      rever: 'No vídeo: a metade reparte em dois, e o dobro junta dois iguais.',
      ...rodadaDoAno(
        { tipo: 'partes', figura: 'estrela', total: 14, partes: 2 },
        'Isso! A metade de 14 é 7. O dobro de 14 é 14 mais 14: 28.',
        {
          depois: 'A metade de 14 é 7. E o dobro de 14?',
          cartas: [
            ['7', 'Sete é a metade. O dobro é maior que 14.'],
            ['16', 'Esse é 14 mais 2. O dobro é 14 mais 14.'],
            ['28', ''],
          ],
        },
      ),
    },
    // O triplo e a divisão com sobra (EF03MA08 e 09).
    {
      nome: DESAFIO,
      prompt: 'Monte o triplo de 4: são 3 grupos com 4 maçãs.',
      hints: [
        'O triplo junta três grupos iguais.',
        'Com 14 maçãs, ponha 4 em cada prato. Quantas ficam de fora?',
      ],
      rever: 'No vídeo: o que sobra se chama resto.',
      ...rodadaDoAno(
        { tipo: 'grupos', figura: 'maca', grupos: 3, cada: 4, mexe: 'ambos' },
        'Isso! 3 pratos com 4 usam 12 maçãs. De 14, sobram 2: o resto é 2.',
        {
          depois:
            'Você já repartiu 12 maçãs em 3 grupos iguais. Se fossem 14 maçãs inteiras, quantas sobrariam?',
          cartas: [
            ['0', '14 tem 2 a mais que 12. Essas ficam de fora.'],
            ['2', ''],
            ['4', '4 é quanto fica em cada prato.'],
          ],
        },
      ),
    },
    // Inventar o problema (a BNCC pede resolver e elaborar), com os pedaços na tela.
    {
      nome: CRIE_O_SEU,
      prompt: 'Monte uma história para 20 dividido por 4. Escolha uma parte por vez.',
      hints: ['Primeiro, o total que vai ser repartido.', 'Pergunte quanto cada um ganha.'],
      rever: 'No vídeo: você também pode inventar um problema para a conta.',
      ...rodadaDoAno(
        {
          tipo: 'problema',
          partes: historia(
            ['A Debinha', 'O Dedé', 'A Helena'],
            'repartiu',
            ['4', '20'],
            ['figurinhas', 'bolinhas', 'conchas'],
            'igualmente entre',
            ['4 amigos', '20 amigos'],
            '.',
            ['Quantas cada um ganhou?', 'Quantas são ao todo?'],
          ),
        },
        'Isso! O problema é seu: 20 repartidos por 4 dão 5 para cada um.',
        {
          aceita: [[0, 1, 2], [1], [0, 1, 2], [0], [0]],
          porItem: [
            '',
            'O primeiro número da conta é o total que vai ser repartido.',
            '',
            'O segundo número diz em quantas partes iguais repartir.',
            'O total você já contou. Pergunte quanto cada um ganhou.',
          ],
          depois: 'Qual é a resposta do seu problema?',
          cartas: [
            ['16', 'Tirou 4 de 20. Aqui a conta é repartir em 4 partes iguais.'],
            ['24', 'Juntou 20 e 4. Aqui a conta é repartir.'],
            ['5', ''],
          ],
        },
      ),
    },
  ],
  // E24 · Metade, terça e quarta parte
  24: [
    {
      prompt: 'Toque para pintar a quarta parte da barra. Toque de novo para apagar.',
      hints: [
        'Quarta parte: uma das 4 partes iguais.',
        'Imagine outra barra igual cortada ao meio. Quantos dos seus pedaços cabem numa metade?',
      ],
      rever: 'No vídeo: o nome da parte diz em quantos pedaços iguais eu cortei.',
      ...rodadaDoAno(
        { tipo: 'pintar', forma: 'barra', partes: 4, alvo: 1 },
        'Isso! A metade junta duas quartas partes. Mais pedaços iguais, cada pedaço menor.',
        {
          depois: 'Na mesma barra, qual pedaço é maior?',
          cartas: [
            ['a metade', ''],
            ['a quarta parte', 'Cortar em 4 dá pedaços menores que cortar em 2.'],
          ],
        },
      ),
    },
    {
      prompt: 'Pinte a quinta parte dos 10 quadrinhos. Pense em 5 grupos iguais.',
      hints: [
        'Cada coluna é um grupo. Conte os quadrinhos de uma coluna.',
        'Décima parte: reparta os 10 em 10 grupos iguais.',
      ],
      rever: 'No vídeo: a parte também pode ser de uma coleção.',
      ...rodadaDoAno(
        { tipo: 'pintar', forma: 'malha', partes: 10, alvo: 2, colunas: 5 },
        'Isso! A quinta parte de 10 é 2. A décima parte de 10 é 1.',
        {
          depois: 'E a décima parte de 10 quadrinhos, quantos são?',
          cartas: [
            ['1', ''],
            ['5', 'Cinco é a metade de 10.'],
            ['10', 'Dez são todos os quadrinhos.'],
          ],
        },
      ),
    },
  ],
  // E25 · Sólidos e caixas abertas
  25: [
    {
      prompt: 'Toque no objeto e depois no sólido parecido. Faça um par de cada vez.',
      hints: [
        'Procure a ponta, o círculo e as faces quadradas.',
        'Qual deles só tem faces planas?',
      ],
      rever: 'No vídeo: o cilindro tem dois círculos, e o cone tem um círculo e uma ponta.',
      ...rodadaDoAno(
        {
          tipo: 'separar',
          unico: true,
          itens: figuras('dado', 'lata', 'chapeu', 'bola'),
          destinos: [
            { figura: 'cilindro', texto: 'cilindro' },
            { figura: 'esfera', texto: 'esfera' },
            { figura: 'cubo', texto: 'cubo' },
            { figura: 'cone', texto: 'cone' },
          ],
        },
        'Isso! O cubo pode deslizar sobre uma face plana. Se virar, ele tomba de uma face para outra.',
        {
          certo: [2, 0, 3, 1],
          porItem: [
            'O dado tem 6 faces quadradas.',
            'A lata tem dois círculos iguais.',
            'O chapéu tem um círculo e uma ponta.',
            'A bola é redonda por todos os lados.',
          ],
          depois: 'Qual deles só tem faces planas?',
          cartas: [
            ['cubo', ''],
            ['cilindro', 'Deitado, o cilindro rola sobre a parte curva.'],
            ['esfera', 'A esfera é toda curva. Ela rola para qualquer lado.'],
          ],
        },
      ),
    },
    {
      prompt: 'Toque no papel aberto e depois no sólido que ele forma.',
      hints: [
        'Conte os quadrados, os triângulos e os círculos do papel.',
        'Conte os quadrados da caixa aberta do cubo.',
      ],
      rever: 'No vídeo: a caixa aberta mostra todas as faces. É a planificação.',
      ...rodadaDoAno(
        {
          tipo: 'separar',
          unico: true,
          itens: figuras('planta-piramide', 'planta-cubo', 'planta-cilindro'),
          destinos: [
            { figura: 'cubo', texto: 'cubo' },
            { figura: 'cilindro', texto: 'cilindro' },
            { figura: 'piramide', texto: 'pirâmide' },
          ],
        },
        'Isso! O cubo tem 6 faces: na planificação aparecem 6 quadrados.',
        {
          certo: [2, 0, 1],
          porItem: [
            'Os 4 triângulos sobem e se juntam numa ponta.',
            'Seis quadrados iguais formam uma só caixa.',
            'Os dois círculos são a tampa e o fundo.',
          ],
          depois: 'Quantas faces tem o cubo?',
          cartas: [
            ['4', 'Faltaram a de cima e a de baixo.'],
            ['6', ''],
            ['8', 'Oito são os cantos. Conte os quadrados.'],
          ],
        },
      ),
    },
  ],
  // E26 · Figuras planas e figuras iguais
  26: [
    {
      prompt: 'Toque na figura e depois em 3 lados ou 4 lados.',
      hints: [
        'Passe o dedo em volta e conte os lados.',
        'Lados paralelos são como trilhos: nunca se encontram.',
      ],
      rever: 'No vídeo: olhe os lados e os cantos, não a posição.',
      ...rodadaDoAno(
        {
          tipo: 'separar',
          itens: [
            { figura: 'trapezio' },
            { figura: 'triangulo' },
            { figura: 'quadrado', gira: 45 },
            { figura: 'paralelogramo' },
            { figura: 'triangulo', gira: 180 },
          ],
          destinos: textos('3 lados', '4 lados'),
        },
        'Isso! O trapézio tem só um par de lados paralelos. O paralelogramo e o retângulo têm dois.',
        {
          certo: [1, 0, 1, 1, 0],
          depois: 'Qual figura tem só um par de lados paralelos?',
          cartas: [
            ['trapézio', ''],
            ['paralelogramo', 'Ele tem dois pares de lados paralelos.'],
            ['retângulo', 'Ele tem dois pares de lados paralelos.'],
          ],
        },
      ),
    },
    {
      prompt: 'Copie a figura azul 4 casas para a direita. Toque para pintar ou apagar.',
      hints: [
        'Comece na casa azul de cima. A casa branca ao lado é a primeira. Conte até 4 e pinte só a quarta.',
        'O tamanho e os cantos continuam iguais.',
      ],
      rever: 'No vídeo: mesmo formato e mesmo tamanho. Dizemos que as figuras são congruentes.',
      ...rodadaDoAno(
        {
          tipo: 'malha',
          modo: 'deslizar',
          colunas: 8,
          linhas: 4,
          modelo: [1, 9, 17, 18],
          desloca: [4, 0],
        },
        'Isso! Mesmos lados e mesmos cantos: as figuras são congruentes.',
        {
          depois: 'As duas figuras têm o mesmo formato e tamanho. Como se chamam?',
          cartas: [
            ['congruentes', ''],
            ['paralelas', 'Paralelos são os lados que nunca se encontram.'],
          ],
        },
      ),
    },
  ],
  // E27 · Espelho, dobra e deslize
  27: [
    {
      prompt: 'A linha rosa é o espelho. Toque para pintar o reflexo da figura azul.',
      hints: [
        'Na mesma fileira, conte da linha rosa até a casa azul. Conte o mesmo tanto do outro lado.',
        'No espelho, o que está perto da linha continua perto.',
      ],
      rever: 'No vídeo: a mesma distância, do outro lado da linha.',
      ...rodadaDoAno(
        {
          tipo: 'malha',
          modo: 'espelho',
          colunas: 8,
          linhas: 4,
          modelo: [2, 3, 10, 18, 25, 26],
          eixo: 'v',
        },
        'Isso! O espelho troca a esquerda pela direita. A linha é o eixo de simetria.',
        {
          depois: 'A seta aponta para a esquerda. No espelho em pé, para onde ela aponta?',
          cartas: [
            ['para a direita', ''],
            ['para a esquerda', 'O espelho em pé troca esquerda e direita.'],
          ],
        },
      ),
    },
    {
      prompt: 'Toque no papel para marcar os furos do outro lado da dobra rosa.',
      hints: [
        'Dobrar é como o espelho: conte as casas até a linha.',
        'Cada furo atravessou as duas camadas do papel.',
      ],
      rever: 'No vídeo: o furo passa pelas duas camadas.',
      ...rodadaDoAno(
        {
          tipo: 'malha',
          modo: 'dobra',
          colunas: 6,
          linhas: 4,
          modelo: [2, 13],
          eixo: 'v',
        },
        'Isso! Cada furo aparece duas vezes: 2 furos viram 4.',
        {
          depois: 'Foram 2 furos no papel dobrado. Quantos há no papel aberto?',
          cartas: [
            ['2', 'O papel estava com duas camadas.'],
            ['3', 'Conte todos os furos dos dois lados da dobra.'],
            ['4', ''],
          ],
        },
      ),
    },
  ],
  // E28 · Horas e minutos
  28: [
    {
      prompt: 'Faça o relógio de ponteiros marcar 3:25.',
      hints: [
        'De um número para o outro, o ponteiro grande anda 5 minutos.',
        'Conte de 5 em 5 até o número 5.',
      ],
      rever: 'No vídeo: o ponteiro pequeno diz a hora, e o grande conta os minutos.',
      ...rodadaDoAno(
        {
          tipo: 'relogio',
          modo: 'ponteiros',
          inicio: 180,
          alvo: 205,
          passo: 5,
          mostraAlvo: true,
        },
        'Isso! 5, 10, 15, 20, 25. No número 5 são 25 minutos.',
        {
          depois: 'O ponteiro grande está no número 5. Quantos minutos são?',
          cartas: [
            ['5', 'De um número para o outro passam 5 minutos.'],
            ['25', ''],
            ['50', 'O 50 fica no número 10.'],
          ],
        },
      ),
    },
    {
      prompt: 'Leia os ponteiros e acerte o relógio digital.',
      hints: [
        'O ponteiro pequeno já passou do 10. O grande está no 9: conte de 5 em 5.',
        'Deixe as horas no 10. Toque em + 5 min e conte de 5 em 5 até o 9.',
      ],
      rever: 'No vídeo: uma hora tem sessenta minutos.',
      ...rodadaDoAno(
        {
          tipo: 'relogio',
          modo: 'digital',
          inicio: 600,
          alvo: 645,
          passo: 5,
          mostraAlvo: false,
        },
        'Isso! São 10:45. Com mais 15 minutos completa 60 e chega às 11.',
        {
          depois: 'São 10:45. Quantos minutos faltam para as 11 horas?',
          cartas: [
            ['15', ''],
            ['45', '45 já passaram. Quanto falta para 60?'],
            ['55', '45 mais 55 passa de 60.'],
          ],
        },
      ),
    },
    // Descobrir a hora de começo (EF02MA19, EF03MA22 e 23; pergunta clássica do Canguru).
    {
      nome: DESAFIO,
      prompt: 'O filme acabou às 4:10 e durou 50 minutos. Volte o relógio até a hora do começo.',
      hints: [
        'Toque duas vezes em − 5 min. São 4 horas. Você já voltou 10 dos 50 minutos.',
        'Das 4 horas, volte 40 minutos.',
      ],
      rever: 'No vídeo: para saber quando uma coisa começou, eu volto no relógio.',
      ...rodadaDoAno(
        {
          tipo: 'relogio',
          modo: 'ponteiros',
          inicio: 250,
          alvo: 200,
          passo: 5,
          mostraAlvo: false,
        },
        'Isso! O filme começou às 3:20. E 45 segundos mais 15 formam 60: um minuto.',
        {
          depois: 'Agora os segundos: já passaram 45. Quantos faltam para 1 minuto?',
          cartas: [
            ['15 segundos', ''],
            ['45 segundos', '45 já passaram. Quanto falta para 60?'],
            ['55 segundos', '45 mais 55 dá 100. Um minuto tem 60 segundos.'],
          ],
        },
      ),
    },
  ],
  // E29 · Litro, quilo e metro
  29: [
    {
      prompt: 'Encha a jarra até a marca de 1 litro.',
      hints: [
        'Toque no + para pôr um copo. Se passar da linha vermelha, toque no − para tirar.',
        'Some os mL dos copos que você pôs.',
      ],
      rever: 'No vídeo: litro e mililitro medem o que cabe.',
      ...rodadaDoAno(
        {
          tipo: 'medidas',
          desenho: 'jarra',
          alvo: 1000,
          rotulo: '1 L',
          pecas: pecas([500, '500 mL'], [250, '250 mL']),
        },
        'Isso! 1 litro tem 1000 mililitros.',
        {
          depois: 'Quantos mililitros tem 1 litro?',
          cartas: [
            ['100', 'Com 100 mL a jarra fica quase vazia.'],
            ['500', 'Esse é meio litro.'],
            ['1000', ''],
          ],
        },
      ),
    },
    {
      prompt: 'Junte as fitas até ficar do tamanho de 1 metro.',
      hints: [
        'Compare o fim das duas fitas. Elas precisam terminar juntas.',
        'Some os centímetros das fitas que você pôs.',
      ],
      rever:
        'No vídeo: vinte e cinco, cinquenta, setenta e cinco, cem. Quatro pedaços formam um metro.',
      ...rodadaDoAno(
        {
          tipo: 'medidas',
          desenho: 'regua',
          alvo: 100,
          rotulo: '1 metro',
          pecas: pecas([50, '50 cm'], [20, '20 cm'], [10, '10 cm']),
        },
        'Isso! 100 centímetros formam 1 metro.',
        {
          depois: 'Quantos centímetros tem 1 metro?',
          cartas: [
            ['10', 'Dez é quantos milímetros tem 1 centímetro.'],
            ['100', ''],
            ['1000', 'Mil é quantos milímetros tem 1 metro.'],
          ],
        },
      ),
    },
    // O instrumento e a unidade de cada medida (EF02MA16, EF03MA18 e 19).
    {
      nome: DESAFIO,
      prompt: 'Toque no que vai medir. Depois, toque no instrumento que vai usar.',
      hints: [
        'Uma coisa curta cabe na régua. O chão da sala é comprido.',
        'O peso vai na balança. O tempo aparece no relógio.',
      ],
      rever: 'No vídeo: para uma sala, uso a trena: é uma fita comprida de medir.',
      ...rodadaDoAno(
        {
          tipo: 'separar',
          itens: [
            { texto: 'o chão da sala', figura: 'sala' },
            { texto: 'o peso da maçã', figura: 'maca' },
            { texto: 'um lápis', figura: 'lapis' },
            { texto: 'o tempo da corrida', figura: 'corrida' },
          ],
          destinos: [
            { texto: 'régua', figura: 'regua' },
            { texto: 'trena', figura: 'trena' },
            { texto: 'balança', figura: 'balanca' },
            { texto: 'relógio', figura: 'relogio' },
          ],
          unico: true,
        },
        'Isso! O lápis é curto: régua e centímetros. A sala é comprida: trena e metros.',
        {
          certo: [1, 2, 0, 3],
          porItem: [
            'Qual instrumento tem uma fita comprida para medir o chão?',
            'Qual instrumento mostra o peso da maçã?',
            'O lápis é curto. Qual instrumento é do tamanho dele?',
            'Tempo se mede em minutos e segundos.',
          ],
          depois: 'Um lápis novo mede perto de 18…',
          cartas: [
            ['milímetros', 'Isso é menor que o seu dedo.'],
            ['centímetros', ''],
            ['metros', '18 metros é mais alto que uma casa.'],
          ],
        },
      ),
    },
  ],
  // E30 · Vai sair? A chance
  30: [
    {
      prompt: 'Ponha 6 bolas no saco. A azul precisa ter mais chance de sair do que a vermelha.',
      hints: [
        'Mais bolas de uma cor, mais chance dela.',
        'Se empatar, tire uma vermelha com o menos e ponha uma azul com o mais.',
      ],
      rever: 'No vídeo: mais chance não quer dizer certeza.',
      ...rodadaDoAno(
        { tipo: 'saco', cores: ['azul', 'vermelho'], total: 6, regra: 'mais', cor: 0 },
        'Isso! Mais azuis no saco, mais chance de sair azul. Com 1 vermelha entre 5 azuis, ela é pouco provável, mas pode sair.',
        {
          depois: 'Num saco com 5 azuis e 1 vermelha, sair vermelha é…',
          cartas: [
            ['impossível', 'Há uma vermelha no saco. Ela pode sair.'],
            ['pouco provável', ''],
            ['muito provável', 'Quase todas as bolas são azuis.'],
          ],
        },
      ),
    },
    {
      prompt: 'Ponha 5 bolas no saco. Precisa ser impossível tirar uma verde.',
      hints: [
        'Impossível: não há nenhuma daquela cor.',
        'Que cores estão no saco? Pode sair alguma outra?',
      ],
      rever: 'No vídeo: impossível é o que não pode acontecer.',
      ...rodadaDoAno(
        {
          tipo: 'saco',
          cores: ['azul', 'amarelo', 'verde'],
          total: 5,
          regra: 'impossivel',
          cor: 2,
        },
        'Isso! Sem verde no saco, só pode sair azul ou amarelo: é certo.',
        {
          depois: 'Com o saco que você fez, tirar uma azul ou amarela…',
          cartas: [
            ['é certo', ''],
            ['talvez', 'Há alguma verde no saco para atrapalhar?'],
            ['é impossível', 'Todas as bolas do saco servem.'],
          ],
        },
      ),
    },
  ],
  // E31 · A pesquisa da turma
  31: [
    {
      prompt: 'Marque cada fruta. Para cada cartão, toque no mais da fruta no gráfico.',
      hints: [
        'Se contou duas vezes, toque no menos da mesma fruta.',
        'Olhe a coluna da maçã e a da uva. Quanto uma passa da outra?',
      ],
      rever: 'No vídeo: conte cada resposta uma vez só.',
      ...rodadaDoAno(
        {
          tipo: 'pesquisa',
          categorias: figuras('maca', 'banana', 'uva'),
          respostas: respostasDa([7, 4, 2]),
        },
        'Isso! 7 menos 2 dá 5: são 5 crianças a mais.',
        {
          depois: 'Quantas crianças escolheram maçã a mais que uva?',
          cartas: [
            ['5', ''],
            ['7', 'Sete é o total da maçã. A pergunta é quantas a mais.'],
            ['9', 'Você juntou as duas colunas.'],
          ],
        },
      ),
    },
    {
      prompt: 'Quantas crianças da manhã vêm a pé? Toque no número da tabela.',
      hints: [
        'Ache a linha “a pé” e a coluna “manhã”.',
        'Siga com o dedo até a linha e a coluna se encontrarem.',
      ],
      rever: 'No vídeo: a linha diz o jeito de ir, e a coluna diz a turma.',
      ...rodadaDoAno(
        {
          tipo: 'tabela',
          linhas: textos('a pé', 'de ônibus', 'de bicicleta'),
          colunas: ['manhã', 'tarde'],
          valores: [
            [7, 4],
            [5, 6],
            [2, 3],
          ],
        },
        'Isso! 7 da manhã mais 4 da tarde: 11 crianças vêm a pé.',
        {
          certo: [0, 0],
          depois: 'E ao todo, quantas crianças vêm a pé?',
          cartas: [
            ['7', 'Essas são só as da manhã. Junte as da tarde.'],
            ['11', ''],
            ['14', 'Você juntou a coluna da manhã. Siga a linha “a pé”.'],
          ],
        },
      ),
    },
  ],
  // E32 · Pistas, pares e verdade
  32: [
    {
      prompt: 'Use as pistas. Toque no nome e depois no bicho de cada pessoa.',
      hints: [
        'Qual pista já aponta para um único bicho?',
        'Qual pista você conseguiu usar sem olhar as outras?',
      ],
      rever: 'No vídeo: a pista que só deixa um lugar vem primeiro.',
      ...rodadaDoAno(
        {
          tipo: 'separar',
          itens: textos('Debinha', 'Dedé', 'Júlio'),
          destinos: [
            { figura: 'gato', texto: 'gato' },
            { figura: 'cachorro', texto: 'cachorro' },
            { figura: 'peixe', texto: 'peixe' },
          ],
          pistas: ['O bicho da Debinha mora na água.', 'O bicho do Dedé não é o gato.'],
          unico: true,
        },
        'Isso! O peixe é da Debinha. O Dedé não tem o gato, então fica com o cachorro. O gato é do Júlio.',
        {
          certo: [2, 1, 0],
          porItem: [
            'Que bicho mora na água?',
            'O bicho do Dedé não é o gato. E o peixe já tem quem cuide.',
            'Veja o bicho que sobrou.',
          ],
          depois: 'Qual pista já mostra o bicho de uma pessoa?',
          cartas: [
            ['pista 1', ''],
            ['pista 2', 'Ela só diz o que não é. Ainda ficam dois bichos.'],
          ],
        },
      ),
    },
    {
      prompt: 'Toque em Formar par até não dar mais. Depois, toque em Conferir.',
      hints: ['Cada par junta duas meias.', 'Sobrou uma sem par?'],
      rever: 'No vídeo: número par não deixa ninguém sozinho.',
      ...rodadaDoAno(
        { tipo: 'pares', figura: 'meia', quantos: 13 },
        'Isso! Sobrou 1: 13 é ímpar. Se o número é par, todos têm par.',
        {
          depois: 'O número 13 é par ou ímpar?',
          cartas: [
            ['par', 'Num número par não sobra ninguém.'],
            ['ímpar', ''],
          ],
        },
      ),
    },
    // Linhas e colunas sem repetir (pergunta clássica do Canguru).
    {
      nome: DESAFIO,
      prompt: 'Toque numa figura e na casa vazia. Não repita figuras na mesma linha ou coluna.',
      hints: [
        'Procure uma linha ou uma coluna em que só falte uma figura.',
        'A primeira coluna já tem sol e lua. O que falta nela?',
      ],
      rever: 'No vídeo: cada pista tirou um lugar, até sobrar um só.',
      ...rodadaDoAno(
        {
          tipo: 'latino',
          figuras: ['sol', 'lua', 'estrela'],
          dadas: [
            [0, 0],
            [3, 1],
            [7, 0],
          ],
        },
        'Isso! Você começou pela coluna em que só faltava uma figura. Nada se repete.',
      ),
    },
    // Quem fala a verdade (pergunta clássica da OBMEP).
    {
      nome: OUTRO_DESAFIO,
      prompt: 'A bola está numa destas caixas. Só uma placa é verdadeira. Leia as três.',
      hints: [
        'Suponha uma caixa. Depois confira as três placas.',
        'Se mais de uma placa for verdadeira, a bola não está ali.',
      ],
      rever: 'No vídeo: suponha um caso, confira todas as frases e veja se combina.',
      ...rodadaDoAno(
        {
          tipo: 'mostra',
          itens: [
            { figura: 'caixa-vermelha', texto: 'Vermelha: a bola não está aqui.' },
            { figura: 'caixa-azul', texto: 'Azul: a bola está aqui.' },
            { figura: 'caixa-verde', texto: 'Verde: a bola não está na azul.' },
          ],
        },
        'Isso! Com a bola na vermelha, só a placa verde é verdadeira.',
        {
          depois: 'Em que caixa está a bola?',
          cartas: [
            ['na vermelha', ''],
            ['na azul', 'A vermelha e a azul seriam verdadeiras: são duas.'],
            ['na verde', 'A vermelha e a verde seriam verdadeiras: são duas.'],
          ],
        },
      ),
    },
  ],
}
