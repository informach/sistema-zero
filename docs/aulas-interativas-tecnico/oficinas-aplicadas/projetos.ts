import { type Faixa, montar } from '../computador/missao'
import { escrever } from '../computador/moldes'

type Area = 'digitacao' | 'empreendedorismo'
type Projeto = [
  nome: string,
  situacao: string,
  modelo: string,
  pergunta: string,
  adequada: string,
  alternativa: string,
  criterio: string,
]
type Sequencia = [Projeto, Projeto, Projeto]
type Autoria = Exclude<Faixa, 'faisca' | 'explorador'>

// O modelo é uma possibilidade privada. A pergunta verifica a decisão, não a redação.
const digitacao: Record<Autoria, Sequencia> = {
  construtor: [
    [
      'Etiqueta da horta',
      'Dê um nome de duas palavras ao canteiro de flores. Separe as palavras.',
      'flores azuis',
      'Qual etiqueta dá para ler como duas palavras?',
      'alface roxa',
      'alfaceroxa',
      'Uma batida na barra comprida separa as palavras.',
    ],
    [
      'Aviso na estufa',
      'Escreva uma pergunta sobre a rega. Comece com maiúscula e termine com o sinal de pergunta.',
      'A terra secou?',
      'Qual placa pede uma resposta?',
      'A planta cresceu?',
      'A planta cresceu.',
      'A voz pode subir no fim da pergunta. Na escrita, o sinal final dá essa pista.',
    ],
    [
      'Lista de colheita',
      'A cesta tem vinte e três frutas. Registre em algarismos e diga que frutas são.',
      '23 goiabas',
      'O que transforma doze em vinte e um?',
      'Inverter os dois algarismos',
      'Dar um espaço depois do número',
      'Leia primeiro a dezena e depois a unidade.',
    ],
  ],
  inventor: [
    [
      'Rótulo de uma peça',
      'Crie uma etiqueta com o nome da peça e o código F09. O zero faz parte do código.',
      'Lâmpada F09',
      'Uma ficha pede a letra B e os algarismos zero e seis. Qual código serve?',
      'B06',
      'BO6',
      'O desenho do zero parece um O. Confira a fileira da tecla que usou.',
    ],
    [
      'Leitura do medidor',
      'O sensor marcou sete vírgula dois metros. Escreva o nome da medida e o valor com a unidade abreviada.',
      'Distância de 7,2 m',
      'Qual registro vale setenta e cinco centímetros?',
      '0,75 m',
      '7,5 m',
      'Um metro tem cem centímetros. A posição da vírgula muda a distância.',
    ],
    [
      'O limite do alarme',
      'Escreva uma regra com o sinal de maior para avisar quando o nível passar de 80.',
      'Avisar se nível > 80',
      'Para avisar apenas abaixo de 12, qual expressão serve?',
      'valor < 12',
      'valor > 12',
      'A ponta do sinal fica do lado do menor valor. Teste com 11.',
    ],
  ],
  arquiteto: [
    [
      'Legenda em escala',
      'Escreva uma legenda com o nome de um espaço e sua largura de 180 centímetros em metros.',
      'Passagem de 1,80 m',
      'Qual cota representa 250 centímetros?',
      '2,50 m',
      '25,0 m',
      'A vírgula deve separar os metros dos centésimos de metro.',
    ],
    [
      'Conta com agrupamento',
      'Represente o custo de duas molduras iguais. Cada uma custa onze reais mais quatro de acabamento. Use asterisco e parênteses. Separe os sinais de cálculo dos números com espaços.',
      '2 * (11 + 4)',
      'Três pacotes têm cinco peças e duas reservas cada. Como agrupar?',
      '3 * (5 + 2)',
      '3 * 5 + 2',
      'O que está dentro do grupo se repete em cada pacote.',
    ],
    [
      'Revisão de uma regra',
      'Escreva a comparação que aceita pesos até 60, incluindo 60. Use o nome peso e deixe um espaço de cada lado do sinal.',
      'peso <= 60',
      'Em uma regra de entrada a partir de 14, qual teste inclui o próprio 14?',
      'idade >= 14',
      'idade > 14',
      'Teste o valor exato do limite, além dos dois vizinhos.',
    ],
  ],
  visionario: [
    [
      'Agenda sem ambiguidade',
      'Escreva o aviso de ensaio em 17 de junho às sete e meia da noite. Use dia, mês e relógio de 24 horas.',
      'Ensaio 17/06 às 19:30',
      'Quinze para as oito da noite corresponde a qual horário?',
      '19:45',
      '20:15',
      'Volte quinze minutos a partir das vinte horas.',
    ],
    [
      'Nota de custo',
      'Quatro cabos custam doze reais e cinquenta cada. Escreva uma linha com o custo total em reais e centavos.',
      'Cabos por R$ 50,00',
      'Um valor mudou de R$ 6,40 para R$ 64,00. O que houve?',
      'O valor ficou dez vezes maior',
      'Mudou só a apresentação',
      'Compare a posição dos algarismos em relação à vírgula.',
    ],
    [
      'Boletim de lotação',
      'Há 30 lugares livres entre 120 na Sala Norte. Escreva um aviso com o percentual livre e o nome da sala.',
      'Sala Norte com 25% livres.',
      'Em uma sala com 10 de 50 lugares ocupados, qual aviso é fiel?',
      '20% ocupados',
      '20% livres',
      'O rótulo deve descrever o grupo contado no numerador.',
    ],
  ],
  realizador: [
    [
      'Ficha de referência',
      'Proponha um nome de arquivo com o tipo de documento e o identificador 0008, separados por espaço. É um comprovante de teste. Mantenha todos os zeros.',
      'Comprovante de teste 0008',
      'Para conservar 0021 como identificador em uma planilha, qual tipo usar?',
      'Texto',
      'Número inteiro comum',
      'O código identifica um registro. Cada posição importa.',
    ],
    [
      'Revisão de agendamento',
      'Confirme uma retirada em 6 de abril às 13h05 por R$ 18,90. Mantenha data, hora e valor juntos.',
      'Retirada em 06/04 às 13:05 por R$ 18,90.',
      'O que representa as treze horas e cinco minutos?',
      '13:05',
      '13:50',
      'Leia os minutos como um grupo de dois algarismos.',
    ],
    [
      'Mensagem sem envio',
      'Redija uma pergunta curta para confirmar a entrega de um arquivo fictício. Não inclua dados pessoais.',
      'Você recebeu o arquivo de teste?',
      'A entrega ainda depende de resposta. Qual frase mantém a decisão aberta?',
      'Pode confirmar o recebimento?',
      'Recebimento confirmado.',
      'Uma pergunta pede informação. Uma declaração pode sugerir que a resposta já veio.',
    ],
  ],
}
const empreendedorismo: Record<Autoria, Sequencia> = {
  construtor: [
    [
      'Um lote de teste',
      'Nove pessoas gostaram dos cartões. Só três fizeram reserva. Escreva como começar sem encher o estoque.',
      'Começar com as três reservas.',
      'Qual pista ajuda mais a escolher o primeiro lote?',
      'Pedidos confirmados',
      'Elogios sem pedido',
      'Gostar de uma ideia e reservar uma unidade são decisões diferentes.',
    ],
    [
      'O custo escondido',
      'Uma lembrança custa quatro reais para fazer e um para embalar. Explique o que acontece ao vender por cinco.',
      'A venda só paga os gastos.',
      'Se a embalagem passar a dois reais e o preço ficar igual, o que ocorre?',
      'Falta um real por venda',
      'Sobra um real por venda',
      'Some tudo o que sai para entregar uma unidade. Compare com o valor recebido.',
    ],
    [
      'O que fazer com a sobra',
      'A banca preparou oito kits e vendeu seis. Os seis foram pagos na hora. Proponha um uso para os dois que ainda servem.',
      'Guardar para os próximos pedidos.',
      'O que já entrou no caixa?',
      'O valor dos seis vendidos e pagos à vista',
      'O preço dos oito preparados',
      'Um kit pronto ainda não é dinheiro recebido.',
    ],
  ],
  inventor: [
    [
      'Escuta antes da ideia',
      'O clube recebe pedidos de um aplicativo. O relato é “não sei se ainda há vagas”. Descreva o problema sem escolher tecnologia.',
      'Falta informação atual sobre as vagas.',
      'Qual pergunta traz uma experiência concreta?',
      'Como você descobriu a última vaga?',
      'Você adoraria um aplicativo novo?',
      'Evite sugerir a resposta. Procure o que aconteceu na última tentativa.',
    ],
    [
      'Protótipo acessível',
      'O mapa usa apenas cores. Descreva uma mudança que permita seguir a rota sem distinguir cores.',
      'Usar formas junto das cores.',
      'Que teste indica se o novo mapa ajudou?',
      'Ver quantas pessoas chegam sem ajuda',
      'Contar quantas cores foram usadas',
      'Meça o que o público precisa conseguir fazer.',
    ],
    [
      'Uma ideia que continua',
      'A oficina de conserto para quando uma pessoa falta. Proponha uma forma de passar a tarefa adiante.',
      'Criar um roteiro de teste das peças.',
      'Qual evidência mostra que o plano funciona?',
      'Outra pessoa conclui com as instruções',
      'O roteiro tem muitas páginas',
      'A solução precisa funcionar mesmo quando muda quem executa.',
    ],
  ],
  arquiteto: [
    [
      'Fila de acabamento',
      'Uma equipe corta 15 itens por hora e finaliza 9. Descreva onde testar uma melhoria primeiro.',
      'Ampliar a capacidade de acabamento.',
      'Com peças à espera e o mesmo ritmo, quantas unidades a equipe termina em uma hora?',
      'Nove',
      'Quinze',
      'Uma peça só está pronta depois de passar pelas duas etapas.',
    ],
    [
      'Fornecedor com frete',
      'A loja A cobra R$ 8 por unidade e R$ 16 de frete por pedido. A loja B cobra R$ 10 por unidade com entrega incluída. Justifique qual loja escolher para comprar quatro unidades pelo menor custo.',
      'B custa 40 e A custa 48.',
      'Em qual lote o frete de A é compensado exatamente?',
      'Oito unidades',
      'Duas unidades',
      'Divida o frete pela economia em cada unidade.',
    ],
    [
      'Negociar a entrega',
      'Um serviço exige catorze horas de trabalho. Restam dez horas disponíveis até a entrega. Escreva uma contraproposta viável.',
      'Entregar uma parte e negociar novo prazo para o restante.',
      'Qual alteração resolve a falta de tempo por si só?',
      'Reduzir quatro horas de escopo com aceite',
      'Cobrar mais pelo mesmo serviço',
      'Receber mais não aumenta automaticamente a capacidade.',
    ],
  ],
  visionario: [
    [
      'Sinal de demanda',
      'Houve 90 visitas, 18 reservas e 12 retiradas. Proponha um teste para entender a perda entre reserva e retirada.',
      'Variar o horário de retirada e comparar as desistências.',
      'Para medir retiradas entre reservas, qual é a base?',
      '18 reservas',
      '90 visitas',
      'O denominador é o grupo que teve a oportunidade de retirar a reserva.',
    ],
    [
      'Experimento de divulgação',
      'Cada venda adicional deixa 7 reais após custos variáveis. A ação custa 35. Registre o critério para recuperar o investimento.',
      'Obter cinco vendas adicionais.',
      'Se quatro vendas já ocorreriam sem a campanha e houve oito no total, quanto ela gerou de contribuição adicional?',
      'R$ 28',
      'R$ 56',
      'Desconte as vendas que ocorreriam de qualquer maneira.',
    ],
    [
      'Impacto ou volume',
      'A iniciativa recuperou 60 de 80 caixas. Outra recuperou 45 de 50. Explique qual teve maior taxa de retorno.',
      'A segunda recuperou 90% contra 75% da primeira.',
      'O que ainda falta para comparar impacto ambiental?',
      'Custo de transporte e recursos usados na limpeza',
      'Somente o nome da iniciativa',
      'A taxa de retorno é uma parte do impacto. Verifique também o processo de reutilização.',
    ],
  ],
  realizador: [
    [
      'Escopo mínimo',
      'Uma associação quer reduzir atrasos em reservas. Escreva uma proposta de piloto com uma medida observável.',
      'Testar lembretes e comparar atrasos durante uma semana.',
      'Qual evidência informa se o serviço criou valor?',
      'Queda proporcional dos atrasos em períodos comparáveis',
      'Número de funções instaladas',
      'Compare o resultado para o usuário com a situação inicial.',
    ],
    [
      'Caixa antes da entrega',
      'É preciso gastar R$ 600 antes de começar o serviço. Há R$ 350 disponíveis. O cliente vai pagar após a entrega. Proponha uma condição que viabilize o início sem crédito.',
      'Negociar pelo menos 250 de sinal antes da compra.',
      'Se o preço for 900 e o sinal 300, quanto resta receber?',
      '600',
      '900',
      'O sinal antecipa parte da receita combinada.',
    ],
    [
      'Aceite e revisão',
      'O pedido prevê uma revisão. Foi solicitada uma segunda versão completa. Escreva como negociar antes de executar.',
      'Estimar o esforço e combinar preço e prazo antes de iniciar.',
      'Qual situação já atende a um critério objetivo de aceite?',
      'A busca localiza os cinco registros de teste',
      'O resultado parece moderno',
      'Um critério verificável descreve uma ação e o resultado esperado.',
    ],
  ],
}

