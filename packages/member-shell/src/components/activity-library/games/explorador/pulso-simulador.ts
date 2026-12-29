import type { ExploradorGameProps } from './tipos'

export type PropsPulso = ExploradorGameProps<'aula_vs_computacao'>
export type Cenario = PropsPulso['config']
export type Plano = readonly number[]
export const emFila = (c: Cenario) => c.cena === 'fluxo' || c.cena === 'pedido'
export const nomeBloco = (c: Cenario, p: Plano, i: number) => c.grupos[i]?.opcoes[p[i] ?? -1] ?? '…'
export type Quadro = {
  texto: string
  itens: string[]
  foco: number
  nota: string
  valores?: number[]
  alertas?: readonly string[]
  base?: number
  robo?: number
  codigo?: string
  instrucao?: number
  caminho?: number[]
  grafico?: 'linha' | 'fatias'
  limite?: number
}
function q(
  texto: string,
  itens: string[],
  nota = '',
  foco = -1,
  extra: Partial<Quadro> = {},
): Quadro {
  return { texto, itens, nota, foco, ...extra }
}
export const quente = [18, 28, 31],
  umido = [26, 38, 52]
export function rega(inicio: number, dose: number, dados: readonly number[], limite = 30) {
  let saldo = inicio
  return dados.map((v) => {
    const precisa = v < limite
    const abriu = precisa && saldo >= dose
    if (abriu) saldo -= dose
    return { precisa, abriu, saldo }
  })
}
export function partida(c: Cenario, p: Plano) {
  const padrao = p.map((x, i) => (x < 0 ? c.grupos[i]!.nome : nomeBloco(c, p, i)))
  const inicio = (itens: string[], valores: number[]) =>
    q('Antes do teste', itens, '', -1, { valores })
  switch (c.cena) {
    case 'limiar':
      return inicio(['A • 22%', 'B • 30%', 'C • 41%'], [22, 30, 41])
    case 'balanco':
      return inicio(['A • 18%', 'B • 28%', 'C • 31%'], quente)
    case 'tanque':
      return inicio(['Início • 12 L'], [100])
    case 'custos':
      return q(
        '16 sensores em ordem',
        Array.from({ length: 16 }, (_, i) => String(i + 1)),
      )
    case 'gerador':
    case 'depurar':
      return q('Robô na base', ['Base', '1', '2', '3'], '', 0)
    case 'rota':
      return q('Da base ao sensor', [], 'Evite o obstáculo central.', -1, { robo: 6 })
    case 'sensor':
      return q('Pista de teste', ['Base', 'Livre', 'Livre', 'Caixa'], '', 0)
    case 'escala':
      return inicio(['Dia 1 • 98 L', 'Dia 2 • 99 L'], [98, 99])
    case 'vies':
      return inicio(['Sol • 9 de 10', 'Sombra • 3 de 6'], [90, 50])
    case 'fluxo':
    case 'pedido':
      return q(
        'Sua sequência',
        padrao.map((v, i) => (p[i] === -1 ? 'Passo ' + (i + 1) : v)),
      )
    default:
      return q('Sua proposta', padrao, 'Escolha os blocos e acompanhe o resultado.')
  }
}
/**
 * O "Ver exemplo": monta o plano de exemplo da cena (`config.exemplo`), uma escolha por quadro, e
 * para antes do teste. O exemplo ensina o gesto de montar; o resultado de um plano só aparece no
 * teste do próprio estudante, para o exemplo nunca dizer qual escolha passa ou falha.
 */
