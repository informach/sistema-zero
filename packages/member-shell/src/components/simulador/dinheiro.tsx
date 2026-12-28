import {
  linhasDoCarrinho,
  marcados,
  type PainelDe,
  painelDe,
  painelDoTipo,
  totalDoCarrinho,
  valorNoPeriodo,
} from '@sistemazero/core/activity-games/simulador'
import {
  BarrasDoPc,
  Comando,
  LugarVazio,
  NotaDoPc,
  PecaDoPc,
  SaidaDoPc,
  ValorDoPc,
} from '@sistemazero/ui/kids/computador'
import {
  Banknote,
  Check,
  Eye,
  Landmark,
  Minus,
  PiggyBank,
  Plus,
  Send,
  ShoppingCart,
  Store,
  UserRound,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Campo, Desenho, desde, Ladrilho, Numero, tinta } from '../kids'
import { Janela, plural, reais, type Tela } from './comum'
import { Figura, Figuras } from './figura'
import { NumerosDeResposta, perguntaDeDentro } from './perguntas'

const Vazio = ({ tela }: { tela: Tela }) => (
  <Janela tela={tela}>
    <LugarVazio cheio>Nada por aqui nesta missão.</LugarVazio>
  </Janela>
)

/* ══ Mercado ══ */
export function Mercado(tela: Tela) {
  const p = painelDe(tela.c)
  if (p?.tipo === 'compra') return <Compra tela={tela} p={p} />
  if (p?.tipo === 'lojas') return <Lojas tela={tela} p={p} />
  if (p?.tipo === 'carrinhos') return <Carrinhos tela={tela} p={p} />
  return <Vazio tela={tela} />
}

function Compra({ tela, p }: { tela: Tela; p: PainelDe<'compra'> }) {
  const { peca } = perguntaDeDentro(tela)
  return (
    <Janela tela={tela}>
      <p className="kz-carteira-do-pc">
        <Figura nome="carteira" rotulo={`Você tem ${plural(p.tem, 'moeda', 'moedas')}`} />
        <Figuras nome="moeda" quantas={p.tem} />
      </p>
      <div className="kz-vitrine-do-pc">
        {p.itens.map((x, i) => (
          <PecaDoPc key={x.nome} figura={<Figura nome={x.art} />} nome={x.nome} {...peca(i)}>
            <Figuras nome="moeda" quantas={x.preco} />
            <span className="kz-so-leitor">{plural(x.preco, 'moeda', 'moedas')}</span>
          </PecaDoPc>
        ))}
      </div>
    </Janela>
  )
}

/** Até aqui dá para contar as moedas com os olhos. Depois, o preço vira número. */
const MOEDAS_A_VISTA = 5
function Lojas({ tela, p }: { tela: Tela; p: PainelDe<'lojas'> }) {
  const { peca } = perguntaDeDentro(tela)
  return (
    <Janela tela={tela}>
      <div className="kz-lojas-do-pc">
        {p.lojas.map((l, i) => (
          <PecaDoPc key={l.nome} className="kz-loja-do-pc" nome={l.nome} {...peca(i)}>
            {l.itens.map((x) => (
              <span key={x.nome}>
                <Figura nome={x.art} />
                <b>{x.nome}</b>
                {x.preco > MOEDAS_A_VISTA ? (
                  <span className="kz-preco-do-pc" aria-hidden>
                    {x.preco}
                    <Figura nome="moeda" />
                  </span>
                ) : (
                  <Figuras nome="moeda" quantas={x.preco} />
                )}
                <span className="kz-so-leitor">{plural(x.preco, 'moeda', 'moedas')}</span>
              </span>
            ))}
            <span data-total>
              <b>Total</b>
              <output>{l.itens.reduce((t, x) => t + x.preco, 0)}</output>
              <Figura nome="moeda" />
            </span>
          </PecaDoPc>
        ))}
      </div>
    </Janela>
  )
}

