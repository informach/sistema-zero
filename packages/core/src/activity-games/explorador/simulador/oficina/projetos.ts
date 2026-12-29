import { dinheiro } from './negocio'
export type FaixaProjeto = 'inventor' | 'arquiteto' | 'realizador'
type Opcoes = [string, string, string]
type Desafio = {
  titulo: string
  pedido: string
  meta: string
  grupos: [string, string]
  opcoes: [Opcoes, Opcoes]
  testar: (a: number, b: number) => { dados: [string, string][]; recado: string }
}
const prototipos = [
  {
    titulo: 'Garrafa para o passeio',
    pedido: '“Preciso abrir a garrafa com uma mão e prender a alça na mochila.”',
    grupos: ['Abertura', 'Transporte'],
    opcoes: [
      ['Rosca', 'Botão', 'Rolha'],
      ['Presilha', 'Base larga', 'Suporte de mesa'],
    ],
    certa: [1, 0],
    dicas: [
      '“Precisei das duas mãos. Como posso abrir só com o polegar?”',
      '“Não consegui prender a garrafa na mochila.”',
    ],
    ok: '“Consegui prender na mochila e abrir com uma mão!”',
  },
  {
    titulo: 'Placa para a horta',
    pedido:
      '“Ainda estou aprendendo a ler. Quero reconhecer as plantas mesmo depois de uma chuva.”',
    grupos: ['Identificação', 'Material'],
    opcoes: [
      ['Nome escrito', 'Número', 'Desenho da planta'],
      ['Papel', 'Placa lavável', 'Papelão'],
    ],
    certa: [2, 1],
    dicas: [
      '“Preciso ver a forma da planta para reconhecer qual é.”',
      '“A chuva estragou a placa. Tente um material que resista à água.”',
    ],
    ok: '“Mesmo depois da chuva reconheci a planta pelo desenho!”',
  },
  {
    titulo: 'Estojo de viagem',
    pedido:
      '“Minhas canetas se misturam na mochila. Preciso guardar cada cor no seu lugar, sem deixar nada cair.”',
    grupos: ['Interior', 'Fechamento'],
    opcoes: [
      ['Divisórias', 'Bolso único', 'Fundo macio'],
      ['Sem tampa', 'Aba solta', 'Zíper'],
    ],
    certa: [0, 2],
    dicas: [
      '“As cores ainda estão misturadas. Como separar os grupos?”',
      '“Quando virei o estojo, as canetas caíram. Preciso fechar por completo.”',
    ],
    ok: '“As cores ficaram separadas e nenhuma caneta caiu!”',
  },
] as const
const lotes = [
  { n: 40, prazo: 2, receita: 300, minimo: 50, material: 3 },
  { n: 60, prazo: 2, receita: 425, minimo: 75, material: 3 },
  { n: 80, prazo: 2, receita: 650, minimo: 80, material: 4 },
]
const servicos = [
  {
    nome: 'Identidade visual',
    teto: 500,
    caixa: 80,
    antes: 180,
    depois: 150,
    lucro: 100,
    base: 400,
    maxEntrada: 25,
  },
  {
    nome: 'Fotos de produtos',
    teto: 800,
    caixa: 100,
    antes: 410,
    depois: 160,
    lucro: 140,
    base: 600,
    maxEntrada: 50,
  },
  {
    nome: 'Catálogo digital',
    teto: 1200,
    caixa: 200,
    antes: 480,
    depois: 390,
    lucro: 260,
    base: 1000,
    maxEntrada: 25,
  },
]
export function desafio(f: FaixaProjeto, dia: number): Desafio {
  if (f === 'inventor') {
    const t = prototipos[dia]!
    return {
      titulo: t.titulo,
      pedido: t.pedido,
      meta: 'Teste as duas partes e resolva as duas necessidades da pessoa.',
      grupos: [...t.grupos],
      opcoes: [[...t.opcoes[0]], [...t.opcoes[1]]],
      testar: (a, b) => {
        const x = a === t.certa[0],
          y = b === t.certa[1]
        return {
          dados: [
            [t.grupos[0], x ? 'Funcionou' : 'Rever'],
            [t.grupos[1], y ? 'Funcionou' : 'Rever'],
          ],
          recado: !x ? t.dicas[0] : !y ? t.dicas[1] : '',
        }
      },
    }
  }
  if (f === 'arquiteto') {
    const { n, prazo, receita, minimo, material } = lotes[dia]!
    return {
      titulo: ['Papelaria da praça', 'Feira do livro', 'Encontro de artes'][dia]!,
      pedido: `Entregue ${n} cadernos em até ${prazo} dias por ${dinheiro(receita)}. A equipe recebe por dia de trabalho.`,
      meta: `Cumpra o prazo e obtenha pelo menos ${dinheiro(minimo)} de lucro.`,
      grupos: ['Fornecedor por caderno', 'Equipe por dia'],
      opcoes: [
        [
          `Regional · ${dinheiro(material)}`,
          `Local · ${dinheiro(material + 1)}`,
          `Expresso · ${dinheiro(material + 2)}`,
        ],
        ['20 unidades · R$ 35', '30 unidades · R$ 55', '40 unidades · R$ 85'],
      ],
      testar: (a, b) => {
        const dias = Math.ceil(n / [20, 30, 40][b]!),
          tempo = dias + (a === 0 ? 1 : 0)
        const custo = n * (material + a) + dias * [35, 55, 85][b]!
        const lucro = receita - custo
        return {
          dados: [
            ['Prazo total', `${tempo} dias`],
            ['Custo total', dinheiro(custo)],
            ['Lucro previsto', dinheiro(lucro)],
          ],
          recado:
            tempo > prazo
              ? 'A entrega atrasaria. Some o prazo do fornecedor aos dias de produção. Teste outra equipe ou entrega imediata.'
              : lucro < minimo
                ? 'O prazo está certo, mas os custos estão altos. Compare o custo da equipe com os dias necessários.'
                : '',
        }
      },
    }
  }
  const { nome, teto, caixa, antes, depois, lucro, base, maxEntrada } = servicos[dia]!
  return {
    titulo: nome,
    pedido: `O cliente aceita até ${dinheiro(teto)} e pode adiantar até ${maxEntrada}%. Você tem ${dinheiro(caixa)} em caixa. Os custos são ${dinheiro(antes)} no início e ${dinheiro(depois)} na entrega.`,
    meta: `Cubra os gastos iniciais e tenha lucro de pelo menos ${dinheiro(lucro)}. O restante do preço será pago na entrega.`,
    grupos: ['Preço do serviço', 'Entrada na assinatura'],
    opcoes: [
      [dinheiro(base), dinheiro(base + 100), dinheiro(base + 200)],
      ['Sem entrada', '25%', '50%'],
    ],
    testar: (a, b) => {
      const preco = base + 100 * a,
        entrada = (preco * b) / 4,
        saldo = caixa + entrada - antes,
        resultado = preco - antes - depois
      return {
        dados: [
          ['Entrada', dinheiro(entrada)],
          ['Caixa após o início', dinheiro(saldo)],
          ['Lucro previsto', dinheiro(resultado)],
        ],
        recado:
          preco > teto
            ? 'O valor supera o limite do cliente. Reveja o preço.'
            : b * 25 > maxEntrada
              ? 'O cliente não consegue adiantar essa porcentagem. Reduza a entrada.'
              : saldo < 0
                ? 'Falta dinheiro para começar. Negocie a entrada dentro do limite do cliente.'
                : resultado < lucro
                  ? 'A margem está baixa. Desconte do preço os gastos das duas etapas.'
                  : '',
      }
    },
  }
}
export const opiniao = (dia: number) => prototipos[dia]!.ok
