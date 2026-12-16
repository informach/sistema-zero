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
  first: Rodada & { steps: EtapaDoPlano[]; rules: { accepted: number[][]; hint: string }[] }
  second: Rodada & { step: EtapaDoPlano; accepted: number[][]; context: string }
  challenge: Rodada & {
    step: EtapaDoPlano | null
    ask: string
    alt: FaiscaCardOption[]
    right: number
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
      hint: 'Compare as bolinhas dos preços com as moedas da carteira.',
      win: 'O lanche coube na carteira!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [{ icon: 'carteira', value: 4 }],
        ask: 'Que cesta tem fruta e doce e deixa uma moeda?',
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
        ask: 'Qual fruta cabe com o bolo se usarmos as quatro moedas?',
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
            speech: 'A maçã usa uma moeda e o bolo usa as outras três.',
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
      ask: 'Qual fruta cabe com o bolo se usarmos as quatro moedas?',
      alt: [
        { kind: 'compra', label: 'Banana', pieces: [{ icon: 'banana' }] },
        { kind: 'compra', label: 'Maçã', pieces: [{ icon: 'maca' }] },
        { kind: 'compra', label: 'Sorvete', pieces: [{ icon: 'sorvete' }] },
        { kind: 'compra', label: 'Bolo', pieces: [{ icon: 'bolo' }] },
        { kind: 'compra', label: 'Pão', pieces: [{ icon: 'pao' }] },
      ],
      right: 1,
      hint: 'O bolo custa três. Qual das frutas custa uma?',
      win: 'Só a maçã custa uma moeda e completa a compra.',
    },
  },
  // Duas para a viagem
  {
    key: 'olitef-faisca-intermediario-autoral-orcamento',
    lesson: 'olitef-faisca-fundamentos-a02-p02',
    slug: 'autoral-orcamento',
    objective: 'Indicar o que saiu e o que ficou numa pequena coleção.',
    first: {
      steps: [
        {
          mode: 'dividir',
          ask: 'Antes do lanche, separe duas moedas para a viagem.',
          scene: [],
          options: [
            {
              pieces: [{ icon: 'carrinho', value: 2 }],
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
          scene: [{ icon: 'carrinho', value: 2 }],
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
        { accepted: [[2]], hint: 'Das cinco moedas, leve duas para o carro.' },
        { accepted: [[0, 2]], hint: 'Compare o preço de uma fruta e de um doce com o que ficou.' },
      ],
      hint: 'Das cinco moedas, leve duas para o carro.',
      win: 'Duas para a viagem. As três que ficaram pagaram o lanche!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'carteira', value: 5 },
          { icon: 'carrinho', value: 3 },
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
      win: 'O lanche coube nas duas moedas que ficaram depois da passagem.',
      context: 'A passagem mudou. Agora custa três moedas.',
    },
    challenge: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'carteira', value: 5 },
          { icon: 'carrinho', value: 3 },
        ],
        ask: 'Se levar só uma maçã de uma moeda e pagar a viagem, quantas sobram?',
        options: [
          {
            pieces: [{ icon: 'maca', value: 1 }],
            label: 'A',
            effect: 'Sobra 1',
            speech: 'Das cinco, três vão para o carro e uma para a maçã.',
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
      ask: 'Se levar só uma maçã de uma moeda e pagar a viagem, quantas sobram?',
      alt: [
        { kind: 'numero', value: 0 },
        { kind: 'numero', value: 1 },
        { kind: 'numero', value: 2 },
        { kind: 'numero', value: 3 },
        { kind: 'numero', value: 4 },
      ],
      right: 1,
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
              speech: 'A conta está vazia. Passe duas moedas da carteira para a conta.',
            },
          ],
        },
        {
          mode: 'dividir',
          ask: 'Passe duas moedas da carteira para a conta.',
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
      win: 'O cartão usou as duas moedas que você colocou!',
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
      context: 'O novo suco custa três. Já há uma moeda na conta.',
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
      steps: [
        {
          mode: 'escolha',
          ask: 'O que protege a Lia da chuva?',
          scene: [{ icon: 'lia' }, { icon: 'guardachuva' }, { icon: 'carteira', value: 4 }],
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
          ask: 'Lia já tem capa e guardou para brincar. O que comprar?',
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
        { accepted: [[0]], hint: 'O brinquedo não protege da chuva. O que vestir?' },
        { accepted: [[1]], hint: 'Já temos capa. Veja o brinquedo que cabe nas moedas guardadas.' },
      ],
      hint: 'Veja se ela já tem uma capa.',
      win: 'No primeiro passeio, Lia se protegeu. No outro, comprou a bola!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'carteira', value: 4 },
          { icon: 'carrinho', value: 1 },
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
      hint: 'Confira a proteção e a moeda da volta.',
      win: 'Lia ficou protegida e ainda pode voltar para casa!',
      context: 'Lia ainda não tem capa. Ela precisa de uma moeda para voltar.',
    },
    challenge: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'protegida' },
          { icon: 'carteira', value: 4 },
          { icon: 'carrinho', value: 1 },
        ],
        ask: 'Se Lia já tiver capa, o que pode comprar para brincar e ainda pagar a volta?',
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
            speech: 'A capa custa quatro. E Lia já está protegida.',
          },
          {
            pieces: [{ icon: 'guardachuva', value: 3 }],
            label: 'C',
            effect: 'Sobra 0',
            speech: 'Três para o guarda-chuva e uma para voltar. Faltou o brinquedo.',
          },
        ],
      },
      ask: 'Se Lia já tiver capa, o que pode comprar para brincar e ainda pagar a volta?',
      alt: [
        { kind: 'compra', label: 'Capa', pieces: [{ icon: 'capa' }] },
        { kind: 'compra', label: 'Guarda-chuva', pieces: [{ icon: 'guardachuva' }] },
        { kind: 'compra', label: 'Bola', pieces: [{ icon: 'bola' }] },
        { kind: 'compra', label: 'Passagem', pieces: [{ icon: 'carrinho' }] },
        { kind: 'compra', label: 'Carteira', pieces: [{ icon: 'carteira' }] },
      ],
      right: 2,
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
                { icon: 'carrinho', value: 2 },
              ],
              label: 'Verde',
              effect: 'Sobra 1',
              speech: 'Sobra 1',
            },
            {
              pieces: [
                { icon: 'suco', value: 4 },
                { icon: 'carrinho', value: 0 },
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
              { icon: 'carrinho', value: 1 },
            ],
            label: 'Verde',
            effect: 'Sobram 2',
            speech: 'Na verde, três mais uma. Sobram duas.',
          },
          {
            pieces: [
              { icon: 'suco', value: 2 },
              { icon: 'carrinho', value: 3 },
            ],
            label: 'Azul',
            effect: 'Sobra 1',
            speech: 'Na azul, duas mais três. Sobra uma.',
          },
          {
            pieces: [
              { icon: 'suco', value: 5 },
              { icon: 'carrinho', value: 1 },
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
      ask: 'Na barraca azul, quantas moedas vão para o suco e a entrega juntos?',
      alt: [
        { kind: 'numero', value: 2 },
        { kind: 'numero', value: 3 },
        { kind: 'numero', value: 4 },
        { kind: 'numero', value: 5 },
        { kind: 'numero', value: 6 },
      ],
      right: 3,
      hint: 'Na azul o suco custa duas. O carro leva mais três.',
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
      steps: [
        {
          mode: 'comparar',
          ask: 'Queremos uma maçã. Onde sobra mais?',
          scene: [{ icon: 'carteira', value: 6 }],
          options: [
            {
              pieces: [
                { icon: 'maca', value: 2 },
                { icon: 'maca', value: 2 },
                { icon: 'carrinho', value: 1 },
              ],
              label: 'Verde',
              effect: 'Sobra 1',
              speech: 'Sobra 1',
            },
            {
              pieces: [
                { icon: 'maca', value: 3 },
                { icon: 'carrinho', value: 0 },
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
                { icon: 'maca', value: 2 },
                { icon: 'maca', value: 2 },
                { icon: 'carrinho', value: 1 },
              ],
              label: 'Verde',
              effect: 'Sobra 1',
              speech: 'Sobra 1',
            },
            {
              pieces: [
                { icon: 'maca', value: 3 },
                { icon: 'maca', value: 3 },
                { icon: 'carrinho', value: 0 },
              ],
              label: 'Azul',
              effect: 'Sobra 0',
              speech: 'Sobra 0',
            },
          ],
        },
      ],
      rules: [
        { accepted: [[1]], hint: 'Conte a entrega também. Onde sobra mais?' },
        { accepted: [[0]], hint: 'Conte a entrega também. Onde sobra mais?' },
      ],
      hint: 'Veja quantos pacotes são precisos. Conte a entrega também.',
      win: 'Uma maçã saiu mais em conta na azul. Duas, na verde!',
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
            speech: 'Três por cinco. Sobra uma moeda.',
          },
        ],
      },
      accepted: [[2]],
      hint: 'Veja primeiro se há três maçãs. Depois compare os preços.',
      win: 'Três amigos, três maçãs e uma moeda livre!',
      context: 'Agora precisamos de três maçãs para três amigos.',
    },
    challenge: {
      step: null,
      ask: 'Se comprar o grupo de três mais barato, quanto sobra das seis moedas?',
      alt: [
        { kind: 'numero', value: 0 },
        { kind: 'numero', value: 2 },
        { kind: 'numero', value: 3 },
        { kind: 'numero', value: 1 },
        { kind: 'numero', value: 4 },
      ],
      right: 3,
      hint: 'Olhe o grupo com três maçãs e uma delas por uma moeda.',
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
      steps: [
        {
          mode: 'prever',
          ask: 'Quantas moedas faltam? Mostre antes de guardar.',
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
          ask: 'Guarde as moedas que faltam.',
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
          hint: 'Cada espaço vazio precisa de uma moeda. Quantos espaços você vê?',
        },
        { accepted: [[2]], hint: 'Use as moedas da carteira para preencher os espaços.' },
      ],
      hint: 'Cada espaço vazio precisa de uma moeda. Quantos espaços você vê?',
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
      win: 'A meta da bola ficou completa. Cada moeda contou!',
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
          hint: 'O bolo deixa só uma para a pipa. Experimente um lanche mais barato.',
        },
      ],
      hint: 'Separe duas para amanhã. O lanche precisa caber no que sobrou.',
      win: 'As duas moedas da carteira agora estão no cofrinho. A pipa de amanhã está garantida!',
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
      hint: 'Compare a sobra com as três moedas da pipa.',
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
        ask: 'Qual lanche deixa uma moeda livre depois de pagar a pipa de três?',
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
      ask: 'Qual lanche deixa uma moeda livre depois de pagar a pipa de três?',
      alt: [
        { kind: 'compra', label: 'Pão', pieces: [{ icon: 'pao' }] },
        { kind: 'compra', label: 'Maçã', pieces: [{ icon: 'maca' }] },
        { kind: 'compra', label: 'Bolo', pieces: [{ icon: 'bolo' }] },
        { kind: 'compra', label: 'Pipa', pieces: [{ icon: 'pipa' }] },
        { kind: 'compra', label: 'Carteira', pieces: [{ icon: 'carteira' }] },
      ],
      right: 1,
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
        { accepted: [[0]], hint: 'Conte só as moedas que ficaram na carteira.' },
        {
          accepted: [[3, 2]],
          hint: 'Complete as bolinhas de cada destino. Depois, veja o que ficou livre.',
        },
        { accepted: [[0]], hint: 'Conte só as moedas que ficaram na carteira.' },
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
      win: 'Os dois planos deram certo e uma moeda ficou livre!',
      context: 'Agora há seis moedas. Queremos suco, pipa e uma moeda livre.',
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
              speech: 'Caixa A',
            },
            {
              pieces: [
                { icon: 'bau', value: 4 },
                { icon: 'dia', value: 4 },
              ],
              label: 'Caixa B',
              effect: 'Caixa B',
              speech: 'Caixa B',
            },
            {
              pieces: [{ icon: 'dia', value: 5 }],
              label: 'Os dois',
              effect: 'Os dois?',
              speech: 'Os dois?',
            },
          ],
        },
      ],
      rules: [
        { accepted: [[0]], hint: 'Essa caixa ainda está fechada. Veja o dia da festa.' },
        { accepted: [[2]], hint: 'Já passou o dia de abrir as duas caixas. E agora?' },
      ],
      hint: 'Mais moedas ajudam se a caixa ainda estiver fechada?',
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
      hint: 'Olhe o dia de abrir e conte as moedas da caixa.',
      win: 'O bolo está garantido! Você conferiu o valor e a data.',
      context: 'A festa será no dia três. O bolo custa quatro moedas.',
    },
    challenge: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'bolo', value: 4 },
          { icon: 'dia', value: 5 },
        ],
        ask: 'Se a festa for no dia cinco, quantas caixas terão as quatro moedas ou mais?',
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
            speech: 'Agora a do dia quatro já abriu. Cinco pagam o bolo.',
          },
          {
            pieces: [
              { icon: 'bau', value: 4 },
              { icon: 'dia', value: 2 },
            ],
            label: 'C',
            effect: 'A tempo',
            speech: 'Esta abriu no dia dois e tem as quatro do bolo.',
          },
        ],
      },
      ask: 'Se a festa for no dia cinco, quantas caixas terão as quatro moedas ou mais?',
      alt: [
        { kind: 'numero', value: 0 },
        { kind: 'numero', value: 1 },
        { kind: 'numero', value: 2 },
        { kind: 'numero', value: 3 },
        { kind: 'numero', value: 4 },
      ],
      right: 2,
      hint: 'No dia cinco todas abrem. Quais têm pelo menos quatro?',
      win: 'As caixas com quatro e cinco moedas servem. São duas.',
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
      hint: 'Vire os dois cartões para ver quantas moedas voltam.',
      win: 'Você conferiu o dia e o combinado!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'carrinho', value: 3 },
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
      hint: 'Cheque as moedas e depois a data. O próprio dia vale.',
      win: 'As três voltam bem no dia do passeio!',
      context: 'Agora o passeio será no dia três. Você guardou três moedas.',
    },
    challenge: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'carrinho', value: 3 },
          { icon: 'dia', value: 2 },
        ],
        ask: 'No dia dois, quantos combinados já terão devolvido as três moedas?',
        options: [
          {
            pieces: [
              { icon: 'emprestimo', value: 3 },
              { icon: 'dia', value: 4 },
            ],
            label: 'A',
            effect: 'Depois',
            speech: 'Voltam três só no dia quatro.',
          },
          {
            pieces: [
              { icon: 'emprestimo', value: 2 },
              { icon: 'dia', value: 1 },
            ],
            label: 'B',
            effect: 'Falta 1',
            speech: 'Voltam duas no dia um. Falta uma.',
          },
          {
            pieces: [
              { icon: 'emprestimo', value: 3 },
              { icon: 'dia', value: 3 },
            ],
            label: 'C',
            effect: 'Depois',
            speech: 'No dia dois, as três ainda não voltaram.',
          },
        ],
      },
      ask: 'No dia dois, quantos combinados já terão devolvido as três moedas?',
      alt: [
        { kind: 'numero', value: 0 },
        { kind: 'numero', value: 1 },
        { kind: 'numero', value: 2 },
        { kind: 'numero', value: 3 },
        { kind: 'numero', value: 4 },
      ],
      right: 0,
      hint: 'Só um devolve antes do dia dois. Ele devolve as três?',
      win: 'Nenhum. O único que chega antes devolve só duas.',
    },
  },
  // O combinado
  {
    key: 'olitef-faisca-intermediario-autoral-renda-fixa',
    lesson: 'olitef-faisca-fundamentos-a05-p01',
    slug: 'autoral-renda-fixa',
    objective: 'Reconhecer que um empréstimo tem um combinado a conhecer.',
    first: {
      steps: [
        {
          mode: 'escolha',
          ask: 'A feira é no dia três. Qual combinado serve?',
          scene: [
            { icon: 'bolsa', value: 2 },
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
          ask: 'A feira mudou para o dia cinco. Quais combinados servem?',
          scene: [
            { icon: 'bolsa', value: 2 },
            { icon: 'dia', value: 5 },
          ],
          options: [
            {
              pieces: [
                { icon: 'emprestimo', value: 2 },
                { icon: 'dia', value: 4 },
              ],
              label: 'A',
              effect: 'A',
              speech: 'A',
            },
            {
              pieces: [
                { icon: 'emprestimo', value: 2 },
                { icon: 'dia', value: 2 },
              ],
              label: 'B',
              effect: 'B',
              speech: 'B',
            },
            {
              pieces: [{ icon: 'dia', value: 5 }],
              label: 'Os dois',
              effect: 'Os dois?',
              speech: 'Os dois?',
            },
          ],
        },
      ],
      rules: [
        { accepted: [[1]], hint: 'O dinheiro voltaria depois da feira. Tente outro dia.' },
        { accepted: [[2]], hint: 'Esse serve. Veja se o outro também serve agora.' },
      ],
      hint: 'Confira o dia de devolver. O valor é o mesmo.',
      win: 'Com a feira no dia cinco, os dois combinados servem!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'bolsa', value: 2 },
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
            speech: 'Voltam duas no dia da feira. Lia precisa antes.',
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
      win: 'Lia vai receber as duas antes da feira!',
      context: 'A feira é no dia quatro. Lia precisa de duas moedas de volta.',
    },
    challenge: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'bolsa', value: 2 },
          { icon: 'dia', value: 4 },
        ],
        ask: 'Se Lia puder receber as duas até o dia quatro, quantos combinados servem?',
        options: [
          {
            pieces: [
              { icon: 'emprestimo', value: 2 },
              { icon: 'dia', value: 4 },
            ],
            label: 'A',
            effect: 'No dia',
            speech: 'As duas chegam no dia quatro. Agora serve!',
          },
          {
            pieces: [
              { icon: 'emprestimo', value: 2 },
              { icon: 'dia', value: 3 },
            ],
            label: 'B',
            effect: 'Antes',
            speech: 'As duas chegam no dia três. Serve também!',
          },
          {
            pieces: [
              { icon: 'emprestimo', value: 1 },
              { icon: 'dia', value: 2 },
            ],
            label: 'C',
            effect: 'Falta 1',
            speech: 'Chega uma no dia dois. E a outra?',
          },
        ],
      },
      ask: 'Se Lia puder receber as duas até o dia quatro, quantos combinados servem?',
      alt: [
        { kind: 'numero', value: 1 },
        { kind: 'numero', value: 3 },
        { kind: 'numero', value: 0 },
        { kind: 'numero', value: 4 },
        { kind: 'numero', value: 2 },
      ],
      right: 4,
      hint: 'Veja quais devolvem duas até o dia quatro.',
      win: 'Dia três e dia quatro servem. São dois combinados.',
    },
  },
  // Para onde vai?
  {
    key: 'olitef-faisca-intermediario-autoral-titulos-publicos',
    lesson: 'olitef-faisca-fundamentos-a05-p02',
    slug: 'autoral-titulos-publicos',
    objective: 'Identificar quem recebeu um empréstimo no desenho de um título público.',
    first: {
      steps: [
        {
          mode: 'transferir',
          ask: 'Leve a moeda de Lia até quem recebe o empréstimo.',
          scene: [{ icon: 'moeda' }],
          options: [
            {
              pieces: [{ icon: 'cofrinho' }],
              label: 'Em casa',
              effect: 'Em casa',
              speech: 'A moeda ficou em casa. Quem recebe o empréstimo?',
            },
            {
              pieces: [{ icon: 'governo' }],
              label: 'Governo',
              effect: 'Governo',
              speech: 'O governo recebeu a moeda emprestada de Lia.',
            },
          ],
        },
        {
          mode: 'escolha',
          ask: 'Quem combinou devolver a moeda para Lia?',
          scene: [{ icon: 'lia' }, { icon: 'moeda' }, { icon: 'governo' }],
          options: [
            { pieces: [{ icon: 'lia' }], label: 'Lia', effect: 'Lia', speech: 'Lia' },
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
        { accepted: [[1]], hint: 'Em casa, Lia só guardou a moeda. Tente emprestar ao governo.' },
        { accepted: [[1]], hint: 'A moeda saiu de Lia. Quem recebeu e prometeu devolver?' },
      ],
      hint: 'O cofrinho guarda. Quem recebe e combina devolver?',
      win: 'Lia emprestou ao governo. O governo se comprometeu a devolver.',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [{ icon: 'lia' }, { icon: 'emprestimo' }, { icon: 'governo' }],
        ask: 'Qual caminho mostra a devolução para Lia?',
        options: [
          {
            pieces: [{ icon: 'lia' }, { icon: 'governo' }],
            label: 'A',
            effect: 'Empréstimo',
            speech: 'De Lia para o governo foi o empréstimo.',
          },
          {
            pieces: [{ icon: 'governo' }, { icon: 'lia' }],
            label: 'B',
            effect: 'Devolução',
            speech: 'Do governo para Lia é a devolução.',
          },
          {
            pieces: [{ icon: 'lia' }, { icon: 'cofrinho' }],
            label: 'C',
            effect: 'Reserva',
            speech: 'De Lia para o cofrinho é guardar em casa.',
          },
        ],
      },
      accepted: [[1]],
      hint: 'Lia emprestou. Na volta a moeda chega a ela.',
      win: 'Na devolução a moeda faz o caminho de volta.',
      context: 'Agora chegou o dia de devolver o empréstimo do título público.',
    },
    challenge: {
      step: null,
      ask: 'Lia comprou um título público. Quem assumiu o compromisso de devolver?',
      alt: [
        { kind: 'compra', label: 'Lia', pieces: [{ icon: 'lia' }] },
        { kind: 'compra', label: 'Bolsa', pieces: [{ icon: 'bolsa' }] },
        { kind: 'compra', label: 'Governo', pieces: [{ icon: 'governo' }] },
        { kind: 'compra', label: 'Cofrinho', pieces: [{ icon: 'cofrinho' }] },
        { kind: 'compra', label: 'Léo', pieces: [{ icon: 'leo' }] },
      ],
      right: 2,
      hint: 'Siga a seta da devolução até descobrir de onde a moeda sai.',
      win: 'O governo recebeu o empréstimo de Lia e combinou devolver.',
    },
  },
  // Sobe ou desce?
  {
    key: 'olitef-faisca-intermediario-autoral-acoes',
    lesson: 'olitef-faisca-fundamentos-a06-p01',
    slug: 'autoral-acoes',
    objective: 'Perceber que o valor de uma participação pode aumentar ou diminuir.',
    first: {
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
            { pieces: [{ icon: 'acao' }], label: 'Sim', effect: 'Sim', speech: 'Sim' },
            { pieces: [{ icon: 'acao' }], label: 'Não', effect: 'Não', speech: 'Não' },
          ],
        },
      ],
      rules: [
        { accepted: [[0], [1]], hint: 'Compare cada resultado com as cinco moedas do começo.' },
        { accepted: [[1]], hint: 'Olhe o caminho em que o valor caiu.' },
      ],
      hint: 'Compare cada resultado com as cinco moedas do começo.',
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
      ask: 'Se a ação valia cinco ontem, qual preço mostra uma queda de uma moeda?',
      alt: [
        { kind: 'numero', value: 2 },
        { kind: 'numero', value: 3 },
        { kind: 'numero', value: 4 },
        { kind: 'numero', value: 5 },
        { kind: 'numero', value: 6 },
      ],
      right: 2,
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
      steps: [
        {
          mode: 'transferir',
          ask: 'Leve a ação de Lia para a bolsa.',
          scene: [{ icon: 'acao' }],
          options: [
            {
              pieces: [{ icon: 'governo' }],
              label: 'Governo',
              effect: 'Governo',
              speech: 'O governo não é a bolsa. Experimente o outro lugar.',
            },
            {
              pieces: [{ icon: 'bolsa' }],
              label: 'Bolsa',
              effect: 'Bolsa',
              speech: 'Lia colocou sua ação à venda na bolsa.',
            },
          ],
        },
        {
          mode: 'escolha',
          ask: 'Lia recebeu cinco moedas. Quem comprou a ação?',
          scene: [{ icon: 'lia', value: 5 }, { icon: 'leo' }],
          options: [
            { pieces: [{ icon: 'lia' }], label: 'Lia', effect: 'Lia', speech: 'Lia' },
            { pieces: [{ icon: 'leo' }], label: 'Léo', effect: 'Léo', speech: 'Léo' },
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
            { pieces: [{ icon: 'acao' }], label: 'Sim', effect: 'Sim', speech: 'Sim' },
            { pieces: [{ icon: 'acao' }], label: 'Não', effect: 'Não', speech: 'Não' },
          ],
        },
      ],
      rules: [
        { accepted: [[1]], hint: 'Mova o cartão da ação. A bolsa é o lugar da troca.' },
        { accepted: [[1]], hint: 'Quem comprou ficou com a ação. Toque em outro dia.' },
        { accepted: [[1]], hint: 'Na troca valia cinco. Depois, quatro. Veja o que aconteceu.' },
      ],
      hint: 'Mova o cartão da ação. A bolsa é o lugar da troca.',
      win: 'A bolsa organizou a troca. O preço ainda pôde cair!',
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
            speech: 'Léo pagou cinco e ficou com a ação.',
          },
          {
            pieces: [{ icon: 'lia' }],
            label: 'B',
            effect: 'Vendeu',
            speech: 'Lia vendeu a ação e recebeu cinco.',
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
      hint: 'Quem comprou a pequena parte da loja?',
      win: 'Lia ficou com as moedas e Léo ficou com a ação.',
      context: 'Léo comprou uma ação de Lia na bolsa por cinco moedas.',
    },
    challenge: {
      step: {
        mode: 'comparar',
        scene: [{ icon: 'lia' }, { icon: 'acao', value: 4 }, { icon: 'leo' }],
        ask: 'Léo comprou a ação de Lia. Se ela cair para quatro, quem terá essa ação?',
        options: [
          {
            pieces: [{ icon: 'leo' }],
            label: 'A',
            effect: 'Tem a ação',
            speech: 'Quem comprou ficou com a ação, que caiu para quatro.',
          },
          {
            pieces: [{ icon: 'lia' }],
            label: 'B',
            effect: 'Recebeu 5',
            speech: 'Lia já tinha vendido por cinco.',
          },
          {
            pieces: [{ icon: 'bolsa' }],
            label: 'C',
            effect: 'Lugar da troca',
            speech: 'A bolsa é o lugar da troca.',
          },
        ],
      },
      ask: 'Léo comprou a ação de Lia. Se ela cair para quatro, quem terá essa ação?',
      alt: [
        { kind: 'compra', label: 'Lia', pieces: [{ icon: 'lia' }] },
        { kind: 'compra', label: 'Governo', pieces: [{ icon: 'governo' }] },
        { kind: 'compra', label: 'Bolsa', pieces: [{ icon: 'bolsa' }] },
        { kind: 'compra', label: 'Léo', pieces: [{ icon: 'leo' }] },
        { kind: 'compra', label: 'Cofrinho', pieces: [{ icon: 'cofrinho' }] },
      ],
      right: 3,
      hint: 'Quem comprou continua com a ação no outro dia.',
      win: 'Léo tem a ação. A parte dele agora vale uma moeda a menos.',
    },
  },
  // Dois combinados
  {
    key: 'olitef-faisca-intermediario-experiencia-contratos',
    lesson: 'olitef-faisca-fundamentos-a06-p01',
    slug: 'experiencia-contratos',
    objective: 'Uma dívida e uma participação criam relações diferentes; resultado não é promessa.',
    first: {
      steps: [
        {
          mode: 'escolha',
          ask: 'No empréstimo ou na ação? Qual tem compromisso de devolução?',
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
            { pieces: [{ icon: 'acao' }], label: 'Sim', effect: 'Sim', speech: 'Sim' },
            { pieces: [{ icon: 'acao' }], label: 'Não', effect: 'Não', speech: 'Não' },
          ],
        },
      ],
      rules: [
        { accepted: [[1]], hint: 'A ação representa uma parte da loja. Quem combinou devolver?' },
        { accepted: [[1]], hint: 'Um exemplo é só uma vez. O preço pode mudar de novo.' },
      ],
      hint: 'Emprestar tem combinado de devolução. Uma ação pode mudar de valor.',
      win: 'O empréstimo tem devolução combinada. O preço da ação pode mudar!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [{ icon: 'lia' }, { icon: 'bolsa' }],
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
            speech: 'Guardar em casa não dá uma parte da loja.',
          },
        ],
      },
      accepted: [[1]],
      hint: 'Procure a parte da loja que pode mudar de preço.',
      win: 'Agora Lia participa da loja. O valor dessa parte pode mudar.',
      context: 'Lia quer participar de uma loja e aceita que o valor mude.',
    },
    challenge: {
      step: null,
      ask: 'O que escolher para ter um compromisso de devolução?',
      alt: [
        { kind: 'compra', label: 'Cofrinho', pieces: [{ icon: 'cofrinho' }] },
        { kind: 'compra', label: 'Ação', pieces: [{ icon: 'acao' }] },
        { kind: 'compra', label: 'Moeda', pieces: [{ icon: 'moeda' }] },
        { kind: 'compra', label: 'Bolsa', pieces: [{ icon: 'bolsa' }] },
        { kind: 'compra', label: 'Empréstimo', pieces: [{ icon: 'emprestimo' }] },
      ],
      right: 4,
      hint: 'Pense no combinado de devolver, em vez de participar da loja.',
      win: 'No empréstimo se combina a devolução. Na ação o preço pode variar.',
    },
  },
  // Meu plano para o parque
  {
    key: 'olitef-faisca-intermediario-desafio-parque',
    slug: 'desafio-parque',
    objective: 'Rever o orçamento do passeio quando o preço muda.',
    first: {
      steps: [
        {
          mode: 'plano',
          ask: 'Escolha um brinquedo e um lanche com seis moedas.',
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
          ask: 'Os dois brinquedos ficaram uma moeda mais caros. Reveja seu plano.',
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
      hint: 'Compare as bolinhas. Qual brinquedo deixa mais moedas para o lanche?',
      win: 'O novo plano coube nas seis moedas. Você abriu o baú!',
    },
    second: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'carteira', value: 6 },
          { icon: 'ingresso', value: 1 },
        ],
        ask: 'Que plano leva brinquedo, lanche e ainda dá para entrar?',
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
      context: 'O parque tem ingresso. Agora precisamos reservar uma moeda para entrar.',
    },
    challenge: {
      step: {
        mode: 'comparar',
        scene: [
          { icon: 'carteira', value: 6 },
          { icon: 'ingresso', value: 1 },
        ],
        ask: 'Que plano com brinquedo e lanche deixa uma moeda livre depois da entrada?',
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
            speech: 'Bola, maçã e ingresso usam todas as moedas.',
          },
        ],
      },
      ask: 'Que plano com brinquedo e lanche deixa uma moeda livre depois da entrada?',
      alt: [
        { kind: 'compra', label: 'Bola e suco', pieces: [{ icon: 'bola' }, { icon: 'suco' }] },
        { kind: 'compra', label: 'Pipa e maçã', pieces: [{ icon: 'pipa' }, { icon: 'maca' }] },
        { kind: 'compra', label: 'Bola e maçã', pieces: [{ icon: 'bola' }, { icon: 'maca' }] },
        { kind: 'compra', label: 'Bola sem lanche', pieces: [{ icon: 'bola' }] },
        { kind: 'compra', label: 'Só o suco', pieces: [{ icon: 'suco' }] },
      ],
      right: 1,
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
          hints: [first.hint],
          config: { mechanic, steps: first.steps },
          solution: { mechanic, rules: first.rules, explanation: first.win },
        },
        {
          prompt: `${second.context} ${second.step.ask}`,
          hints: [second.hint],
          config: { mechanic, steps: [second.step] },
          solution: {
            mechanic,
            rules: [{ accepted: second.accepted, hint: second.hint }],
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
              reasons: challenge.alt.map((_, j) => (j === challenge.right ? '' : challenge.hint)),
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
