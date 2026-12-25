import { ActivityManifestSchema } from '../activity-manifests/schemas'
import type { FaiscaFinCatalogActivity } from './catalog-financas'
import { PARADAS_FINANCEIRAS } from './financas-intermediario'
import { FAISCA_FINANCAS_NAMESPACE, financasActivityEntry } from './manifests-financas'
import type { EtapaDoPlano } from './planejamento'
import type { FaiscaCardOption } from './schemas'

type Rodada = { hint: string; win: string }
type Plano = {
  key: string
  slug: string
  objective: string
  lesson?: string
  /** `dicas`: o próximo passo de cada parte, quando a rodada tem mais de uma. */
  first: Rodada & {
    dicas?: string[]
    steps: EtapaDoPlano[]
    rules: { accepted: number[][]; hint: string }[]
  }
  second: Rodada & { step: EtapaDoPlano; accepted: number[][]; context: string }
  challenge: Rodada & {
    step: EtapaDoPlano | null
    ask: string
    alt: FaiscaCardOption[]
    right: number
    /** Um recado por alternativa: de onde veio aquele engano. Vazio na certa. */
    enganos: string[]
  }
}
/** Privado. As chaves continuam vinculadas às atividades de origem. */
const planos: Plano[] = [
  // Mercadinho
  {
    key: 'olitef-faisca-intermediario-autoral-dinheiro',
    lesson: 'olitef-faisca-fundamentos-a01-p01',
    slug: 'autoral-dinheiro',
    objective:
      'Reconhecer uma troca e indicar que os recursos disponíveis mudam quando são usados.',
    first: {
      steps: [
        {
          mode: 'cesta',
          ask: 'Coloque uma fruta e um doce na cesta.',
          scene: [],
          options: [
            { pieces: [{ icon: 'maca', value: 1 }], label: 'Maçã', effect: 'Maçã', speech: 'Maçã' },
            {
              pieces: [{ icon: 'banana', value: 2 }],
              label: 'Banana',
              effect: 'Banana',
              speech: 'Banana',
            },
            {
              pieces: [{ icon: 'sorvete', value: 2 }],
              label: 'Sorvete',
              effect: 'Sorvete',
              speech: 'Sorvete',
            },
            { pieces: [{ icon: 'bolo', value: 3 }], label: 'Bolo', effect: 'Bolo', speech: 'Bolo' },
          ],
          coins: 4,
        },
      ],
      rules: [
        {
          accepted: [
            [0, 2],
            [0, 3],
            [1, 2],
          ],
          hint: 'Compare o preço de uma fruta e de um doce com o que ficou.',
        },
      ],
      hint: 'Compare as bolinhas dos preços com as moedinhas da carteira.',
      win: 'O lanche coube na carteira!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [{ icon: 'carteira', value: 4 }],
        ask: 'Que cesta tem fruta e doce e deixa uma moedinha?',
        options: [
          {
            pieces: [
              { icon: 'maca', value: 1 },
              { icon: 'sorvete', value: 2 },
            ],
            label: 'A',
            effect: 'Sobra 1',
            speech: 'Maçã e sorvete custam três. Sobra uma.',
          },
          {
            pieces: [
              { icon: 'banana', value: 2 },
              { icon: 'sorvete', value: 2 },
            ],
            label: 'B',
            effect: 'Sobra 0',
            speech: 'Banana e sorvete gastam as quatro.',
          },
          {
            pieces: [
              { icon: 'maca', value: 1 },
              { icon: 'bolo', value: 3 },
            ],
            label: 'C',
            effect: 'Sobra 0',
            speech: 'Maçã e bolo também gastam as quatro.',
          },
        ],
      },
      accepted: [[0]],
      hint: 'Conte o que ficou na carteira depois de cada compra.',
      win: 'Seu lanche está na cesta e a volta está garantida!',
      context: 'Vamos guardar para a volta.',
    },
    challenge: {
      step: {
        mode: 'comparar',
        scene: [{ icon: 'carteira', value: 4 }],
        ask: 'Qual fruta cabe com o bolo se usarmos as quatro moedinhas?',
        options: [
          {
            pieces: [
              { icon: 'banana', value: 2 },
              { icon: 'bolo', value: 3 },
            ],
            label: 'A',
            effect: 'Falta 1',
            speech: 'A banana e o bolo juntos passam de quatro.',
          },
          {
            pieces: [
              { icon: 'maca', value: 1 },
              { icon: 'bolo', value: 3 },
            ],
            label: 'B',
            effect: 'Sobra 0',
            speech: 'A maçã usa uma moedinha e o bolo usa as outras três.',
          },
          {
            pieces: [
              { icon: 'sorvete', value: 2 },
              { icon: 'maca', value: 1 },
            ],
            label: 'C',
            effect: 'Sobra 1',
            speech: 'Aqui tem maçã e sorvete. E o bolo?',
          },
        ],
      },
      ask: 'Qual fruta cabe com o bolo se usarmos as quatro moedinhas?',
      alt: [
        { kind: 'compra', label: 'Banana', pieces: [{ icon: 'banana' }] },
        { kind: 'compra', label: 'Maçã', pieces: [{ icon: 'maca' }] },
        { kind: 'compra', label: 'Sorvete', pieces: [{ icon: 'sorvete' }] },
        { kind: 'compra', label: 'Bolo', pieces: [{ icon: 'bolo' }] },
        { kind: 'compra', label: 'Pão', pieces: [{ icon: 'pao' }] },
      ],
      right: 1,
      enganos: [
        'A banana custa duas. Com o bolo, passa das quatro.',
        '',
        'O sorvete é um doce. Procure uma fruta.',
        'O bolo já está na compra. Procure uma fruta.',
        'O pão não é uma fruta.',
      ],
      hint: 'O bolo custa três. Qual das frutas custa uma?',
      win: 'Só a maçã custa uma moedinha e completa a compra.',
    },
  },
  // Duas para a viagem
  {
    key: 'olitef-faisca-intermediario-autoral-orcamento',
    lesson: 'olitef-faisca-fundamentos-a02-p02',
    slug: 'autoral-orcamento',
    objective: 'Indicar o que saiu e o que ficou numa pequena coleção.',
    first: {
      dicas: [
        'Toque em uma moedinha da carteira. Ela vai para o ônibus.',
        'Olhe primeiro qual é a fruta mais barata.',
      ],
      steps: [
        {
          mode: 'dividir',
          ask: 'Antes do lanche, separe duas moedinhas para a viagem.',
          scene: [],
          options: [
            {
              pieces: [{ icon: 'onibus', value: 2 }],
              label: 'Viagem',
              effect: 'Viagem',
              speech: 'Viagem',
            },
          ],
          coins: 5,
        },
        {
          mode: 'cesta',
          ask: 'Agora compre uma fruta e um doce com as três que ficaram.',
          scene: [{ icon: 'onibus', value: 2 }],
          options: [
            { pieces: [{ icon: 'maca', value: 1 }], label: 'Maçã', effect: 'Maçã', speech: 'Maçã' },
            {
              pieces: [{ icon: 'banana', value: 2 }],
              label: 'Banana',
              effect: 'Banana',
              speech: 'Banana',
            },
            {
              pieces: [{ icon: 'sorvete', value: 2 }],
              label: 'Sorvete',
              effect: 'Sorvete',
              speech: 'Sorvete',
            },
            { pieces: [{ icon: 'bolo', value: 3 }], label: 'Bolo', effect: 'Bolo', speech: 'Bolo' },
          ],
          coins: 3,
        },
      ],
      rules: [
        { accepted: [[2]], hint: 'Das cinco moedinhas, leve duas para o ônibus.' },
        { accepted: [[0, 2]], hint: 'Compare o preço de uma fruta e de um doce com o que ficou.' },
      ],
      hint: 'Das cinco moedinhas, leve duas para o ônibus.',
      win: 'Duas para a viagem. As três que ficaram pagaram o lanche!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'carteira', value: 5 },
          { icon: 'onibus', value: 3 },
        ],
        ask: 'Qual lanche cabe depois de separar a passagem?',
        options: [
          {
            pieces: [
              { icon: 'banana', value: 2 },
              { icon: 'maca', value: 1 },
            ],
            label: 'A',
            effect: 'Falta 1',
            speech: 'Banana e maçã custam três. Faltou uma.',
          },
          {
            pieces: [
              { icon: 'bolo', value: 3 },
              { icon: 'sorvete', value: 2 },
            ],
            label: 'B',
            effect: 'Faltam 3',
            speech: 'Bolo e sorvete custam cinco. Faltaram três.',
          },
          {
            pieces: [
              { icon: 'maca', value: 1 },
              { icon: 'maca', value: 1 },
            ],
            label: 'C',
            effect: 'Sobra 0',
            speech: 'Duas maçãs custam duas. A viagem está paga.',
          },
        ],
      },
      accepted: [[2]],
      hint: 'Separe três das cinco. Conte as que ficaram.',
      win: 'O lanche coube nas duas moedinhas que ficaram depois da passagem.',
      context: 'A passagem mudou. Agora custa três moedinhas.',
    },
    challenge: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'carteira', value: 5 },
          { icon: 'onibus', value: 3 },
        ],
        ask: 'Se levar só uma maçã de uma moedinha e pagar a viagem, quantas sobram?',
        options: [
          {
            pieces: [{ icon: 'maca', value: 1 }],
            label: 'A',
            effect: 'Sobra 1',
            speech: 'Das cinco, três vão para o ônibus e uma para a maçã.',
          },
          {
            pieces: [
              { icon: 'maca', value: 1 },
              { icon: 'maca', value: 1 },
            ],
            label: 'B',
            effect: 'Sobra 0',
            speech: 'Se levar duas maçãs, não sobra nada.',
          },
          {
            pieces: [{ icon: 'banana', value: 2 }],
            label: 'C',
            effect: 'Sobra 0',
            speech: 'Com banana, gastamos duas no lanche e três para voltar.',
          },
        ],
      },
      ask: 'Se levar só uma maçã de uma moedinha e pagar a viagem, quantas sobram?',
      alt: [
        { kind: 'numero', value: 0 },
        { kind: 'numero', value: 1 },
        { kind: 'numero', value: 2 },
        { kind: 'numero', value: 3 },
        { kind: 'numero', value: 4 },
      ],
      right: 1,
      enganos: [
        'Zero é quando leva duas maçãs. Aqui é uma só.',
        '',
        'Duas é o que fica depois da viagem. A maçã também custa uma.',
        'Três é o preço da viagem. A pergunta é quanto sobra.',
        'Quatro é tudo o que gastou. A pergunta é quanto sobra.',
      ],
      hint: 'Comece com cinco. Tire três e depois uma.',
      win: 'Uma para a maçã e três para a viagem. Sobrou uma.',
    },
  },
  // Cartão e saldo
  {
    key: 'olitef-faisca-intermediario-autoral-pagamentos',
    lesson: 'olitef-faisca-fundamentos-a01-p02',
    slug: 'autoral-pagamentos',
    objective: 'Acompanhar, numa imagem, que o pagamento movimenta um saldo e não cria dinheiro.',
    first: {
      dicas: [
        'Toque no cartão e veja o que a conta mostra.',
        'O suco custa duas. Leve duas moedinhas para a conta.',
        'Agora a conta tem duas. Toque no cartão.',
      ],
      steps: [
        {
          mode: 'escolha',
          ask: 'Toque no cartão para pagar o suco.',
          scene: [
            { icon: 'suco', value: 2 },
            { icon: 'carteira', value: 2 },
            { icon: 'conta', value: 0 },
          ],
          options: [
            {
              pieces: [{ icon: 'cartao' }],
              label: 'Pagar',
              effect: 'Conta vazia',
              speech: 'A conta está vazia. Passe duas moedinhas da carteira para a conta.',
            },
          ],
        },
        {
          mode: 'dividir',
          ask: 'Passe duas moedinhas da carteira para a conta.',
          scene: [{ icon: 'suco', value: 2 }],
          options: [
            {
              pieces: [{ icon: 'conta', value: 2 }],
              label: 'Conta',
              effect: 'Conta',
              speech: 'Conta',
            },
          ],
          coins: 2,
        },
        {
          mode: 'escolha',
          ask: 'Agora toque no cartão para pagar o suco.',
          scene: [
            { icon: 'suco', value: 2 },
            { icon: 'conta', value: 2 },
          ],
          options: [
            {
              pieces: [{ icon: 'cartao' }],
              label: 'Pagar',
              effect: 'Saldo 0',
              speech: 'Duas saíram da conta para pagar o suco.',
            },
          ],
        },
      ],
      rules: [
        { accepted: [[0]], hint: 'O cartão usa o dinheiro da conta. Experimente pagar.' },
        { accepted: [[2]], hint: 'Falta uma para o suco. Leve mais uma para a conta.' },
        { accepted: [[0]], hint: 'Agora toque no cartão para pagar o suco.' },
      ],
      hint: 'O cartão usa o dinheiro da conta. Experimente pagar.',
      win: 'O cartão usou as duas moedinhas que você colocou!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'suco', value: 3 },
          { icon: 'conta', value: 1 },
          { icon: 'carteira', value: 3 },
        ],
        ask: 'Quanto passar da carteira para pagar sem deixar sobra na conta?',
        options: [
          {
            pieces: [{ icon: 'moeda', value: 1 }],
            label: 'A',
            effect: 'Conta com 2',
            speech: 'Com mais uma, a conta fica com duas. Ainda falta.',
          },
          {
            pieces: [{ icon: 'moeda', value: 2 }],
            label: 'B',
            effect: 'Conta com 3',
            speech: 'Com mais duas, a conta fica com três. Dá certinho.',
          },
          {
            pieces: [{ icon: 'moeda', value: 3 }],
            label: 'C',
            effect: 'Conta com 4',
            speech: 'Com mais três, a conta fica com quatro. Sobra uma na conta.',
          },
        ],
      },
      accepted: [[1]],
      hint: 'Já há uma na conta. Junte apenas o que falta.',
      win: 'Você completou o que faltava na conta, sem passar do preço.',
      context: 'O novo suco custa três. Já há uma moedinha na conta.',
    },
    challenge: {
      step: null,
      ask: 'Se passar todas as três e pagar o suco, quanto fica na conta?',
      alt: [
        { kind: 'numero', value: 0 },
        { kind: 'numero', value: 2 },
        { kind: 'numero', value: 4 },
        { kind: 'numero', value: 3 },
        { kind: 'numero', value: 1 },
      ],
      right: 4,
      enganos: [
        'Zero é quando passa só o que falta. Aqui passaram as três.',
        'Conte de novo. Havia uma na conta e entraram três.',
        'Quatro é a conta antes de pagar o suco.',
        'Três é o preço do suco. A pergunta é quanto fica na conta.',
        '',
      ],
      hint: 'Some uma às três. Tire o preço do suco.',
      win: 'Havia quatro na conta. O suco custou três. Ficou uma.',
    },
  },
  // Chuva no parque
  {
    key: 'olitef-faisca-intermediario-autoral-necessidades',
    lesson: 'olitef-faisca-fundamentos-a02-p01',
    slug: 'autoral-necessidades',
    objective: 'Escolher entre duas opções por uma necessidade visível na história.',
    first: {
      dicas: ['Procure o que ela pode vestir.', 'Procure o brinquedo.'],
      steps: [
        {
          mode: 'escolha',
          ask: 'O que protege a Debinha da chuva?',
          scene: [{ icon: 'lia' }, { icon: 'chuva' }, { icon: 'carteira', value: 4 }],
          options: [
            {
              pieces: [{ icon: 'capa', value: 3 }],
              label: 'Capa',
              effect: 'Sobra 1',
              speech: 'Sobra 1',
            },
            {
              pieces: [{ icon: 'bola', value: 4 }],
              label: 'Bola',
              effect: 'Sobra 0',
              speech: 'Sobra 0',
            },
          ],
        },
        {
          mode: 'escolha',
          ask: 'A Debinha já tem capa. Agora ela quer brincar. O que comprar?',
          scene: [{ icon: 'protegida' }, { icon: 'carteira', value: 4 }],
          options: [
            {
              pieces: [{ icon: 'capa', value: 3 }],
              label: 'Capa',
              effect: 'Sobra 1',
              speech: 'Sobra 1',
            },
            {
              pieces: [{ icon: 'bola', value: 4 }],
              label: 'Bola',
              effect: 'Sobra 0',
              speech: 'Sobra 0',
            },
          ],
        },
      ],
      rules: [
        { accepted: [[0]], hint: 'A bola é para brincar. Ela não protege da chuva.' },
        { accepted: [[1]], hint: 'A Debinha já tem uma capa. Agora ela quer brincar.' },
      ],
      hint: 'Veja se ela já tem uma capa.',
      win: 'Na chuva, a Debinha comprou a capa. Depois, comprou a bola!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'carteira', value: 4 },
          { icon: 'onibus', value: 1 },
        ],
        ask: 'O que protege da chuva e deixa a passagem paga?',
        options: [
          {
            pieces: [{ icon: 'bola', value: 2 }],
            label: 'A',
            effect: 'Sobram 2',
            speech: 'A bola deixa duas, mas não protege da chuva.',
          },
          {
            pieces: [{ icon: 'capa', value: 4 }],
            label: 'B',
            effect: 'Sobra 0',
            speech: 'A capa protege, mas faltou a passagem.',
          },
          {
            pieces: [{ icon: 'guardachuva', value: 3 }],
            label: 'C',
            effect: 'Sobra 1',
            speech: 'O guarda-chuva protege e sobra uma para voltar.',
          },
        ],
      },
      accepted: [[2]],
      hint: 'Confira a proteção e a moedinha da volta.',
      win: 'A Debinha ficou protegida e ainda pode voltar para casa!',
      context: 'A Debinha ainda não tem capa. Ela precisa de uma moedinha para voltar.',
    },
    challenge: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'protegida' },
          { icon: 'carteira', value: 4 },
          { icon: 'onibus', value: 1 },
        ],
        ask: 'Se a Debinha já tiver capa, o que pode comprar para brincar e ainda pagar a volta?',
        options: [
          {
            pieces: [{ icon: 'bola', value: 2 }],
            label: 'A',
            effect: 'Sobra 1',
            speech: 'Duas para a bola e uma para voltar. Ainda sobra uma.',
          },
          {
            pieces: [{ icon: 'capa', value: 4 }],
            label: 'B',
            effect: 'Falta 1',
            speech: 'A capa custa quatro. E a Debinha já está protegida.',
          },
          {
            pieces: [{ icon: 'guardachuva', value: 3 }],
            label: 'C',
            effect: 'Sobra 0',
            speech: 'Três para o guarda-chuva e uma para voltar. Faltou o brinquedo.',
          },
        ],
      },
      ask: 'Se a Debinha já tiver capa, o que pode comprar para brincar e ainda pagar a volta?',
      alt: [
        { kind: 'compra', label: 'Capa', pieces: [{ icon: 'capa' }] },
        { kind: 'compra', label: 'Guarda-chuva', pieces: [{ icon: 'guardachuva' }] },
        { kind: 'compra', label: 'Bola', pieces: [{ icon: 'bola' }] },
        { kind: 'compra', label: 'Passagem', pieces: [{ icon: 'onibus' }] },
        { kind: 'compra', label: 'Carteira', pieces: [{ icon: 'carteira' }] },
      ],
      right: 2,
      enganos: [
        'A Debinha já tem capa. Agora ela quer brincar.',
        'O guarda-chuva protege da chuva. Agora ela quer brincar.',
        '',
        'A passagem paga a volta. Escolha também o brinquedo.',
        'A carteira guarda as moedinhas. Ela não é brinquedo.',
      ],
      hint: 'A proteção já está resolvida. Procure o brinquedo.',
      win: 'Com a bola e a passagem, ainda sobra uma.',
    },
  },
  // O suco e a entrega
  {
    key: 'olitef-faisca-intermediario-autoral-precos',
    lesson: 'olitef-faisca-fundamentos-a03-p01',
    slug: 'autoral-precos',
    objective: 'Comparar dois preços representados por fichas para a mesma quantidade.',
    first: {
      steps: [
        {
          mode: 'comparar',
          ask: 'Onde sobra mais pelo suco com entrega?',
          scene: [{ icon: 'carteira', value: 6 }],
          options: [
            {
              pieces: [
                { icon: 'suco', value: 3 },
                { icon: 'moto', value: 2 },
              ],
              label: 'Verde',
              effect: 'Sobra 1',
              speech: 'Sobra 1',
            },
            {
              pieces: [
                { icon: 'suco', value: 4 },
                { icon: 'moto', value: 0 },
              ],
              label: 'Azul',
              effect: 'Sobra 2',
              speech: 'Sobra 2',
            },
          ],
        },
      ],
      rules: [{ accepted: [[1]], hint: 'Conte a entrega também. Onde sobra mais?' }],
      hint: 'Conte o suco e a entrega juntos.',
      win: 'O suco da barraca azul custou menos com a entrega!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [{ icon: 'carteira', value: 6 }],
        ask: 'Em qual barraca sobra mais contando a entrega?',
        options: [
          {
            pieces: [
              { icon: 'suco', value: 3 },
              { icon: 'moto', value: 1 },
            ],
            label: 'Verde',
            effect: 'Sobram 2',
            speech: 'Na verde, três mais uma. Sobram duas.',
          },
          {
            pieces: [
              { icon: 'suco', value: 2 },
              { icon: 'moto', value: 3 },
            ],
            label: 'Azul',
            effect: 'Sobra 1',
            speech: 'Na azul, duas mais três. Sobra uma.',
          },
          {
            pieces: [
              { icon: 'suco', value: 5 },
              { icon: 'moto', value: 1 },
            ],
            label: 'Rosa',
            effect: 'Sobra 0',
            speech: 'Na rosa, cinco mais uma. Não sobra nada.',
          },
        ],
      },
      accepted: [[0]],
      hint: 'Compare a sobra depois de juntar suco e entrega.',
      win: 'O suco mais barato não ganhou. A entrega mudou o total!',
      context: 'Há três preços para o mesmo suco. A entrega mudou!',
    },
    challenge: {
      step: null,
      ask: 'Na barraca azul, quantas moedinhas vão para o suco e a entrega juntos?',
      alt: [
        { kind: 'numero', value: 2 },
        { kind: 'numero', value: 3 },
        { kind: 'numero', value: 4 },
        { kind: 'numero', value: 5 },
        { kind: 'numero', value: 6 },
      ],
      right: 3,
      enganos: [
        'Duas é só o preço do suco. Junte também a entrega.',
        'Três é só a entrega. Junte também o suco.',
        'Quatro é pouco. Conte de novo o suco e a entrega.',
        '',
        'Seis é tudo o que há na carteira. A pergunta é da barraca azul.',
      ],
      hint: 'Na azul o suco custa duas. A entrega leva mais três.',
      win: 'O total é cinco. O preço do suco era só uma parte.',
    },
  },
  // Os pacotes
  {
    key: 'olitef-faisca-intermediario-experiencia-ofertas',
    lesson: 'olitef-faisca-fundamentos-a03-p01',
    slug: 'experiencia-ofertas',
    objective: 'Preço de etiqueta, preço unitário e gasto para a necessidade podem divergir.',
    first: {
      dicas: [
        'Teste as duas barracas. Conte também a moedinha da entrega.',
        'Teste as duas barracas outra vez. Agora são duas maçãs.',
      ],
      steps: [
        {
          mode: 'comparar',
          ask: 'Queremos uma maçã. Na barraca verde só vende o saquinho com duas. Onde sobra mais?',
          scene: [{ icon: 'carteira', value: 6 }],
          options: [
            {
              pieces: [
                { icon: 'saquinho', value: 4 },
                { icon: 'moto', value: 1 },
              ],
              label: 'Verde',
              effect: 'Sobra 1',
              speech: 'Sobra 1',
            },
            {
              pieces: [
                { icon: 'maca', value: 3 },
                { icon: 'moto', value: 0 },
              ],
              label: 'Azul',
              effect: 'Sobra 3',
              speech: 'Sobra 3',
            },
          ],
        },
        {
          mode: 'comparar',
          ask: 'Agora queremos duas maçãs. Onde sobra mais?',
          scene: [{ icon: 'carteira', value: 6 }],
          options: [
            {
              pieces: [
                { icon: 'saquinho', value: 4 },
                { icon: 'moto', value: 1 },
              ],
              label: 'Verde',
              effect: 'Sobra 1',
              speech: 'Sobra 1',
            },
            {
              pieces: [
                { icon: 'maca', value: 3 },
                { icon: 'maca', value: 3 },
                { icon: 'moto', value: 0 },
              ],
              label: 'Azul',
              effect: 'Sobra 0',
              speech: 'Sobra 0',
            },
          ],
        },
      ],
      rules: [
        {
          accepted: [[1]],
          hint: 'Na verde, o saquinho custa quatro e a entrega custa uma. Sobra só uma. E na azul?',
        },
        {
          accepted: [[0]],
          hint: 'Na azul, cada maçã custa três. Com duas maçãs não sobra nada. E na verde?',
        },
      ],
      hint: 'Teste as duas barracas. Conte também a moedinha da entrega.',
      win: 'Para uma maçã, sobrou mais na azul. Para duas, sobrou mais na verde!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [{ icon: 'carteira', value: 6 }],
        ask: 'Onde dá para levar três maçãs gastando menos?',
        options: [
          {
            pieces: [
              { icon: 'maca', value: 2 },
              { icon: 'maca', value: 2 },
            ],
            label: 'A',
            effect: '2 por 4',
            speech: 'Duas maçãs por quatro. Falta uma maçã.',
          },
          {
            pieces: [
              { icon: 'maca', value: 2 },
              { icon: 'maca', value: 2 },
              { icon: 'maca', value: 2 },
            ],
            label: 'B',
            effect: '3 por 6',
            speech: 'Três por seis. A carteira fica vazia.',
          },
          {
            pieces: [
              { icon: 'maca', value: 1 },
              { icon: 'maca', value: 2 },
              { icon: 'maca', value: 2 },
            ],
            label: 'C',
            effect: '3 por 5',
            speech: 'Três por cinco. Sobra uma moedinha.',
          },
        ],
      },
      accepted: [[2]],
      hint: 'Veja primeiro se há três maçãs. Depois compare os preços.',
      win: 'Três amigos, três maçãs e uma moedinha livre!',
      context: 'Agora precisamos de três maçãs para três amigos.',
    },
    challenge: {
      step: null,
      ask: 'Se comprar o grupo de três mais barato, quanto sobra das seis moedinhas?',
      alt: [
        { kind: 'numero', value: 0 },
        { kind: 'numero', value: 2 },
        { kind: 'numero', value: 3 },
        { kind: 'numero', value: 1 },
        { kind: 'numero', value: 4 },
      ],
      right: 3,
      enganos: [
        'Esse é o grupo que custa seis. Outro grupo de três maçãs custa menos.',
        'Esse grupo só tem duas maçãs. Precisamos de três.',
        'Três é o número de maçãs. A pergunta é quanto sobra.',
        '',
        'Quatro é o preço de duas maçãs. A pergunta é quanto sobra.',
      ],
      hint: 'Olhe o grupo com três maçãs e uma delas por uma moedinha.',
      win: 'As três custam cinco. Das seis, sobra uma.',
    },
  },
  // Quanto falta para a bola?
  {
    key: 'olitef-faisca-intermediario-autoral-metas',
    lesson: 'olitef-faisca-fundamentos-a03-p02',
    slug: 'autoral-metas',
    objective: 'Relacionar o que já foi guardado ao que falta numa meta visual.',
    first: {
      dicas: [
        'Cada espaço vazio precisa de uma moedinha. Quantos espaços você vê?',
        'Leve as moedinhas da carteira para os espaços vazios.',
      ],
      steps: [
        {
          mode: 'prever',
          ask: 'Quantas moedinhas faltam? Mostre antes de guardar.',
          scene: [
            { icon: 'cofrinho', value: 4 },
            { icon: 'bola', value: 6 },
          ],
          options: [
            { pieces: [{ icon: 'moeda', value: 1 }], label: 'Uma', effect: 'Uma', speech: 'Uma' },
            {
              pieces: [{ icon: 'moeda', value: 2 }],
              label: 'Duas',
              effect: 'Duas',
              speech: 'Duas',
            },
            {
              pieces: [{ icon: 'moeda', value: 3 }],
              label: 'Três',
              effect: 'Três',
              speech: 'Três',
            },
          ],
        },
        {
          mode: 'dividir',
          ask: 'Guarde as moedinhas que faltam.',
          scene: [
            { icon: 'cofrinho', value: 4 },
            { icon: 'bola', value: 6 },
          ],
          options: [
            {
              pieces: [{ icon: 'cofrinho', value: 2 }],
              label: 'Guardar',
              effect: 'Guardar',
              speech: 'Guardar',
            },
          ],
          coins: 2,
        },
      ],
      rules: [
        {
          accepted: [[0], [1], [2]],
          hint: 'Cada espaço vazio precisa de uma moedinha. Quantos espaços você vê?',
        },
        { accepted: [[2]], hint: 'Use as moedinhas da carteira para preencher os espaços.' },
      ],
      hint: 'Cada espaço vazio precisa de uma moedinha. Quantos espaços você vê?',
      win: 'As quatro de antes e mais duas completaram a meta!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'bola', value: 6 },
          { icon: 'cofrinho', value: 3 },
        ],
        ask: 'Qual grupo completa a meta sem passar de seis?',
        options: [
          {
            pieces: [{ icon: 'moeda', value: 2 }],
            label: 'A',
            effect: 'Total 5',
            speech: 'Três e duas são cinco. Falta uma.',
          },
          {
            pieces: [{ icon: 'moeda', value: 3 }],
            label: 'B',
            effect: 'Total 6',
            speech: 'Três e três são seis. A meta ficou completa.',
          },
          {
            pieces: [{ icon: 'moeda', value: 1 }],
            label: 'C',
            effect: 'Total 4',
            speech: 'Três e uma são quatro. Faltam duas.',
          },
        ],
      },
      accepted: [[1]],
      hint: 'Junte cada grupo às três já guardadas.',
      win: 'A meta da bola ficou completa. Cada moedinha contou!',
      context: 'A bola ainda custa seis. Agora só temos três no cofrinho.',
    },
    challenge: {
      step: null,
      ask: 'Há três no cofrinho. Se guardar mais duas, quantas faltarão para a bola?',
      alt: [
        { kind: 'numero', value: 0 },
        { kind: 'numero', value: 2 },
        { kind: 'numero', value: 3 },
        { kind: 'numero', value: 4 },
        { kind: 'numero', value: 1 },
      ],
      right: 4,
      enganos: [
        'Com mais duas, o cofrinho ainda não chega a seis.',
        'Duas é o que você vai guardar. A pergunta é quanto ainda falta.',
        'Três é o que faltava antes de guardar as duas.',
        'Quatro é muito. Conte os espaços depois de guardar as duas.',
        '',
      ],
      hint: 'Junte duas às três. Compare com o preço da bola.',
      win: 'Cinco no cofrinho. Falta só uma para chegar a seis.',
    },
  },
  // Guardar para depois
  {
    key: 'olitef-faisca-intermediario-autoral-poupar',
    lesson: 'olitef-faisca-fundamentos-a04-p01',
    slug: 'autoral-poupar',
    objective: 'Reconhecer que uma nova ficha pode vir de um novo aporte, e não da caixa.',
    first: {
      dicas: [
        'Leve duas moedinhas da carteira para o cofrinho.',
        'Experimente um lanche mais barato.',
      ],
      steps: [
        {
          mode: 'dividir',
          ask: 'Separe duas para a pipa de amanhã.',
          scene: [{ icon: 'pipa', value: 2 }],
          options: [
            {
              pieces: [{ icon: 'cofrinho', value: 2 }],
              label: 'Pipa',
              effect: 'Pipa',
              speech: 'Pipa',
            },
          ],
          coins: 4,
        },
        {
          mode: 'escolha',
          ask: 'Escolha um lanche com as duas que sobraram.',
          scene: [
            { icon: 'cofrinho', value: 2 },
            { icon: 'carteira', value: 2 },
          ],
          options: [
            {
              pieces: [{ icon: 'maca', value: 1 }],
              label: 'Maçã',
              effect: 'Sobra 1',
              speech: 'Sobra 1',
            },
            {
              pieces: [{ icon: 'pao', value: 2 }],
              label: 'Pão',
              effect: 'Sobra 0',
              speech: 'Sobra 0',
            },
            {
              pieces: [{ icon: 'bolo', value: 3 }],
              label: 'Bolo',
              effect: 'Falta 1',
              speech: 'Falta 1',
            },
          ],
        },
      ],
      rules: [
        { accepted: [[2]], hint: 'Separe duas para amanhã. O lanche precisa caber no que sobrou.' },
        {
          accepted: [[0], [1]],
          hint: 'O bolo custa três. Na carteira só há duas.',
        },
      ],
      hint: 'Separe duas para amanhã. O lanche precisa caber no que sobrou.',
      win: 'As duas moedinhas da carteira agora estão no cofrinho. A pipa de amanhã está garantida!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'carteira', value: 5 },
          { icon: 'pipa', value: 3 },
        ],
        ask: 'Qual lanche deixa dinheiro suficiente para a pipa?',
        options: [
          {
            pieces: [{ icon: 'maca', value: 1 }],
            label: 'A',
            effect: 'Sobram 4',
            speech: 'Com a maçã sobram quatro. Dá para a pipa e ainda sobra uma.',
          },
          {
            pieces: [{ icon: 'pao', value: 2 }],
            label: 'B',
            effect: 'Sobram 3',
            speech: 'Com o pão sobram três. Dá para a pipa.',
          },
          {
            pieces: [{ icon: 'bolo', value: 3 }],
            label: 'C',
            effect: 'Sobram 2',
            speech: 'Com o bolo só sobram duas. Falta uma para a pipa.',
          },
        ],
      },
      accepted: [[0], [1]],
      hint: 'Compare a sobra com as três moedinhas da pipa.',
      win: 'Você escolheu um lanche sem gastar o dinheiro da pipa!',
      context: 'A pipa ficou mais cara. Agora custa três.',
    },
    challenge: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'carteira', value: 5 },
          { icon: 'pipa', value: 3 },
        ],
        ask: 'Qual lanche deixa uma moedinha livre depois de pagar a pipa de três?',
        options: [
          {
            pieces: [{ icon: 'maca', value: 1 }],
            label: 'A',
            effect: 'Livre 1',
            speech: 'Com a maçã e a pipa, você gasta quatro.',
          },
          {
            pieces: [{ icon: 'pao', value: 2 }],
            label: 'B',
            effect: 'Livre 0',
            speech: 'Pão e pipa gastam todas as cinco.',
          },
          {
            pieces: [{ icon: 'bolo', value: 3 }],
            label: 'C',
            effect: 'Falta 1',
            speech: 'Com o bolo a carteira não dá para a pipa.',
          },
        ],
      },
      ask: 'Qual lanche deixa uma moedinha livre depois de pagar a pipa de três?',
      alt: [
        { kind: 'compra', label: 'Pão', pieces: [{ icon: 'pao' }] },
        { kind: 'compra', label: 'Maçã', pieces: [{ icon: 'maca' }] },
        { kind: 'compra', label: 'Bolo', pieces: [{ icon: 'bolo' }] },
        { kind: 'compra', label: 'Pipa', pieces: [{ icon: 'pipa' }] },
        { kind: 'compra', label: 'Carteira', pieces: [{ icon: 'carteira' }] },
      ],
      right: 1,
      enganos: [
        'O pão e a pipa gastam as cinco. Não fica nenhuma livre.',
        '',
        'Com o bolo sobram só duas. A pipa custa três.',
        'A pipa não é lanche. Procure um lanche.',
        'A carteira guarda as moedinhas. Procure um lanche.',
      ],
      hint: 'Você precisa deixar quatro na carteira antes de pagar a pipa.',
      win: 'A maçã custa uma. Depois da pipa ainda sobra uma.',
    },
  },
  // Dois destinos
  {
    key: 'olitef-faisca-intermediario-experiencia-orcamento',
    lesson: 'olitef-faisca-fundamentos-a02-p02',
    slug: 'experiencia-orcamento',
    objective: 'Uma peça usada sai do disponível; a mesma peça não pode financiar dois destinos.',
    first: {
      dicas: [
        'Complete as bolinhas de cada destino.',
        'Olhe só a carteira e conte o que ficou nela.',
        'Primeiro encha o lugar do bolo. Depois, o da pipa.',
        'Olhe só a carteira e conte o que ficou nela.',
      ],
      steps: [
        {
          mode: 'dividir',
          ask: 'Use duas no suco e guarde duas para a pipa. Quanto sobra?',
          scene: [],
          options: [
            { pieces: [{ icon: 'suco', value: 2 }], label: 'Suco', effect: 'Suco', speech: 'Suco' },
            {
              pieces: [{ icon: 'cofrinho', value: 2 }],
              label: 'Pipa',
              effect: 'Pipa',
              speech: 'Pipa',
            },
          ],
          coins: 5,
        },
        {
          mode: 'escolha',
          ask: 'Quantas ainda estão livres? Mostre com o dedo.',
          scene: [
            { icon: 'suco', value: 2 },
            { icon: 'cofrinho', value: 2 },
            { icon: 'carteira', value: 1 },
          ],
          options: [
            { pieces: [{ icon: 'moeda', value: 1 }], label: 'Uma', effect: 'Uma', speech: 'Uma' },
            {
              pieces: [{ icon: 'moeda', value: 2 }],
              label: 'Duas',
              effect: 'Duas',
              speech: 'Duas',
            },
            {
              pieces: [{ icon: 'moeda', value: 3 }],
              label: 'Três',
              effect: 'Três',
              speech: 'Três',
            },
          ],
        },
        {
          mode: 'dividir',
          ask: 'Agora são seis. Use três no bolo e guarde duas.',
          scene: [],
          options: [
            { pieces: [{ icon: 'bolo', value: 3 }], label: 'Bolo', effect: 'Bolo', speech: 'Bolo' },
            {
              pieces: [{ icon: 'cofrinho', value: 2 }],
              label: 'Pipa',
              effect: 'Pipa',
              speech: 'Pipa',
            },
          ],
          coins: 6,
        },
        {
          mode: 'escolha',
          ask: 'Quantas ainda estão livres? Mostre com o dedo.',
          scene: [
            { icon: 'bolo', value: 3 },
            { icon: 'cofrinho', value: 2 },
            { icon: 'carteira', value: 1 },
          ],
          options: [
            { pieces: [{ icon: 'moeda', value: 1 }], label: 'Uma', effect: 'Uma', speech: 'Uma' },
            {
              pieces: [{ icon: 'moeda', value: 2 }],
              label: 'Duas',
              effect: 'Duas',
              speech: 'Duas',
            },
            {
              pieces: [{ icon: 'moeda', value: 3 }],
              label: 'Três',
              effect: 'Três',
              speech: 'Três',
            },
          ],
        },
      ],
      rules: [
        {
          accepted: [[2, 2]],
          hint: 'Complete as bolinhas de cada destino. Depois, veja o que ficou livre.',
        },
        {
          accepted: [[0]],
          hint: 'Eram cinco. Duas foram para o suco e duas para a pipa. Quantas ficaram na carteira?',
        },
        {
          accepted: [[3, 2]],
          hint: 'Complete as bolinhas de cada destino. Depois, veja o que ficou livre.',
        },
        {
          accepted: [[0]],
          hint: 'Eram seis. Três foram para o bolo e duas para a pipa. Quantas ficaram na carteira?',
        },
      ],
      hint: 'Complete as bolinhas de cada destino. Depois, veja o que ficou livre.',
      win: 'O que foi usado ou guardado saiu da carteira!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'carteira', value: 6 },
          { icon: 'suco', value: 2 },
          { icon: 'pipa', value: 3 },
        ],
        ask: 'Qual divisão paga os dois e deixa uma livre?',
        options: [
          {
            pieces: [
              { icon: 'suco', value: 2 },
              { icon: 'cofrinho', value: 2 },
            ],
            label: 'A',
            effect: 'Livres 2',
            speech: 'Duas e duas. Sobram duas, mas falta uma para a pipa.',
          },
          {
            pieces: [
              { icon: 'suco', value: 2 },
              { icon: 'cofrinho', value: 3 },
            ],
            label: 'B',
            effect: 'Livre 1',
            speech: 'Duas e três. O suco e a pipa estão pagos e sobra uma.',
          },
          {
            pieces: [
              { icon: 'suco', value: 3 },
              { icon: 'cofrinho', value: 3 },
            ],
            label: 'C',
            effect: 'Livres 0',
            speech: 'Três e três. Foi uma a mais para o suco. Não sobrou nada.',
          },
        ],
      },
      accepted: [[1]],
      hint: 'O suco custa duas. Para a pipa vão três ao cofrinho.',
      win: 'Os dois planos deram certo e uma moedinha ficou livre!',
      context: 'Agora há seis moedinhas. Queremos suco, pipa e uma moedinha livre.',
    },
    challenge: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'carteira', value: 6 },
          { icon: 'suco', value: 3 },
          { icon: 'pipa', value: 3 },
        ],
        ask: 'Se o suco custar três e a pipa também, quanto ficará livre?',
        options: [
          {
            pieces: [
              { icon: 'suco', value: 2 },
              { icon: 'cofrinho', value: 2 },
            ],
            label: 'A',
            effect: 'Faltam 2',
            speech: 'Ainda falta uma para o suco e outra para a pipa.',
          },
          {
            pieces: [
              { icon: 'suco', value: 2 },
              { icon: 'cofrinho', value: 3 },
            ],
            label: 'B',
            effect: 'Falta 1',
            speech: 'A pipa está paga. O suco precisa de mais uma.',
          },
          {
            pieces: [
              { icon: 'suco', value: 3 },
              { icon: 'cofrinho', value: 3 },
            ],
            label: 'C',
            effect: 'Livres 0',
            speech: 'Três para o suco e três para a pipa. Veja a carteira vazia.',
          },
        ],
      },
      ask: 'Se o suco custar três e a pipa também, quanto ficará livre?',
      alt: [
        { kind: 'numero', value: 1 },
        { kind: 'numero', value: 2 },
        { kind: 'numero', value: 3 },
        { kind: 'numero', value: 0 },
        { kind: 'numero', value: 4 },
      ],
      right: 3,
      enganos: [
        'Uma era a sobra de antes. Agora o suco custa três.',
        'Duas é a sobra quando cada um leva duas. Agora são três para cada.',
        'Três é a sobra depois do suco. A pipa também custa três.',
        '',
        'Quatro é muito. O suco e a pipa levam três cada um.',
      ],
      hint: 'O novo preço do suco é três. A pipa custa três também.',
      win: 'Três para cada destino usam todas as seis.',
    },
  },
  // Chega a tempo?
  {
    key: 'olitef-faisca-intermediario-experiencia-liquidez',
    lesson: 'olitef-faisca-fundamentos-a04-p02',
    slug: 'experiencia-liquidez',
    objective: 'Uma taxa maior não resolve uma data de acesso incompatível.',
    first: {
      dicas: ['Olhe o dia escrito em cada caixa.', 'Olhe os dois dias. Algum passa do dia cinco?'],
      steps: [
        {
          mode: 'escolha',
          ask: 'A festa é no dia dois. Qual caixa abre a tempo?',
          scene: [{ icon: 'bolo' }, { icon: 'dia', value: 2 }],
          options: [
            {
              pieces: [
                { icon: 'bau', value: 3 },
                { icon: 'dia', value: 1 },
              ],
              label: 'Caixa A',
              effect: 'A tempo',
              speech: 'A tempo',
            },
            {
              pieces: [
                { icon: 'bau', value: 4 },
                { icon: 'dia', value: 4 },
              ],
              label: 'Caixa B',
              effect: 'Tarde demais',
              speech: 'Tarde demais',
            },
          ],
        },
        {
          mode: 'escolha',
          ask: 'A festa mudou para o dia cinco. Quais caixas abrem a tempo?',
          scene: [{ icon: 'bolo' }, { icon: 'dia', value: 5 }],
          options: [
            {
              pieces: [
                { icon: 'bau', value: 3 },
                { icon: 'dia', value: 1 },
              ],
              label: 'Caixa A',
              effect: 'Caixa A',
              speech: 'A caixa A abre no dia um.',
            },
            {
              pieces: [
                { icon: 'bau', value: 4 },
                { icon: 'dia', value: 4 },
              ],
              label: 'Caixa B',
              effect: 'Caixa B',
              speech: 'A caixa B abre no dia quatro.',
            },
            {
              pieces: [
                { icon: 'bau', value: 3 },
                { icon: 'bau', value: 4 },
              ],
              label: 'As duas caixas',
              effect: 'As duas caixas',
              speech: 'As duas caixas',
            },
          ],
        },
      ],
      rules: [
        {
          accepted: [[0]],
          hint: 'Essa caixa só abre no dia quatro. A festa é antes, no dia dois.',
        },
        {
          accepted: [[2]],
          hint: 'Essa caixa abre a tempo. Olhe o dia da outra. Ela também abre até o dia cinco?',
        },
      ],
      hint: 'Olhe o dia de cada caixa. Ela já abriu no dia da festa?',
      win: 'No dia cinco, as duas caixas já estão abertas!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'bolo', value: 4 },
          { icon: 'dia', value: 3 },
        ],
        ask: 'Que caixa abre a tempo e tem o suficiente para o bolo?',
        options: [
          {
            pieces: [
              { icon: 'bau', value: 3 },
              { icon: 'dia', value: 1 },
            ],
            label: 'A',
            effect: 'Falta 1',
            speech: 'Abre no dia um, mas só tem três. Falta uma.',
          },
          {
            pieces: [
              { icon: 'bau', value: 5 },
              { icon: 'dia', value: 4 },
            ],
            label: 'B',
            effect: 'Tarde demais',
            speech: 'Tem cinco, mas abre depois da festa.',
          },
          {
            pieces: [
              { icon: 'bau', value: 4 },
              { icon: 'dia', value: 2 },
            ],
            label: 'C',
            effect: 'A tempo',
            speech: 'Abre no dia dois e tem quatro. Dá para o bolo.',
          },
        ],
      },
      accepted: [[2]],
      hint: 'Olhe o dia de abrir e conte as moedinhas da caixa.',
      win: 'O bolo está garantido! Você conferiu o valor e a data.',
      context: 'A festa será no dia três. O bolo custa quatro moedinhas.',
    },
    challenge: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'bolo', value: 4 },
          { icon: 'dia', value: 5 },
        ],
        ask: 'A festa é no dia cinco e o bolo custa quatro. Que caixas servem?',
        options: [
          {
            pieces: [
              { icon: 'bau', value: 3 },
              { icon: 'dia', value: 1 },
            ],
            label: 'A',
            effect: 'Falta 1',
            speech: 'Abriu no dia um, mas tem só três. Falta uma.',
          },
          {
            pieces: [
              { icon: 'bau', value: 5 },
              { icon: 'dia', value: 4 },
            ],
            label: 'B',
            effect: 'A tempo',
            speech: 'Abriu no dia quatro e tem cinco. Dá para o bolo.',
          },
          {
            pieces: [
              { icon: 'bau', value: 4 },
              { icon: 'dia', value: 2 },
            ],
            label: 'C',
            effect: 'A tempo',
            speech: 'Abriu no dia dois e tem quatro. Dá para o bolo.',
          },
        ],
      },
      ask: 'A festa é no dia cinco e o bolo custa quatro. Que caixas servem?',
      alt: [
        { kind: 'compra', label: 'Só a caixa A', pieces: [{ icon: 'bau', value: 3 }] },
        { kind: 'compra', label: 'Só a caixa B', pieces: [{ icon: 'bau', value: 5 }] },
        { kind: 'compra', label: 'Só a caixa C', pieces: [{ icon: 'bau', value: 4 }] },
        {
          kind: 'compra',
          label: 'As três',
          pieces: [{ icon: 'bau' }, { icon: 'bau' }, { icon: 'bau' }],
        },
        {
          kind: 'compra',
          label: 'Caixas B e C',
          pieces: [{ icon: 'bau' }, { icon: 'bau' }],
        },
      ],
      right: 4,
      enganos: [
        'A caixa A só tem três moedinhas. O bolo custa quatro.',
        'A caixa B serve. Veja se outra também serve.',
        'A caixa C serve. Veja se outra também serve.',
        'Uma das caixas não paga o bolo. Conte as moedinhas de cada uma.',
        '',
      ],
      hint: 'No dia cinco as três já abriram. Agora conte as moedinhas de cada uma.',
      win: 'A caixa B tem cinco e a C tem quatro. As duas pagam o bolo!',
    },
  },
  // As duas caixas
  {
    key: 'olitef-faisca-intermediario-autoral-risco',
    lesson: 'olitef-faisca-fundamentos-a04-p02',
    slug: 'autoral-risco',
    objective: 'Relacionar o momento da necessidade à possibilidade de acesso.',
    first: {
      steps: [
        {
          mode: 'comparar',
          ask: 'Teste as caixas. Qual devolve as três até o dia quatro?',
          scene: [
            { icon: 'carteira', value: 3 },
            { icon: 'dia', value: 4 },
          ],
          options: [
            {
              pieces: [{ icon: 'bau' }, { icon: 'dia', value: 1 }],
              label: 'A',
              effect: 'Voltam 3',
              speech: 'Dia um. Voltam três.',
            },
            {
              pieces: [{ icon: 'bau' }, { icon: 'dia', value: 3 }],
              label: 'B',
              effect: 'Voltam 2',
              speech: 'Dia três. Voltam duas.',
            },
          ],
        },
      ],
      rules: [{ accepted: [[0]], hint: 'Essa devolve só duas. Observe o outro combinado.' }],
      hint: 'Vire os dois cartões para ver quantas moedinhas voltam.',
      win: 'Você conferiu o dia e o combinado!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'onibus', value: 3 },
          { icon: 'dia', value: 3 },
        ],
        ask: 'Quem devolve as três até o passeio?',
        options: [
          {
            pieces: [
              { icon: 'emprestimo', value: 3 },
              { icon: 'dia', value: 4 },
            ],
            label: 'A',
            effect: 'Depois',
            speech: 'Devolve três, mas só no dia quatro.',
          },
          {
            pieces: [
              { icon: 'emprestimo', value: 2 },
              { icon: 'dia', value: 1 },
            ],
            label: 'B',
            effect: 'Falta 1',
            speech: 'Devolve no dia um, mas só duas.',
          },
          {
            pieces: [
              { icon: 'emprestimo', value: 3 },
              { icon: 'dia', value: 3 },
            ],
            label: 'C',
            effect: 'No dia',
            speech: 'Devolve as três no próprio dia do passeio.',
          },
        ],
      },
      accepted: [[2]],
      hint: 'Cheque as moedinhas e depois a data. O próprio dia vale.',
      win: 'As três voltam bem no dia do passeio!',
      context: 'Agora o passeio será no dia três. Você guardou três moedinhas.',
    },
    challenge: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'onibus', value: 3 },
          { icon: 'dia', value: 2 },
        ],
        ask: 'Hoje é o dia dois. Quem já devolveu as três moedinhas?',
        options: [
          {
            pieces: [
              { icon: 'emprestimo', value: 3 },
              { icon: 'dia', value: 4 },
            ],
            label: 'A',
            effect: 'Depois',
            speech: 'Devolve as três só no dia quatro. Ainda não chegou.',
          },
          {
            pieces: [
              { icon: 'emprestimo', value: 2 },
              { icon: 'dia', value: 1 },
            ],
            label: 'B',
            effect: 'Falta 1',
            speech: 'Já devolveu no dia um, mas foram só duas.',
          },
          {
            pieces: [
              { icon: 'emprestimo', value: 3 },
              { icon: 'dia', value: 3 },
            ],
            label: 'C',
            effect: 'Depois',
            speech: 'Devolve as três só no dia três. Ainda não chegou.',
          },
        ],
      },
      ask: 'Hoje é o dia dois. Quem já devolveu as três moedinhas?',
      alt: [
        {
          kind: 'compra',
          label: 'Só o A',
          pieces: [
            { icon: 'emprestimo', value: 3 },
            { icon: 'dia', value: 4 },
          ],
        },
        {
          kind: 'compra',
          label: 'Só o B',
          pieces: [
            { icon: 'emprestimo', value: 2 },
            { icon: 'dia', value: 1 },
          ],
        },
        {
          kind: 'compra',
          label: 'Só o C',
          pieces: [
            { icon: 'emprestimo', value: 3 },
            { icon: 'dia', value: 3 },
          ],
        },
        { kind: 'compra', label: 'Ninguém ainda', pieces: [{ icon: 'ninguem' }] },
        {
          kind: 'compra',
          label: 'Os três',
          pieces: [{ icon: 'emprestimo' }, { icon: 'emprestimo' }, { icon: 'emprestimo' }],
        },
      ],
      right: 3,
      enganos: [
        'O A devolve três, mas só no dia quatro.',
        'O B já devolveu, mas foram só duas.',
        'O C devolve três, mas só no dia três.',
        '',
        'Hoje é o dia dois. Só um deles já devolveu.',
      ],
      hint: 'Veja quem devolve até o dia dois. Depois conte as moedinhas dele.',
      win: 'Ninguém ainda! O B já devolveu, mas foram só duas moedinhas.',
    },
  },
  // O combinado
  {
    key: 'olitef-faisca-intermediario-autoral-renda-fixa',
    lesson: 'olitef-faisca-fundamentos-a05-p01',
    slug: 'autoral-renda-fixa',
    objective: 'Reconhecer que um empréstimo tem um combinado a conhecer.',
    first: {
      dicas: [
        'Olhe o dia escrito em cada combinado.',
        'Olhe os dois dias. Algum passa do dia cinco?',
      ],
      steps: [
        {
          mode: 'escolha',
          ask: 'A feira é no dia três. Qual combinado devolve as moedinhas a tempo?',
          scene: [
            { icon: 'loja', value: 2 },
            { icon: 'dia', value: 3 },
          ],
          options: [
            {
              pieces: [
                { icon: 'emprestimo', value: 2 },
                { icon: 'dia', value: 4 },
              ],
              label: 'A',
              effect: 'Depois',
              speech: 'Depois',
            },
            {
              pieces: [
                { icon: 'emprestimo', value: 2 },
                { icon: 'dia', value: 2 },
              ],
              label: 'B',
              effect: 'Antes',
              speech: 'Antes',
            },
          ],
        },
        {
          mode: 'escolha',
          ask: 'A feira mudou para o dia cinco. Quais combinados devolvem a tempo?',
          scene: [
            { icon: 'loja', value: 2 },
            { icon: 'dia', value: 5 },
          ],
          options: [
            {
              pieces: [
                { icon: 'emprestimo', value: 2 },
                { icon: 'dia', value: 4 },
              ],
              label: 'A',
              effect: 'Dia 4',
              speech: 'Esse devolve no dia quatro.',
            },
            {
              pieces: [
                { icon: 'emprestimo', value: 2 },
                { icon: 'dia', value: 2 },
              ],
              label: 'B',
              effect: 'Dia 2',
              speech: 'Esse devolve no dia dois.',
            },
            {
              pieces: [
                { icon: 'emprestimo', value: 2 },
                { icon: 'emprestimo', value: 2 },
              ],
              label: 'Os dois combinados',
              effect: 'Os dois combinados',
              speech: 'Os dois combinados',
            },
          ],
        },
      ],
      rules: [
        {
          accepted: [[1]],
          hint: 'Esse só devolve no dia quatro. A feira é antes, no dia três.',
        },
        {
          accepted: [[2]],
          hint: 'Esse serve. Olhe o dia do outro. Ele também devolve até o dia cinco?',
        },
      ],
      hint: 'Confira o dia de devolver. O valor é o mesmo.',
      win: 'Com a feira no dia cinco, os dois combinados servem!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'loja', value: 2 },
          { icon: 'dia', value: 4 },
        ],
        ask: 'Qual combinado devolve as duas antes do dia da feira?',
        options: [
          {
            pieces: [
              { icon: 'emprestimo', value: 2 },
              { icon: 'dia', value: 4 },
            ],
            label: 'A',
            effect: 'No mesmo dia',
            speech: 'Voltam duas no dia da feira. A Debinha precisa antes.',
          },
          {
            pieces: [
              { icon: 'emprestimo', value: 2 },
              { icon: 'dia', value: 3 },
            ],
            label: 'B',
            effect: 'Antes',
            speech: 'Voltam duas no dia três, antes da feira.',
          },
          {
            pieces: [
              { icon: 'emprestimo', value: 1 },
              { icon: 'dia', value: 2 },
            ],
            label: 'C',
            effect: 'Falta 1',
            speech: 'Volta só uma no dia dois. Falta outra.',
          },
        ],
      },
      accepted: [[1]],
      hint: 'Antes do dia quatro é até o dia três. Confira o valor.',
      win: 'A Debinha vai receber as duas antes da feira!',
      context: 'A feira é no dia quatro. A Debinha precisa de duas moedinhas de volta.',
    },
    challenge: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'loja', value: 2 },
          { icon: 'dia', value: 4 },
        ],
        ask: 'A Debinha precisa das duas moedinhas até o dia quatro. Que combinados servem?',
        options: [
          {
            pieces: [
              { icon: 'emprestimo', value: 2 },
              { icon: 'dia', value: 4 },
            ],
            label: 'A',
            effect: 'No dia',
            speech: 'Devolve as duas no dia quatro. Dá tempo!',
          },
          {
            pieces: [
              { icon: 'emprestimo', value: 2 },
              { icon: 'dia', value: 3 },
            ],
            label: 'B',
            effect: 'Antes',
            speech: 'Devolve as duas no dia três. Dá tempo!',
          },
          {
            pieces: [
              { icon: 'emprestimo', value: 1 },
              { icon: 'dia', value: 2 },
            ],
            label: 'C',
            effect: 'Falta 1',
            speech: 'Devolve só uma no dia dois. Falta uma.',
          },
        ],
      },
      ask: 'A Debinha precisa das duas moedinhas até o dia quatro. Que combinados servem?',
      alt: [
        {
          kind: 'compra',
          label: 'Só o A',
          pieces: [
            { icon: 'emprestimo', value: 2 },
            { icon: 'dia', value: 4 },
          ],
        },
        {
          kind: 'compra',
          label: 'Só o B',
          pieces: [
            { icon: 'emprestimo', value: 2 },
            { icon: 'dia', value: 3 },
          ],
        },
        {
          kind: 'compra',
          label: 'Só o C',
          pieces: [
            { icon: 'emprestimo', value: 1 },
            { icon: 'dia', value: 2 },
          ],
        },
        {
          kind: 'compra',
          label: 'A e B',
          pieces: [
            { icon: 'emprestimo', value: 2 },
            { icon: 'emprestimo', value: 2 },
          ],
        },
        {
          kind: 'compra',
          label: 'Os três',
          pieces: [{ icon: 'emprestimo' }, { icon: 'emprestimo' }, { icon: 'emprestimo' }],
        },
      ],
      right: 3,
      enganos: [
        'O A serve. Veja se outro também serve.',
        'O B serve. Veja se outro também serve.',
        'O C devolve só uma moedinha. Ela precisa de duas.',
        '',
        'Um deles devolve só uma moedinha. Olhe os três de novo.',
      ],
      hint: 'O dia quatro também vale. Conte as moedinhas de cada combinado.',
      win: 'O A devolve as duas no dia quatro. O B devolve as duas no dia três. Os dois servem!',
    },
  },
  // Para onde vai?
  {
    key: 'olitef-faisca-intermediario-autoral-titulos-publicos',
    lesson: 'olitef-faisca-fundamentos-a05-p02',
    slug: 'autoral-titulos-publicos',
    objective: 'Identificar quem recebeu um empréstimo no desenho de um título público.',
    first: {
      dicas: ['Procure o prédio do governo.', 'Quem pede emprestado é quem devolve.'],
      steps: [
        {
          mode: 'transferir',
          ask: 'O governo pediu uma moedinha emprestada. Leve a moedinha da Debinha até ele.',
          scene: [{ icon: 'moeda' }],
          options: [
            {
              pieces: [{ icon: 'cofrinho' }],
              label: 'Cofrinho',
              effect: 'Cofrinho',
              speech: 'A moedinha foi para o cofrinho.',
            },
            {
              pieces: [{ icon: 'governo' }],
              label: 'Governo',
              effect: 'Governo',
              speech: 'A moedinha foi para o governo.',
            },
          ],
        },
        {
          mode: 'escolha',
          ask: 'Quem combinou devolver a moedinha para a Debinha?',
          scene: [{ icon: 'lia' }, { icon: 'moeda' }, { icon: 'governo' }],
          options: [
            { pieces: [{ icon: 'lia' }], label: 'Debinha', effect: 'Debinha', speech: 'Debinha' },
            {
              pieces: [{ icon: 'governo' }],
              label: 'Governo',
              effect: 'Governo',
              speech: 'Governo',
            },
          ],
        },
      ],
      rules: [
        {
          accepted: [[1]],
          hint: 'No cofrinho a moedinha só fica guardada. Quem pediu a moedinha emprestada?',
        },
        {
          accepted: [[1]],
          hint: 'A Debinha emprestou a moedinha. Quem recebeu e combinou devolver?',
        },
      ],
      hint: 'Veja quem pediu a moedinha emprestada. Quem pede emprestado devolve.',
      win: 'A Debinha emprestou ao governo. O governo combinou devolver!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [{ icon: 'lia' }, { icon: 'emprestimo' }, { icon: 'governo' }],
        ask: 'Qual caminho mostra a devolução para a Debinha?',
        options: [
          {
            pieces: [{ icon: 'lia' }, { icon: 'governo' }],
            label: 'A',
            effect: 'Empréstimo',
            speech: 'Da Debinha para o governo foi o empréstimo.',
          },
          {
            pieces: [{ icon: 'governo' }, { icon: 'lia' }],
            label: 'B',
            effect: 'Devolução',
            speech: 'Do governo para a Debinha é a devolução.',
          },
          {
            pieces: [{ icon: 'lia' }, { icon: 'cofrinho' }],
            label: 'C',
            effect: 'Reserva',
            speech: 'Da Debinha para o cofrinho é guardar.',
          },
        ],
      },
      accepted: [[1]],
      hint: 'A Debinha emprestou. Na volta a moedinha chega até ela.',
      win: 'Na devolução a moedinha faz o caminho de volta.',
      context: 'Agora chegou o dia de devolver o empréstimo do título público.',
    },
    challenge: {
      step: null,
      ask: 'A Debinha comprou um título público. Quem combinou devolver a moedinha?',
      alt: [
        { kind: 'compra', label: 'Debinha', pieces: [{ icon: 'lia' }] },
        { kind: 'compra', label: 'Bolsa', pieces: [{ icon: 'bolsa' }] },
        { kind: 'compra', label: 'Governo', pieces: [{ icon: 'governo' }] },
        { kind: 'compra', label: 'Cofrinho', pieces: [{ icon: 'cofrinho' }] },
        { kind: 'compra', label: 'Dedé', pieces: [{ icon: 'leo' }] },
      ],
      right: 2,
      enganos: [
        'A Debinha emprestou. Ela vai receber de volta.',
        'Na bolsa as pessoas trocam ações. Aqui foi um empréstimo.',
        '',
        'No cofrinho a moedinha só fica guardada.',
        'O Dedé não entrou neste empréstimo.',
      ],
      hint: 'Siga a seta da devolução até descobrir de onde a moedinha sai.',
      win: 'O governo recebeu o empréstimo da Debinha e combinou devolver.',
    },
  },
  // Sobe ou desce?
  {
    key: 'olitef-faisca-intermediario-autoral-acoes',
    lesson: 'olitef-faisca-fundamentos-a06-p01',
    slug: 'autoral-acoes',
    objective: 'Perceber que o valor de uma participação pode aumentar ou diminuir.',
    first: {
      dicas: [
        'Toque nos dois caminhos e compare com cinco.',
        'Algum dos dois preços ficou menor do que cinco?',
      ],
      steps: [
        {
          mode: 'comparar',
          ask: 'Quanto pode valer essa parte? Teste os dois caminhos.',
          scene: [{ icon: 'acao', value: 5 }],
          options: [
            {
              pieces: [{ icon: 'acao' }],
              label: 'Caminho A',
              effect: 'Vale 4',
              speech: 'O preço caiu para quatro.',
            },
            {
              pieces: [{ icon: 'acao' }],
              label: 'Caminho B',
              effect: 'Vale 6',
              speech: 'O preço subiu para seis.',
            },
          ],
        },
        {
          mode: 'escolha',
          ask: 'O valor da ação sempre sobe?',
          scene: [
            { icon: 'acao', value: 4 },
            { icon: 'acao', value: 6 },
          ],
          options: [
            { pieces: [{ icon: 'sim' }], label: 'Sim', effect: 'Sim', speech: 'Sim' },
            { pieces: [{ icon: 'nao' }], label: 'Não', effect: 'Não', speech: 'Não' },
          ],
        },
      ],
      rules: [
        { accepted: [[0], [1]], hint: 'Compare cada resultado com as cinco moedinhas do começo.' },
        {
          accepted: [[1]],
          hint: 'Olhe os dois preços. Um subiu para seis. O outro caiu para quatro.',
        },
      ],
      hint: 'Compare cada resultado com as cinco moedinhas do começo.',
      win: 'O valor pode subir ou cair. Ninguém garante que vai subir!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [{ icon: 'acao', value: 5 }],
        ask: 'Qual caminho mostra que o valor não mudou?',
        options: [
          {
            pieces: [{ icon: 'acao', value: 4 }],
            label: 'A',
            effect: 'Caiu 1',
            speech: 'Quatro é menos que cinco. Caiu uma.',
          },
          {
            pieces: [{ icon: 'acao', value: 6 }],
            label: 'B',
            effect: 'Subiu 1',
            speech: 'Seis é mais que cinco. Subiu uma.',
          },
          {
            pieces: [{ icon: 'acao', value: 5 }],
            label: 'C',
            effect: 'Ficou igual',
            speech: 'Cinco é igual a cinco. O valor não mudou.',
          },
        ],
      },
      accepted: [[2]],
      hint: 'Compare o preço de hoje com as cinco de ontem.',
      win: 'O valor também pode ficar igual!',
      context: 'Ontem a ação valia cinco. Hoje ela pode até ficar igual.',
    },
    challenge: {
      step: null,
      ask: 'Se a ação valia cinco ontem, qual preço mostra uma queda de uma moedinha?',
      alt: [
        { kind: 'numero', value: 2 },
        { kind: 'numero', value: 3 },
        { kind: 'numero', value: 4 },
        { kind: 'numero', value: 5 },
        { kind: 'numero', value: 6 },
      ],
      right: 2,
      enganos: [
        'De cinco para duas, a queda é de três. Aqui caiu só uma.',
        'De cinco para três, a queda é de duas. Aqui caiu só uma.',
        '',
        'Cinco é o preço de ontem. Assim não caiu nada.',
        'Seis é mais do que cinco. Assim o preço subiu.',
      ],
      hint: 'Comece em cinco e retire uma.',
      win: 'Cinco menos uma são quatro. Esse é o caminho da queda.',
    },
  },
  // Na bolsa
  {
    key: 'olitef-faisca-intermediario-autoral-bolsa',
    lesson: 'olitef-faisca-fundamentos-a06-p02',
    slug: 'autoral-bolsa',
    objective: 'Distinguir o que é negociado do ambiente organizado de negociação.',
    first: {
      dicas: [
        'Procure o painel com a seta que sobe e desce.',
        'Quem compra dá as moedinhas e fica com a ação.',
        'Compare o preço de antes com o de depois.',
      ],
      steps: [
        {
          mode: 'transferir',
          ask: 'Leve a ação da Debinha para a bolsa.',
          scene: [{ icon: 'acao' }],
          options: [
            {
              pieces: [{ icon: 'governo' }],
              label: 'Governo',
              effect: 'Governo',
              speech: 'A ação foi para o governo.',
            },
            {
              pieces: [{ icon: 'bolsa' }],
              label: 'Bolsa',
              effect: 'Bolsa',
              speech: 'A ação foi para a bolsa.',
            },
          ],
        },
        {
          mode: 'escolha',
          ask: 'A Debinha vendeu a ação e recebeu cinco moedinhas. Quem comprou a ação?',
          scene: [{ icon: 'lia', value: 5 }, { icon: 'leo' }],
          options: [
            { pieces: [{ icon: 'lia' }], label: 'Debinha', effect: 'Debinha', speech: 'Debinha' },
            { pieces: [{ icon: 'leo' }], label: 'Dedé', effect: 'Dedé', speech: 'Dedé' },
          ],
        },
        {
          mode: 'escolha',
          ask: 'A bolsa garante que uma ação sempre vai subir?',
          scene: [
            { icon: 'acao', value: 5 },
            { icon: 'acao', value: 4 },
          ],
          options: [
            { pieces: [{ icon: 'sim' }], label: 'Sim', effect: 'Sim', speech: 'Sim' },
            { pieces: [{ icon: 'nao' }], label: 'Não', effect: 'Não', speech: 'Não' },
          ],
        },
      ],
      rules: [
        {
          accepted: [[1]],
          hint: 'Aí é o governo. A bolsa é o lugar que tem a seta de sobe e desce.',
        },
        { accepted: [[1]], hint: 'A Debinha ficou com as moedinhas. Quem ficou com a ação?' },
        {
          accepted: [[1]],
          hint: 'A ação valia cinco e depois passou a valer quatro. Ela subiu ou caiu?',
        },
      ],
      hint: 'Na bolsa, uma pessoa vende e outra compra. Olhe quem ficou com cada coisa.',
      win: 'A troca aconteceu na bolsa. Depois, o preço caiu!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [{ icon: 'lia' }, { icon: 'acao', value: 5 }, { icon: 'leo' }],
        ask: 'Na hora da compra, quem ficou com a ação?',
        options: [
          {
            pieces: [{ icon: 'leo' }],
            label: 'A',
            effect: 'Comprou',
            speech: 'O Dedé pagou cinco moedinhas.',
          },
          {
            pieces: [{ icon: 'lia' }],
            label: 'B',
            effect: 'Vendeu',
            speech: 'A Debinha vendeu a ação e recebeu cinco.',
          },
          {
            pieces: [{ icon: 'bolsa' }],
            label: 'C',
            effect: 'Lugar da troca',
            speech: 'A bolsa é o lugar da troca. Ela não comprou a ação.',
          },
        ],
      },
      accepted: [[0]],
      hint: 'Quem pagou as cinco moedinhas? Foi essa pessoa que comprou.',
      win: 'A Debinha ficou com as moedinhas e o Dedé ficou com a ação.',
      context: 'O Dedé comprou uma ação da Debinha na bolsa por cinco moedinhas.',
    },
    challenge: {
      step: {
        mode: 'comparar',
        scene: [{ icon: 'lia' }, { icon: 'acao', value: 4 }, { icon: 'leo' }],
        ask: 'O Dedé comprou a ação da Debinha. Depois, o preço caiu para quatro. De quem é a ação agora?',
        options: [
          {
            pieces: [{ icon: 'leo' }],
            label: 'A',
            effect: 'Tem a ação',
            speech: 'O Dedé comprou a ação por cinco.',
          },
          {
            pieces: [{ icon: 'lia' }],
            label: 'B',
            effect: 'Recebeu 5',
            speech: 'A Debinha vendeu a ação por cinco.',
          },
          {
            pieces: [{ icon: 'bolsa' }],
            label: 'C',
            effect: 'Lugar da troca',
            speech: 'A bolsa é o lugar da troca.',
          },
        ],
      },
      ask: 'O Dedé comprou a ação da Debinha. Depois, o preço caiu para quatro. De quem é a ação agora?',
      alt: [
        { kind: 'compra', label: 'Debinha', pieces: [{ icon: 'lia' }] },
        { kind: 'compra', label: 'Governo', pieces: [{ icon: 'governo' }] },
        { kind: 'compra', label: 'Bolsa', pieces: [{ icon: 'bolsa' }] },
        { kind: 'compra', label: 'Dedé', pieces: [{ icon: 'leo' }] },
        { kind: 'compra', label: 'Cofrinho', pieces: [{ icon: 'cofrinho' }] },
      ],
      right: 3,
      enganos: [
        'A Debinha vendeu a ação e ficou com as moedinhas.',
        'O governo não entrou nesta troca.',
        'A bolsa é o lugar da troca. Ela não comprou a ação.',
        '',
        'O cofrinho guarda moedinhas. Ele não comprou a ação.',
      ],
      hint: 'Quem comprou continua com a ação no outro dia.',
      win: 'A ação é do Dedé. Agora ela vale uma moedinha a menos.',
    },
  },
  // Dois combinados
  {
    key: 'olitef-faisca-intermediario-experiencia-contratos',
    lesson: 'olitef-faisca-fundamentos-a06-p01',
    slug: 'experiencia-contratos',
    objective: 'Uma dívida e uma participação criam relações diferentes; resultado não é promessa.',
    first: {
      dicas: [
        'Quem pede emprestado combina devolver.',
        'Um preço que subiu hoje pode cair amanhã?',
      ],
      steps: [
        {
          mode: 'escolha',
          ask: 'Empréstimo ou ação? Em qual deles alguém combina devolver a moedinha?',
          scene: [{ icon: 'moeda' }],
          options: [
            { pieces: [{ icon: 'acao' }], label: 'Ação', effect: 'Ação', speech: 'Ação' },
            {
              pieces: [{ icon: 'emprestimo' }],
              label: 'Empréstimo',
              effect: 'Empréstimo',
              speech: 'Empréstimo',
            },
          ],
        },
        {
          mode: 'escolha',
          ask: 'A ação subiu desta vez. Ela sempre vai subir?',
          scene: [
            { icon: 'acao', value: 5 },
            { icon: 'acao', value: 6 },
          ],
          options: [
            { pieces: [{ icon: 'sim' }], label: 'Sim', effect: 'Sim', speech: 'Sim' },
            { pieces: [{ icon: 'nao' }], label: 'Não', effect: 'Não', speech: 'Não' },
          ],
        },
      ],
      rules: [
        {
          accepted: [[1]],
          hint: 'A ação é um pedacinho da loja. Nela ninguém combina devolver a moedinha. E no outro?',
        },
        {
          accepted: [[1]],
          hint: 'Ela subiu de cinco para seis. Amanhã o preço pode mudar de novo.',
        },
      ],
      hint: 'Emprestar tem combinado de devolução. Uma ação pode mudar de valor.',
      win: 'O empréstimo tem devolução combinada. O preço da ação pode mudar!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [{ icon: 'lia' }, { icon: 'loja' }],
        ask: 'O que representa uma pequena parte da loja?',
        options: [
          {
            pieces: [{ icon: 'emprestimo' }],
            label: 'A',
            effect: 'Empréstimo',
            speech: 'O empréstimo tem devolução combinada.',
          },
          {
            pieces: [{ icon: 'acao' }],
            label: 'B',
            effect: 'Participação',
            speech: 'A ação representa uma parte da loja. Pode subir ou cair.',
          },
          {
            pieces: [{ icon: 'cofrinho' }],
            label: 'C',
            effect: 'Reserva',
            speech: 'Guardar no cofrinho não dá uma parte da loja.',
          },
        ],
      },
      accepted: [[1]],
      hint: 'Procure a parte da loja que pode mudar de preço.',
      win: 'Agora a Debinha tem um pedacinho da loja. O preço dele pode mudar.',
      context: 'A Debinha quer ter um pedacinho de uma loja. Ela sabe que o preço pode mudar.',
    },
    challenge: {
      step: null,
      ask: 'Em qual destes alguém combina devolver a moedinha?',
      alt: [
        { kind: 'compra', label: 'Cofrinho', pieces: [{ icon: 'cofrinho' }] },
        { kind: 'compra', label: 'Ação', pieces: [{ icon: 'acao' }] },
        { kind: 'compra', label: 'Moedinha', pieces: [{ icon: 'moeda' }] },
        { kind: 'compra', label: 'Bolsa', pieces: [{ icon: 'bolsa' }] },
        { kind: 'compra', label: 'Empréstimo', pieces: [{ icon: 'emprestimo' }] },
      ],
      right: 4,
      enganos: [
        'No cofrinho você guarda a sua moedinha. Ninguém combina devolver.',
        'A ação é um pedacinho da loja. O preço dela pode mudar.',
        'A moedinha é o dinheiro. A pergunta é onde há um combinado.',
        'Na bolsa as pessoas trocam ações.',
        '',
      ],
      hint: 'Quem pede emprestado combina devolver.',
      win: 'No empréstimo se combina a devolução. Na ação o preço pode variar.',
    },
  },
  // Meu plano para o parque
  {
    key: 'olitef-faisca-intermediario-desafio-parque',
    slug: 'desafio-parque',
    objective: 'Rever o orçamento do passeio quando o preço muda.',
    first: {
      dicas: [
        'Compare as bolinhas. Qual brinquedo deixa mais moedinhas para o lanche?',
        'Os preços mudaram. Junte de novo o brinquedo e o lanche.',
      ],
      steps: [
        {
          mode: 'plano',
          ask: 'Escolha um brinquedo e um lanche com seis moedinhas.',
          scene: [],
          options: [
            { pieces: [{ icon: 'pipa', value: 3 }], label: 'Pipa', effect: 'Pipa', speech: 'Pipa' },
            { pieces: [{ icon: 'bola', value: 4 }], label: 'Bola', effect: 'Bola', speech: 'Bola' },
            { pieces: [{ icon: 'maca', value: 1 }], label: 'Maçã', effect: 'Maçã', speech: 'Maçã' },
            { pieces: [{ icon: 'suco', value: 2 }], label: 'Suco', effect: 'Suco', speech: 'Suco' },
            { pieces: [{ icon: 'bolo', value: 3 }], label: 'Bolo', effect: 'Bolo', speech: 'Bolo' },
          ],
          coins: 6,
        },
        {
          mode: 'plano',
          ask: 'Os dois brinquedos ficaram uma moedinha mais caros. Reveja seu plano.',
          scene: [],
          options: [
            { pieces: [{ icon: 'pipa', value: 4 }], label: 'Pipa', effect: 'Pipa', speech: 'Pipa' },
            { pieces: [{ icon: 'bola', value: 5 }], label: 'Bola', effect: 'Bola', speech: 'Bola' },
            { pieces: [{ icon: 'maca', value: 1 }], label: 'Maçã', effect: 'Maçã', speech: 'Maçã' },
            { pieces: [{ icon: 'suco', value: 2 }], label: 'Suco', effect: 'Suco', speech: 'Suco' },
            { pieces: [{ icon: 'bolo', value: 3 }], label: 'Bolo', effect: 'Bolo', speech: 'Bolo' },
          ],
          coins: 6,
        },
      ],
      rules: [
        {
          accepted: [
            [0, 2],
            [0, 3],
            [0, 4],
            [1, 2],
            [1, 3],
          ],
          hint: 'Confira o preço do brinquedo antes do lanche.',
        },
        {
          accepted: [
            [0, 2],
            [0, 3],
            [1, 2],
          ],
          hint: 'Confira o preço do brinquedo antes do lanche.',
        },
      ],
      hint: 'Compare as bolinhas. Qual brinquedo deixa mais moedinhas para o lanche?',
      win: 'O novo plano coube nas seis moedinhas. Você abriu o baú!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'carteira', value: 6 },
          { icon: 'ingresso', value: 1 },
        ],
        ask: 'Que plano tem brinquedo e lanche e ainda deixa moedinha para entrar? Dois servem.',
        options: [
          {
            pieces: [
              { icon: 'bola', value: 4 },
              { icon: 'suco', value: 2 },
            ],
            label: 'A',
            effect: 'Sobra 0',
            speech: 'Bola e suco gastam seis. Faltou a entrada.',
          },
          {
            pieces: [
              { icon: 'pipa', value: 3 },
              { icon: 'maca', value: 1 },
            ],
            label: 'B',
            effect: 'Sobram 2',
            speech: 'Pipa e maçã gastam quatro. Sobram duas, e uma paga a entrada.',
          },
          {
            pieces: [
              { icon: 'bola', value: 4 },
              { icon: 'maca', value: 1 },
            ],
            label: 'C',
            effect: 'Sobra 1',
            speech: 'Bola e maçã gastam cinco. A última paga a entrada.',
          },
        ],
      },
      accepted: [[1], [2]],
      hint: 'Depois de escolher o lanche e o brinquedo, confira a entrada.',
      win: 'Seu plano inclui a entrada, o brinquedo e o lanche!',
      context: 'O parque tem ingresso. Ele custa uma moedinha.',
    },
    challenge: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'carteira', value: 6 },
          { icon: 'ingresso', value: 1 },
        ],
        ask: 'Que plano com brinquedo e lanche deixa uma moedinha livre depois da entrada?',
        options: [
          {
            pieces: [
              { icon: 'bola', value: 4 },
              { icon: 'suco', value: 2 },
            ],
            label: 'A',
            effect: 'Falta 1',
            speech: 'Bola e suco gastam seis, sem contar o ingresso.',
          },
          {
            pieces: [
              { icon: 'pipa', value: 3 },
              { icon: 'maca', value: 1 },
            ],
            label: 'B',
            effect: 'Livre 1',
            speech: 'Pipa, maçã e ingresso gastam cinco. Conte a sobra.',
          },
          {
            pieces: [
              { icon: 'bola', value: 4 },
              { icon: 'maca', value: 1 },
            ],
            label: 'C',
            effect: 'Livre 0',
            speech: 'Bola, maçã e ingresso usam todas as moedinhas.',
          },
        ],
      },
      ask: 'Que plano com brinquedo e lanche deixa uma moedinha livre depois da entrada?',
      alt: [
        { kind: 'compra', label: 'Bola e suco', pieces: [{ icon: 'bola' }, { icon: 'suco' }] },
        { kind: 'compra', label: 'Pipa e maçã', pieces: [{ icon: 'pipa' }, { icon: 'maca' }] },
        { kind: 'compra', label: 'Bola e maçã', pieces: [{ icon: 'bola' }, { icon: 'maca' }] },
        { kind: 'compra', label: 'Bola sem lanche', pieces: [{ icon: 'bola' }] },
        { kind: 'compra', label: 'Só o suco', pieces: [{ icon: 'suco' }] },
      ],
      right: 1,
      enganos: [
        'Bola e suco gastam as seis. Não sobra para a entrada.',
        '',
        'Bola e maçã custam cinco. Com a entrada, não fica nenhuma livre.',
        'Neste plano não tem lanche.',
        'Neste plano não tem brinquedo.',
      ],
      hint: 'Separe a entrada e mais uma livre. O plano completo pode custar quatro.',
      win: 'Pipa e maçã custam quatro. Com a entrada são cinco. Sobra uma.',
    },
  },
]

