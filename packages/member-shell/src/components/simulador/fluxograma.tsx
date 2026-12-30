import {
  decisao,
  lerRede,
  type NoFluxo,
  operadores,
  percorrer,
  rotulosFluxo as rotulos,
  segundaSeta,
  usaNumero,
} from '@sistemazero/core/activity-games/simulador'
import { Comando } from '@sistemazero/ui/kids/computador'
import { Play, Plus, StepForward, Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import { Janela, type Tela } from './comum'
import { Historico } from './historico'

function nome([op, n]: NoFluxo) {
  return rotulos[op] + (!usaNumero(op) ? '' : ` ${n}`) + (decisao(op) ? '?' : '')
}
const destino = (n: number) => (n ? `Bloco ${n}` : 'Fim')
function Mapa({
  lista,
  atual,
  ir,
  ativo,
  ramo,
}: {
  lista: NoFluxo[]
  atual: number
  ir: (n: number) => void
  ativo?: number
  ramo?: boolean
}) {
  const id = useId().replaceAll(':', '')
  const altura = lista.length * 86 + 76
  return (
    <svg
      viewBox={`0 0 340 ${altura}`}
      role="group"
      aria-label="Mapa do programa. Escolha um bloco para editar."
    >
      <defs>
        <marker id={id} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M0 0L6 3L0 6Z" fill="currentColor" />
        </marker>
      </defs>
      <text x="170" y="15">
        Início ↓
      </text>
      {lista.map((no, i) => {
        const [op, , sim, nao] = no
        const y = i * 86 + 60
        const pergunta = decisao(op)
        const foco = ativo === i + 1
        return (
          <g key={y}>
            {(segundaSeta(op)
              ? [sim, nao]
              : ['voltar', 'somarRetorno'].includes(op)
                ? []
                : [sim]
            ).map((n, k) => {
              const lado = k ? -1 : 1
              const fim = n === 0 ? altura - 24 : (n - 1) * 86 + 60
              const x = 170 + lado * (140 + i * 2)
              const curto = !segundaSeta(op) && (n === i + 2 || (!n && i === lista.length - 1))
              const caminho = curto
                ? `M170 ${y + 21} V${fim - (n && decisao(lista[n - 1]![0]) ? 34 : 23)}`
                : 'M' +
                  (170 + lado * 100) +
                  ' ' +
                  y +
                  ' H' +
                  x +
                  ' V' +
                  (fim - 24) +
                  ' H' +
                  (170 + lado * 62) +
                  ' V' +
                  (fim - (n && decisao(lista[n - 1]![0]) ? 14 : 22))
              return (
                <g key={lado}>
                  <path
                    d={caminho}
                    stroke={foco && ramo !== Boolean(k) ? 'var(--sz-action)' : 'currentColor'}
                    strokeWidth={foco ? 2.7 : 1.4}
                    fill="none"
                    markerEnd={`url(#${id})`}
                  />
                  {segundaSeta(op) && (
                    <text x={170 + lado * 106} y={y + 16}>
                      {op === 'chamar' ? (k ? 'Volta' : 'Chama') : k ? 'Não' : 'Sim'} · {n || 'fim'}
                    </text>
                  )}
                </g>
              )
            })}
            <g
              role="button"
              tabIndex={0}
              aria-label={`Bloco ${i + 1} ${nome(no)}`}
              aria-pressed={i === atual}
              onClick={() => ir(i)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  ir(i)
                }
              }}
            >
              <path
                d={pergunta ? `M70 ${y} l100 -32 100 32 -100 32Z` : `M70 ${y - 20} h200 v40 h-200Z`}
                fill={
                  foco
                    ? 'var(--kz-certo-suave)'
                    : i === atual
                      ? 'var(--kz-acao-suave)'
                      : 'var(--sz-card)'
                }
                stroke={i === atual ? 'var(--sz-action)' : 'currentColor'}
                strokeWidth={i === atual ? 3 : 1.5}
              />
              <text x="170" y={y + 4}>
                {i + 1} · {nome(no)}
              </text>
            </g>
          </g>
        )
      })}
      <rect x="86" y={altura - 44} width="168" height="38" rx="19" fill="var(--kz-certo-suave)" />
      <text x="170" y={altura - 20}>
        Fim
      </text>
    </svg>
  )
}

export function Fluxograma(tela: Tela) {
  return (
    <Janela tela={tela}>
      <Diagrama tela={tela} />
      <Historico tela={tela} />
    </Janela>
  )
}

