import { MARCOS, type NomeDoMarco } from './marcos'

/**
 * O desenho de cada grupo de atividades, pelo nome que ele tem nas bibliotecas. Um nome novo entra
 * aqui; sem isso, o mapa usa o castelo.
 */
const DESENHO_DO_GRUPO: Partial<Record<NomeDoMarco, readonly string[]>> = {
  cubos: ['Contar e comparar', 'Formas e peças'],
  regua: ['Medir e organizar', 'Números e medidas', 'Medidas e proporções', 'Padrões e medidas'],
  balanca: [
    'Igualdades e caminhos',
    'Pesos e grupos',
    'Álgebra e padrões',
    'Números e álgebra',
    'Números e relações',
    'Álgebra e provas',
    'Valor e decisão',
  ],
  dados: [
    'Garantir e operar',
    'Contagem e lógica',
    'Contagem e garantia',
    'Probabilidade e geometria',
    'Contagem e risco',
    'Escolhas e padrões',
  ],
  relogio: [
    'Tempo e números grandes',
    'Tempo e medidas',
    'Caminhos e tempo',
    'Operações e tempo',
    'Praça do tempo',
    'Regras e prazos',
  ],
  fatias: ['Contas e partes', 'Partes e relações', 'Frações e proporções', 'Razões e porcentagens'],
  castelo: ['Formas e horas', 'Formas e caminhos', 'Formas e posições'],
  tendaPistas: ['Medidas e pistas', 'Provas e decisões', 'Clube das pistas'],
  cesta: ['Grupos e medidas'],
  barras: [
    'Dados e padrões',
    'Dados e modelos',
    'Lógica e dados',
    'Contagem e dados',
    'Medidas e dados',
    'Retorno e limites',
    'Carteiras e limites',
    'Modelos e dados',
  ],
  feira: [
    'Números e trocas',
    'Trocas e grupos',
    'Feira da vila',
    'Trocas e escolhas',
    'Organize a feira',
    'Prepare a feira',
  ],
  placar: ['Desafios finais', 'Números e operações', 'Números e padrões'],
  placas: ['Rotas e escolhas', 'Escolhas e trajetos', 'Escolhas conscientes', 'Regras e caminhos'],
  cabine: ['Padrões e códigos', 'Monte a cabine'],
  fabrica: [
    'Regras e lógica',
    'Lógica e padrões',
    'Lógica e invariantes',
    'Lógica e contagem',
    'Máquinas em equipe',
  ],
  domo: ['Espaço e formas', 'Geometria e espaço', 'Provas e geometria'],
  ponte: ['Padrões e provas', 'Modelos e medidas', 'Álgebra e funções'],
  observatorio: [
    'Álgebra e coordenadas',
    'Trigonometria e espaço',
    'Dados e experiência',
    'Mapas, formas e tempo',
  ],
  foguete: ['Sequências e indução'],
  arvore: ['Parque das metas'],
  banco: ['Banco da vila', 'Títulos e fundos', 'Crédito e preços'],
  bolsa: ['Rua da bolsa', 'Fundos e resultados', 'Ativos e riscos'],
  cofrinho: ['Dinheiro e escolhas', 'Chance e dinheiro'],
  agenda: ['Metas e cálculos', 'Metas e taxas'],
  mercado: [
    'Preços e economia',
    'Feira e consumo',
    'Valor e consumo',
    'Projeto e consumo',
    'Compras e contas',
  ],
  planta: ['Poupar e investir'],
  escudo: [
    'Dinheiro e proteção',
    'Retorno e proteção',
    'Contratos e proteção',
    'Emissão e proteção',
  ],
  estufa: ['Planos para o futuro'],
  laboratorio: ['Laboratórios', 'Investigue e crie'],
  biblioteca: ['Prepare o guia', 'Direitos e publicação'],
  mural: ['Crie o mural', 'Comunidades digitais'],
  palco: ['Receba a turma', 'Projeto e defesa'],
  escola: ['Tecnologia e sociedade'],
  antena: ['Comunicação e saúde'],
  servidor: ['Sistemas e custo'],
  robo: ['Código e controle'],
}

const POR_NOME = new Map(
  Object.entries(DESENHO_DO_GRUPO).flatMap(([marco, nomes]) =>
    nomes.map((nome) => [nome, marco as NomeDoMarco] as const),
  ),
)

/** O desenho do lugar: aceita o nome do grupo ("Banco da vila") ou o do próprio desenho ("banco"). */
export function marcoDoLugar(nome: string): NomeDoMarco {
  return nome in MARCOS ? (nome as NomeDoMarco) : (POR_NOME.get(nome) ?? 'castelo')
}
