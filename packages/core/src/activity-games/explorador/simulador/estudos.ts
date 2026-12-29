import { z } from 'zod'
import { fmt } from './laboratorios'

import { br, type Dados, faixa, fixo, lista, modelo, sim, type Versao } from './modelo'

export type { Controle, Versao } from './modelo'

import { experiencias, projeto, validarEntrega } from './realizador'
export function matrizIA(treino: number, limite: number, grupo: number) {
  // Classificador de vizinho mais próximo em uma dimensão. Dois perfis de fala,
  // mensagens de teste distintas e rótulos conhecidos para conferir os erros.
  const exemplos =
    treino === 0
      ? [
          [1, 0],
          [4, 1],
          [8, 1],
        ]
      : treino === 1
        ? [
            [1, 0],
            [4, 1],
            [6, 0],
            [8, 1],
          ]
        : [
            [1, 0],
            [4, 1],
            [6, 0],
            [8, 1],
            [10, 0],
          ]
  const prova = [
    [2, 0],
    [3, 1],
    [5, 1],
    [4.5, 1],
    [5.9, 0],
    [7, 1],
    [9.9, 0],
    [6.1, 0],
  ]
  return prova
    .map(([x = 0, y], i) => {
      const vizinho = exemplos.reduce((a, b) => (Math.abs(b[0]! - x) < Math.abs(a[0]! - x) ? b : a))
      const predito = limite ? Number(x >= 3) : vizinho[1]
      return { x, esperado: y, previsto: predito, acerto: predito === y, grupo: i < 4 ? 'A' : 'B' }
    })
    .filter((r) => !grupo || r.grupo === (grupo === 1 ? 'A' : 'B'))
}
export function linhaTempo(dia: number, saque: number, mes: number) {
  const eventos = [
    { dia: '05/05', evento: 'Depósito', valor: 600 },
    { dia: '15/05', evento: 'Depósito', valor: 400 },
  ]
  if (saque && dia === 0)
    eventos.push({ dia: '03/06', evento: 'Saque do primeiro depósito', valor: -saque })
  eventos.push({
    dia: '05/06',
    evento: 'Juros do primeiro ciclo',
    valor: (600 - (dia === 0 ? saque : 0)) * 0.005,
  })
  if (saque && dia === 1)
    eventos.push({ dia: '07/06', evento: 'Saque do primeiro depósito', valor: -saque })
  if (mes) eventos.push({ dia: '15/06', evento: 'Juros do segundo ciclo', valor: 2 })
  let saldo = 0
  return eventos.map((e) => {
    saldo += e.valor
    return { ...e, saldo }
  })
}
export function fluxoCaixa(preco: number, prazo: number, taxa: number) {
  const parcela = (preco * (1 + taxa / 100)) / prazo
  return Array.from({ length: prazo }, (_, i) => ({
    mes: i + 1,
    parcela,
    acumulado: parcela * (i + 1),
    presente: parcela / 1.01 ** (i + 1),
  }))
}
export const alturaRoda = (t: number, r: number, p: number, h: number) =>
  h + r * Math.sin((t * 2 * Math.PI) / p)
