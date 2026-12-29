import type { Modelo } from '@sistemazero/core/activity-games/simulador'
import { escrito as num, reais } from './comum'

// Sequência reproduzível para comparar as primeiras dez retiradas com o conjunto.
export function sorteios(azuis: number, serie: number) {
  let seed = serie === 2 ? 4271 : 913
  return Array.from({ length: serie ? 100 : 10 }, () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647 < azuis / 5
  })
}
export function pesquisa(pergunta: number, amostra: number) {
  const [x = 0, y = 0] = [
    [9, 1],
    [6, 4],
    [24, 16],
  ][amostra] ?? [0, 0]
  return pergunta
    ? {
        itens: ['Robótica', 'Teatro'],
        votos: [
          [4, 6],
          [7, 3],
          [28, 12],
        ][amostra] ?? [0, 0],
      }
    : { itens: ['Futebol', 'Vôlei'], votos: [x, y] }
}
export const cercas = [1, 2, 3, 4, 6]
export const equipes = [1, 2, 3, 4, 6, 8]
export const turmas = [
  [7, 4, 6, 5, 8],
  [10, 3, 6, 2, 9],
]
export const percursos = ['★ ● ★', '★ ● ★ ★', '● ● ★']
export function observar(tipo: Modelo, [a = 0, b = 0, c = 0, d = 0]: number[]): string {
  const queda = b ? 'queda' : 'alta'
  switch (tipo) {
    case 'painel':
      return ['Veículo Lua 5', `Faltam ${10 - b} unidades.`, b >= 5 ? 'Sim' : 'Não'][a] ?? ''
    case 'trilha': {
      const pista = a ? [0, 1, 0, 0] : [1, 1, 0, 1],
        pedras = pista.slice(0, b).reduce((x, y) => x + y, 0)
      return (
        pista.map((x, i) => (i === b - 1 ? '▸' : '') + (x ? '◆' : '○')).join('  ') +
        ' · ' +
        pedras +
        ' pedra(s) e ' +
        (c ? 0 : b - pedras) +
        ' tentativa(s) em vazio.'
      )
    }
    case 'rotas':
      return (
        'A → ' +
        (a ? 'C' : 'B') +
        ' → D · ' +
        (b === a + 1 ? 'Ligação interrompida' : 'Mensagem entregue')
      )
    case 'potencias':
      return b
        ? `${2 ** a} partes e ${2 ** a - 1} marcas internas.`
        : `Uma faixa com ${2 ** a} camadas.`
    case 'senhas':
      return [1, 2, 3]
        .filter((x) => !b || x !== a)
        .map((x) => String(a) + x)
        .join(' · ')
    case 'caixas':
      return (
        'Distribuição mais equilibrada · ' +
        Array.from({ length: a }, (_, i) => Math.floor(b / a) + Number(i < b % a)).join(' / ')
      )
    case 'pistas':
      return ['ABC', 'ACB', 'BAC', 'BCA', 'CAB', 'CBA']
        .filter(
          (s) =>
            (a === 1 || s.indexOf('A') < s.indexOf('B')) &&
            (a === 0 || s.indexOf('B') < s.indexOf('C')),
        )
        .join(' · ')
    case 'conjuntos':
      return (
        [
          'Música · Lua e Sol',
          'Esporte · Íris',
          'Teatro · Vega',
          'Música e esporte · Astro. Nos três · Estrela.',
          'Lua, Sol, Íris, Vega, Astro e Estrela',
        ][a] ?? ''
      )
    case 'magico':
      return (
        'Primeira linha ' +
        (b + 7) +
        '. Coluna central ' +
        (10 + a) +
        '. Diagonal principal ' +
        (b + a + 2) +
        '.'
      )
    case 'gravador':
      return d
        ? a === 2
          ? 'Fechado, mas a permissão continua.'
          : 'Fechado. Microfone sem uso.'
        : !a
          ? 'Gravação simulada bloqueada.'
          : `▂▅▃▆▂ Aviso gravado na simulação.${b || c ? ' Há permissões extras.' : ''}`
    case 'corrida': {
      const pontos = Math.min(a, [2, 3, 1][b]!)
      return (
        percursos[b] +
        ' · ' +
        pontos +
        ' de ' +
        a +
        (pontos === a ? ' · Vitória!' : ' · Faltou estrela.')
      )
    }
    case 'mural':
      return (
        'Rota das estrelas · ' +
        a +
        ' pontos · ' +
        (b ? 'Arte da turma' : 'Foto sem permissão') +
        ' · ' +
        (c ? 'Equipe e base do sistema' : 'Só eu') +
        (d ? ' · Publicação simulada' : ' · Prévia')
      )
    case 'rede':
      return b
        ? 'Pacotes numerados 1, 2, 3. ' +
            ['Reordenados.', 'Reenvio de 2.', 'Cópia descartada.'][a]! +
            ' AU-RO-RA'
        : ['RA-AU-RO', 'RA-AU', 'RA-AU-AU-RO'][a]!
    case 'conversa':
      return (
        [
          'A imagem circulou ainda mais.',
          'Quem recebeu a piada encontrou apoio.',
          'A pessoa ficou sem apoio.',
        ][a]! + (b ? ' A moderação recebeu o alerta.' : ' A imagem voltou a circular.')
      )
    case 'aparelho':
      return a
        ? 'Bateria nova dura dois anos. Em ' +
            b +
            ' ano(s), ' +
            Math.ceil(b / 2) +
            ' bateria(s) usada(s) para reciclar.'
        : 'Um aparelho inteiro para descarte. O novo dura quatro anos.'
    case 'decimal':
      return `${a} décimos + ${b} centésimos = ${num((a * 10 + b) / 100)}`
    case 'regua':
      return (
        a +
        '/4 ' +
        (b < 0 ? '−' : '+') +
        ' ' +
        Math.abs(b) +
        '/8 = ' +
        (a * 2 + b) +
        '/8 = ' +
        ((2 * a + b) / 8).toLocaleString('pt-BR')
      )
    case 'termometro':
      return `${num(a)} °C ${b >= 0 ? '+ ' : ''}${num(b)} °C → ${num(a + b)} °C`
    case 'fracao':
      return num(a / 2) + (b ? ' ÷ ½ = ' : ' × ½ = ') + num(b ? a : a / 4)
    case 'parte':
      return `${b}% de ${a} = ${num((a * b) / 100)}`
    case 'divisores':
      return `${Math.floor(a / b)} grupos completos. Sobra ${a % b}.`
    case 'escala':
      return `${a * c} m por ${b * c} m. Área de ${a * b * c * c} m².`
    case 'grupos':
      return `24 fichas em ${equipes[a]!} equipe(s). Cada uma fica com ${24 / equipes[a]!}.`
    case 'razao':
      return (
        'Em ' +
        (a + b) +
        ' partes iguais de 24 L, azul recebe ' +
        num((24 * a) / (a + b)) +
        ' L e verde recebe ' +
        num((24 * b) / (a + b)) +
        ' L.'
      )
    case 'sequencia':
      return `${b ? `2 × ${a} + 2` : `4 + 2 × (${a} − 1)`} = ${2 * a + 2} lugares`
    case 'espelho':
      return (
        'Vértices finais ' +
        transformar(a, b, c)
          .map((p) => `(${p.join(', ')})`)
          .join(' ')
      )
    case 'angulos':
      return `Da marca zero ao raio, ${b ? 180 - a : a}°. A outra escala começa do lado oposto.`
    case 'ruas':
      return b
        ? 'As ruas formam 90°.'
        : 'Nos dois cruzamentos, ângulos correspondentes de ' +
            a +
            '°. Ao lado, ' +
            (180 - a) +
            '°.'
    case 'triangulo': {
      const [x = 0, y = 0, z = 0] = [a, b, c].sort((i, j) => i - j)
      return x + y <= z
        ? 'Os arcos não fecham um triângulo. Compare o maior lado com a soma dos outros.'
        : (x === z ? 'Equilátero' : x === y || y === z ? 'Isósceles' : 'Escaleno') +
            ' · ' +
            (x * x + y * y === z * z
              ? 'retângulo'
              : x * x + y * y > z * z
                ? 'acutângulo'
                : 'obtusângulo') +
            ' · soma interna 180°'
    }
    case 'quadro':
      return (
        (b || !a ? (c === 4 ? 'Quadrado e retângulo' : 'Retângulo') : 'Paralelogramo inclinado') +
        (b ? ' · A diagonal impede a inclinação.' : ' · Sem trava.')
      )
    case 'poligono':
      return a * b === 360
        ? `Fechou. Ângulo interno de ${180 - b}°.`
        : `Giro acumulado de ${a * b}°. Para fechar uma volta, complete exatamente 360°.`
    case 'roda':
      return (
        'Diâmetro ' +
        2 * a +
        ' cm. ' +
        (b ? `Percurso ${num(2 * Math.PI * a)} cm.` : `Centro até a borda ${a} cm.`)
      )
    case 'solido':
      return [
        '6 faces, 12 arestas e 8 vértices.',
        '5 faces, 9 arestas e 6 vértices.',
        '5 faces, 8 arestas e 5 vértices.',
      ][a]!
    case 'recorte':
      return `Área visível de ${num((a * b) / (c === 2 ? 2 : 1))} quadradinhos.`
    case 'urna': {
      const serie = sorteios(a, b)
      return (
        serie.filter(Boolean).length +
        ' azuis em ' +
        serie.length +
        ' retiradas. Chance por vez ' +
        20 * a +
        '%.'
      )
    }
    case 'amostra': {
      const { itens, votos } = pesquisa(a, b)
      return `Pesquisa simulada · ${itens.map((x, i) => `${x} ${votos[i]}`).join(' · ')} votos.`
    }
    case 'dados':
      return (
        (b ? [...turmas[a]!].sort((x, y) => x - y) : turmas[a]!).join(' · ') +
        ' pontos. Total de 30.'
      )
    case 'balanca': {
      const esquerda = [2 * a + 4, 2 * a, a][b]!
      const direita = [18, 14, 7][b]!
      return (
        esquerda + (esquerda === direita ? ' = ' : esquerda > direita ? ' > ' : ' < ') + direita
      )
    }
    case 'arredondar': {
      const passo = b ? 100 : 10
      return (
        'Estimativa ' +
        reais((Math.round(a / passo) * passo * c) / 100) +
        '. Total exato ' +
        reais((a * c) / 100) +
        '.'
      )
    }
    case 'capacidade':
      return (
        num(a / 4) +
        ' L. ' +
        (!b && a % 2 ? 'O nível fica entre duas marcas.' : 'O nível coincide com uma marca.')
      )
    case 'relogio': {
      const t = a * 60 + 45 + b
      return (
        (Math.floor(t / 60) % 24) +
        'h' +
        String(t % 60).padStart(2, '0') +
        (t >= 1440 ? ' do dia 1 de maio' : ' de 30 de abril')
      )
    }
    case 'cerca':
      return `Área 36 m². Cerca ${2 * (cercas[a]! + 36 / cercas[a]!)} m.`
    case 'extrato':
      return (
        'Saldo ' +
        reais(70 - a * 25) +
        '. Livre após a reserva ' +
        reais(70 - a * 25 - 10 * b) +
        '.'
      )
    case 'plano':
      return `Restam ${reais(70 - 10 * (a + b + c))} depois das três escolhas.`
    case 'oferta':
      return (
        reais((a ? 14 : 12) * b) +
        ' + frete ' +
        reais(a ? 0 : 6) +
        ' = ' +
        reais((a ? 14 : 12) * b + (a ? 0 : 6))
      )
    case 'preco':
      return `De R$ 100 para ${reais([100 - b, 100 + b, (100 + b) * (1 - b / 100)][a]!)}.`
    case 'juros':
      return (
        'Capital R$ 600. Juros ' +
        reais(b * (a ? 1 : 12)) +
        '. Total ' +
        reais(600 + b * (a ? 1 : 12)) +
        '.'
      )
    case 'credito':
      return (
        'Dívida ' +
        reais(a ? (3 - b) * 30 : 0) +
        '. Juros pagos ' +
        reais(a ? 3 * b : 0) +
        '. Caixa após despesas ' +
        reais(100 - (a ? 33 * b : 90) - (b >= 2 ? 8 : 0)) +
        '.'
      )
    case 'jornal':
      return b
        ? '“Tudo vai dobrar de preço!” · coluna de opinião.'
        : `Cesta do bairro · boletim de preços · ${reais(a ? 84 : 80)}`
    case 'prazo':
      return (
        (a < 2
          ? 'Carência. Saque bloqueado.'
          : a === 2
            ? 'Saque possível.'
            : 'Vencimento. Saldo devolvido.') + (b ? ' Passeio no dia 30.' : ' Festa no dia 14.')
      )
    case 'indice':
      return `Índice ${a ? 6 : 2}%. Saldo bruto ${reais(100 + (b ? (a ? 7 : 3) : 5))}.`
    case 'retirada': {
      const valor = b ? 200 : 100
      return (
        'Recebe ' +
        reais(valor * (a ? 1.01 : 1)) +
        '. Fica na conta ' +
        reais((200 - valor) * (a ? 1.01 : 1)) +
        '.'
      )
    }
    case 'garantia':
      return b
        ? 'Oscilação de preço não é coberta pelo FGC.'
        : [
            'O FGC pode cobrir o CDB elegível dentro dos limites.',
            'O Tesouro Nacional é o emissor. Não há FGC.',
            'O fundo tem patrimônio e riscos próprios. Sem FGC.',
          ][a]!
    case 'bolsa':
      return (
        (a ? 'Aluguel distribuído R$ 2' : 'Dividendo R$ 1') +
        '. Venda na ' +
        queda +
        ' por ' +
        reais(b ? 45 : 54) +
        '. Resultado ' +
        reais((b ? 45 : 54) - 50 + (a ? 2 : 1)) +
        '.'
      )
    case 'anuncio':
      return (
        'Produto ' +
        reais(a ? 36 : 29) +
        (b ? ` + entrega ${reais(a ? 0 : 12)} = ${reais(a ? 36 : 41)}` : ' · Entrega no carrinho') +
        (b === 2 ? ' · Simulação encerrada. Pode revisar.' : '')
      )
  }
}
export function transformar(a: number, b: number, c: number) {
  return [
    [1, 1],
    [2, 1],
    [1, 2],
  ].map(([x = 0, y = 0]) => {
    const [u = 0, v = 0] = [
      [x, y],
      [x, -y],
      [-x, y],
      [-x, -y],
      [-y, x],
    ][a] ?? [x, y]
    return [u * c + b, v * c]
  })
}
