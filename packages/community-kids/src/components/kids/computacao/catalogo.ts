import type { ActivityCataloguePage } from '@sistemazero/core/activity-attempts'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type { NivelDoMapa } from '../bibliotecas/mapas'

export const titulos = [
  'Acenda o farol',
  'Prepare a mesa',
  'Onde guardar?',
  'Está ligado?',
  'Posso mostrar?',
  'A festa do farol',
] as const
export type Item = ActivityCataloguePage['items'][number]
export const intermediario = [
  'A batida que volta',
  'Luzes da festa',
  'A campainha',
  'Um som de dois jeitos',
  'Pausa combinada',
  'O recado viajou',
] as const
export const convites = { ball: 'Convite para jogar bola', cake: 'Convite para o lanche' } as const
export type Convite = keyof typeof convites
export const avancado = [
  'A ponte muda',
  'Saídas do jardim',
  'O sino da porta',
  'Sinal de saída',
  'Aviso à turma',
  'Meu nome fica comigo',
] as const
export const vila = [
  'O carteiro da praça',
  'O mapa sem enfeites',
  'Duas máquinas na oficina',
  'O que dá para tocar?',
  'A escola e a praça',
  'O número sem legenda',
] as const
export const estacao = [
  'O trem dos carimbos',
  'O passo da dança',
  'A caixa e a bola',
  'A mesa dos sons',
  'Um convite para todos',
  'O tablet da turma',
] as const
export const festas = { ride: 'Passeio de trem', dance: 'Dança do robô' } as const
export const parque = [
  'Pare no sino',
  'Caminho e som',
  'A história do tucano',
  'Busca no acervo',
  'Antes de compartilhar',
  'O show das luzes',
  'O ajudante sugeriu',
] as const
export const feira = [
  'A planta da feira',
  'A lista muda',
  'Por dentro da cabine',
  'Cabine em teste',
  'Quem publicou?',
  'Manual da feira',
] as const
export const oficina = [
  'A esteira da oficina',
  'Portas da feira',
  'Pontes do bairro',
  'Desenho por sinais',
  'Paleta em números',
  'Pesquisa com respeito',
  'Créditos do mural',
  'Duas cópias do cartaz',
  'A vez de imprimir',
  'Quem organiza a cabine?',
  'Bordado do robô',
] as const
export const cena = [
  'Um piso inteiro',
  'A feira em quatro vistas',
  'Atendimento da feira',
  'Montagem em equipe',
  'O mapa em trânsito',
  'O boato da feira',
  'Um trabalho que mudou',
  'Ferramenta certa',
  'Guia do visitante',
  'Revisão antes da mostra',
  'Nossa apresentação',
  'Confira a sugestão',
  'Duas visitas, dois trabalhos',
] as const
export const rali = [
  'Um placar confiável',
  'A foto em pacotes',
  'Revisão entre colegas',
  'Duas opiniões',
  'Da entrada à saída',
  'Conte a solução',
] as const
export const orbita = [
  'Uma moeda só',
  'Fichas de missão',
  'Conexões da turma',
  'Pasta de produção',
  'Conta protegida',
  'A conversa saiu do rumo',
  'Por dentro da internet',
  'Duas tarefas ao mesmo tempo',
] as const
export const horta = [
  'A chuva muda de fase',
  'O sensor da horta',
  'A mensagem chegou?',
  'O caminho do aparelho',
  'Destino das peças',
  'Boletim da horta',
  'Peças que se repetem',
  'Termômetro da cidade',
  'Senha forte, programa suspeito',
] as const
export const festival = [
  'A fila do festival',
  'Cadastro do evento',
  'Entrada e retorno',
  'Para que esse dado?',
  'Um alerta inesperado',
  'Debate do evento',
] as const
export const mostraSustentavel = [
  'Gerador de formulários',
  'Quando o modelo deve parar',
  'Robô de irrigação',
  'A mostra sustentável',
  'Defesa da proposta',
  'Direitos na entrega',
  'Exposição digital',
] as const
export const cidadeEmMovimento = [
  'Do pedido ao serviço',
  'Buscar sem desperdiçar',
  'Serviço em dia de pico',
  'Como a sugestão foi feita?',
  'Dados da mobilidade',
  'Um botão que exclui',
  'Rede do projeto',
  'O alcance da divulgação',
  'Quem participa da conversa?',
  'O debate precisa de ajuda',
  'Dois apps, os mesmos critérios',
  'Onde a IA falha',
] as const
export const festivalEmDados = [
  'A previsão da fila',
  'Quanto tempo na fila?',
  'Uma peça reaproveitável',
  'O novo compartilhamento',
  'Profissões em transformação',
  'Segunda fonte',
  'O sistema em uma página',
  'Atenção e bem-estar',
] as const
export const mostraEmMovimento = [
  'A rede da mostra',
  'Pasta dentro de pasta',
  'Módulos da mostra',
  'Duas bilheterias',
  'Qualidade do ar',
  'Mapa de acessibilidade',
  'O gráfico convence?',
  'O problema do bairro',
  'Tecnologia e trabalho',
  'Destino da estrutura',
  'O caminho mais rápido',
  'Conversa com o guarda',
  'O programa das vagas',
] as const
export const estudio = [
  'A porta do estúdio',
  'Recepção programada',
  'A fila do festival',
  'Da sala ao servidor',
  'Cartaz em viagem',
  'Arquivo do evento',
  'Dados protegidos',
  'Uma sala mais segura',
  'Uma manchete em três meios',
  'A imagem da campanha',
  'Como o post chega ao feed',
  'Conta tomada',
  'O programa da portaria',
] as const
const niveis = {
  'realizador-basico': [
    'Reservas sem duplicar',
    'A lista de presença',
    'O formulário mínimo',
    'O aviso corrigido',
    'Um painel para todos',
    'O grupo do turno',
    'Onde está meu arquivo?',
    'A rotina da portaria',
    'O caixa do dia',
    'Lista, ficha ou tabela?',
    'O troco saiu errado',
    'É golpe?',
  ],
  'realizador-intermediario': [
    'Tempo de busca',
    'Fila de sincronização',
    'Previsão sob revisão',
    'Trabalho em equipe',
    'Uma entrega possível',
    'Créditos em dia',
    'Um dia de trabalho',
    'Meu aviso no ar',
    'Quatro semanas de celular',
  ],
  'realizador-avancado': [
    'Uma regra que cria regras',
    'Quando interromper?',
    'O carrinho da oficina',
    'Falha na central',
    'Auditoria de triagem',
    'A proposta da cooperativa',
  ],

  'visionario-avancado': mostraSustentavel,
  'visionario-intermediario': cidadeEmMovimento,
  'visionario-basico': festivalEmDados,
  'arquiteto-avancado': mostraEmMovimento,
  'arquiteto-intermediario': estudio,
  'arquiteto-basico': festival,
  'inventor-avancado': horta,
  'inventor-intermediario': orbita,
  'inventor-basico': rali,
  'construtor-avancado': cena,
  'construtor-intermediario': oficina,
  'construtor-basico': feira,
  'explorador-avancado': parque,
  basico: titulos,
  intermediario,
  avancado,
  'explorador-basico': vila,
  'explorador-intermediario': estacao,
}
export type Nivel = keyof typeof niveis
export const niveisDeComputacao = Object.keys(niveis) as Nivel[]