function Carrinhos({ tela, p }: { tela: Tela; p: PainelDe<'carrinhos'> }) {
  const { s, act } = tela
  const quantidade = Number(s.values.quantidade ?? 1)
  return (
    <Janela tela={tela}>
      {p.quantidade ? (
        <ValorDoPc
          rotulo={p.quantidade.nome}
          valor={quantidade}
          min={1}
          max={p.quantidade.max}
          onMudar={(n) => act('quantidade', n)}
        />
      ) : null}
      <div className="kz-lojas-do-pc">
        {p.lojas.map((_, i) => {
          const nome = `${p.nome} ${'ABC'[i]}`
          const visto = !!s.values[`somou:${i}`]
          return (
            <PecaDoPc
              key={nome}
              className="kz-carrinho-do-pc"
              escolhida={s.values.produto === String(i)}
              onClick={() => act('produto', i)}
              nome={
                <>
                  <Ladrilho
                    icone={p.nome === 'Loja' ? Store : ShoppingCart}
                    cor={(['laranja', 'teal', 'roxo'] as const)[i] ?? 'azul'}
                  />
                  {nome}
                </>
              }
            >
              {linhasDoCarrinho(p, i, quantidade).map((l) => (
                <span key={l.nome}>
                  <span>
                    {l.vezes && quantidade > 1 ? `${quantidade} x ${reais(l.valor ?? 0)}` : l.nome}
                  </span>
                  <b>{l.dinheiro ? reais(l.dinheiro) : 'grátis'}</b>
                </span>
              ))}
              <span data-total>
                <b>Total</b>
                {visto ? (
                  <output>{reais(totalDoCarrinho(p, i, quantidade))}</output>
                ) : (
                  <em>
                    <Desenho icone={Eye} />
                    Ver o total
                  </em>
                )}
              </span>
            </PecaDoPc>
          )
        })}
      </div>
    </Janela>
  )
}

/* ══ Banco ══ */
export function Banco(tela: Tela) {
  const p = painelDe(tela.c)
  if (p?.tipo === 'cofre') return <Cofre tela={tela} p={p} />
  if (p?.tipo === 'notas') return <Notas tela={tela} p={p} />
  if (p?.tipo === 'pix') return <Pix tela={tela} p={p} />
  if (p?.tipo === 'faltam') return <Faltam tela={tela} p={p} />
  if (p?.tipo === 'semanas') return <Semanas tela={tela} p={p} />
  if (p?.tipo === 'periodos') return <Periodos tela={tela} p={p} />
  return <Vazio tela={tela} />
}

/** Tocar na moeda a leva ao cofrinho; tocar no lugar dela a traz de volta. */
function Cofre({ tela, p }: { tela: Tela; p: PainelDe<'cofre'> }) {
  const dentro = marcados(tela.s.values, 'moedas')
  return (
    <Janela tela={tela}>
      <div className="kz-programa__centro">
        <div className="kz-moedas-do-pc" role="group" aria-label="Moedas">
          {Array.from({ length: p.moedas }, (_, i) => {
            const guardada = dentro.includes(String(i))
            return (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a moeda.
                key={i}
                type="button"
                aria-pressed={guardada}
                aria-label={`Moeda ${i + 1}${guardada ? ', no cofrinho' : ''}`}
                onClick={() => tela.act('moeda', i)}
              >
                {guardada ? null : <Figura nome="moeda" />}
              </button>
            )
          })}
        </div>
        <div className="kz-cofrinho-do-pc">
          <Figura nome="cofrinho" rotulo="Cofrinho" />
          <output aria-live="polite">{plural(dentro.length, 'moeda', 'moedas')}</output>
        </div>
      </div>
    </Janela>
  )
}

