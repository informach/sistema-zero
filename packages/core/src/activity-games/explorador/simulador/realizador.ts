import { fmt } from './laboratorios'
import { br, type Dados, faixa, lista, modelo, sim, type Versao } from './modelo'

export const projetos = {
  escalaTurno: {
    pedido:
      'Recepção · Envie à equipe a escala de sábado, às 9h, com uma pessoa. Use o registro da sala.',
    retorno:
      'Revisora · Minha cópia diz 8h. A sala continua reservada às 9h, mas a escala agora exige duas pessoas. Concilie os registros sem publicar nomes.',
    destino: 'Equipe privada',
    fonte: 'Reserva da sala',
    inicial: [9, 1, 1],
    final: [9, 2, 1],
    controles: [
      faixa('Início (h)', 8, 11),
      faixa('Pessoas', 1, 3),
      lista('Fonte do horário', 'Rascunho', 'Reserva da sala'),
    ],
    motivo: 'Conservei o horário confirmado e atualizei a equipe.',
  },
  muralOficina: {
    pedido:
      'Comunicação · Prepare o aviso de sábado, 10h. A arte da Oficina tem uso autorizado com crédito. Divulgue no mural simulado com o horário em texto.',
    retorno:
      'Coordenação · O aviso de sábado mudou para as 11h. Atualize também a versão para quem não consegue ver a imagem. Preserve o crédito.',
    destino: 'Mural da oficina',
    fonte: 'Agenda da oficina',
    inicial: [10, 1, 1],
    final: [11, 1, 1],
    controles: [
      faixa('Sábado (h)', 9, 12),
      lista('Formato', 'Só cartaz', 'Cartaz e texto acessível'),
      lista('Crédito da arte', 'Omitido', 'Oficina do Bairro'),
    ],
    motivo: 'Atualizei o horário na imagem e na descrição conforme a agenda.',
  },
  agendaTurno: {
    pedido:
      'Coordenação · São 12 vagas e dois turnos com 6 pedidos cada. Proponha a divisão com menor fila e cite a planilha de demanda.',
    retorno:
      'Coordenação · Agora há 8 pedidos de manhã e 5 à tarde. Precisamos garantir as cinco vagas da tarde. Refaça a proposta com as mesmas 12 vagas e explique a fila.',
    destino: 'Coordenação',
    fonte: 'Planilha de demanda',
    inicial: [6, 6, 1],
    final: [7, 5, 1],
    controles: [
      faixa('Vagas de manhã', 0, 12),
      faixa('Vagas à tarde', 0, 12),
      lista('Evidência', 'Palpite', 'Planilha de demanda'),
    ],
    motivo: 'Preservei as cinco vagas da tarde. Com treze pedidos e doze vagas, um pedido aguarda.',
  },
} as const
export type Projeto = keyof typeof projetos
export const projeto = (tipo: string): tipo is Projeto => Object.hasOwn(projetos, tipo)
export function quadroAgenda(a: number, b: number, revisao: boolean) {
  return [revisao ? 8 : 6, revisao ? 5 : 6].map((pedidos, i) => {
    const vagas = i ? b : a
    return { turno: i ? 'Tarde' : 'Manhã', pedidos, vagas, fila: Math.max(0, pedidos - vagas) }
  })
}
export function documento(tipo: Projeto, [a, b, c]: Dados, revisao: boolean) {
  if (tipo === 'agendaTurno') {
    const [m, t] = quadroAgenda(a, b, revisao)
    return `Distribuição de ${a + b} vagas. Manhã, ${a} vagas e ${m!.fila} em espera. Tarde, ${b} vagas e ${t!.fila} em espera. Fonte — ${c ? 'planilha de demanda' : 'palpite'}.`
  }
  if (tipo === 'escalaTurno')
    return `Recepção de sábado às ${a}h · ${b} ${b === 1 ? 'pessoa' : 'pessoas'}. Horário conforme ${c ? 'reserva da sala' : 'rascunho'}.`
  return [
    b ? `Oficina de sábado às ${a}h. Fonte — agenda da oficina.` : 'Sem descrição do cartaz.',
    c ? 'Arte — Oficina do Bairro.' : 'Sem crédito.',
  ].join(' ')
}
export function validarEntrega(tipo: Projeto, v: Versao, revisao: boolean) {
  const [a, b, c] = v.dados
  const alvo = projetos[tipo][revisao ? 'final' : 'inicial']
  if (tipo === 'agendaTurno' && a + b !== 12)
    return 'Compare o total de vagas com a capacidade disponível.'
  if (!c) return 'Confira a origem da informação ou a autoria da arte.'
  if (b !== alvo[1])
    return tipo === 'muralOficina'
      ? 'Confira o aviso com a imagem oculta.'
      : 'Confira o segundo valor com a mensagem recebida.'
  if (a !== alvo[0]) return 'Confronte o primeiro valor com a fonte confirmada.'
  if (!/\p{L}{2,}\s+\S+/u.test(v.texto)) return 'Monte ou escreva a mensagem antes de enviar.'
  return ''
}
function entrega(tipo: Projeto) {
  const p = projetos[tipo]
  return modelo(
    [...p.controles],
    [...p.inicial],
    (a, b, c) => documento(tipo, [a, b, c], a !== p.inicial[0] || b !== p.inicial[1]),
    (d) => d.every((x, i) => x === p.final[i]),
    'Que informação justifica sua revisão?',
  )
}
export function linhasReserva(id: number, acao: number, ativas: number) {
  const linhas = [
    { id: 31, ativa: true },
    { id: 32, ativa: false },
    { id: 33, ativa: false },
  ]
  if (acao === 1) linhas.find((r) => r.id === id)!.ativa = true
  if (acao === 2) linhas.push({ id, ativa: true })
  return linhas.filter((x) => !ativas || x.ativa)
}
export function gerarSenhas(inicio: number, fim: number) {
  return Array.from({ length: Math.max(0, fim - inicio + 1) }, (_, i) => `emitir ${inicio + i}`)
}
export const tarifaFaixa = (x: number, incluso: number, preco: number) =>
  20 + Math.max(0, x - incluso) * preco