export function quadrosDoExemplo(c: Cenario): Quadro[] {
  const exemplo = c.exemplo
  if (!exemplo) return []
  return [
    ...exemplo.map((_, i) => ({
      ...partida(
        c,
        exemplo.map((v, k) => (k <= i ? v : -1)),
      ),
      texto: c.grupos[i]!.nome + ' • ' + nomeBloco(c, exemplo, i),
      nota: 'Montando o exemplo • ' + (i + 1) + ' de ' + exemplo.length,
    })),
    {
      ...partida(c, exemplo),
      texto: 'Exemplo montado',
      nota: 'O resultado aparece quando você testa o seu plano.',
    },
  ]
}
export function simularPulso(c: Cenario, p: Plano): Quadro[] {
  if (p.includes(-1)) return [partida(c, p)]
  const [a, b, d] = p as readonly [number, number, number]
  const nomes = p.map((_, i) => nomeBloco(c, p, i))
  const etapas: Quadro[] = []
  const resultado = (texto: string, nota: string, itens = nomes, valores?: number[]) => [
    ...nomes.map((v, i) => q(c.grupos[i]!.nome + ' • ' + v, nomes.slice(0, i + 1), '', i)),
    q(texto, itens, nota, -1, valores ? { valores } : {}),
  ]
  switch (c.cena) {
    case 'limiar': {
      const limite = [25, 30, 40][a]!,
        alertas: string[] = []
      return [22, 30, 41].map((v, i) => {
        const avisar = b ? v < limite : v <= limite
        if (avisar) alertas.push('ABC'[i]!)
        return q(
          'Alertas • ' + (alertas.join(', ') || 'nenhum'),
          ['A • 22%', 'B • 30%', 'C • 41%'],
          (d ? '1 função compartilhada' : '3 cópias para atualizar') +
            ' • ' +
            (avisar ? 'avisar' : 'sem alerta') +
            (i === 2 && limite !== 30
              ? ' • Com 27%, sua regra ' + (27 < limite ? 'avisa.' : 'não avisa.')
              : ''),
          i,
          {
            valores: [22, 30, 41],
            alertas: [...alertas],
            limite,
            codigo: v + (b ? ' < ' : ' ≤ ') + limite + ' → ' + (avisar ? 'sim' : 'não'),
          },
        )
      })
    }
    case 'fluxo':
    case 'pedido': {
      const sensor = c.cena === 'fluxo'
      const ordem = sensor ? [2, 1, 3, 0] : [3, 1, 2, 0]
      const notas = sensor
        ? [
            'Entradas • 22 e −4',
            '−4 foi rejeitado. Resta 22.',
            '22 é menor que 30.',
            '22 • alerta. −4 • repetir leitura.',
          ]
        : [
            'Consulta HTTPS enviada',
            'Roteador da escola',
            'Conexão com a internet',
            'Servidor recebeu a consulta.',
          ]
      for (const [i, x] of p.entries()) {
        const ok = x === ordem[i]
        etapas.push(
          q(
            ok ? nomes[i]! : 'Sequência interrompida',
            nomes.slice(0, i + 1),
            ok
              ? notas[i]!
              : 'Antes de “' +
                  nomes[i] +
                  '”, falta a etapa “' +
                  c.grupos[0]!.opcoes[ordem[i]!] +
                  '”.',
            i,
          ),
        )
        if (!ok) break
      }
      return etapas
    }
    case 'custos': {
      let pos = 0
      const visitados: number[] = []
      while (pos < 16) {
        pos = a ? Math.floor((pos + 1 + 16) / 2) : pos + 1
        visitados.push(pos)
        const fim = pos === 16
        etapas.push(
          q(
            fim
              ? 'Encontrado em ' + visitados.length + ' consultas'
              : 'Consulta ' + visitados.length,
            Array.from({ length: 16 }, (_, i) => String(i + 1)),
            fim
              ? 'Estimativa • ' + nomes[1] + '  /  medição • ' + visitados.length
              : 'Trecho a examinar • ' + (pos + 1) + ' a 16',
            pos - 1,
            { base: pos },
          ),
        )
      }
      return etapas
    }
    case 'versao':
      return resultado(
        !d
          ? 'Só a abertura foi verificada'
          : a
            ? 'Arquivo salvo em B pelo teclado'
            : 'Ação indisponível pelo teclado',
        (b ? 'Redes diferentes impedem isolar a versão. ' : 'Condições iguais. ') +
          (d ? 'Teste de salvamento.' : 'Falta tentar salvar pelo teclado.'),
        ['A • 1 s', 'B • 1,8 s'],
        [50, 90],
      )
    case 'gerador':
    case 'depurar': {
      const gerar = c.cena === 'gerador'
      if (gerar && !a)
        return [
          q('Etiqueta • ' + (b + 1), ['Base', '1', '2', '3'], 'O dado não gerou instruções.', 0),
        ]
      const n = gerar ? b + 1 : a + 2
      const programa = Array.from({ length: n }, (_, i) => {
        const ler = !gerar && d && i === n - 1 ? [] : ['LER']
        return gerar || b ? ['AVANÇAR', ...ler] : [...ler, 'AVANÇAR']
      }).flat()
      const dados: string[] = []
      let pos = 0
      const locais = ['Base', '1', '2', '3']
      const codigo = programa.join(' → ')
      etapas.push(q('Programa gerado', locais, programa.length + ' instruções', 0, { codigo }))
      for (const [i, op] of programa.entries()) {
        if (op === 'LER') dados.push(locais[pos]!)
        else pos++
        etapas.push(
          q(i + 1 + ' • ' + op, locais, 'Leituras • ' + (dados.join(', ') || 'nenhuma'), pos, {
            codigo,
            instrucao: i,
          }),
        )
      }
      return etapas
    }
    case 'tanque': {
      let saldo = 12
      const itens = ['Início • 12 L'],
        valores = [100]
      for (let dia = 1; dia <= 3; dia++) {
        saldo += a - b - 2
        itens.push('Dia ' + dia + ' • ' + saldo + ' L')
        valores.push((saldo / 12) * 100)
        etapas.push(
          q(
            'Reserva • ' + saldo + ' L',
            [...itens],
            'Entra ' + a + ' L e sai ' + (b + 2) + ' L por dia.',
            dia,
            { valores: [...valores] },
          ),
        )
      }
      return etapas
    }
    case 'limite':
      return [1, 2, 3].map((i) =>
        q(
          i === 3 ? 'Limite de tempo' : 'Passo ' + i,
          ['1', '2', '3', '4'],
          i < 3
            ? 'Contador ainda em execução'
            : !a
              ? 'Falta um passo, não há prova de repetição.'
              : b
                ? 'Este teste não resolve o problema geral.'
                : 'Uma regra universal não existe.',
          i - 1,
        ),
      )
    case 'rota': {
      const caminho = [6]
      let x = 0,
        y = 2
      for (const [i, v] of p.entries()) {
        x += v
        y -= 1 - v
        const fora = x > 2 || y < 0,
          bate = x === 1 && y === 1
        if (!fora && !bate) caminho.push(y * 3 + x)
        etapas.push(
          q(
            fora
              ? 'Saiu da grade'
              : bate
                ? 'Caminho bloqueado'
                : x === 2 && y === 0
                  ? 'Sensor alcançado'
                  : nomes[i]!,
            [],
            'Movimento ' + (i + 1) + ' • ' + nomes[i],
            i,
            { robo: caminho.at(-1)!, caminho: [...caminho] },
          ),
        )
        if (fora || bate) break
      }
      return etapas
    }
    case 'sensor': {
      let pos = 0
      for (let i = 0; i < 3; i++) {
        const anda = i === 2 ? b : a
        if (anda) pos++
        etapas.push(
          q(
            pos === 3 ? 'Colisão' : anda ? 'Avançar' : 'Parar',
            ['Base', 'Livre', 'Livre', 'Caixa'],
            'Sensor • ' + (i === 2 ? 'bloqueado' : 'livre') + ' / posição ' + pos,
            pos,
          ),
        )
        if (!anda) break
      }
      return etapas
    }
    case 'carga': {
      const capacidade = 6 + a * 2
      const pico = b ? 4 : 8
      return resultado(
        pico > capacidade
          ? 'Segundo lote rejeitado'
          : a + b > 1
            ? '8 MB recebidos, custo acima do limite'
            : '8 MB recebidos',
        'Capacidade • ' + capacidade + ' MB/min. Custo • ' + (a + b) + ' de 1 crédito.',
        ['Minuto 1 • ' + pico + ' MB', 'Minuto 2 • ' + (b ? 4 : 0) + ' MB'],
        [pico * 12.5, b ? 50 : 0],
      )
    }
    case 'coleta':
      return resultado(
        a ? 'Total agregado' : 'Visitantes identificáveis',
        b ? 'Sem previsão de descarte.' : 'Exclusão programada em 4 semanas.',
      )
    case 'aviso':
      return resultado(
        a
          ? 'Contatos expostos'
          : !b
            ? 'Lista enviada ao grupo'
            : d
              ? 'Relato com dados de terceiros'
              : 'Instalação suspensa e suporte avisado',
        'Simulação local. Nenhum contato real foi usado.',
      )
    case 'consulta': {
      const valores = a ? (b ? [20, 0, 40] : [20, 40]) : [50, 70]
      const soma = valores.reduce((x, y) => x + y, 0)
      return resultado(
        'Média • ' + soma + ' ÷ ' + valores.length + ' = ' + soma / valores.length + '%',
        'Sua estimativa • ' + nomes[2],
        valores.map((v, i) => 'Leitura ' + (i + 1) + ' • ' + v + '%'),
        valores,
      )
    }
    case 'serie': {
      const valores = a ? [20, 50, 45] : [45, 20, 50]
      const serie = resultado(
        b
          ? 'Datas tratadas como fatias'
          : 'Variação exibida • +' + (valores[2]! - valores[0]!) + ' pontos',
        b ? 'As leituras não formam partes de um todo.' : 'Sua estimativa • ' + nomes[2],
        (a ? ['Seg', 'Ter', 'Qua'] : ['Qua', 'Seg', 'Ter']).map(
          (x, i) => x + ' • ' + valores[i] + '%',
        ),
        valores,
      )
      serie.at(-1)!.grafico = b ? 'fatias' : 'linha'
      return serie
    }
    case 'modelo':
      return resultado(
        !a
          ? 'A regra não dispara a 40%'
          : b
            ? 'O modelo tem maioria de secas'
            : !d
              ? 'Rega sem verificação'
              : 'Conflito encaminhado para revisão',
        'A medida e a maioria dos exemplos apontam em direções diferentes.',
        ['40% ≥ 30%', 'Seca • 3 votos', 'Úmida • 1 voto'],
      )
    case 'vies':
      return resultado(
        a
          ? 'O sol teve mais acertos proporcionais'
          : b !== 1
            ? 'Confira a razão 3 ÷ 6'
            : d
              ? 'Amostra independente'
              : 'Avaliação com fotos já vistas',
        'Compare acertos por condição de iluminação.',
        ['Sol • 90%', 'Sombra • 50%'],
        [90, 50],
      )
    case 'escala':
      return resultado(
        a ? 'Escala a partir de zero' : 'Eixo cortado em 97 L',
        (b ? 'Origem incerta. ' : 'Boletim identificado. ') +
          'Diferença real • 1 L. ' +
          (d ? 'O volume não dobrou.' : ''),
        ['98 L', '99 L'],
        a ? [98, 99] : [50, 100],
      )
    case 'errata':
      return resultado(
        !a
          ? 'Valor antigo mantido'
          : !b
            ? 'Alteração sem histórico'
            : d
              ? 'Aviso fora da turma'
              : 'Correção entregue à turma',
        'Versão original • 50%. Fonte revista • 45%.',
      )
    case 'plantao':
      return resultado(
        a && b
          ? '1 alerta noturno aos estudantes'
          : (a ? b : 2 + b) + ' alertas noturnos aos estudantes',
        b ? 'A urgência foi enviada a estudantes.' : 'Urgência com a equipe adulta.',
        a
          ? ['8 h • resumo', '9 h • aviso', b ? '22 h • turma' : '22 h • plantão']
          : ['9 h', '21 h', '22 h', '23 h'],
      )
    case 'oficio': {
      const min = (a ? 5 : 20) + (b ? 0 : 10)
      return resultado(
        'Turno • ' + min + ' min',
        (b ? 'Sem revisão. ' : 'Revisão mantida. ') + 'Previsão • ' + nomes[2],
        ['Antes • 30 min', 'Proposta • ' + min + ' min'],
        [100, (min / 30) * 100],
      )
    }
    case 'equipe':
      return resultado(
        !a
          ? 'Edição aberta a visitantes'
          : b
            ? 'Fora do horário, sem revisão'
            : !d
              ? 'Sem recuperação'
              : 'Revisão com histórico',
        'Simulação de permissões e colaboração em dupla.',
      )
    case 'respeito':
      return resultado(
        a
          ? 'Exposição diante do grupo'
          : !b
            ? 'A agressão voltou a circular'
            : d
              ? 'Perfil divulgado'
              : 'Apoio reservado e moderação acionada',
        'Encaminhamento simulado. Nada foi enviado.',
      )
    case 'licenca':
      return resultado(
        !a ? 'Permissão não confirmada' : a === b + 1 ? 'Ficha compatível' : 'Atribuição incorreta',
        'Um crédito não substitui a autorização de uso.',
      )
    case 'midia':
      return resultado(
        a
          ? 'Narração sem alternativa'
          : !b
            ? 'Faltam os valores na descrição'
            : d
              ? 'Público fora da autorização'
              : 'Boletim disponível para a turma',
        'Prévia local • queda de 9 para 6 litros.',
        ['Antes • 9 L', 'Depois • 6 L'],
        [100, (100 * 6) / 9],
      )
    case 'escopo': {
      const horas = (a ? 3 : 5) + (b ? 0 : 2)
      return resultado(
        'Margem • ' + (6 - horas) + ' h',
        b ? 'Sem teste.' : !d ? 'Sem validação por colega.' : 'Com revisão em dupla.',
        ['Limite • 6 h', 'Plano • ' + horas + ' h'],
        [600 / 7, (horas * 100) / 7],
      )
    }
    case 'defesa':
      return resultado(
        a
          ? 'Garantia sem base'
          : !b
            ? 'Faltou acompanhar a umidade'
            : d
              ? 'Sem revisão futura'
              : 'Piloto com revisão combinada',
        'Teste de dois dias • queda de 3 L. Impacto futuro ainda incerto.',
      )
    case 'balanco': {
      const t = rega(8, b + 1, quente, [20, 30, 35][a])
      return t.map((x, i) =>
        q(
          'Reserva • ' + x.saldo + ' L',
          quente.map((v, j) => 'ABC'[j] + ' • ' + v + '%'),
          'Canteiro ' +
            'ABC'[i] +
            (x.abriu
              ? ' • recebeu ' + (b + 1) + ' L'
              : x.precisa
                ? ' • água insuficiente'
                : ' • sem rega'),
          i,
          { valores: quente, limite: [20, 30, 35][a]! },
        ),
      )
    }
    case 'painel': {
      const ini = [5, 6, 8][a]!
      const dias = [quente, umido].map((dia, i) => {
        const t = rega(ini, b + 1, dia)
        const saldo = t.at(-1)!.saldo
        return q(
          (i ? 'Úmido' : 'Quente') + ' • reserva de ' + saldo + ' L',
          dia.map((v, j) => 'ABC'[j] + ' • ' + v + '%'),
          b < 1
            ? 'Dose abaixo do mínimo'
            : t.some((x) => x.precisa && !x.abriu) || saldo < 2
              ? t.some((x) => x.precisa && !x.abriu)
                ? 'Faltou água para uma dose inteira.'
                : 'Reserva abaixo dos 2 L exigidos.'
              : !d
                ? 'Falta identificar o modelo'
                : 'Rega e reserva atendidas',
          -1,
          { valores: dia },
        )
      })
      const falha = dias.find((_, i) => b < 1 || !d || ini - (i === 0 ? 2 : 1) * (b + 1) < 2)
      return [
        ...dias,
        q(
          falha ? 'Revise o plano' : 'Plano viável nos dois dias',
          dias.map((x) => x.texto),
          falha
            ? (falha === dias[0] ? 'Dia quente • ' : 'Dia úmido • ') + falha.nota
            : 'Rega e reserva atendidas nos dois dias',
          falha ? dias.indexOf(falha) : -1,
        ),
      ]
    }
  }
}
