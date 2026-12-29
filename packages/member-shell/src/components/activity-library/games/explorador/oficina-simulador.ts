import type { ExploradorGameProps } from './tipos'

export type PropsOficina = ExploradorGameProps<'aula_rl_computacao'>
export type Cenario = PropsOficina['config']
export type Plano = readonly number[]
export const emFila = (c: Cenario) => c.cena === 'sequencia' || c.cena === 'rede'
export const nomeBloco = (c: Cenario, p: Plano, i: number) => c.grupos[i]?.opcoes[p[i] ?? -1] ?? '…'
export const TURNOS = [
  { nome: 'Manhã', lugares: 6, reservas: 5 },
  { nome: 'Tarde', lugares: 4, reservas: 4 },
] as const
export type Quadro = {
  saldos?: readonly number[]
  texto: string
  itens: string[]
  nota: string
  foco: number
  barras?: number[]
  intervalos?: readonly Intervalo[]
  comparacao?: string[]
  robo?: number
  caminho?: number[]
  codigo?: string[]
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

export function calcular(manha: number, total: number, pedidos: readonly [number, number]) {
  const vagas = [manha, total - manha]
  const turnos = pedidos.map((n, i) => {
    const oferta = vagas[i]!
    const inscritos = Math.min(n, oferta)
    return { oferta, inscritos, espera: n - inscritos, livres: oferta - inscritos }
  })
  return {
    turnos,
    espera: turnos.reduce((s, t) => s + t.espera, 0),
    livres: turnos.reduce((s, t) => s + t.livres, 0),
  }
}
type Intervalo = { chegadas: number; anterior: number; atendidos: number; espera: number }
export function simularFila(primeiro: number): Intervalo[] {
  let pendentes = 0
  return [primeiro, 8 - primeiro].map((chegadas) => {
    const anterior = pendentes
    const atendidos = Math.min(4, anterior + chegadas)
    pendentes = anterior + chegadas - atendidos
    return { chegadas, anterior, atendidos, espera: pendentes }
  })
}
export const cenarios = [
  [6, 3],
  [4, 5],
] as const
function divisao(a: number, total: number, pedidos: readonly [number, number], mostrar = true) {
  const r = calcular(a, total, pedidos)
  return q(
    'Manhã • ' + a + ' vagas   /   Tarde • ' + (total - a),
    r.turnos.map(
      (t, i) =>
        (i ? 'Tarde' : 'Manhã') +
        ' • ' +
        t.inscritos +
        ' de ' +
        t.oferta +
        (mostrar ? ' · espera ' + t.espera : ''),
    ),
    'Vagas livres • ' +
      r.livres +
      (mostrar ? '   /   Em espera • ' + r.espera : '   /   Pedidos excedentes invisíveis'),
    -1,
    { barras: r.turnos.map((t) => t.inscritos) },
  )
}
export function partida(c: Cenario, p: Plano) {
  const itens = p.map((x, i) => (x < 0 ? c.grupos[i]!.nome : nomeBloco(c, p, i)))
  const a = p[0] ?? -1
  switch (c.cena) {
    case 'trajeto':
      return q('Da base à bancada', itens, '', -1, { robo: 3, caminho: [3] })
    case 'sensor':
      return q('Teste do sensor', itens, '', -1, { robo: 0, caminho: [0] })
    case 'agenda':
      if (a >= 0) {
        const r = divisao(a + 4, 10, cenarios[0], p[1] !== 1)
        return {
          ...r,
          texto: 'Prévia de A • ' + r.texto,
          nota: r.nota + ' • Teste para conferir B.',
        }
      }
      return q(
        'Dez vagas para dois turnos',
        ['Manhã • ?', 'Tarde • ?'],
        'Ajuste a divisão e teste os dois cenários.',
      )
    case 'acordo':
      if (a >= 0)
        return q(
          'Divisão das oito vagas',
          ['Manhã • ' + (a + 3), 'Tarde • ' + (5 - a)],
          'Estime a espera antes de testar.',
          -1,
          { barras: [a + 3, 5 - a] },
        )
      return q('Pedidos por turno', ['Manhã • 5', 'Tarde • 3'], 'Distribua oito vagas.', -1, {
        barras: [5, 3],
      })
    case 'gerar':
      return q('Contador • 41', itens, '', -1, {
        codigo:
          a === 1 ? Array.from({ length: (p[1] ?? -1) < 0 ? 0 : p[1]! + 2 }, () => 'EMITIR') : [],
      })
    default:
      return q(
        emFila(c) ? 'Ordem das etapas' : 'Seu plano',
        itens,
        '',
        p.findIndex((v) => v === -1),
      )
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
/** O lote da cena `parada`: seis pedidos, um por passo; a primeira tentativa parou no quinto. */
export const PARADA_PEDIDOS = 6
export function simularOficina(c: Cenario, p: Plano): Quadro[] {
  if (p.includes(-1)) return [partida(c, p)]
  const [a = 0, b = 0, d = 0] = p
  const nomes = p.map((_, i) => nomeBloco(c, p, i))
  const linha = (texto: string, nota: string, foco: number) => q(texto, nomes, nota, foco)
  const passos = (...efeitos: string[]) => efeitos.map((t, i) => linha(nomes[i]!, t, i))
  switch (c.cena) {
    case 'arquivo':
      return [
        q(
          a ? 'Cópia no aparelho' : 'Endereço na internet',
          ['Com rede', 'Sem rede'],
          a ? 'Aviso e horários disponíveis.' : 'A página abre agora.',
          0,
        ),
        q(
          b ? 'O nome aparece na lista' : a ? 'O aviso abriu sem rede' : 'O site está indisponível',
          ['Com rede', 'Sem rede'],
          b
            ? 'O conteúdo ainda não foi testado.'
            : a
              ? 'Confira a data antes de usar a cópia.'
              : 'Um endereço não guarda os horários.',
          1,
        ),
      ]
    case 'versao':
      return [
        q(
          nomes[0]!,
          ['Sexta', a === 2 ? 'Sábado ausente' : 'Sábado'],
          a ? 'Edição disponível.' : 'Apenas leitura.',
        ),
        q(
          !a ? 'Sem fonte editável' : b ? 'Versão 3 salva' : 'Versão 1 substituída',
          [
            b || !a ? 'v1 • preservada' : 'v1 • alterada',
            'v2 • sexta',
            !a || !b ? 'Sem v3' : a === 1 ? 'v3 • sexta e sábado' : 'v3 • sexta',
          ],
          !a
            ? 'A operação exige acesso à edição.'
            : !b
              ? 'Você perdeu o original.'
              : a === 2
                ? 'Sábado segue ausente.'
                : 'Há uma versão recuperada e outra para consulta.',
        ),
      ]
    case 'criterio': {
      const ordem = a ? ['A', 'B', 'C'] : ['C', 'B', 'A']
      return ordem.map((x, i) =>
        q(
          'Pedido ' + x,
          ordem.map(
            (v, j) =>
              v +
              (j > i
                ? ' • a conferir'
                : j < 2
                  ? ' • confirmado'
                  : b
                    ? ' • fora da lista'
                    : ' • espera'),
          ),
          i < 2
            ? 'Vagas restantes • ' + (1 - i)
            : b
              ? 'Sem registro para acompanhar o pedido.'
              : a
                ? 'A ordem de chegada foi mantida.'
                : 'Quem chegou primeiro ficou em espera.',
          i,
        ),
      )
    }
    case 'sequencia':
    case 'rede': {
      const rede = c.cena === 'rede'
      const ordem = rede ? [2, 3, 0, 1] : [1, 3, 0, 2]
      const frases = rede
        ? [
            'A consulta sai do navegador.',
            'O roteador encaminha o pedido.',
            'O provedor leva o pedido à rede externa.',
            'O serviço recebe a consulta e responde. O HTTPS protege os dados no trajeto.',
          ]
        : [
            'Turno definido.',
            'Saldo consultado • 1 vaga.',
            'Reserva salva • 0 vagas.',
            'Comprovante emitido após a reserva.',
          ]
      const falhas = rede
        ? [
            'A solicitação precisa partir do aparelho.',
            'Falta a saída da rede local.',
            'O pedido ainda não chegou ao provedor.',
            'O serviço não recebeu a consulta.',
          ]
        : [
            'Sem o turno, não há saldo a consultar.',
            'A disponibilidade não foi conferida.',
            'A vaga ainda não foi registrada.',
            'O comprovante ficou pendente.',
          ]
      const quadros = []
      for (const [i, v] of p.entries()) {
        const ok = v === ordem[i]
        quadros.push(
          linha(
            (ok ? 'Etapa ' : 'Interrupção na etapa ') + (i + 1) + ' • ' + nomes[i],
            ok ? frases[i]! : falhas[i]!,
            i,
          ),
        )
        if (!ok) break
      }
      if (rede && quadros.length === 4 && p[3] === 1) {
        for (const i of [2, 1, 0])
          quadros.push(
            linha(
              'Resposta • ' + nomes[i],
              i === 0
                ? 'A agenda chegou ao navegador.'
                : i === 2
                  ? 'O provedor encaminha a resposta à associação.'
                  : 'O roteador entrega a resposta ao aparelho que fez o pedido.',
              i,
            ),
          )
      }
      return quadros
    }
    case 'saldo': {
      const saldos = TURNOS.map(({ lugares, reservas }) =>
        a ? lugares - reservas : lugares + reservas,
      )
      return TURNOS.map(({ lugares: n, reservas: r }, i) => {
        const saldo = saldos[i]!
        return q(
          (i ? 'Tarde' : 'Manhã') + ' • ' + n + (a ? ' − ' : ' + ') + r + ' = ' + saldo,
          ['Lugares • ' + n, 'Reservas • ' + r, 'Saldo • ' + saldo],
          !a
            ? 'O saldo excedeu a capacidade.'
            : i
              ? 'Manhã • 1 livre. Tarde • 0 livres. Você escolheu ' + nomes[1]!.toLowerCase() + '.'
              : 'Há uma vaga livre.',
          2,
          { barras: [n, r, saldo], saldos: saldos.slice(0, i + 1) },
        )
      })
    }
    case 'limite': {
      let saldo = 1
      const itens: string[] = []
      return ['A', 'B'].map((x, i) => {
        const l = b ? 1 : saldo
        const aceita = a ? l > 0 : l >= 0
        if (aceita) saldo--
        itens.push(x + (aceita ? ' • aceito' : ' • espera'))
        return q(
          'Saldo após ' + x + ' • ' + saldo,
          [...itens],
          saldo < 0
            ? b
              ? 'B consultou o saldo antigo.'
              : 'Zero também passou pela condição.'
            : 'Saldo consultado • ' + l,
          i,
        )
      })
    }
    case 'lista': {
      const dados = a ? ['31', '32', '31', '33'] : ['31', '31', '33']
      const lista = b ? [...new Set(dados)] : dados
      return [
        q('Depois do filtro', dados, a ? 'O pedido cancelado entrou.' : 'O pedido cancelado saiu.'),
        q(
          'Total obtido • ' + lista.length,
          lista,
          'Sua estimativa • ' +
            nomes[2] +
            (b ? '   /   Um registro por código.' : '   /   O 31 aparece duas vezes.'),
        ),
      ]
    }
    case 'ficha': {
      const itens = ['33 • manhã ativa', '31 • manhã ativa', '32 • tarde cancelada']
      const i = a ? 0 : 2
      const inicio = q(
        'Registro localizado',
        [...itens],
        'Confira o código antes de mudar o turno.',
        i,
      )
      if (a) itens[i] = b ? '33 • tarde ativa' : '33 • manhã cancelada'
      return [
        inicio,
        q(
          a ? 'Pedido 33 atualizado' : 'O pedido 32 já estava assim',
          itens,
          !a
            ? 'O pedido 33 não foi alterado.'
            : b
              ? 'A situação continua ativa.'
              : 'A mudança cancelou a reserva.',
          i,
        ),
      ]
    }
    case 'custo':
      return [4, 8].map((n) =>
        q(
          n + ' linhas • ' + (a ? 2 : n) + ' × ' + n + ' = ' + (a ? 2 : n) * n,
          ['Todos os pares • ' + n * n, 'Duas passagens • ' + 2 * n],
          n === 4
            ? 'As duas rotinas recebem o mesmo lote.'
            : 'Sua estimativa para oito linhas • ' + nomes[1],
          a,
          { barras: [n * n, 2 * n] },
        ),
      )
    case 'retomada':
      return [
        q(
          'Abertura em ' + (a + 1) + ' s',
          ['Campo 1', 'Campo 2', 'Pendente'],
          a ? 'Dois campos salvos.' : 'Rascunho apenas na tela.',
        ),
        q(
          b ? 'Teste encerrado cedo' : 'Após a queda da conexão',
          b
            ? ['Retomada desconhecida']
            : a
              ? ['Recuperado', 'Recuperado', 'Pendente']
              : ['Vazio', 'Vazio', 'Vazio'],
          b
            ? 'O tempo de abertura não mede o retrabalho.'
            : a
              ? 'Falta preencher um campo.'
              : 'É preciso preencher tudo novamente.',
        ),
      ]
    case 'falha':
      return passos(
        a
          ? 'O pedido fica no aparelho como pendência, sem reservar vaga.'
          : 'O segundo terminal também depende do serviço indisponível.',
        b
          ? 'O saldo antigo pode prometer a mesma vaga duas vezes.'
          : a
            ? 'Com a rede de volta, confira o saldo central e registre uma única vez.'
            : 'Ao reconectar, o pedido terá de ser informado novamente.',
      )
    case 'minimo':
      return passos(
        a
          ? 'Dois dados extras sem finalidade. A saúde exige cuidado especial.'
          : 'É possível localizar a reserva e o horário.',
        b
          ? 'Somente quem confere a lista tem acesso.'
          : 'Até quem não faz parte da recepção pode ver a lista.',
      )
    case 'apoio':
      return passos(
        a
          ? 'O código continua sob seu controle.'
          : 'Com o código, alguém pode tentar entrar na conta.',
        b
          ? 'O endereço veio do próprio contato suspeito.'
          : a
            ? 'O canal de ajuda foi aberto de forma independente.'
            : 'Informe o incidente pelo aplicativo e proteja a conta.',
      )
    case 'ocupacao': {
      let pessoas = 0
      const mudancas = [4, -2, 5, -3]
      const v = mudancas
        .map((n) => {
          pessoas += n
          return pessoas
        })
        .filter((_, i) => !a || i % 2 === 1)
      const labels = a ? ['Saída 1', 'Saída 2'] : ['Entrada 1', 'Saída 1', 'Entrada 2', 'Saída 2']
      return v.map((n, i) =>
        q(
          labels[i] + ' • ' + n + ' na sala',
          v.slice(0, i + 1).map((x, j) => labels[j] + ' • ' + x),
          i === v.length - 1
            ? 'Pico observado • ' +
                Math.max(...v) +
                '   /   Seu pico e final • ' +
                nomes[1] +
                ' e ' +
                nomes[2]
            : 'Máximo até aqui • ' + Math.max(...v.slice(0, i + 1)),
          i,
          { barras: v.slice(0, i + 1) },
        ),
      )
    }
    case 'pico': {
      const etapas = simularFila(a ? 6 : 4)
      return etapas.map(({ chegadas, anterior, atendidos, espera }, i) =>
        q(
          i + 1 + 'ª meia hora • ' + chegadas + ' chegadas + ' + anterior + ' da fila',
          ['Atendimento • ' + atendidos, 'Espera • ' + espera],
          i
            ? 'Maior espera • ' +
                Math.max(...etapas.map((e) => e.espera)) +
                '   /   Sua previsão • ' +
                nomes[1] +
                '   /   ' +
                nomes[2]
            : 'Quem ficou na fila será atendido primeiro.',
          1,
          { barras: [atendidos, espera], intervalos: etapas.slice(0, i + 1) },
        ),
      )
    }
    case 'fonte':
      return passos(
        a ? 'A consulta não localizou uma confirmação.' : 'Depoimentos não comprovam registro.',
        b
          ? 'A conclusão exige evidência que não apareceu.'
          : 'Solicite o número do registro e confira novamente antes de contratar.',
      )
    case 'ia':
      return passos(
        a
          ? 'O resumo aponta dez, mais que a capacidade da sala.'
          : 'O registro permite refazer a conta.',
        '8 lugares − 2 reservas = 6 livres. Você informou ' + nomes[1] + '.',
        d
          ? 'Identifique a ferramenta e registre quem conferiu os dados.'
          : 'A origem do texto ficou oculta.',
      )
    case 'gerar': {
      const codigo = Array.from({ length: b + 2 }, () => 'EMITIR')
      if (!a)
        return [
          q(
            'Etiqueta • ' + codigo.length,
            ['Contador • 41'],
            'O número sozinho não executa uma emissão.',
          ),
        ]
      return [
        q('Programa gerado', ['Contador • 41'], 'Próximo passo • executar.', -1, { codigo }),
        ...codigo.map((_, i) =>
          q(
            'Emissão ' + (i + 1),
            codigo.slice(0, i + 1).map((_, j) => 'Senha ' + (41 + j)),
            'Próximo número • ' + (42 + i),
            i,
            { codigo },
          ),
        ),
      ]
    }
    case 'parada':
      return Array.from({ length: a + PARADA_PEDIDOS - 1 }, (_, i) =>
        q(
          'Passo ' + (i + 1),
          ['Atendidos • ' + (i + 1), 'Pendentes • ' + (PARADA_PEDIDOS - 1 - i)],
          i < a + PARADA_PEDIDOS - 2
            ? 'Um pedido por passo.'
            : !a
              ? 'O limite foi atingido com um pedido na fila.'
              : b || !d
                ? 'O lote terminou. O teste só permite concluir sobre esta execução.'
                : 'O quarto passo resolveu a pendência deste lote.',
          0,
          { barras: [i + 1, PARADA_PEDIDOS - 1 - i] },
        ),
      )
    case 'trajeto':
    case 'sensor': {
      const sensor = c.cena === 'sensor'
      let robo = sensor ? 0 : 3
      const caminho = [robo],
        quadros: Quadro[] = []
      // Na pista, três casas livres e a caixa na quarta; na grade, o bloqueio é a casa 4.
      for (const [i, v] of (sensor ? [a, a, a, b] : p).entries()) {
        const proximo = sensor ? robo + 1 : robo + (v ? 1 : -3)
        const obstaculo = proximo === 4
        const fora = !sensor && (proximo < 0 || (v === 1 && robo % 3 === 2))
        const parar = sensor && (i < 3 ? !v : !!v)
        const colisao = !parar && (obstaculo || fora)
        if (!parar && !colisao) {
          robo = proximo
          caminho.push(robo)
        }
        quadros.push(
          q(
            sensor ? (obstaculo ? 'Caixa detectada' : 'Caminho livre') : nomes[i]!,
            nomes,
            colisao
              ? fora
                ? 'O próximo passo sairia do mapa.'
                : 'Movimento bloqueado para evitar colisão.'
              : parar
                ? i < 3
                  ? 'O veículo parou antes de sair.'
                  : v === 2
                    ? 'Parou e enviou o aviso.'
                    : 'Parou à espera de passagem.'
                : !sensor && robo === 2
                  ? 'Entrega na bancada.'
                  : 'Movimento ' + (i + 1) + ' concluído.',
            sensor ? Number(i === 3) : i,
            { robo, caminho: [...caminho] },
          ),
        )
        if (parar || colisao) break
      }
      return quadros
    }
    case 'turno': {
      // Registro manual de 40 min ou importação de 10, mais 12 min de revisão dos casos duvidosos.
      const t = a ? 10 : 40,
        tempo = t + (b ? 0 : 12)
      return [
        q(
          'Registro • ' + t + ' minutos',
          ['Manual • 40', 'Importação • 10'],
          'Tempo antes da revisão.',
          a,
          { barras: [40, 10] },
        ),
        q(
          'Tempo total • ' + tempo + ' min',
          ['Registro • ' + t, 'Revisão • ' + (b ? 0 : 12), 'Total • ' + tempo],
          (b ? 'Ainda pode haver duplicações. ' : 'A equipe conferiu os casos duvidosos. ') +
            'Sua previsão • ' +
            nomes[2],
          2,
          { barras: [t, b ? 0 : 12, tempo] },
        ),
      ]
    }
    case 'acesso':
      return passos(
        a
          ? 'Visitantes também conseguem alterar os dados.'
          : 'Apenas pessoas autorizadas podem editar.',
        b
          ? 'A equipe pode retomar o trabalho e conferir o que mudou.'
          : 'Quem não pôde comparecer ficou sem histórico.',
        d
          ? b
            ? 'Uma pessoa pode operar sem mouse e revisar no próprio horário.'
            : 'O teclado funciona, mas a revisão ainda exige presença ao vivo.'
          : 'A ação exige arrastar e exclui parte da equipe.',
      )
    case 'moderacao':
      return passos(
        a
          ? 'A pessoa volta ao centro da exposição.'
          : 'Ofereça apoio em privado, sem exigir resposta.',
        b
          ? 'O canal responsável pode avaliar a mensagem.'
          : 'O reenvio amplia o alcance da agressão.',
        d
          ? 'Foram incluídas pessoas sem relação com o ocorrido.'
          : 'O relato inclui só o necessário para a análise.',
      )
    case 'pausa':
      return passos(
        a ? 'Os dois avisos comuns ficam para a manhã.' : 'Duas interrupções fora do expediente.',
        b ? 'Uma urgência interrompe toda a equipe.' : 'A urgência chega ao plantão.',
        d
          ? 'Pode faltar informação na troca de turno.'
          : 'A pendência fica disponível para a próxima equipe.',
      )
    case 'autoria':
      return passos(
        !a
          ? 'As pessoas fotografadas não autorizaram o uso.'
          : a === 1
            ? 'O gráfico pode ser assinado pela associação.'
            : 'A licença exige atribuição.',
        !a
          ? 'Créditos não substituem a autorização.'
          : a === b + 1
            ? 'O crédito identifica a origem do material escolhido.'
            : 'O crédito não corresponde ao recurso.',
      )
    case 'boletim':
      return passos(
        a ? 'O horário coincide com a ata.' : 'O horário antigo voltou a circular.',
        b
          ? 'Quem não puder ouvir ficará sem a correção.'
          : 'A correção pode ser ouvida e lida, com data e fonte.',
        d ? 'O mesmo público recebe a atualização.' : 'A circulação saiu do grupo autorizado.',
      )
    case 'acordo': {
      const r = divisao(a + 3, 8, [5, 3])
      return [
        q(
          'Manhã • 5 pedidos',
          [r.itens[0]!],
          'Confira o turno da tarde antes de somar as esperas.',
          0,
          { barras: [r.barras![0]!] },
        ),
        { ...r, foco: 1, nota: r.nota + '   /   Sua previsão • ' + b },
      ]
    }
    case 'agenda':
      return cenarios.map((pedidos, i) => {
        const r = divisao(a + 4, 10, pedidos, !b)
        return {
          ...r,
          texto: 'Cenário ' + (i ? 'B' : 'A') + ' • ' + r.texto,
          ...(i && d
            ? {
                comparacao: cenarios.map((dados, k) => {
                  const resultado = calcular(a + 4, 10, dados)
                  return (
                    (k ? 'B' : 'A') +
                    ' • ' +
                    (b ? 'espera oculta' : resultado.espera + ' em espera') +
                    ' • vagas livres ' +
                    resultado.livres
                  )
                }),
              }
            : {}),
          nota: r.nota + (i ? (d ? '   /   A e B preservados.' : '   /   B substituiu A.') : ''),
        }
      })
  }
}