export const ladoOposto = (a: number, b: number, g: number) =>
  Math.sqrt(a * a + b * b - 2 * a * b * Math.cos((g * Math.PI) / 180))
export const alturaNaVolta = (s: number, p: number) => 6 + 4 * Math.sin((2 * Math.PI * s) / p)
export function acimaDaLinha(p: number, n: number) {
  const t = (Math.asin((n - 6) / 4) * p) / (2 * Math.PI)
  return [t, p / 2 - t] as const
}
export const seriesTurnos = (a: number, b: number, c: number) => [
  [10 + b - a, 10 + b, 10 + b + a + c],
  [9 + b, 10 + b, 11 + b],
]
export function resumoSerie(valores: number[]) {
  const media = valores.reduce((x, y) => x + y, 0) / valores.length
  const dp = Math.sqrt(valores.reduce((x, y) => x + (y - media) ** 2, 0) / valores.length)
  return `média ${fmt(media)} · amplitude ${Math.max(...valores) - Math.min(...valores)} · desvio padrão populacional ${fmt(dp)}`
}
export function pixTreino(estado: number, canal: number, acao: number) {
  const saldo = estado === 0 ? 300 : 220
  return `Saldo contábil ${br(saldo)}. ${!estado ? 'Ordem pendente, sem débito lançado.' : estado === 2 ? 'Em análise. Nenhum estorno confirmado.' : canal === 1 && acao === 1 ? 'Contestação recebida pelo banco. Em análise, sem garantia de devolução.' : 'Pix concluído. Débito de R$ 80.'}`
}
export const experiencias = {
  escalaTurno: entrega('escalaTurno'),
  muralOficina: entrega('muralOficina'),
  agendaTurno: entrega('agendaTurno'),
  reservas: modelo(
    [
      faixa('Reserva', 31, 33),
      lista('Operação', 'Consultar', 'Atualizar para ativa', 'Inserir nova linha ativa'),
      sim('Só ativas'),
    ],
    [33, 0, 0],
    (a, b, c) =>
      `${linhasReserva(a, b, c).length} linhas visíveis · ${b === 2 ? 'Conflito de identificador. A linha já existe.' : 'Identificadores únicos.'}`,
    ([a, b, c]) => a === 33 && b === 1 && c === 1,
  ),
  ficha: modelo(
    [
      sim('Pedir documento'),
      lista('Contato visível para', 'Público', 'Recepção', 'Ninguém'),
      sim('Pedir telefone de retorno'),
    ],
    [1, 0, 1],
    (a, b, c) =>
      `Dados coletados · turno${a ? ', documento' : ''}${c ? ', telefone' : ''}. ${c && b !== 2 ? 'Retorno possível.' : 'Sem contato utilizável.'}`,
    ([a, b, c]) => !a && b === 1 && !!c,
  ),
  parecerIA: modelo(
    [
      lista('Versão para editar', 'Resumo automático', 'Relato humano'),
      faixa('Entregas confirmadas', 4, 8),
      lista('Fonte citada', 'Sem autoria', 'Equipe de expedição', 'Assistente automático'),
    ],
    [0, 8, 0],
    (a, b, c) =>
      `${a ? 'Relato' : 'Resumo'} revisado · ${b} entregas. ${['Sem fonte', 'Registro da expedição', 'Assistente automático'][c]}.`,
    ([a, b, c]) => !!a && b === 6 && c === 1,
    'Compare os dois erros e justifique o crédito.',
  ),
  senhas: modelo(
    [faixa('Primeiro número', 1, 9), faixa('Último número', 2, 12), sim('Executar comandos')],
    [1, 3, 0],
    (a, b, c) =>
      a > b
        ? 'Intervalo invertido.'
        : c
          ? `Saída · ${gerarSenhas(a, b)
              .map((l) => l.split(' ')[1])
              .join(' · ')}`
          : `${b - a + 1} comandos aguardando execução.`,
    ([a, b, c]) => a === 4 && b === 8 && !!c,
  ),
  pixAntes: modelo(
    [
      lista('Extrato', 'Pendente', 'Concluído', 'Contestado'),
      lista('Canal', 'Mensagem recebida', 'Banco · aplicativo oficial'),
      lista('Pedido', 'Consultar', 'Contestar transferência'),
    ],
    [0, 0, 0],
    pixTreino,
    ([a, b, c]) => a === 1 && b === 1 && !c,
  ),
  pixDepois: modelo(
    [
      lista('Extrato', 'Pendente', 'Concluído', 'Contestado'),
      lista('Canal', 'Mensagem recebida', 'Banco · aplicativo oficial'),
      lista('Pedido', 'Consultar', 'Contestar transferência'),
    ],
    [1, 0, 0],
    pixTreino,
    ([a, b, c]) => a === 1 && b === 1 && c === 1,
  ),
  origem: modelo(
    [faixa('Capital (R$)', 500, 1500, 50), faixa('Taxa mensal (%)', 1, 10), faixa('Meses', 1, 5)],
    [800, 10, 2],
    (a, b, c) =>
      `Compostos · ${br(a * (1 + b / 100) ** c)}. Simples · ${br(a * (1 + (b * c) / 100))}.`,
    ([a, b, c]) => a === 1000 && b === 10 && c === 2,
  ),
  dividas: modelo(
    [
      faixa('Extra na dívida A (R$)', 0, 200, 20),
      faixa('Juros A (%)', 1, 10),
      faixa('Juros B (%)', 1, 10),
    ],
    [0, 8, 3],
    (a, b, c) =>
      `Extra em B · ${br(200 - a)}. Juros seguintes · ${br(((500 - a) * b + (300 + a) * c) / 100)}.`,
    ([a, b, c]) => a === 200 && b === 8 && c === 3,
  ),
  aniversario: modelo(
    [
      lista('Depósito em março', 'Dia 10', 'Dia 29', 'Dia 30', 'Dia 31'),
      lista('Data-base', 'Mesmo dia', '1º de abril'),
      lista('Primeiro crédito', '10 de abril', '1º de abril', '1º de maio'),
    ],
    [0, 0, 0],
    (a, b, c) =>
      `Pessoa física · TR zero, parcela de 0,5% ao mês. ${(a ? b === 1 && c === 2 : !b && !c) ? 'Ciclo completo. R$ 5 sobre R$ 1.000.' : 'Confira se passou um mês desde a data-base.'}`,
    ([a, b, c]) => a === 2 && b === 1 && c === 2,
  ),
  previdencia: modelo(
    [
      lista('Caso', 'CDB', 'Fundo de pensão fechado'),
      lista('Pergunta', 'Quem emitiu o CDB?', 'Quem fiscaliza a entidade?'),
      lista('Encaminhar para', 'Banco emissor', 'Distribuidora', 'FGC', 'Previc'),
    ],
    [0, 0, 0],
    (a, b, c) =>
      a === 1 && !b
        ? 'Não há CDB neste caso.'
        : a === 0 && b
          ? 'Outro regime de fiscalização.'
          : [
              'Emite o título',
              'Distribui produtos',
              'Garante créditos elegíveis',
              'Supervisiona a previdência complementar fechada',
            ][c]!,
    ([a, b, c]) => a === 1 && b === 1 && c === 3,
  ),
  carteiraTurno: modelo(
    [
      faixa('Peso em ações (%)', 0, 100, 10),
      lista('Momento', 'Dia 1', 'Dia 2 · queda de 10%', 'Dia 3 · dividendo de 2% do valor inicial'),
      sim('Incluir caixa recebido'),
    ],
    [100, 0, 0],
    (a, b, c) =>
      `Patrimônio considerado · ${br(1000 - a * (b ? 1 : 0) + (b === 2 && c ? a * 0.2 : 0))}. Parcela estável · ${br(1000 - 10 * a)}.`,
    ([a, b, c]) => a === 50 && b === 2 && c === 1,
  ),

  fileiras: modelo(
    [faixa('Lugares na primeira', 1, 8), faixa('Acréscimo', 1, 4), faixa('Fileiras', 2, 10)],
    [4, 2, 4],
    (a, b, c) =>
      `Última · ${a + b * (c - 1)} lugares. ${c} pares na soma duplicada. Total · ${(c * (2 * a + b * (c - 1))) / 2} lugares.`,
    ([a, b, c]) => a === 4 && b === 2 && c === 8,
  ),
  franquia: modelo(
    [faixa('Consumo (GB)', 0, 20), faixa('Incluídos (GB)', 2, 12), faixa('Preço extra (R$)', 1, 6)],
    [9, 10, 3],
    (a, b, c) => `Base R$ 20 · ${Math.max(0, a - b)} GB extras · total ${br(tarifaFaixa(a, b, c))}`,
    ([a, b, c]) => a === 11 && b === 10 && c === 3,
  ),
  barcos: modelo(
    [
      faixa('Rota A (km)', 2, 8),
      faixa('Rota B (km)', 2, 8),
      faixa('Ângulo entre rotas (°)', 30, 150, 15),
    ],
    [3, 4, 90],
    (a, b, c) =>
      `d² = ${a}² + ${b}² − 2 × ${a} × ${b} × cos(${c}°). Distância · ${fmt(ladoOposto(a, b, c))} km.`,
    ([a, b, c]) => a === 3 && b === 4 && c === 120,
  ),
  giroNivel: modelo(
    [faixa('Tempo (s)', 0, 24), faixa('Período (s)', 6, 24, 6), faixa('Linha (m)', 6, 10)],
    [0, 12, 6],
    (a, b, c) => {
      const [ini, fim] = acimaDaLinha(b, c)
      return `Altura · ${fmt(alturaNaVolta(a, b))} m. Amplitude 4 m. ${ini === fim ? 'Nunca acima da linha.' : `Na primeira volta, acima entre ${fmt(ini)} e ${fmt(fim)} s, por ${fmt(fim - ini)} s.`}`
    },
    ([a, b, c]) => a === 3 && b === 12 && c === 8,
  ),
  espelho: modelo(
    [faixa('Toque na margem (m)', 0, 10), faixa('Altura de A (m)', 1, 5), sim('Refletir B')],
    [2, 3, 0],
    (a, b, c) =>
      `Percurso · ${fmt(Math.hypot(a, b) + Math.hypot(10 - a, 3))} m. ${c ? `Segmento até B′ · ${fmt(Math.hypot(10, b + 3))} m.` : ''}`,
    ([a, b, c]) => a === 5 && b === 3 && !!c,
  ),
  dispersao: modelo(
    [
      faixa('Distância ao centro', 1, 6),
      faixa('Somar a todos', 0, 5),
      faixa('Ajustar só o último de A', 0, 4),
    ],
    [1, 0, 0],
    (a, b, c) =>
      seriesTurnos(a, b, c)
        .map((s, i) => (i ? 'B · ' : 'A · ') + resumoSerie(s))
        .join(' / '),
    ([a, b, c]) => a >= 3 && b === 2 && !c,
    'Explique por que a média não mostra toda a variação.',
  ),
  algarismos: modelo(
    [faixa('Base', 2, 9), faixa('Expoente', 1, 60), faixa('Potência de dez inferior', 0, 60)],
    [2, 3, 0],
    (a, b, c) => {
      const log = b * Math.log10(a)
      return `log₁₀(${a}^${b}) ≈ ${log.toFixed(4).replace('.', ',')}. ${Math.floor(log) === c ? `Entre 10^${c} e 10^${c + 1}. São ${c + 1} algarismos.` : 'Ajuste o limite inferior até conter o resultado.'}`
    },
    ([a, b, c]) => a === 2 && b === 20 && c === 6,
  ),
  crescimento: modelo(
    [faixa('Valor inicial', 20, 100, 10), faixa('Redução (%)', 10, 50, 10), faixa('Etapas', 1, 5)],
    [80, 50, 1],
    (a, b, c) =>
      `Por fator · ${fmt(a * (1 - b / 100) ** c)}. Por diferença fixa · ${fmt(a - (a * b * c) / 100)}.`,
    ([a, b, c]) => a === 80 && b === 50 && c === 3,
  ),
  caixas: modelo(
    [
      faixa('Aresta original (cm)', 1, 4),
      faixa('Fator', 1, 4),
      lista('Comparar', 'Faces', 'Volumes'),
    ],
    [2, 1, 0],
    (a, b, c) => `${(a * b) ** (c + 2)} cm${c ? '³' : '²'} · fator ${b ** (c + 2)}`,
    ([a, b, c]) => a === 2 && b === 3 && c === 1,
  ),
}