export function mapaDeComputacao(items: readonly { title: string }[]): Nivel | null {
  for (const nivel of niveisDeComputacao) {
    const titles = niveis[nivel]
    if (
      items.length === titles.length &&
      titles.every((title) => items.some((i) => i.title === title))
    )
      return nivel
  }
  return null
}

const variante: Record<Nivel, string> = {
  'realizador-basico': 'Explorar · Balcão da cooperativa',
  'realizador-intermediario': 'Explorar · Central de serviços',
  'realizador-avancado': 'Explorar · Oficina de automação',

  'visionario-avancado': 'Explorar a Mostra Sustentável',
  'visionario-intermediario': 'Explorar a Cidade em Movimento',
  'visionario-basico': 'Explorar o Festival em Dados',
  'arquiteto-avancado': 'Explorar a Mostra em Movimento',
  'arquiteto-intermediario': 'Explorar o Estúdio em Rede',
  'arquiteto-basico': 'Explorar o Festival em Código',
  basico: 'Brincar nas ilhas',
  intermediario: 'Brincar nas ilhas',
  avancado: 'Brincar nas ilhas',
  'explorador-basico': 'Explorar a vila',
  'explorador-intermediario': 'Explorar a estação',
  'explorador-avancado': 'Explorar o parque',
  'construtor-basico': 'Explorar a feira',
  'construtor-intermediario': 'Explorar a oficina',
  'construtor-avancado': 'Explorar a mostra',
  'inventor-intermediario': 'Explorar a Missão Órbita',
  'inventor-avancado': 'Explorar a Horta em Rede',
  'inventor-basico': 'Explorar o Rali Lunar',
}
// Só os três níveis do Faísca usam a chave de dificuldade sem o prefixo da faixa.
export const faixaDeComputacao = (nivel: Nivel) =>
  (nivel.includes('-') ? nivel.split('-', 1)[0] : 'faisca') as AgeBand
export const nivelDoMapa = (nivel: Nivel) => nivel.split('-').at(-1) as NivelDoMapa
export function nivelDeComputacao(faixa: AgeBand, nivel: NivelDoMapa): Nivel | undefined {
  return niveisDeComputacao.find(
    (item) => faixaDeComputacao(item) === faixa && nivelDoMapa(item) === nivel,
  )
}

export function ordemDosJogos(items: readonly Item[]) {
  const nivel = mapaDeComputacao(items)
  if (!nivel || new Set(items.map((i) => i.activityId)).size !== items.length) return null
  const faixa = faixaDeComputacao(nivel)
  const result: Item[] = []
  for (const title of niveis[nivel]) {
    const item = items.find((i) => i.title === title)
    if (item?.ageBand !== faixa || item.learningArea !== 'computacao') return null
    const variants =
      title === intermediario[5]
        ? Object.values(convites)
        : title === estacao[4]
          ? Object.values(festas)
          : [variante[nivel]]
    if (
      item.variants.length !== variants.length ||
      !variants.every((name) => item.variants.some((v) => v.title === name)) ||
      new Set(item.variants.map((v) => v.id)).size !== variants.length
    )
      return null
    result.push(item)
  }
  return result
}