export function projeto(area: Area, f: Faixa, n: number) {
  if (f === 'faisca' || f === 'explorador' || n % 3 !== 0) return
  const [nome, situacao, modelo, pergunta, adequada, alternativa, criterio] = {
    digitacao,
    empreendedorismo,
  }[area][f][n / 3 - 1]!
  const indice = (n / 3 + nome.length) % 2
  const opcoes = indice ? [alternativa, adequada] : [adequada, alternativa]
  const missao = escrever({
    nome,
    titulo: nome,
    arquivo: 'Registro ' + n,
    fala: 'Abra Texto. ' + situacao,
    dica: 'Escreva duas ou mais palavras com pelo menos seis caracteres ao todo. Releia, salve e responda.',
    linhas: [
      [
        'Registro:',
        situacao,
        'Use pelo menos duas palavras e seis caracteres no total. Confira se a frase atende ao pedido.',
        modelo,
      ],
    ],
    perguntas: [{ texto: pergunta, opcoes, certa: indice, dica: criterio }],
    fim: criterio,
  })
  const escrita = missao.confere?.find(([key]) => key === 'escreveu:0')
  if (escrita)
    escrita[2] = 'Complete Registro com duas ou mais palavras e pelo menos seis caracteres ao todo.'
  return {
    key: 'aplicar',
    title: nome,
    rever: criterio,
    interaction: montar(missao, f, 'uso-' + area.slice(0, 3) + '-' + f + '-' + n),
  }
}