function Notas({ tela, p }: { tela: Tela; p: PainelDe<'notas'> }) {
  const separadas = marcados(tela.s.values, 'notas')
  const soma = separadas.reduce((t, i) => t + (p.notas[Number(i)] ?? 0), 0)
  // O pedido nem sempre é o preço: pode ser a metade, o troco ou três ingressos.
  const pedido = tela.c.steps?.flatMap((x) => x.done).find((x) => x.key === 'separou')?.is
  return (
    <Janela tela={tela} titulo="Caixa da vila">
      <div className="kz-bancada-do-pc">
        <div>
          <b className="kz-nome">Seu dinheiro</b>
          <div className="kz-linha">
            {p.notas.map((n, i) => (
              <PecaDoPc
                // biome-ignore lint/suspicious/noArrayIndexKey: há notas iguais, e a posição é a nota.
                key={i}
                figura={<NotaDoPc valor={n} />}
                escolhida={separadas.includes(String(i))}
                onClick={() => tela.act('nota', i)}
              />
            ))}
          </div>
        </div>
        <div className="kz-compra-do-pc">
          <Figura nome={p.art} />
          <b className="kz-nome">
            {p.nome}, {plural(p.preco, 'real', 'reais')}
          </b>
          <span
            role="status"
            data-certo={String(soma) === (pedido ?? String(p.preco)) || undefined}
          >
            Você separou {plural(soma, 'real', 'reais')}
          </span>
        </div>
      </div>
    </Janela>
  )
}

function Faltam({ tela, p }: { tela: Tela; p: PainelDe<'faltam'> }) {
  return (
    <Janela tela={tela}>
      <div className="kz-programa__centro kz-faltam-do-pc">
        <Figura nome={p.art} rotulo={p.nome} />
        <span
          role="img"
          aria-label={`${plural(p.tem, 'moeda', 'moedas')} e ${plural(p.preco - p.tem, 'lugar vazio', 'lugares vazios')}`}
        >
          {Array.from({ length: p.preco }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a moeda.
            <i key={i}>{i < p.tem ? <Figura nome="moeda" /> : null}</i>
          ))}
        </span>
      </div>
      <NumerosDeResposta tela={tela} />
    </Janela>
  )
}

function Semanas({ tela, p }: { tela: Tela; p: PainelDe<'semanas'> }) {
  const n = Number(tela.s.values.periodos ?? 0)
  // A pilha alta usa moedas menores, em fileiras de cinco, com o número embaixo.
  const altas = p.inicio + p.porSemana * p.max > 10 || undefined
  return (
    <Janela tela={tela} titulo="Cofrinho">
      <ol className="kz-pilhas-do-pc" data-altas={altas}>
        {Array.from({ length: n + 1 }, (_, i) =>
          i || p.inicio ? (
            // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a semana.
            <li key={i}>
              <Figuras nome="moeda" quantas={p.inicio + p.porSemana * i} />
              <span>{i ? `Semana ${i}` : 'Já tinha'}</span>
              <span className={altas ? 'kz-nome' : 'kz-so-leitor'}>
                {plural(p.inicio + p.porSemana * i, 'moeda', 'moedas')}
              </span>
            </li>
          ) : null,
        )}
        {!n && !p.inicio ? (
          <li>
            <LugarVazio>O cofrinho está vazio.</LugarVazio>
          </li>
        ) : null}
      </ol>
      <div className="kz-linha kz-linha--meio">
        {n ? (
          <Comando icone={Minus} onClick={() => tela.act('periodos', n - 1)}>
            Tirar uma semana
          </Comando>
        ) : null}
        <Comando
          icone={Plus}
          destaque={n < p.max}
          disabled={n >= p.max}
          onClick={() => tela.act('periodos', n + 1)}
        >
          Mais uma semana
        </Comando>
      </div>
    </Janela>
  )
}

const UM_SO: Record<string, string> = { meses: 'mês' }
/** "Semanas" vira "semana". */
const singular = (nome: string) => {
  const n = nome.toLowerCase()
  return UM_SO[n] ?? n.replace(/s$/, '')
}

