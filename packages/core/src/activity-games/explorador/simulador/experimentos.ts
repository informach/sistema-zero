import { z } from 'zod'

type Eixo = [rotulo: string, opcoes: Record<number, string>]
function escala(rotulo: string, min: number, max: number, passo = 1): Eixo {
  const valores: Record<number, string> = {}
  for (let x = min; x <= max; x += passo) valores[x] = String(x)
  return [rotulo, valores]
}
function lista(rotulo: string, itens: string): Eixo {
  return [rotulo, Object.fromEntries(itens.split('|').map((s, i) => [i, s]))]
}
const simNao = (nome: string) => lista(nome, 'Negar|Permitir')
const moeda = (nome: string) => lista(nome, 'R$ 0|R$ 10|R$ 20|R$ 30|R$ 40')
const meta = escala('Meta de estrelas', 2, 3)
const dias = lista('Dia', 'Dia 1|Dia 14|Dia 15|Dia 30')
const lado = (nome: string) => escala(nome, 1, 8)
const temas = {
  painel: [
    lista('Pergunta', 'Qual veículo?|Quanto falta para dez?|Pode sair com pelo menos cinco?'),
    escala('Carga', 3, 7),
  ],
  trilha: [
    lista('Pista', '◆ · ◆ · ○ · ◆|○ · ◆ · ○ · ○'),
    escala('Avanços', 1, 4),
    lista('Coleta', 'Sempre|Somente nas pedras'),
  ],
  rotas: [
    lista('Estação de passagem', 'B|C'),
    lista('Ligação interrompida', 'Nenhuma|B até D|C até D'),
  ],
  potencias: [escala('Dobras', 1, 6), lista('Exibir', 'Folha dobrada|Abrir a folha')],
  senhas: [escala('Primeiro algarismo', 1, 3), lista('Regra', 'Livre|Sem repetição')],
  caixas: [escala('Caixas', 2, 4), escala('Peças', 4, 13)],
  pistas: [lista('Pista', 'A vem antes de B|B vem antes de C|As duas pistas')],
  conjuntos: [lista('Mostrar', 'Só música|Só esporte|Só teatro|Em comum|Todos sem repetição')],
  magico: [escala('Centro', 1, 9), escala('Canto superior esquerdo', 1, 9)],

  gravador: [
    lista('Microfone', 'Negar|Só durante o uso|Sempre'),
    simNao('Contatos'),
    simNao('Localização'),
    lista('Aplicativo', 'Aberto|Fechado'),
  ],
  corrida: [meta, lista('Percurso', '★ · ● · ★|★ · ● · ★ · ★|● · ● · ★')],
  mural: [
    meta,
    lista('Capa', 'Foto sem autorização|Ilustração da turma'),
    lista('Créditos', 'Só eu|Equipe e base do sistema'),
    lista('Destino', 'Rascunho|Mural fictício da turma'),
  ],
  rede: [
    lista('Entrega', 'Completa|Falta um pacote|Pacote repetido'),
    lista('Regra', 'Por chegada|Numerar e pedir o que falta'),
  ],
  conversa: [
    lista('Resposta', 'Compartilhar a piada|Acolher em particular|Ignorar'),
    lista('Proteção', 'Repostar a imagem|Denunciar sem expor'),
  ],
  aparelho: [lista('Decisão', 'Comprar outro|Trocar bateria'), escala('Anos de uso', 1, 4)],
  decimal: [escala('Décimos', 0, 10), escala('Centésimos extras', 0, 9)],
  regua: [escala('Quartos', 0, 4), escala('Oitavos a somar', -4, 4)],
  termometro: [escala('Início em °C', -6, 6), escala('Mudança em °C', -8, 8)],
  fracao: [escala('Meios', -4, 4), lista('Operação', '× ½|÷ ½')],
  parte: [escala('Base', 20, 100, 20), escala('Porcentagem', 10, 50, 10)],
  divisores: [escala('Número', 10, 24), escala('Tamanho do grupo', 2, 6)],
  escala: [
    lado('Largura em quadrados'),
    lado('Altura em quadrados'),
    escala('Metros por quadrado', 1, 3),
  ],
  grupos: [lista('Equipes', 'Uma|Duas|Três|Quatro|Seis|Oito')],
  razao: [escala('Partes do time azul', 1, 4), escala('Partes do time verde', 1, 4)],
  sequencia: [escala('Posição', 1, 20), lista('Agrupar', 'Por mesa|Por fileira')],
  espelho: [
    lista(
      'Primeiro movimento',
      'Nenhum|Refletir no eixo x|Refletir no eixo y|Girar meia volta|Girar 90° à esquerda',
    ),
    escala('Mover à direita', 0, 2),
    escala('Escala', 1, 2),
  ],
  angulos: [escala('Direção do raio', 0, 180, 15), lista('Zero da escala', 'À direita|À esquerda')],
  ruas: [
    escala('Direção da transversal', 15, 165, 15),
    lista('Segunda rua', 'Paralela|Perpendicular'),
  ],
  triangulo: [lado('Base'), lado('Lado esquerdo'), lado('Lado direito')],
  quadro: [
    escala('Deslocar o topo', 0, 3),
    lista('Diagonal', 'Solta|Travada'),
    escala('Lado articulado', 2, 4),
  ],
  poligono: [
    ['Número de lados', { 3: '3', 4: '4', 5: '5', 6: '6', 8: '8', 9: '9', 10: '10' }],
    [
      'Giro em graus',
      { 30: '30°', 36: '36°', 40: '40°', 45: '45°', 60: '60°', 72: '72°', 90: '90°', 120: '120°' },
    ],
  ],
  roda: [escala('Raio em cm', 1, 6), lista('Medida', 'Raio|Uma volta')],
  solido: [
    lista('Sólido', 'Cubo|Prisma triangular|Pirâmide quadrada'),
    lista('Vista', 'Frente|Topo|Planificação|Montado'),
  ],
  recorte: [
    lado('Base'),
    lado('Altura'),
    lista('Peças', 'Inteira|Cortar na diagonal|Só um triângulo'),
  ],
  urna: [
    escala('Azuis em cinco', 1, 4),
    lista('Sorteios com reposição', 'Dez|Cem|Outra série de cem'),
  ],
  amostra: [
    lista('Pergunta', 'Qual esporte prefere?|Qual oficina prefere?'),
    lista('Amostra', 'Clube de futebol|Uma parte de cada sala|Todas as salas'),
    lista('Gráfico', 'Colunas|Setores'),
  ],
  dados: [lista('Turma', 'Verde|Azul'), lista('Ordem', 'Recebida|Crescente')],
  balanca: [
    escala('Valor de x', 1, 12),
    lista('Nos dois pratos', 'Nada|Retirar quatro|Retirar quatro e dividir por dois'),
  ],
  arredondar: [
    escala('Preço em centavos', 145, 165),
    lista('Aproximar por', 'Dezena de centavos|Real inteiro'),
    escala('Quantidade', 1, 5),
  ],
  capacidade: [escala('Copos de 250 mL', 1, 8), lista('Graduação', '100 mL|50 mL')],
  relogio: [escala('Hora de saída', 20, 23), escala('Minutos de viagem', 15, 150, 15)],
  cerca: [lista('Lados em metros', '1 × 36|2 × 18|3 × 12|4 × 9|6 × 6')],
  extrato: [lista('Dia', 'Hoje|Amanhã'), moeda('Reservar')],
  plano: [moeda('Lazer'), moeda('Transporte'), moeda('Reserva')],
  oferta: [lista('Loja', 'Sol|Lua'), escala('Unidades', 1, 4)],
  preco: [
    lista('Ordem', 'Só desconto|Só aumento|Aumento e depois desconto'),
    escala('Taxa em %', 10, 30, 10),
  ],
  juros: [lista('Taxa simples', '2% ao mês|2% ao ano'), escala('Meses', 1, 12)],
  credito: [lista('Contrato', 'À vista|Parcelado'), escala('Mês', 0, 3)],
  jornal: [lista('Edição', 'Março|Abril'), lista('Trecho', 'Registro de preços|Comentário')],
  prazo: [dias, lista('Objetivo', 'Festa no dia 14|Passeio no dia 30')],
  indice: [
    lista('Índice no período', '2%|6%'),
    lista('Contrato', 'Fixo de 5%|Índice mais 1 ponto percentual'),
  ],
  retirada: [lista('Dia do saque', 'Véspera|Aniversário'), lista('Sacar', 'Metade|Tudo')],
  garantia: [
    lista('Produto', 'CDB elegível|Tesouro Direto|FII'),
    lista('Evento', 'Emissor quebra|Preço cai'),
  ],
  bolsa: [lista('Ativo', 'Ação|Cota de FII'), lista('Venda', 'Cenário de alta|Cenário de baixa')],
  anuncio: [
    lista('Anúncio', 'Superoferta|Loja do bairro'),
    lista('Etapa', 'Vitrine|Carrinho|Confirmar compra fictícia'),
  ],
} satisfies Record<string, Eixo[]>
export type Modelo = keyof typeof temas
export const tipoOficina = z.enum(Object.keys(temas) as [Modelo, ...Modelo[]])
export function eixos(tipo: Modelo): Eixo[] {
  return temas[tipo]
}
export function registrarTeste(tipo: Modelo | undefined, v: Record<string, string>, dado: string) {
  if (!tipo) return 'Abra uma experiência da missão.'
  const [config = '', ...resto] = dado.split('|')
  const valores = config.split(',').map(Number)
  const campos = eixos(tipo)
  if (
    valores.join(',') !== config ||
    valores.length !== campos.length ||
    campos.some(([, op], i) => !Object.hasOwn(op, valores[i] ?? ''))
  )
    return 'Escolha um valor da lista para cada controle.'
  const [a, b, c, d] = valores
  if (tipo === 'mural') {
    const texto = resto.join('|').trim()
    if (
      texto.length < 12 ||
      texto.length > 140 ||
      !/(estrela|★)/i.test(texto) ||
      !new RegExp(`(^|\\D)(${a}|${a === 2 ? 'duas|dois' : 'três|tres'})(?!\\d)`, 'i').test(texto)
    )
      return 'Na sua frase, explique como pegar estrelas e quantas são necessárias. Use de 12 a 140 letras.'
    if (d && (!b || !c || v.previa !== `${config.slice(0, -1)}0|${texto}`))
      return 'Confira autorização e créditos. Teste o rascunho com a mesma regra antes de publicar.'
    if (!d) v.previa = `${config}|${texto}`
    v.manual = texto
    v.publicado = d ? 'sim' : 'nao'
  } else if (resto.length) return 'Confira os controles da experiência.'
  if (tipo === 'gravador') {
    if (a === 1 && !b && !c && !d) v.gravou = 'sim'
    v.privado = d && v.gravou && a === 1 && !b && !c ? 'sim' : 'nao'
  }
  v[`ensaio:${config}`] = 'sim'
  v.ensaio = config
  return ''
}