export function Diagrama({
  tela,
  projeto,
}: {
  tela: Tela
  projeto?: {
    rede?: NoFluxo[]
    entrada?: number
    lista?: string
    mudar: (d: { rede?: NoFluxo[]; entrada?: number; lista?: string }) => void
  }
}) {
  const cfg = tela.c.flow
  const v = tela.s.values
  const [livre, guardar] = useState<NoFluxo[]>([['somar', 1, 0, 0]])
  const lista = cfg ? (lerRede(v.fluxo ?? '') ?? cfg.inicial) : (projeto?.rede ?? livre)
  const [selecao, ir] = useState(0)
  const atual = Math.min(selecao, Math.max(0, lista.length - 1))
  const no = lista[atual]
  const [indice, escolherIndice] = useState(Number(v.executou ?? 0))
  const teste = projeto?.entrada ?? indice
  const escolher = (entrada: number) =>
    projeto ? projeto.mudar({ entrada }) : escolherIndice(entrada)
  const entrada = cfg?.entradas[teste] ?? teste
  const [entradaLista, atualizar] = useState('4,1,3,2')
  const dados = projeto?.lista ?? entradaLista
  const escrever = (lista: string) => (projeto ? projeto.mudar({ lista }) : atualizar(lista))
  const itens =
    cfg?.listas?.[teste] ?? (cfg ? [] : dados.trim() ? dados.split(',').map(Number) : [])
  const chave = JSON.stringify([lista, entrada, itens])
  const [cursor, avancar] = useState(() => ({
    chave,
    n: cfg && v.executou === String(teste) ? percorrer(lista, entrada, itens).passos.length : 0,
  }))
  const n = cursor.chave === chave ? cursor.n : 0
  const r = percorrer(lista, entrada, itens)
  const ultimo = r.passos[n - 1]
  const terminou = n > 0 && n >= r.passos.length
  function salvar(nos: NoFluxo[], i = atual) {
    if (cfg && !tela.act('fluxo', JSON.stringify(nos))) return
    if (projeto) projeto.mudar({ rede: nos })
    else if (!cfg) guardar(nos)
    ir(i)
    avancar({ chave: '', n: 0 })
  }
  function mudar(novo: NoFluxo) {
    salvar(lista.map((p, i) => (i === atual ? novo : p)))
  }
  function retirar() {
    const ajustar = (a: number) => (a === atual + 1 ? 0 : a > atual + 1 ? a - 1 : a)
    salvar(
      lista.filter((_, i) => i !== atual).map(([op, v, a, b]) => [op, v, ajustar(a), ajustar(b)]),
    )
  }
  function incluir() {
    const nos = lista.slice()
    const fim = nos.at(-1)
    if (fim && !fim[2] && !segundaSeta(fim[0]) && !['voltar', 'somarRetorno'].includes(fim[0]))
      nos[nos.length - 1] = [fim[0], fim[1], nos.length + 1, 0]
    salvar([...nos, ['somar', 1, 0, 0]], nos.length)
  }
  function rodar(passo: boolean) {
    if (!cfg && (itens.length > 12 || itens.some((x) => !Number.isInteger(x) || Math.abs(x) > 999)))
      return tela.dizer('Informe até doze inteiros de −999 a 999, separados por vírgula.')
    if (!r.passos.length && r.erro) return tela.dizer(r.erro)
    const pos = passo ? (terminou ? 1 : n + 1) : r.passos.length
    avancar({ chave, n: pos })
    if (pos >= r.passos.length && !r.erro && cfg) tela.act('rodar', teste)
  }
  return (
    <div className="kz-oficina">
      <div className="kz-fluxo">
        <Mapa lista={lista} atual={atual} ir={ir} ativo={ultimo?.bloco} ramo={ultimo?.ramo} />
      </div>
      <fieldset disabled={tela.bloqueada}>
        <legend>{cfg ? 'Monte e teste' : 'Rascunho livre'}</legend>
        <div>
          <Comando icone={Plus} disabled={lista.length >= 10} onClick={incluir}>
            Adicionar bloco
          </Comando>
          {no && (
            <Comando icone={Trash2} onClick={retirar}>
              {`Remover ${atual + 1}`}
            </Comando>
          )}
        </div>
        {no && (
          <>
            <label>
              Bloco {atual + 1}
              <select
                value={no[0]}
                onChange={(e) => {
                  const op = e.target.value as NoFluxo[0]
                  mudar([op, no[1] || 1, no[2], segundaSeta(op) ? no[3] : 0])
                }}
              >
                {operadores.map((op) => (
                  <option key={op} value={op}>
                    {rotulos[op]}
                    {decisao(op) ? '?' : ''}
                  </option>
                ))}
              </select>
            </label>
            {usaNumero(no[0]) && (
              <label>
                Número
                <input
                  key={`${atual}-${no[0]}-${no[1]}`}
                  type="number"
                  min="-999"
                  max="999"
                  defaultValue={no[1]}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur()
                  }}
                  onBlur={(e) => {
                    const x = e.target.valueAsNumber
                    e.target.value = String(no[1])
                    if (x === no[1]) return
                    if (
                      !Number.isInteger(x) ||
                      Math.abs(x) > 999 ||
                      (!x && ['dividir', 'resto'].includes(no[0]))
                    )
                      return tela.dizer(
                        'Use um inteiro de −999 a 999. O divisor precisa ser diferente de zero.',
                      )
                    mudar([no[0], x, no[2], no[3]])
                  }}
                />
              </label>
            )}
            {!['voltar', 'somarRetorno'].includes(no[0]) &&
              (segundaSeta(no[0]) ? ([2, 3] as const) : ([2] as const)).map((k) => (
                <label key={k}>
                  {no[0] === 'chamar'
                    ? k === 3
                      ? 'Ao retornar'
                      : 'Chamar'
                    : k === 3
                      ? 'Não'
                      : decisao(no[0])
                        ? 'Sim'
                        : 'Seguir'}{' '}
                  →{' '}
                  <select
                    value={no[k]}
                    onChange={(e) => {
                      const novo: NoFluxo = [...no]
                      novo[k] = Number(e.target.value)
                      mudar(novo)
                    }}
                  >
                    {Array.from({ length: lista.length + 1 }, (_, j) => (
                      <option key={destino(j)} value={j}>
                        {destino(j)}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
          </>
        )}
        <details>
          <summary>Como seguir as setas</summary>
          <p>
            Entre pelo bloco 1. Uma pergunta escolhe Sim ou Não. As operações mudam o valor. Fim
            encerra o teste. Experimente Um passo antes de Rodar.
          </p>
          <p>
            Listas começam no primeiro item. Ler copia o item, Emitir guarda a saída e Avançar move
            o cursor. Teste se ainda há item antes de ler.
          </p>
          <p>
            Memória e estado começam em zero. Guardar substitui a memória. Acumular soma nela. Uma
            chamada guarda a entrada e a seta de volta na pilha.
          </p>
        </details>
        {!cfg && (
          <label>
            Lista livre
            <input maxLength={64} value={dados} onChange={(e) => escrever(e.target.value)} />
          </label>
        )}
        {!!itens.length && (
          <p>
            Lista ·{' '}
            {itens.map((x, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade fixa desta etapa na série.
              <span key={i} className={i === (ultimo?.indice ?? 0) ? 'kz-item-atual' : ''}>
                {' '}
                {x}{' '}
              </span>
            ))}
          </p>
        )}
        {no?.[0] === 'chamar' && (
          <small>
            Some a variação à entrada e guarde o valor anterior na pilha. Escolha o bloco de entrada
            e a continuação. Use Retornar na parada e Somar e retornar para incorporar o valor
            guardado.
          </small>
        )}
        <label>
          Entrada{' '}
          {cfg ? (
            <select value={teste} onChange={(e) => escolher(Number(e.target.value))}>
              {cfg.entradas.map((x, i) => (
                <option key={x} value={i}>
                  {cfg.listas ? `[${cfg.listas[i]?.join(', ')}]` : x}
                  {v[`resultado:${i}`] !== undefined &&
                    (cfg.listas
                      ? ` → [${v[`lista:${i}`]?.split(',').join(', ')}]`
                      : ` → ${v[`resultado:${i}`]}`)}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="number"
              min="-999"
              max="999"
              value={teste}
              onChange={(e) =>
                escolher(Math.max(-999, Math.min(999, Math.trunc(Number(e.target.value)))))
              }
            />
          )}
        </label>
        <div>
          <Comando icone={StepForward} disabled={!no} onClick={() => rodar(true)}>
            Um passo
          </Comando>
          <Comando destaque icone={Play} disabled={!no} onClick={() => rodar(false)}>
            Rodar
          </Comando>
        </div>
        <output aria-live="polite">
          {ultimo
            ? 'Bloco ' +
              ultimo.bloco +
              ' · ' +
              ultimo.antes +
              ' → ' +
              ultimo.valor +
              (ultimo.ramo === undefined ? '' : ultimo.ramo ? ' · Sim' : ' · Não') +
              ' → ' +
              destino(ultimo.proximo)
            : 'Escolha um bloco no desenho. O losango faz uma pergunta.'}{' '}
          {terminou &&
            (r.erro ?? `Resultado ${cfg?.listas ? `[${r.saida?.join(', ')}]` : r.valor}`)}
        </output>
        {ultimo && (
          <small>
            Memória {ultimo.memoria} · Estado {ultimo.estado} · Pilha [{ultimo.pilha.join(', ')}] ·
            Saída [{ultimo.saida.join(', ')}]
          </small>
        )}
        {cfg && !cfg.listas && v[`primeiro:${teste}`] !== undefined && (
          <small>Para esta entrada, sua primeira execução deu {v[`primeiro:${teste}`]}.</small>
        )}
        {n > 1 && (
          <details>
            <summary>Ver caminho · {n} passos</summary>
            {r.passos.slice(0, n).map((p, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade fixa desta etapa na série.
              <p key={i}>
                {i + 1}. Bloco {p.bloco} · {p.antes} → {p.valor} → {destino(p.proximo)} · memória{' '}
                {p.memoria} · estado {p.estado} · pilha [{p.pilha.join(', ')}]
              </p>
            ))}
          </details>
        )}
        {cfg && <small>Rode com cada entrada. Editar um bloco limpa os resultados.</small>}
      </fieldset>
    </div>
  )
}