export function Periodos({ tela, p }: { tela: Tela; p: PainelDe<'periodos'> }) {
  const { faixa, act } = tela
  const n = Number(tela.s.values.periodos ?? 0)
  const um = singular(p.nome)
  const comparar = p.conta.tipo === 'juro' && p.conta.comparar
  const agora = valorNoPeriodo(p, n)
  // Com muitos períodos, as barras vão de 2 em 2, de 3 em 3, sem perder a de agora.
  const salto = Math.max(1, Math.ceil(n / 7))
  const mostrados = Array.from({ length: n + 1 }, (_, i) => i).filter(
    (i) => (n - i) % salto === 0 && (i > 0 || p.inicio !== 0 || !n),
  )
  const regra =
    p.conta.tipo === 'soma'
      ? um === 'parcela'
        ? `Cada parcela custa ${reais(p.conta.valor)}.`
        : `${p.conta.valor < 0 ? 'Saem' : 'Entram'} ${reais(Math.abs(p.conta.valor))} em cada ${um}.`
      : comparar
        ? `Taxa de ${p.conta.porcento}% por ${um}.`
        : `Juro ${p.conta.composto ? 'composto' : 'simples'} de ${String(p.conta.porcento).replace('.', ',')}% por ${um}.`
  return (
    <Janela tela={tela} titulo={p.titulo && `${tela.programa.nome}, ${p.titulo}`}>
      <div className="kz-bancada-do-pc">
        <div>
          <ValorDoPc
            rotulo={p.nome}
            valor={n}
            min={0}
            max={p.max}
            onMudar={(k) => act('periodos', k)}
          />
          {comparar ? (
            <div className="kz-saidas-do-pc">
              <SaidaDoPc nome="Juro simples" valor={reais(valorNoPeriodo(p, n, false))} />
              <SaidaDoPc
                nome="Juro composto"
                valor={reais(valorNoPeriodo(p, n, true))}
                cor="verde"
              />
            </div>
          ) : (
            <SaidaDoPc
              nome={p.rotulo}
              valor={reais(agora)}
              cor="verde"
              icone={<Desenho icone={PiggyBank} />}
            />
          )}
          <p className="kz-apoio">{regra}</p>
        </div>
        <BarrasDoPc
          titulo={`${p.rotulo} em reais`}
          centavos
          barras={
            comparar
              ? [
                  { nome: 'Simples', valor: valorNoPeriodo(p, n, false) },
                  { nome: 'Composto', valor: valorNoPeriodo(p, n, true) },
                ]
              : mostrados.map((i) => ({
                  nome: desde(faixa, 'inventor') || i ? String(i) : 'início',
                  valor: valorNoPeriodo(p, i),
                }))
          }
          destaque={comparar ? 1 : mostrados.length - 1}
          maximo={Math.max(valorNoPeriodo(p, 0), valorNoPeriodo(p, p.max, comparar || undefined))}
          linha={p.linha}
        />
      </div>
    </Janela>
  )
}