export const receita = (p: number, pipoca = 1) => (p + 5 * pipoca) * (540 - 10 * p)
export function curva(tipo: string, x: number, a: number, b: number) {
  switch (tipo) {
    case 'ciclos':
      return alturaRoda(x, a, b, 4)
    case 'receita':
      return receita(x)
    case 'potencias':
      return a ** x
    case 'fator':
      return 100 * (1 + a / 100) ** x
    default:
      return a * x * x + b * x + 4
  }
}
export function estadoRede(ligacao: number, alternativa: number, servico: number) {
  const chega = ligacao === 0 || alternativa === 1
  return {
    chega,
    ok: chega && servico === 0,
    rota: !chega ? 'Sem rota' : ligacao === 0 ? 'Fibra · 8 ms' : 'Rádio · 35 ms',
  }
}
// Registros fictícios. Cada par liga lotação e tempo de espera na mesma observação.
export const registrosFeira = [
  [12, 3],
  [24, 5],
  [10, 2],
  [25, 6],
  [45, 8],
  [62, 15],
  [54, 12],
  [40, 9],
  [68, 14],
  [51, 9],
  [80, 17],
  [64, 16],
] as const
export function amostrarFeira(metodo: number, largura: number, turno: number) {
  const ids =
    metodo === 0
      ? [0, 1, 2, 3]
      : metodo === 1
        ? [0, 2, 6, 10]
        : metodo === 2
          ? [1, 4, 7, 9]
          : registrosFeira.map((_, i) => i)
  const amostra = registrosFeira.filter(
    (_, i) => ids.includes(i) && (turno === 0 || (turno === 1 ? i < 6 : i >= 6)),
  )
  const frequencias = Array.from(
    { length: Math.ceil(18 / largura) },
    (_, k) => amostra.filter(([, t]) => Math.floor(t / largura) === k).length,
  )
  return {
    amostra,
    frequencias,
    media: amostra.length ? amostra.reduce((s, [, t]) => s + t, 0) / amostra.length : null,
  }
}
// Linguagem restrita da máquina de entrada. Nunca executa código livre.
export function executarReceita(programa: string, x: number) {
  const linhas = programa.trim().split(/\n|;/)
  if (linhas.length > 8) return null
  for (const linha of linhas) {
    const achou = /^(somar|subtrair|multiplicar|dividir)\s+(-?\d{1,3})$/i.exec(linha.trim())
    if (!achou) return null
    const n = Number(achou[2])
    switch (achou[1]!.toLowerCase()) {
      case 'somar':
        x += n
        break
      case 'subtrair':
        x -= n
        break
      case 'multiplicar':
        x *= n
        break
      case 'dividir':
        if (!n) return null
        x /= n
        break
    }
    if (Math.abs(x) > 1e8) return null
  }
  return x
}
export const estudos = {
  ...experiencias,
  amostra: modelo(
    [
      lista(
        'Plano de pesquisa',
        'Primeiros quatro',
        'Dois de cada turno · lista A',
        'Dois de cada turno · lista B',
        'Censo',
      ),
      faixa('Intervalo (min)', 2, 6),
      lista('Exibir', 'Dia inteiro', 'Manhã', 'Tarde'),
    ],
    [0, 3, 0],
    (a, b, c) => {
      const r = amostrarFeira(a, b, c)
      return r.media === null
        ? 'Sem registros neste recorte'
        : `${r.amostra.length} registros · média ${fmt(r.media)} min`
    },
    ([a, b, c]) => (a === 1 || a === 2) && b === 3 && !c,
    'Compare os turnos e explique se a lotação sozinha prova a causa da espera.',
  ),
  codigo: modelo(
    [
      faixa('Entrada', 0, 24, 3),
      lista('Sentido', 'Ida', 'Volta'),
      lista('Exibir', 'Resultado', 'Teste em lote'),
    ],
    [3, 0, 0],
    (a, b, c) =>
      'Ida: 3x − 6 · ' +
      (b ? 'Volta a programar' : `Saída ${3 * a - 6}`) +
      (c ? ' · lote ativo' : ''),
    ([, b, c]) => !!b && !!c,
    'Programa de volta. Use uma instrução por linha: somar, subtrair, multiplicar ou dividir, seguida de um inteiro.',
  ),
  risco: modelo(
    [
      faixa('Chance de chuva (%)', 0, 100, 10),
      faixa('Perda sem cobertura (R$)', 50, 300, 50),
      faixa('Custo da tenda (R$)', 10, 80, 10),
    ],
    [10, 200, 40],
    (a, b, c) =>
      'Perda média sem proteção ' +
      br((a * b) / 100) +
      ' · custo certo ' +
      br(c) +
      ' · perda em um dia de chuva ' +
      br(b),
    ([a, b, c]) => a >= 30 && b === 200 && c === 40,
  ),
  precisao: modelo(
    [
      faixa('Massa (g)', 100, 3000, 100),
      faixa('Volume (L)', 1, 10),
      lista('Resolução da balança', '100 g', '10 g', '1 g'),
    ],
    [2000, 4, 0],
    (a, b, c) =>
      'Densidade ' +
      fmt(a / b) +
      ' g/L · ' +
      fmt(a / (a < 1000 ? 100 : 1000)) +
      (a < 1000 ? ' × 10²' : ' × 10³') +
      ' g · margem de arredondamento ±' +
      fmt([50, 5, 0.5][c]! / b) +
      ' g/L',
    ([a, b, c]) => a === 2000 && b === 4 && c > 0,
  ),

  acesso: modelo(
    [
      lista('Versão', 'Calendário A', 'Lista B'),
      lista('Controle', 'Mouse', 'Teclado'),
      lista('Rede', 'Escola', 'Celular'),
    ],
    [0, 1, 0],
    (a, b, c) =>
      !a && b
        ? 'O foco fica preso no mês. A tarefa não termina.'
        : `${fmt((a ? 2 : 8) + (b ? 1 : 0) + c * 3)} s até salvar · ${a ? 3 : 12} comandos`,
    ([a, b, c]) => a === 1 && b === 1 && c === 0,
  ),
  rede: modelo(
    [
      lista('Fibra', 'Ativa', 'Interrompida'),
      lista('Rádio', 'Desconectado', 'Conectado'),
      lista('Servidor', 'Ativo', 'Parado'),
    ],
    [1, 0, 0],
    (a, b, c) => {
      const r = estadoRede(a, b, c)
      return (
        r.rota +
        ' · ' +
        (r.ok ? 'Página recebida' : r.chega ? 'Serviço indisponível' : 'Pedido interrompido')
      )
    },
    ([a, b, c]) => !!a && !!b && !c,
  ),
  ia: modelo(
    [
      lista('Treino', '3 exemplos', '4 exemplos', '5 exemplos'),
      lista('Classificação', 'Vizinho mais próximo', 'Regra fixa ≥ 3'),
      lista('Teste', 'Todos', 'Grupo A', 'Grupo B'),
    ],
    [0, 0, 0],
    (a, b, c) => {
      const r = matrizIA(a, b, c)
      return (
        r.filter((x) => x.acerto).length +
        ' de ' +
        r.length +
        ' acertos · ' +
        fmt((100 * r.filter((x) => x.acerto).length) / r.length) +
        '%'
      )
    },
    ([a, b, c]) => a > 0 && !b && !c,
  ),
  equipe: modelo(
    [
      lista('Permissão', 'Qualquer pessoa edita', 'Só a equipe edita', 'Somente leitura'),
      lista('Quem revisa', 'Autor', 'Revisora da equipe'),
      lista('Destino', 'Mural público', 'Sala privada'),
    ],
    [0, 0, 0],
    (a, b, c) =>
      [
        a === 2 ? 'Revisão bloqueada' : !a ? 'Edição aberta' : 'Edição restrita',
        b ? 'Outra leitura' : 'Sem segunda leitura',
        c ? 'Só a sala' : 'Exposição indevida',
      ].join(' · '),
    ([a, b, c]) => a === 1 && b === 1 && c === 1,
    'Escreva uma resposta à revisora sobre o que ela poderá alterar.',
  ),
  boletim: modelo(
    [
      lista('Distribuição', 'Aberta', 'Sala privada'),
      lista('Imagem', 'Sem licença', 'Autoral', 'Licença com crédito'),
      sim('Legenda disponível'),
    ],
    [0, 0, 0],
    (a, b, c) =>
      [
        a ? 'Sala privada' : 'Exposição sem autorização',
        b === 1 ? 'Imagem própria' : b === 2 ? 'Imagem de Ana · CC BY 4.0' : 'Sem autorização',
        c ? 'Com legenda' : 'Inaudível sem som',
      ].join(' · '),
    ([a, b, c]) => !!a && !!b && !!c,
    'Escreva a legenda que explica o dado da horta para quem está sem som.',
  ),
  conselho: modelo(
    [
      lista('Capa', 'Animada · 5 h', 'Simples · 1 h'),
      faixa('Horas de teste', 0, 4),
      sim('Medir fila e atraso'),
    ],
    [0, 2, 0],
    (a, b, c) =>
      fmt((a ? 1 : 5) + 3 + b) +
      ' de 8 h · ' +
      (c ? 'Dois indicadores' : 'Apenas fila') +
      ' · textos e formulário levam 3 h',
    ([a, b, c]) => !!a && b >= 2 && b <= 3 && !!c,
    'O conselho pediu uma margem de uma hora. Explique qual entrega você adiou e por quê.',
  ),
  painel: modelo(
    [
      faixa('Limite de rega (%)', 15, 45),
      sim('Validar sensor antes de regar'),
      lista('Público', 'Equipe técnica', 'Conselho da escola'),
    ],
    [30, 0, 0],
    (a, b, c) =>
      'Sensor −1% → ' +
      (b ? 'falha' : 'rega indevida') +
      ' · ' +
      (a - 1) +
      '% → regar · ' +
      a +
      '% → parar · ' +
      (c ? 'Conselho' : 'Equipe'),
    ([a, b, c]) => a === 30 && !!b && !!c,
    'Escreva a recomendação do painel. Diga o que reaproveitou e o que corrigiu.',
  ),
  errata: modelo(
    [
      faixa('Início do eixo', 0, 9),
      lista('Origem', 'Repasse', 'Planilha original'),
      lista('Destino', 'Outra sala', 'Turma que recebeu o erro'),
    ],
    [9, 0, 0],
    (a, b, c) =>
      'De 10 a 12 min · altura visual ×' +
      fmt((12 - a) / (10 - a)) +
      ' · ' +
      (b ? 'Fonte primária' : 'Sem fonte direta') +
      ' · ' +
      (c ? 'Público original' : 'Outro público'),
    ([a, b, c]) => !a && !!b && !!c,
    'Redija a correção para a turma, com os tempos e a origem.',
  ),
  ciclos: modelo(
    [
      faixa('Raio (m)', 1, 4),
      faixa('Período (min)', 4, 20, 2),
      faixa('Instante (min)', 0, 20, 0.5),
    ],
    [2, 12, 0],
    (a, b, c) =>
      'Altura ' +
      fmt(alturaRoda(c, a, b, 4)) +
      ' m · uma volta em ' +
      b +
      ' min · acima de 4 m por ' +
      fmt(b / 2) +
      ' min',
    ([a, b, c]) => a === 2 && b !== 12 && c === b / 4,
  ),
  quadratica: modelo(
    [faixa('Coeficiente a', -3, 3), faixa('Coeficiente b', -6, 6), faixa('x', -4, 4, 0.5)],
    [-1, 4, 0],
    (a, b, c) =>
      'y = ' +
      a +
      'x² ' +
      (b < 0 ? '−' : '+') +
      ' ' +
      Math.abs(b) +
      'x + 4 · y(' +
      fmt(c) +
      ') = ' +
      fmt(curva('quadratica', c, a, b)) +
      (a ? ` · ${a > 0 ? 'mínimo' : 'máximo'} em x = ${fmt(-b / (2 * a))}` : ' · sem parábola'),
    ([a, b, c]) => a === -1 && b === 4 && c === 2,
  ),
  receita: modelo(
    [
      faixa('Preço (R$)', 20, 30, 0.5),
      lista('Venda', 'Só ingressos', 'Com R$ 5 de pipoca'),
      lista('Passo aceito', 'Reais inteiros', 'Meio real'),
    ],
    [20, 1, 1],
    (a, b, c) =>
      !c && !Number.isInteger(a)
        ? 'Preço fora do passo permitido'
        : `${540 - 10 * a} pessoas · ${br(receita(a, b))}`,
    ([a, b, c]) => a === 24.5 && !!b && !!c,
  ),
  potencias: modelo(
    [lista('Base', '2', '3', '10'), faixa('Expoente', 0, 8), faixa('Alvo', 1, 100, 1)],
    [0, 2, 64],
    (a, b, c) => {
      const base = [2, 3, 10][a]!
      return (
        base +
        ' elevado a ' +
        b +
        ' = ' +
        fmt(base ** b) +
        ' · log de ' +
        c +
        ' na base ' +
        base +
        ' ≈ ' +
        fmt(Math.log(c) / Math.log(base))
      )
    },
    ([a, b, c]) => !a && b === 6 && c === 64,
  ),
  fator: modelo(
    [
      faixa('Variação por hora (%)', -50, 50, 5),
      faixa('Horas', 0, 8),
      lista('Base', 'Atualizada', 'Inicial'),
    ],
    [-20, 1, 0],
    (a, b, c) =>
      c && 100 + a * b < 0
        ? 'A reta passou de zero. O modelo perdeu o sentido para uma quantidade restante.'
        : 'Restam ' +
          fmt(c ? 100 + a * b : curva('fator', b, a, 0)) +
          '% do inicial · ' +
          (c ? 'variação linear' : `fator ${fmt(1 + a / 100)}`),
    ([a, b, c]) => a === -20 && b === 3 && !c,
  ),
  espaco: modelo(
    [faixa('Largura', 1, 10), faixa('Profundidade', 1, 10), faixa('Altura', 1, 12)],
    [3, 4, 3],
    (a, b, c) => `Diagonal da base ${fmt(Math.hypot(a, b))} · espacial ${fmt(Math.hypot(a, b, c))}`,
    ([a, b, c]) => a === 3 && b === 4 && c === 12,
  ),
  piso: modelo(
    [faixa('Lados iguais', 3, 9), faixa('Peças no encontro', 2, 6), faixa('Lado (cm)', 1, 6)],
    [5, 3, 2],
    (a, b, c) => {
      const soma = (180 - 360 / a) * b
      return (
        fmt(soma) +
        '° · ' +
        (Math.abs(360 - soma) < 0.001 ? 'Encaixe exato' : soma > 360 ? 'Sobreposição' : 'Lacuna') +
        ' · perímetro ' +
        a * c +
        ' cm · área ' +
        fmt((a * c * c) / 4 / Math.tan(Math.PI / a)) +
        ' cm²'
      )
    },
    ([a, b]) => a === 6 && b === 3,
  ),
  mapa: modelo(
    [
      faixa('Latitude (°)', 0, 75, 5),
      lista('Projeção', 'Mercator', 'Cilíndrica equivalente'),
      faixa('Área real (km²)', 1, 10),
    ],
    [60, 0, 4],
    (a, b, c) =>
      'Pequena região · área aparente ' +
      fmt(b ? c : c / Math.cos((a * Math.PI) / 180) ** 2) +
      ' km² na escala equatorial · ' +
      (b ? 'área conservada' : 'ângulos locais conservados'),
    fixo(1),
  ),
  prazoBanco: modelo(
    [
      lista('Saque da primeira reserva', '03/06', '07/06'),
      faixa('Saque (R$)', 0, 600, 50),
      lista('Consulta', '10/06', '16/06'),
    ],
    [0, 200, 1],
    (a, b, c) => `Saldo ${br(linhaTempo(a, b, c).at(-1)!.saldo)} · TR zero e 0,5% no mês`,
    ([a, b, c]) => a === 1 && b === 200 && c === 1,
  ),
  parcelas: modelo(
    [
      faixa('Preço (R$)', 300, 900, 100),
      faixa('Meses', 2, 8),
      faixa('Acréscimo total (%)', 0, 30, 5),
    ],
    [600, 3, 10],
    (a, b, c) => {
      const l = fluxoCaixa(a, b, c)
      return (
        br(l[0]!.parcela) +
        ' por mês · total ' +
        br(l.at(-1)!.acumulado) +
        ' · valor hoje ' +
        br(l.reduce((s, x) => s + x.presente, 0)) +
        ' a 1% ao mês'
      )
    },
    fixo(1),
  ),
  resgate: modelo(
    [
      faixa('Dias', 100, 800, 10),
      faixa('Ganho bruto (R$)', 100, 800, 50),
      faixa('Custo (R$)', 0, 50, 5),
    ],
    [180, 600, 0],
    (a, b, c) => {
      const ir = a <= 180 ? 22.5 : a <= 360 ? 20 : a <= 720 ? 17.5 : 15
      return (
        'IR ' +
        fmt(ir) +
        '% sobre o ganho · ganho após imposto e custo ' +
        br(b * (1 - ir / 100) - c)
      )
    },
    ([a, b, c]) => a > 180 && b === 600 && !c,
  ),
  titulo: modelo(
    [
      faixa('Taxa anual de mercado (%)', 0, 20),
      faixa('Anos até receber', 1, 8),
      faixa('Resgate (R$)', 500, 1500, 100),
    ],
    [10, 2, 1200],
    (a, b, c) =>
      'Valor teórico hoje ' +
      br(c / (1 + a / 100) ** b) +
      ' · pagamento único sem taxas ou impostos',
    ([a, b, c]) => a > 10 && b === 2 && c === 1200,
  ),
  prova: modelo(
    [faixa('Monte A', 1, 12), faixa('Monte B', 1, 12), faixa('Transferir de B para A', 0, 6)],
    [7, 12, 0],
    (a, b, c) =>
      c > b ? 'Transferência impossível' : `${a + c} e ${b - c} · total ${a + b} · alvo 10 e 10`,
    ([a, b, c]) => a === 7 && b === 12 && c > 0,
    'Escreva uma prova curta. O que permanece igual e por que isso impede atingir o alvo?',
  ),
}
export type Estudo = keyof typeof estudos
export const contratoEstudo = z.enum(Object.keys(estudos) as [Estudo, ...Estudo[]])

