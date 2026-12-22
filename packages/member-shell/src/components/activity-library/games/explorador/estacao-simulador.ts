import type { ExploradorGameProps } from './tipos'

export type PropsEstacao = ExploradorGameProps<'aula_aq_computacao'>
export type Cenario = PropsEstacao['config']
export type Plano = readonly number[]
export type Quadro = { texto: string; itens: string[]; foco: number; nota: string }
export const emFila = (c: Cenario) => ['ordenar', 'rede', 'concorrencia'].includes(c.cena)
export const nomeBloco = (c: Cenario, p: Plano, i: number) => c.grupos[i]?.opcoes[p[i] ?? -1] ?? '…'
export function quadro(texto: string, itens: string[] = [], foco = -1, nota = ''): Quadro {
  return { texto, itens, foco, nota }
}
const postos = ['A', 'B', 'C', 'D']
const kits = [4, 1, 3, 2]
const serie = [6, 12, 18, 24, 39]
const mostra = (valores: number[]) => valores.map((v, i) => postos[i] + ' • ' + v)
export function partida(c: Cenario, p: Plano) {
  switch (c.cena) {
    case 'estoque':
    case 'editar':
      return quadro('Estoque inicial', mostra(kits))
    case 'busca':
      return quadro('Localize o 12', serie.map(String))
    case 'ordenar':
      return quadro(
        p.includes(-1) ? 'Bandeja de crachás' : 'Todos os crachás estão na fila',
        c.grupos[0]!.opcoes.map((v, i) => (p.includes(i) ? '✓' : v)),
      )
    case 'soma':
      return quadro('Qual será a soma?', ['4', '3', '2', '1'])
    case 'ramos':
      return quadro('Observe a expansão de cada ramo')
    case 'porta':
    case 'evento':
      return quadro('Catraca fechada', ['Fechada', 'Aberta'], 0)
    case 'paralelo':
      return quadro('Quatro caixas', ['2 kits', '5 kits', '4 kits', '1 kit'])
    case 'concorrencia':
      return quadro('Estoque compartilhado • 5 kits', ['A retira 2', 'B retira 1'])
    case 'bairro':
      return quadro('Transporte de apoio', ['Centro • 20/100', 'Vale • 12/30'])
    case 'trabalho':
      return quadro('Tempo de fila e pausas', [
        'Antes • 12 min / 4',
        'A • 6 min / 1',
        'B • 8 min / 4',
      ])
    case 'resgate':
    case 'projeto':
      return quadro('Escolha as regras de entrega')
    default:
      return quadro(
        'Plano em construção',
        p.map((_, i) => nomeBloco(c, p, i)),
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
export function simularEstacao(c: Cenario, p: Plano): Quadro[] {
  if (p.includes(-1)) return [partida(c, p)]
  const [a, b, d] = p as readonly [number, number, number]
  const rotulos = p.map((_, i) => nomeBloco(c, p, i))
  const etapas: Quadro[] = []
  const fim = (texto: string, nota = '') => [
    ...rotulos.map((v, i) => quadro(c.grupos[i]!.nome + ' • ' + v, rotulos.slice(0, i + 1), i)),
    quadro(texto, rotulos, -1, nota),
  ]
  switch (c.cena) {
    case 'estoque': {
      const lista: string[] = []
      return kits.map((v, i) => {
        const entra = a === 0 ? v <= 3 : a === 1 ? v < 3 : v > 3
        if (entra) lista.push(b ? String(v) : postos[i]!)
        return quadro(
          'Reposição • ' + (lista.join(', ') || 'vazia'),
          mostra(kits),
          i,
          'Posto ' + postos[i] + (entra ? ' entrou' : ' ficou fora'),
        )
      })
    }
    case 'editar': {
      const nova = [...kits]
      nova[a] = b === 0 ? 2 : nova[a]! + (b === 1 ? 2 : -1)
      return [
        quadro('Leia a posição ' + (a + 1), mostra(kits), a),
        quadro(
          'Novo saldo de ' + postos[a] + ' • ' + nova[a],
          mostra(nova),
          a,
          'Antes • ' + kits.join(', '),
        ),
      ]
    }
    case 'ordenar': {
      const fila: number[] = []
      for (const valor of rotulos) {
        const menor = Math.min(...serie.filter((v) => !fila.includes(v)))
        fila.push(Number(valor))
        const certo = menor === Number(valor)
        etapas.push(
          quadro(
            certo
              ? fila.length === 5
                ? 'Ordem crescente completa'
                : 'Selecionado • ' + valor
              : 'Ainda havia um código menor',
            fila.map(String),
            fila.length - 1,
            fila.length === 5
              ? 'Bandeja vazia'
              : 'Bandeja • ' +
                  c.grupos[0]!.opcoes.filter((v) => !fila.includes(Number(v))).join('  '),
          ),
        )
        if (!certo) break
      }
      return etapas
    }
    case 'busca': {
      let ini = 0,
        final = serie.length - 1
      for (const escolha of rotulos) {
        const meio = Math.floor((ini + final) / 2)
        const fora = serie[meio] !== Number(escolha)
        const visiveis = serie.map((v, i) => (i < ini || i > final ? '×' : String(v)))
        etapas.push(
          quadro(
            fora
              ? 'Consulta fora do meio'
              : escolha === '12'
                ? 'Crachá encontrado'
                : Number(escolha) > 12
                  ? 'Busque à esquerda'
                  : 'Busque à direita',
            visiveis,
            serie.indexOf(Number(escolha)),
            fora
              ? 'O meio do trecho ativo é ' + serie[meio]
              : 'Consulta ' + (etapas.length + 1) + ' • ' + escolha,
          ),
        )
        if (fora || escolha === '12') break
        if (Number(escolha) > 12) final = meio - 1
        else ini = meio + 1
      }
      return etapas
    }
    case 'ramos': {
      const nivel = (n: number, prof: number): void => {
        if (n === (a ? 0 : 1)) {
          etapas.push(quadro('Parada no nível ' + n, [], prof, 'Segmentos • ' + (2 ** prof - 1)))
          return
        }
        if (prof === 4 || n < 0) {
          etapas.push(
            quadro(
              'Interrompido por segurança',
              [],
              prof,
              n < 0 ? 'O salto passou do nível de parada.' : 'O nível não diminuiu.',
            ),
          )
          return
        }
        etapas.push(
          quadro(
            'Nível ' + n + ' • ' + 2 ** prof + (prof ? ' ramos' : ' ramo'),
            [],
            prof + 1,
            'Duas chamadas por ramo',
          ),
        )
        nivel(n - b, prof + 1)
      }
      nivel(3, 0)
      return etapas
    }
    case 'soma': {
      const pilha: string[] = []
      function soma(n: number): number | null {
        if (pilha.length >= 6) {
          etapas.push(quadro('Limite de segurança', pilha, -1, 'As chamadas não chegam a zero.'))
          return null
        }
        pilha.push(String(n))
        etapas.push(
          quadro(n ? 'Chamar soma(' + n + ')' : 'Caso base • 0', [...pilha], pilha.length - 1),
        )
        if (n === 0) {
          pilha.pop()
          return 0
        }
        const valor = soma(n - [1, 0, 2][a]!)
        if (valor === null) return null
        const parcial = b ? n + valor : n
        etapas.push(
          quadro(
            'Subtotal • ' + parcial,
            [...pilha],
            pilha.length - 1,
            b ? n + ' + ' + valor + ' = ' + parcial : 'Só a fileira ' + n,
          ),
        )
        pilha.pop()
        return parcial
      }
      soma(4)
      return etapas
    }
    case 'arvore':
      return rotulos.map((v, i) =>
        quadro(c.grupos[i]!.nome + ' → ' + v, rotulos, i, 'Perfil ' + (i + 1) + ' de 3'),
      )
    case 'grafo': {
      const trecho = ['Entrada', rotulos[0]!]
      if (a === 1)
        return [
          quadro('Não existe esse trecho', trecho, 0, 'Não há ligação direta da Entrada ao Café.'),
        ]
      const ligado = b !== 0 || a === 0
      return [
        quadro('Primeiro trecho', trecho, 1),
        quadro(
          ligado
            ? b === 1
              ? 'Chegada ao Palco'
              : b === 2
                ? 'Volta à Entrada'
                : 'Chegada ao Café'
            : 'Trecho indisponível',
          [...trecho, rotulos[1]!],
          ligado ? 2 : 1,
        ),
      ]
    }
    case 'porta':
    case 'evento': {
      const eventos: Evento[] = [
        'Ingresso válido',
        c.cena === 'porta' ? 'Passagem' : 'Fim do prazo',
        'Passagem',
      ]
      let estado = catracaInicial
      for (const ev of eventos) {
        estado = acionar(c, p, estado, ev)
        etapas.push(
          quadro(
            estado.resultado,
            ['Fechada', 'Aberta'],
            Number(estado.aberta),
            'Total de passagens • ' + estado.total,
          ),
        )
      }
      return etapas
    }
    case 'paralelo': {
      const x = [2, 5, 4, 1].slice(0, a + 1),
        y = [2, 5, 4, 1].slice(a + 1)
      let u = 0,
        v = 0
      for (let i = 0; i < Math.max(x.length, y.length); i++) {
        u += x[i] ?? 0
        v += y[i] ?? 0
        etapas.push(quadro('Minuto ' + (i + 1), ['A • ' + u, 'B • ' + v]))
      }
      return [
        ...etapas,
        quadro(
          'Registro • ' + [Math.max(u, v), u + v, u][b] + ' kits',
          ['A • ' + u, 'B • ' + v],
          -1,
          'Tempo • ' + etapas.length + ' min',
        ),
      ]
    }
    case 'concorrencia': {
      const leitura: (number | null)[] = [null, null]
      let estoque = 5
      for (const op of p) {
        const i = op % 2
        const lido = leitura[i]
        if (op < 2) leitura[i] = estoque
        else if (lido == null) {
          etapas.push(quadro('Gravação sem leitura', [], i, 'O saldo não foi alterado.'))
          break
        } else estoque = lido - (i === 0 ? 2 : 1)
        etapas.push(
          quadro(
            'Saldo • ' + estoque,
            leitura.map((v, k) => ['A', 'B'][k] + ' leu ' + (v ?? '…')),
            i,
            c.grupos[0]!.opcoes[op],
          ),
        )
      }
      return etapas
    }
    case 'rede': {
      const caminho: string[] = []
      for (const [i, x] of p.entries()) {
        const ok = x === [2, 3, 0, 1][i]
        caminho.push(rotulos[i]!)
        etapas.push(
          quadro(
            !ok ? 'Ligação interrompida' : i === 3 ? 'Serviço alcançado' : 'Pedido em trânsito',
            [...caminho],
            i,
          ),
        )
        if (!ok) break
      }
      return etapas
    }
    case 'replica':
      return fim(!a ? 'Mapa antigo • ontem' : b ? 'Mapa atualizado • hoje' : 'Serviço inacessível')
    case 'convite':
      return fim(
        a === 0
          ? 'Exposição ao arquivo'
          : a === 2
            ? 'Risco repassado ao grupo'
            : b
              ? 'A origem continua incerta'
              : 'Pedido verificado sem abrir',
      )
    case 'incidente':
      return fim(
        !a
          ? 'Uso continua sob suspeita'
          : b === 2
            ? 'Sinais relatados ao suporte'
            : b
              ? 'Sinais omitidos'
              : 'Causa ainda não confirmada',
      )
    case 'arquivo':
      return fim(
        !a
          ? 'Conteúdo apenas renomeado'
          : b
            ? 'Todos os perfis podem ler'
            : 'Disco e acesso protegidos',
      )
    case 'canal':
      return fim(
        !a
          ? 'Trajeto sem proteção'
          : b
            ? 'Entrega restrita à equipe'
            : 'Conteúdo aberto no destino',
      )
    case 'dados':
      return fim(
        [!a ? 'Localização contínua' : '', b ? 'Contatos' : ''].filter(Boolean).join(' + ') ||
          'Rota calculada só com o portão',
        'Dados adicionais solicitados • ' + (1 - a + b),
      )
    case 'termos':
      return fim(
        !a
          ? 'Uso extra não identificado'
          : !b
            ? 'Destinatários ainda incertos'
            : d
              ? 'Ativação com dúvidas'
              : 'Pendente de esclarecimento',
      )
    case 'amostra':
      return fim(
        a !== 1
          ? 'Percentual incompatível'
          : b
            ? 'Conclusão além da amostra'
            : d
              ? 'Oito de dez • só entre respondentes'
              : 'Nenhuma nova fonte',
        'Pessoas ouvidas • 10',
      )
    case 'fontes':
      return fim(
        a
          ? 'Interesse comercial omitido'
          : !b
            ? 'Popularidade sem medição'
            : d
              ? 'Promessa em aberto'
              : 'Conclusão sem dados',
      )
    case 'boato':
      return fim(
        !a
          ? 'Data não confirmada'
          : b
            ? 'Boato reenviado'
            : d
              ? 'Correção no grupo de origem'
              : 'Alcance além do necessário',
      )
    case 'credito':
      return fim(
        a === 0 ? 'Imagem de uso restrito' : a === b + 1 ? 'Crédito compatível' : 'Rever a autoria',
        'Prévia local • nada enviado',
      )
    case 'bairro':
      return fim(
        a || b !== 2
          ? 'Revise as proporções'
          : d
            ? 'Maior proporção • Vale'
            : 'Maior número absoluto • Centro',
        'Compare 20 ÷ 100 e 12 ÷ 30.',
      )
    case 'acesso':
      return fim(
        'Perfis atendidos • ' + (1 + a + b) + ' de 3',
        a ? 'Consumo • 1 MB' : 'Consumo • 30 MB',
      )
    case 'impacto':
      return fim(
        (a ? '0,8' : '2,4') + ' kWh por dia',
        b ? 'Apenas patrocinadores decidem' : 'Conselho com participação local',
      )
    case 'trabalho':
      return fim(
        a ? 'Fila −4 min • pausas mantidas' : 'Fila −6 min • 3 pausas perdidas',
        b
          ? 'Escala sem contestação'
          : d
            ? 'Equipe acompanha dois indicadores'
            : 'Sobrecarga difícil de detectar',
      )
    case 'resgate':
    case 'projeto': {
      const criar = c.cena === 'projeto'
      const solar = criar ? a < 2 : !!a
      const inicio = criar ? a + 3 : 5,
        bonus = criar ? b : 2
      let saldo = inicio
      const registrar = (lugar: string) =>
        etapas.push(quadro(lugar, ['Energia • ' + saldo], etapas.length))
      registrar('Estação')
      if (solar) {
        saldo += bonus - 1
        registrar('Solar')
      }
      saldo -= solar ? 2 : 3
      registrar('Oficina')
      if (saldo < 2) {
        etapas.push(
          quadro('Energia insuficiente', [], 2, 'Faltam ' + (2 - saldo) + ' para chegar ao palco.'),
        )
        return etapas
      }
      saldo -= 2
      etapas.push(
        quadro(
          !d
            ? 'Portão aceita entrega vazia'
            : !criar && b
              ? 'Bateria não retirada'
              : 'Entrega confirmada',
          ['Reserva • ' + saldo],
          3,
          d ? 'Sem bateria • bloqueado' : 'Sem bateria • acesso indevido',
        ),
      )
      return etapas
    }
  }
}

export type Evento = 'Ingresso válido' | 'Passagem' | 'Fim do prazo'
export const catracaInicial = { aberta: false, total: 0, resultado: 'Aguardando um evento' }
export function acionar(c: Cenario, p: Plano, estado: typeof catracaInicial, ev: Evento) {
  const { aberta, total } = estado
  if (ev === 'Ingresso válido')
    return {
      aberta: aberta || p[0] === 1,
      total,
      resultado: aberta
        ? 'Já estava aberta'
        : p[0] === 1
          ? 'Ingresso válido • abriu'
          : 'Ingresso válido • continuou fechada',
    }
  if (ev === 'Passagem')
    return {
      aberta: aberta && c.cena === 'porta' && p[1] === 1,
      total: total + Number(aberta),
      resultado: aberta ? 'Passagem permitida' : 'Passagem bloqueada',
    }
  return {
    aberta: aberta && p[1] === 1,
    total,
    resultado: aberta
      ? p[1] === 1
        ? 'Prazo esgotado • continua aberta'
        : 'Prazo esgotado • fechou'
      : 'Prazo sem abertura',
  }
}