/** Sempre de treino: quem recebe, o valor e, depois, o comprovante. */
function Pix({ tela, p }: { tela: Tela; p: PainelDe<'pix'> }) {
  const { s, act, dizer } = tela
  const v = s.values
  const pago = Number(v.pix ?? 0)
  const quem = p.contatos[Number(v.recebeu ?? v.contato ?? 0)]
  const varios = p.contatos.length > 1
  const linha = (nome: string, valor: ReactNode) => (
    <div>
      <dt>{nome}</dt>
      <dd>{valor}</dd>
    </div>
  )
  return (
    <Janela tela={tela}>
      <div className="kz-bancada-do-pc">
        <div>
          <SaidaDoPc
            nome={pago ? 'Saldo antes' : 'Saldo'}
            valor={reais(p.saldo)}
            icone={<Desenho icone={Landmark} />}
          />
          {pago ? (
            <SaidaDoPc
              nome="Saldo agora"
              valor={reais(p.saldo - pago)}
              cor="verde"
              icone={<Desenho icone={Banknote} />}
            />
          ) : null}
          <p className="kz-apoio">Dinheiro de treino. Nada sai de uma conta de verdade.</p>
        </div>
        {pago ? (
          <section className="kz-carta kz-comprovante-do-pc" aria-label="Comprovante">
            <b className="kz-nome">
              <i aria-hidden>
                <Desenho icone={Check} traco={3.6} />
              </i>
              Pix de treino feito
            </b>
            <dl className="kz-dados-do-pc">
              {linha('Para', quem?.nome)}
              {quem?.detalhe ? linha('Dados', quem.detalhe) : null}
              {linha('Valor', reais(pago))}
            </dl>
            <Comando icone={Send} onClick={() => act('outroPix', '')}>
              Fazer outro Pix
            </Comando>
          </section>
        ) : (
          <form
            className="kz-carta kz-comprovante-do-pc"
            onSubmit={(e) => {
              e.preventDefault()
              if (varios && v.contato === undefined) dizer('Escolha quem vai receber.')
              else if (!v.pago) dizer('Escreva o valor antes de pagar.')
              else act('pix', String(Number(v.pago)))
            }}
          >
            <b className="kz-nome">Para quem?</b>
            {varios ? (
              <div className="kz-contatos-do-pc" role="group" aria-label="Quem vai receber">
                {p.contatos.map((x, i) => (
                  <PecaDoPc
                    // biome-ignore lint/suspicious/noArrayIndexKey: há contatos com o mesmo nome.
                    key={i}
                    nome={x.nome}
                    frase={x.detalhe}
                    escolhida={v.contato === String(i)}
                    onClick={() => act('contato', i)}
                  />
                ))}
              </div>
            ) : (
              <span className="kz-destino-do-pc">
                <Desenho icone={UserRound} />
                {quem?.nome}
              </span>
            )}
            <Campo
              rotulo="Valor em reais"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              value={v.pago ?? ''}
              onChange={(e) => act('pago', e.target.value.replace(/\D/g, ''))}
            />
            <Comando icone={Send} tipo="submit" destaque={!!v.pago}>
              Pagar
            </Comando>
          </form>
        )}
      </div>
    </Janela>
  )
}

/* ══ Jornal ══ */
export function Jornal(tela: Tela) {
  const p = painelDoTipo(tela.c, 'jornal')
  if (!p) return <Vazio tela={tela} />
  return (
    <Janela tela={tela}>
      <div className="kz-lojas-do-pc">
        {p.edicoes.map((e, i) => (
          <button
            key={e.nome}
            type="button"
            className="kz-edicao-do-pc"
            aria-pressed={tela.s.values.linha === String(i)}
            onClick={() => tela.act('linha', i)}
          >
            <span>
              <b className="kz-nome">{e.nome}</b>
              <small>Edição de treino</small>
            </span>
            <strong>{e.manchete}</strong>
            {e.texto ? <span>{e.texto}</span> : null}
            <span aria-hidden data-colunas />
          </button>
        ))}
      </div>
    </Janela>
  )
}

/* ══ Investimentos ══ */
export function Investimentos(tela: Tela) {
  const p = painelDe(tela.c)
  if (p?.tipo === 'periodos') return <Periodos tela={tela} p={p} />
  if (p?.tipo !== 'momentos') return <Vazio tela={tela} />
  const v = tela.s.values
  return (
    <Janela tela={tela}>
      <ol className="kz-momentos-do-pc">
        {p.itens.map((m, i) => {
          const visto = !!v[`mes:${i + 1}`]
          return (
            <li
              key={m.nome}
              style={tinta(m.valor < 0 ? 'laranja' : i === p.itens.length - 1 ? 'azul' : 'verde')}
            >
              <button
                type="button"
                aria-pressed={v.mes === String(i + 1)}
                onClick={() => tela.act('mes', i + 1)}
              >
                <Numero numero={i + 1} />
                <b className="kz-nome">{m.nome}</b>
                {visto ? (
                  <>
                    <output>
                      {m.valor < 0 ? '− ' : '+ '}
                      {reais(Math.abs(m.valor))}
                    </output>
                    <small>{m.valor < 0 ? 'Sai do caixa' : 'Entra no caixa'}</small>
                  </>
                ) : (
                  <em>
                    <Desenho icone={Eye} />
                    Ver o valor
                  </em>
                )}
              </button>
            </li>
          )
        })}
      </ol>
      <p className="kz-apoio">Valores de treino.</p>
    </Janela>
  )
}