export function lerVersao(tipo: Estudo, raw: string): Versao | null {
  let obj: unknown
  try {
    obj = JSON.parse(raw)
  } catch {
    return null
  }
  if (!obj || typeof obj !== 'object' || !('dados' in obj) || !('texto' in obj)) return null
  const { dados, texto } = obj
  if (
    !Array.isArray(dados) ||
    dados.length !== 3 ||
    typeof texto !== 'string' ||
    texto.length > 240
  )
    return null
  if (
    !estudos[tipo].controles.every(
      ({ min, max, passo }, i) =>
        Number.isFinite(dados[i]) &&
        dados[i] >= min &&
        dados[i] <= max &&
        Number.isInteger((dados[i] - min) / passo),
    )
  )
    return null
  return { dados: dados as Dados, texto: texto.trim() }
}
export function testarVersao(tipo: Estudo | undefined, v: Record<string, string>, raw: string) {
  if (!tipo) return 'Esta missão não usa o caderno.'
  const item = lerVersao(tipo, raw)
  if (!item) return 'Revise os controles da experiência.'
  const m = estudos[tipo]
  const salvo = JSON.stringify(item)
  if (!v.referencia) {
    if (projeto(tipo)) {
      const erro = validarEntrega(tipo, item, false)
      if (erro) return erro
    } else if (!item.dados.every((n, i) => n === m.inicio[i]))
      return 'Use Repor início e registre o primeiro cenário.'
    v.referencia = salvo
  } else {
    if (projeto(tipo)) {
      const base = lerVersao(tipo, v.referencia)
      if (!base || validarEntrega(tipo, base, false)) return 'Confira o primeiro envio.'
      const erro = validarEntrega(tipo, item, true)
      if (erro) return erro
    } else if (!m.teste(item.dados, m.inicio))
      return 'Compare com o pedido da segunda versão. Você pode repor o início sem perder o registro.'
    if (
      tipo === 'codigo' &&
      ![0, 3, 6, 9, 12, 15, 18, 21, 24].every((x) => executarReceita(item.texto, x) === (x + 6) / 3)
    )
      return 'Verifique o programa. A volta deve recuperar a entrada em todos os testes.'
    if (
      m.escrita &&
      (!/\p{L}{2,}\s+\S+/u.test(item.texto) || item.texto === lerVersao(tipo, v.referencia)?.texto)
    )
      return 'Inclua uma frase própria sobre a mudança antes de salvar.'
    v.producao = salvo
    v.revisou = 'sim'
    delete v['campo:fim']
  }
  return ''
}