export const PLANOS_FINANCEIROS = planos.map(
  (plan, i): FaiscaFinCatalogActivity & { key: string; objective: string; lesson?: string } => {
    const stop = PARADAS_FINANCEIRAS[i]
    const { key, slug, objective, first, second, challenge } = plan
    const initial = first.steps[0]
    if (!stop || !initial) throw new Error('Plano sem parada ou etapa.')
    const mechanic = 'planejamento'
    const ask = challenge.ask
    return {
      ...stop,
      desafio: stop.island === 5,
      key,
      slug,
      lesson: plan.lesson,
      objective,
      rounds: [
        {
          prompt: initial.ask,
          hints: first.dicas ?? [first.hint],
          config: { mechanic, steps: first.steps },
          solution: { mechanic, rules: first.rules, explanation: first.win },
        },
        {
          prompt: `${second.context} ${second.step.ask}`,
          hints: [second.hint],
          config: { mechanic, steps: [second.step] },
          solution: {
            mechanic,
            // O engano é o que aquela escolha fez na carteira. O próximo passo fica na dica.
            rules: [
              {
                accepted: second.accepted,
                hint: second.hint,
                enganos: second.step.options.map(({ speech }) => `Ainda não. ${speech}`),
              },
            ],
            explanation: second.win,
          },
        },
        {
          prompt: ask,
          hints: [challenge.hint],
          config: {
            mechanic,
            steps: [challenge.step ?? { ...second.step, ask }],
            card: { options: challenge.alt, toyPrompt: ask },
          },
          solution: {
            mechanic,
            rules: [],
            explanation: challenge.win,
            card: {
              answer: challenge.right,
              reasons: challenge.enganos,
            },
          },
        },
      ],
    }
  },
)

export function createFaiscaFinancasIntermediarioManifest() {
  const key = 'educacao-financeira-faisca-intermediario'
  return ActivityManifestSchema.parse({
    schemaVersion: 1,
    kind: 'library',
    sourceNamespace: FAISCA_FINANCAS_NAMESPACE,
    key,
    contentVersion: 3,
    library: {
      slug: key,
      title: 'Educação financeira • Faísca • Intermediário',
      description:
        'Moedinhas e escolhas. Oito paradas, dezesseis atividades e um baú para brincar de pagar, escolher, guardar e planejar. Cada jogo tem três rodadas.',
      curriculumFramework: null,
    },
    activities: PLANOS_FINANCEIROS.map(financasActivityEntry),
  })
}
