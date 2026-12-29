import { contexto, encomenda, proposta } from './cenarios'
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
    precisa: ['Abrir com uma mão', 'Prender na mochila'],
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
    precisa: ['Entender sem ler', 'Aguentar a chuva'],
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
    precisa: ['Separar cada cor', 'Guardar sem deixar cair'],
    dicas: [
      '“As cores ainda estão misturadas. Como separar os grupos?”',
      '“Quando virei o estojo, as canetas caíram. Preciso fechar por completo.”',
    ],
    ok: '“As cores ficaram separadas e nenhuma caneta caiu!”',
  },
] as const
/** As falas do pedido, uma por necessidade: no balão, cada uma na sua linha. */
const falasDosPrototipos: readonly (readonly [string, string])[] = [
  ['Preciso abrir a garrafa com uma mão e prender na mochila.', 'Escolha uma opção de cada grupo.'],
  ['Ainda estou aprendendo a ler.', 'Quero reconhecer as plantas mesmo depois da chuva.'],
  ['Minhas canetas se misturam na mochila.', 'Quero cada cor no seu lugar, sem nada cair.'],
]
const lotes = [
  { n: 40, prazo: 2, receita: 300, minimo: 50, material: 3 },
  { n: 60, prazo: 2, receita: 425, minimo: 75, material: 3 },
  { n: 80, prazo: 2, receita: 650, minimo: 80, material: 4 },
  { n: 48, prazo: 2, receita: 390, minimo: 75, material: 3, caixa: 310 },
  { n: 72, prazo: 2, receita: 630, minimo: 90, material: 4, caixa: 530 },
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
export function prototipo(dia: number) {
  if (dia < 3) return { ...prototipos[dia]!, falas: falasDosPrototipos[dia]! }
  const { aula, rodada, biblioteca } = contexto(dia)
  const [titulo, grupoA, grupoB] = modelos[aula - 1]!
  const a = (rodada + aula + Number(biblioteca)) % 3
  const b = (2 * rodada + Math.floor(aula / 2) + Number(biblioteca)) % 3
  const um = grupoA[1][a]!,
    dois = grupoB[1][b]!
  return {
    titulo,
    pedido: '“' + um[1] + ' ' + dois[1] + '”',
    grupos: [grupoA[0], grupoB[0]] as const,
    opcoes: [grupoA[1].map((o) => o[0]) as Opcoes, grupoB[1].map((o) => o[0]) as Opcoes] as const,
    certa: [a, b],
    precisa: [um[2], dois[2]] as const,
    falas: [um[1], dois[1]] as const,
    dicas: [
      'Ainda falta atender ao primeiro pedido. ' + um[1],
      'Revise a segunda escolha. ' + dois[1],
    ],
    ok: '“Agora funciona para mim!”',
  }
}
/** A capacidade de cada equipe por dia e o que ela recebe. */
export const equipes = [
  { faz: 20, recebe: 35 },
  { faz: 30, recebe: 55 },
  { faz: 40, recebe: 85 },
] as const
export function loteDoDia(dia: number) {
  const indice = dia < 0 ? 2 - dia : dia
  const lote: (typeof lotes)[number] = dia < 3 ? lotes[indice]! : encomenda(dia)
  const nome =
    dia >= 3
      ? 'Encomenda de cadernos'
      : [
          'Papelaria da praça',
          'Feira do livro',
          'Encontro de artes',
          'Clube de leitura',
          'Mostra de projetos',
        ][indice]!
  return { ...lote, nome, caixa: dia < 0 ? lote.caixa : undefined }
}
/** O material regional (`a` 0) gasta um dia para chegar. */
export function contaDoLote(lote: ReturnType<typeof loteDoDia>, a: number, b: number) {
  const equipeDoDia = equipes[b]!
  const dias = Math.ceil(lote.n / equipeDoDia.faz)
  const papel = lote.n * (lote.material + a)
  const equipe = dias * equipeDoDia.recebe
  const custo = papel + equipe
  return {
    dias,
    tempo: dias + (a === 0 ? 1 : 0),
    papel,
    equipe,
    custo,
    lucro: lote.receita - custo,
  }
}
export const servicoDoDia = (dia: number) => (dia < 3 ? servicos[dia]! : proposta(dia))
/** Preço (`a`: de R$ 100 em R$ 100) e entrada (`b`: de 25% em 25%). */
export function contaDoServico(p: ReturnType<typeof servicoDoDia>, a: number, b: number) {
  const preco = p.base + 100 * a
  const entrada = (preco * b) / 4
  return {
    preco,
    entrada,
    saldo: p.caixa + entrada - p.antes,
    resultado: preco - p.antes - p.depois,
  }
}
export function desafio(f: FaixaProjeto, dia: number): Desafio {
  if (f === 'inventor') {
    const t = prototipo(dia)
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
    const lote = loteDoDia(dia)
    const { n, prazo, receita, minimo, material, caixa } = lote
    return {
      titulo: lote.nome,
      pedido: `Entregue ${n} cadernos em até ${prazo} dias por ${dinheiro(receita)}. A equipe recebe por dia de trabalho.`,
      meta:
        `Cumpra o prazo e obtenha pelo menos ${dinheiro(minimo)} de lucro.` +
        (caixa ? ` Caixa disponível para produção: ${dinheiro(caixa)}.` : ''),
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
        const { tempo, papel, equipe, custo, lucro } = contaDoLote(lote, a, b)
        return {
          dados: [
            ['Prazo total', tempo === 1 ? '1 dia' : `${tempo} dias`],
            ['Material', dinheiro(papel)],
            ['Equipe', dinheiro(equipe)],
            ['Custo total', dinheiro(custo)],
            ['Lucro previsto', dinheiro(lucro)],
          ],
          recado:
            tempo > prazo
              ? 'A entrega atrasaria. Some o prazo do fornecedor aos dias de produção. Teste outra equipe ou entrega imediata.'
              : caixa && custo > caixa
                ? 'O caixa não cobre a produção. Teste outro fornecedor ou equipe.'
                : lucro < minimo
                  ? 'O prazo está certo, mas os custos estão altos. Compare o custo da equipe com os dias necessários.'
                  : '',
        }
      },
    }
  }
  const servico = servicoDoDia(dia)
  const { nome, teto, caixa, antes, depois, lucro, base, maxEntrada } = servico
  return {
    titulo: nome,
    pedido: `O cliente aceita até ${dinheiro(teto)} e ${maxEntrada ? `pode adiantar até ${maxEntrada}%` : 'só paga na entrega'}. Você tem ${dinheiro(caixa)} em caixa. Os custos são ${dinheiro(antes)} no início e ${dinheiro(depois)} na entrega.`,
    meta: `Cubra os gastos iniciais e tenha lucro de pelo menos ${dinheiro(lucro)}. O restante do preço será pago na entrega.`,
    grupos: ['Preço do serviço', 'Entrada na assinatura'],
    opcoes: [
      [dinheiro(base), dinheiro(base + 100), dinheiro(base + 200)],
      ['Sem entrada', '25%', '50%'],
    ],
    testar: (a, b) => {
      const { preco, entrada, saldo, resultado } = contaDoServico(servico, a, b)
      return {
        dados: [
          ['Entrada', dinheiro(entrada)],
          ['A receber na entrega', dinheiro(preco - entrada)],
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
export const opiniao = (dia: number) => prototipo(dia).ok

/** A peça, o que a pessoa diz e a mesma necessidade em poucas palavras. */
type Recurso = [string, string, string]
type Grupo = [string, [Recurso, Recurso, Recurso]]
const modelos: [string, Grupo, Grupo][] = [
  [
    'Mochila para todos',
    [
      'Transporte',
      [
        ['Rodinhas', 'Quero puxar a mochila no chão.', 'Puxar pelo chão'],
        ['Alças duplas', 'Preciso levar a mochila nas costas.', 'Levar nas costas'],
        ['Alça de mão', 'Vou carregar a mochila na mão.', 'Carregar na mão'],
      ],
    ],
    [
      'Proteção',
      [
        ['Capa de chuva', 'Meus livros não podem molhar.', 'Proteger da chuva'],
        ['Espuma', 'Preciso proteger um tablet contra batidas.', 'Proteger das batidas'],
        ['Faixa refletiva', 'Quero ser visto pelos carros à noite.', 'Aparecer à noite'],
      ],
    ],
  ],
  [
    'Aviso da biblioteca',
    [
      'Sinal',
      [
        ['Luz', 'Quero ver o aviso de longe, sem barulho.', 'Ver de longe, sem barulho'],
        ['Som', 'Quero ouvir o aviso sem olhar a tela.', 'Ouvir sem olhar a tela'],
        ['Vibração', 'Preciso sentir o aviso no pulso.', 'Sentir no pulso'],
      ],
    ],
    [
      'Quando avisar',
      [
        ['Na hora', 'Quero saber assim que o livro chegar.', 'Saber assim que chegar'],
        ['Um dia antes', 'Avise na véspera da devolução.', 'Lembrar na véspera'],
        ['No domingo', 'Quero um resumo no fim da semana.', 'Receber um resumo da semana'],
      ],
    ],
  ],
  [
    'Lancheira escolar',
    [
      'Divisão',
      [
        ['Dois potes', 'Vou separar o doce do salgado.', 'Separar doce e salgado'],
        ['Bandeja única', 'Quero espaço para um sanduíche grande.', 'Caber um sanduíche grande'],
        ['Três potes', 'Quero levar três frutas sem misturar.', 'Levar três frutas sem misturar'],
      ],
    ],
    [
      'Parte externa',
      [
        ['Térmica', 'Quero manter o suco gelado.', 'Manter o suco gelado'],
        ['Transparente', 'Preciso ver o lanche sem abrir.', 'Ver o lanche sem abrir'],
        ['Dobrável', 'Depois de comer, quero guardar tudo no bolso.', 'Guardar tudo no bolso'],
      ],
    ],
  ],
  [
    'Mapa da escola',
    [
      'Informação',
      [
        ['Relevo', 'Quero seguir a rota com os dedos.', 'Seguir a rota com os dedos'],
        ['Áudio', 'Preciso ouvir os nomes das salas.', 'Ouvir os nomes das salas'],
        ['Pictogramas', 'Quero desenhos para quem ainda não lê.', 'Entender sem ler'],
      ],
    ],
    [
      'Onde usar',
      [
        ['Painel fixo', 'O mapa deve ficar na parede da entrada.', 'Ficar na parede da entrada'],
        ['Folheto', 'Quero levar uma cópia de papel comigo.', 'Levar uma cópia de papel'],
        ['Aplicativo', 'Quero abrir o mapa no celular.', 'Abrir no celular'],
      ],
    ],
  ],
  [
    'Horta compartilhada',
    [
      'Irrigação',
      [
        [
          'Gotejamento',
          'A água deve cair aos poucos perto da raiz.',
          'Molhar aos poucos, perto da raiz',
        ],
        [
          'Chuveiro',
          'Quero molhar muitas folhas ao mesmo tempo.',
          'Molhar muitas folhas de uma vez',
        ],
        ['Regador', 'Quero controlar cada vaso com a mão.', 'Molhar um vaso de cada vez'],
      ],
    ],
    [
      'Identificação',
      [
        ['Foto', 'Quero ver a planta adulta.', 'Ver a planta adulta'],
        ['Nome em braile', 'Preciso ler pelo toque.', 'Ler pelo toque'],
        ['Gravação', 'Preciso ouvir como cuidar da planta.', 'Ouvir como cuidar'],
      ],
    ],
  ],
  [
    'Mostra de ciências',
    [
      'Formato',
      [
        ['Maquete', 'Quero pegar o modelo com as mãos.', 'Pegar com as mãos'],
        ['Animação', 'Quero ver as peças em movimento na tela.', 'Ver as peças em movimento'],
        ['Cartaz', 'Quero ler o resumo na parede.', 'Ler o resumo na parede'],
      ],
    ],
    [
      'Avaliação',
      [
        ['Urna', 'Quero deixar um bilhete em segredo.', 'Votar em segredo'],
        ['Entrevista', 'Quero conversar com a equipe.', 'Conversar com a equipe'],
        [
          'Votação por fichas',
          'Quero votar sem escrever nem falar.',
          'Votar sem escrever nem falar',
        ],
      ],
    ],
  ],
  [
    'Inscrições no torneio',
    [
      'Canal',
      [
        ['Telefone', 'Só consigo fazer uma ligação.', 'Resolver por ligação'],
        ['Balcão', 'Preciso de ajuda pessoalmente.', 'Ter ajuda pessoalmente'],
        ['Site', 'Quero me inscrever pela internet.', 'Fazer pela internet'],
      ],
    ],
    [
      'Confirmação',
      [
        ['SMS', 'Quero uma mensagem sem precisar de internet.', 'Receber mensagem sem internet'],
        ['E-mail', 'Quero receber um arquivo na minha caixa de entrada.', 'Receber um arquivo'],
        ['Cartão impresso', 'Preciso de um comprovante em papel.', 'Ter um comprovante em papel'],
      ],
    ],
  ],
  [
    'Feira de trocas',
    [
      'Organização',
      [
        ['Por cor', 'Quero encontrar todos os objetos verdes.', 'Achar tudo o que é verde'],
        [
          'Por função',
          'Quero juntar tudo que serve para pintar.',
          'Juntar o que serve para pintar',
        ],
        ['Por tamanho', 'Quero ver do menor para o maior.', 'Ver do menor para o maior'],
      ],
    ],
    [
      'Reutilização',
      [
        ['Refil', 'Quero repor apenas o conteúdo.', 'Repor só o conteúdo'],
        ['Reparo', 'Quero consertar uma peça quebrada.', 'Consertar o que quebrou'],
        ['Doação', 'Quero passar o objeto a alguém que precise.', 'Passar para quem precisa'],
      ],
    ],
  ],
  [
    'Bicicletário',
    [
      'Segurança',
      [
        ['Cadeado', 'Quero impedir que levem a bicicleta.', 'Impedir que levem a bicicleta'],
        ['Cobertura', 'Preciso proteger o banco da chuva.', 'Proteger o banco da chuva'],
        ['Iluminação', 'Quero enxergar o caminho à noite.', 'Enxergar o caminho à noite'],
      ],
    ],
    [
      'Vagas',
      [
        ['Contador', 'Só preciso saber quantas vagas restam.', 'Saber quantas vagas restam'],
        ['Mapa', 'Quero localizar a vaga livre.', 'Achar a vaga livre'],
        ['Reserva', 'Preciso garantir uma vaga para amanhã.', 'Garantir a vaga de amanhã'],
      ],
    ],
  ],
  [
    'Quiosque acessível',
    [
      'Atendimento',
      [
        ['Libras', 'Quero usar a língua brasileira de sinais.', 'Atender em Libras'],
        ['Leitura em voz alta', 'Quero escutar as opções.', 'Escutar as opções'],
        ['Letras grandes', 'Quero ler o menu sem forçar a vista.', 'Ler sem forçar a vista'],
      ],
    ],
    [
      'Retirada',
      [
        ['Entrega na mesa', 'Quero esperar sentado e receber aqui.', 'Receber na mesa'],
        ['Agendamento', 'Quero buscar em um horário marcado.', 'Buscar com hora marcada'],
        [
          'Armário com senha',
          'Vou retirar sozinho depois que o balcão fechar.',
          'Retirar com o balcão fechado',
        ],
      ],
    ],
  ],
]
