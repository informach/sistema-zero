/**
 * Os nomes das criações: a sugestão, o repetido e o da cópia. Módulo puro (sem React), comum às
 * galerias.
 */

/** Os temas de nome: o que a criança acabou de escolher (o palco, o personagem, o céu). */
export type TemaDeNome =
  | 'palco'
  | 'mesa'
  | 'jogo'
  | 'personagem'
  | 'lugar'
  | 'pecas'
  | 'fase'
  | 'modelo'
  | 'pintura'
  | 'ceu'
  | 'ideia'
  | 'musica'

const NOMES: Readonly<Record<TemaDeNome, readonly string[]>> = {
  palco: [
    'Robô no espaço',
    'Pulo do sapo',
    'Noite de estrelas',
    'Gato na praia',
    'Banda do lago',
    'Festa dos peixes',
    'Foguete da luz',
    'O sapo e o robô',
    'Dia de sol',
  ],
  mesa: [
    'Voo do foguete',
    'Mesa dos bichos',
    'Salto do gato',
    'Cidade de blocos',
    'Passeio do robô',
    'Montanha alta',
    'Pista do carrinho',
    'Ilha no ar',
    'Torre maluca',
  ],
  jogo: [
    'Corre, robô!',
    'Caça às moedas',
    'Pula, sapo!',
    'Fuga da estrela',
    'Aventura no bosque',
    'Corrida maluca',
    'O tesouro perdido',
    'Salva o gato!',
    'Planeta das moedas',
  ],
  personagem: [
    'Gato herói',
    'Bigode',
    'Meu dragão',
    'Monstrinho feliz',
    'Robô amigo',
    'Fantasminha',
    'Sapo corajoso',
    'Pirata do mar',
    'Super coelho',
  ],
  lugar: [
    'Castelo na colina',
    'Meu céu',
    'Fundo do mar',
    'Bosque encantado',
    'Praia de manhã',
    'Cidade à noite',
    'Jardim da vovó',
    'Planeta distante',
    'Montanha de neve',
  ],
  pecas: [
    'Grama e pedra',
    'Chão da floresta',
    'Peças de nuvem',
    'Blocos do castelo',
    'Água e areia',
    'Chão de gelo',
    'Peças do espaço',
    'Tijolinhos',
    'Chão da caverna',
  ],
  fase: [
    'Pular no céu',
    'Fase do castelo',
    'Caminho da floresta',
    'Fase da caverna',
    'Corrida nas nuvens',
    'Primeira fase',
    'Fase do gelo',
    'Subida da torre',
    'Volta para casa',
  ],
  modelo: [
    'Casa da praia',
    'Casa do gato',
    'Carro azul',
    'Robô amigo',
    'Meu castelo',
    'Árvore grande',
    'Foguete veloz',
    'Meu cachorro',
    'Barco pirata',
  ],
  pintura: [
    'Tijolo vermelho',
    'Madeira clara',
    'Pedra do castelo',
    'Escamas de dragão',
    'Bolinhas coloridas',
    'Grama fofa',
    'Listras do tigre',
    'Metal do robô',
    'Parede azul',
  ],
  ceu: [
    'Céu da manhã',
    'Pôr do sol',
    'Noite de estrelas',
    'Céu de chuva',
    'Céu de outro planeta',
    'Céu cor-de-rosa',
    'Tarde de verão',
    'Céu do espaço',
    'Nuvens fofas',
  ],
  ideia: [
    'O sapo na lagoa',
    'Amigos do lago',
    'O gato na praia',
    'Foguete à noite',
    'O cachorro sumiu',
    'Festa dos peixes',
    'O segredo do bosque',
    'Robô com medo',
    'A estrela perdida',
  ],
  musica: [
    'Festa na lua',
    'Chuva na janela',
    'Passo do robô',
    'Ninar do gato',
    'Banda da praia',
    'Voo do besouro',
    'Dança dos sapos',
    'Trem da manhã',
    'Canto da baleia',
  ],
}

/** Tira espaço sobrando e corta no teto do nome. */
export function limparNome(nome: string, max = 60): string {
  return nome.trim().replace(/\s+/g, ' ').slice(0, max).trim()
}

const semAcento = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const igual = (nome: string) => semAcento(limparNome(nome, 200)).toLocaleLowerCase('pt-BR')
/** Só letras e números com hífen: o nome de arquivo do Pinta e do Molda. */
const deArquivo = (nome: string) =>
  igual(nome)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

let porArquivo: Map<string, string> | null = null
/**
 * O nome de volta com acento e espaço, quando o arquivo nasceu de uma sugestão da plataforma
 * ("ceu-da-manha-2" é "Céu da manhã 2"). `null` = o nome é da criança.
 */
export function nomeDaSugestao(arquivo: string): string | null {
  porArquivo ??= new Map(
    Object.values(NOMES).flatMap((nomes) => nomes.map((nome) => [deArquivo(nome), nome])),
  )
  const numero = /-(\d+)$/.exec(arquivo)?.[1]
  const inteiro = porArquivo.get(arquivo)
  if (inteiro || !numero) return inteiro ?? null
  const base = porArquivo.get(arquivo.slice(0, -numero.length - 1))
  return base ? `${base} ${numero}` : null
}

/** A criança já tem uma criação com esse nome? Maiúscula, acento e espaço não fazem diferença. */
export function nomeEmUso(nome: string, usados: Iterable<string>): boolean {
  const alvo = igual(nome)
  for (const usado of usados) if (igual(usado) === alvo) return true
  return false
}

/** `base`, ou `base 2`, `base 3`… o primeiro livre. */
export function nomeLivre(base: string, usados: Iterable<string>, max = 60): string {
  const lista = [...usados]
  const limpo = limparNome(base, max - 4) || 'Minha criação'
  if (!nomeEmUso(limpo, lista)) return limpo
  for (let n = 2; ; n++) if (!nomeEmUso(`${limpo} ${n}`, lista)) return `${limpo} ${n}`
}

/** O nome da cópia: o mesmo com o próximo número livre ("Carro azul 2"). */
export function nomeDaCopia(nome: string, usados: Iterable<string>, max = 60): string {
  return nomeLivre(nome.trim().replace(/\s+\d+$/, '') || nome, usados, max)
}

/** Três nomes livres do tema. `giro` muda a cada "Sortear outro". */
export function sugestoesDeNome(
  tema: TemaDeNome,
  usados: Iterable<string>,
  giro = 0,
  primeiros: readonly string[] = [],
): string[] {
  const lista = [...usados]
  const saida: string[] = []
  const pondera = (nome: string) => {
    const livre = nomeLivre(nome, [...lista, ...saida])
    if (!nomeEmUso(livre, saida)) saida.push(livre)
  }
  if (giro === 0) for (const nome of primeiros.slice(0, 3)) pondera(nome)
  const nomes = NOMES[tema]
  for (let i = 0; saida.length < 3 && i < nomes.length; i++)
    pondera(nomes[(giro * 3 + i) % nomes.length] as string)
  return saida.slice(0, 3)
}

/** Três saídas para o nome que já existe, a partir do que a criança escreveu. */
export function nomesParecidos(nome: string, usados: Iterable<string>, max = 60): string[] {
  const lista = [...usados]
  const base = limparNome(nome.replace(/\s+\d+$/, ''), max - 9)
  const saida: string[] = []
  for (const ideia of [nomeDaCopia(base, lista, max), `Super ${base}`, `${base} de novo`])
    saida.push(nomeLivre(ideia, [...lista, ...saida], max))
  return saida
}
