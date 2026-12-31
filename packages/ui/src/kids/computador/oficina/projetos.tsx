import {
  contaDoLote,
  contaDoServico,
  dinheiro,
  equipes,
  loteDoDia,
  prototipo,
  servicoDoDia,
} from '@sistemazero/core/activity-games/oficina'
import { Check, CircleCheck, Factory, TriangleAlert, Truck } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Desenho } from '../../icone'
import type { Icone } from '../../tipos'
import { CenaDaOficina, temaDoServico } from './cenas'
import { Carta, Coluna, Combinado, Conta, Grupo, Mesa, type PropsDoQuadro } from './pecas'
import { FiguraDaOpcao, Prototipo } from './produtos'

type Props = PropsDoQuadro & { partes: readonly [number, number]; rever: 0 | 1 | null }
const trocar = ([a, b]: readonly [number, number], grupo: 0 | 1, i: number) =>
  (grupo ? [a, i] : [i, b]).map((x) => (x < 0 ? '' : x)).join(',')
const dias = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`

/** Inventor: o protótipo se monta à vista, uma escolha para cada necessidade. */
export function Laboratorio({
  dia,
  partes,
  rever,
  resultado,
  combinado,
  parada,
  onEscolher,
}: Props) {
  const { titulo, grupos, opcoes, certa } = prototipo(dia)
  return (
    <Mesa quadro="laboratorio">
      <Coluna>
        <section
          className="kz-carta kz-carta--branca kz-ofi-prototipo"
          role="img"
          aria-label={`${titulo}. ${grupos
            .map((g, i) => `${g}: ${opcoes[i]?.[partes[i] ?? -1] ?? 'falta escolher'}`)
            .join('. ')}.`}
        >
          <Prototipo dia={dia} titulo={titulo} opcoes={opcoes} partes={partes} />
        </section>
        <Combinado titulo="Precisa" linhas={combinado} resultado={resultado} />
      </Coluna>
      <Coluna>
        <Carta className="kz-ofi-escolhas">
          {([0, 1] as const).map((g) => (
            <Grupo
              key={grupos[g]}
              nome={grupos[g]}
              opcoes={opcoes[g].map((nome, i) => ({
                nome,
                figura: (
                  <span className="kz-ofi-figura" aria-hidden="true">
                    <FiguraDaOpcao dia={dia} grupo={g} i={i} nome={nome} />
                  </span>
                ),
              }))}
              escolhida={partes[g]}
              rever={resultado === 'quase' && (rever === g || partes[g] !== certa[g])}
              parada={parada}
              onEscolher={(i) => onEscolher(trocar(partes, g, i))}
            />
          ))}
        </Carta>
      </Coluna>
    </Mesa>
  )
}

const FORNECEDORES = [
  ['Regional', 'chega em 1 dia'],
  ['Local', 'chega na hora'],
  ['Expresso', 'chega na hora'],
] as const

/** Arquiteto: a encomenda na linha dos dias, com o prazo marcado, e a conta ao lado. */
export function Fabrica({ dia, partes, rever, resultado, combinado, parada, onEscolher }: Props) {
  const lote = loteDoDia(dia)
  const [a, b] = partes
  const conta = a >= 0 && b >= 0 ? contaDoLote(lote, a, b) : null
  const espera = a === 0 ? 1 : 0
  const colunas = Math.max(4, lote.prazo + 1, conta?.tempo ?? 0)
  const numeros = Array.from({ length: colunas }, (_, i) => i + 1)
  const atrasa = !!conta && conta.tempo > lote.prazo
  const blocos: readonly (readonly [string, Icone, number, number, string])[] = conta
    ? [
        ...(espera ? ([['Material', Truck, 1, 1, 'espera']] as const) : []),
        ['Produção', Factory, espera + 1, conta.dias, 'producao'],
        ['Entrega', atrasa ? TriangleAlert : Check, conta.tempo, 1, atrasa ? 'atrasa' : 'entrega'],
      ]
    : []
  return (
    <Mesa quadro="fabrica">
      <Coluna>
        <Carta
          titulo="Os dias da encomenda"
          cena="cadernos"
          ao={`Prazo: dia ${lote.prazo}`}
          className="kz-ofi-dias"
        >
          <div
            role="img"
            aria-label={
              conta
                ? `${espera ? 'O material gasta o dia 1. ' : ''}A produção leva ${dias(conta.dias)}. A entrega fica para o dia ${conta.tempo}.`
                : 'Escolha material e equipe para ver os dias.'
            }
            data-apertado={colunas > 4 || undefined}
            style={{ '--ofi-dias': colunas, '--ofi-prazo': lote.prazo } as CSSProperties}
          >
            {numeros.map((n) => (
              <b key={n} style={{ gridColumn: n }} data-fora={n > lote.prazo || undefined}>
                <span>Dia </span>
                {n}
              </b>
            ))}
            {blocos.map(([nome, icone, inicio, dura, tipo], i) => (
              <span
                key={nome}
                data-tipo={tipo}
                style={{ gridColumn: `${inicio} / span ${dura}`, gridRow: i + 2 }}
              >
                <Desenho icone={icone} />
                <span>{nome}</span>
              </span>
            ))}
            {conta ? null : <p>Escolha material e equipe para ver os dias</p>}
          </div>
        </Carta>
        <Conta
          titulo="A conta"
          linhas={[
            ['O cliente paga', dinheiro(lote.receita)],
            [
              a >= 0 ? `Material, ${lote.n} × ${dinheiro(lote.material + a)}` : 'Material',
              a >= 0 ? dinheiro(lote.n * (lote.material + a)) : 'a escolher',
            ],
            [
              b >= 0
                ? `Equipe, ${dias(Math.ceil(lote.n / equipes[b]!.faz))} × ${dinheiro(equipes[b]!.recebe)}`
                : 'Equipe',
              b >= 0
                ? dinheiro(Math.ceil(lote.n / equipes[b]!.faz) * equipes[b]!.recebe)
                : 'a escolher',
            ],
            [
              'Lucro',
              conta ? dinheiro(conta.lucro) : 'a calcular',
              conta ? (conta.lucro >= lote.minimo ? 'bom' : 'rever') : undefined,
            ],
          ]}
        />
      </Coluna>
      <Coluna>
        <Carta className="kz-ofi-escolhas">
          <Grupo
            nome="Material"
            opcoes={FORNECEDORES.map(([nome, chega], i) => ({
              nome,
              apoio: [`${dinheiro(lote.material + i)} cada`, chega],
            }))}
            escolhida={a}
            rever={resultado === 'quase' && rever === 0}
            parada={parada}
            onEscolher={(i) => onEscolher(trocar(partes, 0, i))}
          />
          <Grupo
            nome="Equipe"
            opcoes={equipes.map((e) => ({
              nome: `${e.faz} por dia`,
              apoio: [`${dinheiro(e.recebe)} por dia`],
            }))}
            escolhida={b}
            rever={resultado === 'quase' && rever === 1}
            parada={parada}
            onEscolher={(i) => onEscolher(trocar(partes, 1, i))}
          />
        </Carta>
        <Combinado linhas={combinado} resultado={resultado} />
      </Coluna>
    </Mesa>
  )
}

/** Realizador: o documento da proposta e o dinheiro que falta para começar. */
export function Proposta({ dia, partes, rever, resultado, combinado, parada, onEscolher }: Props) {
  const servico = servicoDoDia(dia)
  const [a, b] = partes
  const conta = a >= 0 && b >= 0 ? contaDoServico(servico, a, b) : null
  const preco = a >= 0 ? servico.base + 100 * a : null
  const inteiro = Math.max(servico.caixa + (servico.teto * servico.maxEntrada) / 100, servico.antes)
  const barras = [
    ['No caixa', servico.caixa, 'caixa'],
    ...(conta ? ([['Entrada', conta.entrada, 'entrada']] as const) : []),
    ['Gastos do início', servico.antes, 'gastos'],
  ] as const
  return (
    <Mesa quadro="proposta">
      <Coluna>
        <Carta className="kz-ofi-documento">
          <div className="kz-ofi-titulo">
            <CenaDaOficina tema={temaDoServico(servico.nome)} />
            <div>
              <span>Proposta de serviço</span>
              <h3>{servico.nome}</h3>
            </div>
            {resultado === 'certa' ? (
              <strong>
                <Desenho icone={CircleCheck} />
                Aceita
              </strong>
            ) : null}
          </div>
          <dl>
            {(
              [
                ['Valor do serviço', preco === null ? 'a escolher' : dinheiro(preco), 'forte'],
                [
                  b > 0 ? `Na assinatura, ${b * 25}%` : 'Na assinatura',
                  conta ? dinheiro(conta.entrada) : 'a escolher',
                ],
                ['Na entrega', conta ? dinheiro(conta.preco - conta.entrada) : 'a combinar'],
              ] as const
            ).map(([nome, valor, tom]) => (
              <div key={nome} data-tom={tom}>
                <dt>{nome}</dt>
                <dd>{valor}</dd>
              </div>
            ))}
          </dl>
        </Carta>
        <Carta titulo="O dinheiro para começar" className="kz-ofi-caixa">
          <dl>
            {barras.map(([nome, valor, tipo]) => (
              <div key={nome}>
                <dt>{nome}</dt>
                <dd>
                  <i aria-hidden="true">
                    <i
                      data-tipo={tipo}
                      style={{ width: `${Math.min(100, (valor / inteiro) * 100)}%` }}
                    />
                  </i>
                  <b>{dinheiro(valor)}</b>
                </dd>
              </div>
            ))}
            <div data-tom={conta ? (conta.saldo < 0 ? 'rever' : 'bom') : undefined}>
              <dt>Sobra no caixa</dt>
              <dd>
                {conta
                  ? conta.saldo < 0
                    ? `faltam ${dinheiro(-conta.saldo)}`
                    : dinheiro(conta.saldo)
                  : 'a calcular'}
              </dd>
            </div>
          </dl>
        </Carta>
      </Coluna>
      <Coluna>
        <Carta className="kz-ofi-escolhas">
          <Grupo
            nome="Valor do serviço"
            opcoes={[0, 1, 2].map((i) => ({ nome: dinheiro(servico.base + 100 * i) }))}
            escolhida={a}
            rever={resultado === 'quase' && rever === 0}
            parada={parada}
            onEscolher={(i) => onEscolher(trocar(partes, 0, i))}
          />
          <Grupo
            nome="Entrada"
            opcoes={[0, 1, 2].map((i) => ({
              nome: i ? `${i * 25}%` : 'Sem entrada',
              ...(i && preco !== null ? { apoio: [dinheiro((preco * i) / 4)] } : {}),
            }))}
            escolhida={b}
            rever={resultado === 'quase' && rever === 1}
            parada={parada}
            onEscolher={(i) => onEscolher(trocar(partes, 1, i))}
          />
        </Carta>
        <Combinado linhas={combinado} resultado={resultado} />
      </Coluna>
    </Mesa>
  )
}
