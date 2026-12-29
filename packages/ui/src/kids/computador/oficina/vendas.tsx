import {
  dinheiro as brl,
  demanda,
  eventoDaVez,
  eventos,
  leitura,
  type Plano,
  pistaDoDia,
  pistas,
  type Resultado,
  simular,
} from '@sistemazero/core/activity-games/oficina'

import {
  ChartColumn,
  ChartNoAxesCombined,
  CheckCircle2,
  ClipboardList,
  CloudRain,
  Coins,
  CupSoda,
  Info,
  Megaphone,
  PartyPopper,
  Play,
  Recycle,
  Store,
  Sun,
  Target,
  Trophy,
  UsersRound,
} from 'lucide-react'
import { Botao } from '../../botao'
import { Drink, Feira, Moeda } from './arte'
import { Avancar, Controle, Linha } from './pecas'
import type { Rodada, TelaAjuda } from './tipos'

export function Relatorio({ lista, v }: { lista: Resultado[]; v: boolean }) {
  const porDia = v ? 'Evento' : 'Dia'
  return (
    <div className="tabela">
      <table>
        <thead>
          <tr>
            <th>{porDia}</th>
            <th>{v ? 'Aluguéis' : 'Vendas'}</th>
            <th>Gastos</th>
            <th>Lucro</th>
          </tr>
        </thead>
        <tbody>
          {lista.map((x, i) => (
            <tr key={['início', 'meio', 'fim'][i]}>
              <td>
                {i + 1}
                {x.meta && <CheckCircle2 aria-label="Meta atingida" />}
              </td>
              <td>
                {x.vendas} de {x.quantidade}
              </td>
              <td>{brl(x.custo)}</td>
              <td>{brl(x.lucro)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Negocio({
  dados,
  faixa,
  atualiza,
  bip,
  ouvir,
  imagens,
  proximo,
  abrir,
  repetir,
  caixa,
  tarefa,
}: Rodada & { caixa: number; abrir: (t: TelaAjuda) => void; repetir: () => void }) {
  const { dia, etapa, plano } = dados
  const v = faixa === 'visionario'
  const evento = eventoDaVez(dia),
    feira = pistaDoDia(dia)
  const pista = v ? evento : feira
  const Tempo = [Sun, CloudRain, PartyPopper][dia % 3]!
  const res = etapa === 'resultado'
  const r = simular(v, dia, plano, caixa)
  const falhou =
    res &&
    !tarefa &&
    dia < 2 &&
    r.fim < (v ? 40 + 10 * eventos[dia + 1]!.taxa : pistas[dia + 1]!.taxa)
  const objetivo = v
    ? `Alugue todo o lote com lucro e evite pelo menos ${evento.alvo} copos descartáveis.`
    : `Venda pelo menos ${feira.meta} copos sem sobras e com lucro.`
  const fala = `${pista.nota} ${objetivo}`
  function mudar(p: Partial<Plano>) {
    bip(540)
    atualiza({ plano: { ...plano, ...p } })
  }
  function decidir() {
    if (r.custo > caixa || res) return
    bip(640, true)
    atualiza({ etapa: 'resultado' })
  }
  function balanco() {
    return (
      <div className="painel caixa resultado" aria-live="polite">
        <h2>
          {r.meta ? <Trophy /> : <ChartColumn />}
          {r.meta ? 'Meta atingida!' : v ? 'Balanço do evento' : 'Como foi o dia?'}
        </h2>
        <div className="contas">
          <Linha nome="Procura" valor={`${r.procura} pessoas`} />
          <Linha
            nome={v ? 'Aluguéis' : 'Copos vendidos'}
            valor={`${r.vendas} de ${r.quantidade}`}
          />
          <Linha nome={v ? 'Copos ociosos' : 'Sobras'} valor={r.sobra} />
          <Linha nome="Receita" valor={brl(r.receita)} />
          <Linha nome="Gastos" valor={brl(r.custo)} />
          <Linha
            nome={r.lucro < 0 ? 'Prejuízo' : 'Lucro'}
            valor={brl(Math.abs(r.lucro))}
            destaque={`total ${r.lucro < 0 ? 'baixo' : ''}`}
          />
        </div>
        <p className="analise">
          {falhou
            ? 'O caixa não cobre o próximo lote. Refaça o plano com menos gastos.'
            : leitura(v, r)}
        </p>
        {tarefa && !r.meta ? (
          <Botao papel="denovo" cheio onClick={repetir}>
            Rever plano
          </Botao>
        ) : falhou ? (
          <Botao papel="denovo" cheio onClick={repetir}>
            Refazer plano
          </Botao>
        ) : (
          <Avancar acao={proximo}>
            {tarefa
              ? tarefa.naAula
                ? 'Concluir rodada'
                : 'Voltar à atividade'
              : dia === 2
                ? 'Ver resultado final'
                : v
                  ? 'Próximo evento'
                  : 'Próximo dia'}
          </Avancar>
        )}
      </div>
    )
  }
  return (
    <div className={`jogo ${v ? 'estrategia' : 'barraca'}`}>
      {v ? (
        <section className="caixa mercado">
          <div className="evento">
            <div className="etiqueta">
              <UsersRound /> {evento.publico} visitantes
            </div>
            <h2>{evento.nome}</h2>
            <p>Alugue copos retornáveis e reduza o lixo no evento.</p>
            <div className="copo">
              <Recycle />
            </div>
          </div>
          <div className="pesquisa">
            <h3>
              <ChartNoAxesCombined /> {r.divulgar ? 'Com divulgação' : 'Pesquisa de demanda'}{' '}
              <button
                type="button"
                className="info"
                aria-label="Entender a pesquisa"
                onClick={() => abrir('pesquisa')}
              >
                <Info />
              </button>
            </h3>
            <p>{pista.nota}</p>
            <div
              className="grafico"
              role="group"
              aria-label={
                r.divulgar ? 'Demanda com divulgação por preço' : 'Demanda sem divulgação por preço'
              }
            >
              {[3, 4, 5, 6, 7, 8].map((n) => {
                const dem = demanda(evento, n, r.divulgar)
                return (
                  <button
                    type="button"
                    key={n}
                    aria-label={`Preço ${brl(n)}, ${dem} aluguéis previstos`}
                    aria-pressed={r.preco === n}
                    disabled={res}
                    onClick={() => mudar({ preco: n })}
                  >
                    <b>{dem}</b>
                    <i style={{ height: `${(dem / (pista.base + 40)) * 76}px` }} />
                    {brl(n)}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="missao">
            <Target />
            <div>
              <h3>Meta de impacto</h3>
              <p>{objetivo}</p>
            </div>
          </div>
        </section>
      ) : (
        <section className="caixa mundo">
          <div className="cenario">
            <Feira
              day={dia % 3}
              price={plano.preco}
              imagem={res ? (r.meta ? imagens.celebrating : imagens.thinking) : imagens.happy}
              sold={res ? r.vendas : null}
            />
            <div className="clima" title={feira.clima}>
              <Tempo />
              <span>{feira.clima}</span>
            </div>
          </div>
          <div className="missao">
            <span className="alvo">
              <Target />
            </span>
            <div>
              <h3>Meta do dia</h3>
              <p>{objetivo}</p>
            </div>
            {ouvir(fala)}
          </div>
        </section>
      )}
      {res ? (
        balanco()
      ) : (
        <section className="caixa painel">
          <h2>
            <ClipboardList />
            {v ? 'Plano de operação' : 'Planeje suas vendas'}
          </h2>
          <div className="ajustes">
            <Controle
              nome={v ? 'Capacidade' : 'Copos a preparar'}
              valor={plano.quantidade}
              mudar={(quantidade) => mudar({ quantidade })}
              min={v ? 10 : 1}
              max={v ? 180 : 20}
              passo={v ? 10 : 1}
              apoio={`${brl(pista.taxa)} por copo${v ? ' preparado' : ''}`}
              icone={v ? <CupSoda /> : <Drink />}
            />
            <Controle
              nome={v ? 'Preço do aluguel' : 'Preço por copo'}
              valor={plano.preco}
              mudar={(preco) => mudar({ preco })}
              min={v ? 3 : 1}
              max={v ? 8 : 6}
              moeda
              icone={v ? <Coins /> : <Moeda />}
            />
            {v && (
              <button
                type="button"
                role="switch"
                aria-checked={plano.divulgar}
                className="anunciar"
                onClick={() => mudar({ divulgar: !plano.divulgar })}
              >
                <Megaphone />
                <div>
                  Divulgação na entrada<small>R$ 50 por mais 20 interessados</small>
                </div>
                <i />
              </button>
            )}
          </div>
          <div className="contas">
            {v ? (
              <>
                <Linha nome="Procura estimada" valor={`${r.procura} clientes`} />
                <Linha nome="Custo total" valor={brl(r.custo)} ajuda={() => abrir('contas')} />
                <Linha
                  nome="Ponto de equilíbrio"
                  valor={`${r.equilibrio} aluguéis`}
                  ajuda={() => abrir('equilibrio')}
                />
              </>
            ) : (
              <>
                <Linha
                  nome="Custo de produção"
                  valor={brl(r.custo)}
                  ajuda={() => abrir('contas')}
                />
                <Linha nome="Receita se vender tudo" valor={brl(plano.preco * plano.quantidade)} />
              </>
            )}
            <Linha
              nome={v ? 'Resultado previsto' : 'Lucro se vender tudo'}
              destaque={
                'total ' +
                ((v ? r.lucro : plano.preco * plano.quantidade - r.custo) < 0 ? 'baixo' : '')
              }
              valor={brl(v ? r.lucro : plano.preco * plano.quantidade - r.custo)}
              ajuda={() => abrir('lucro')}
            />
          </div>
          {r.custo > caixa && (
            <small className="errado" role="alert">
              Faltam {brl(r.custo - caixa)} no caixa. Reduza o lote.
            </small>
          )}
          <Botao
            grande
            cheio
            papel="seguir"
            icone={v ? Play : Store}
            onClick={decidir}
            disabled={r.custo > caixa}
          >
            {v ? 'Simular evento' : 'Abrir a barraca'}
          </Botao>
        </section>
      )}
    </div>
  )
}

export function Explicacao({
  dados,
  faixa,
  imagens,
  caixa,
  janela,
}: Pick<Rodada, 'dados' | 'faixa' | 'imagens'> & { caixa: number; janela: TelaAjuda }) {
  const { dia, plano } = dados
  const v = faixa === 'visionario'
  const pista = v ? eventoDaVez(dia) : pistaDoDia(dia)
  const r = simular(v, dia, plano, caixa)
  return (
    <>
      {janela === 'dica' && (
        <>
          <div className="zappy">
            <img alt="Zappy" src={imagens.speaking} />
            <p>{pista.nota}</p>
          </div>
          <p>
            Na nossa feira, cada real a mais afasta duas pessoas. Cada real a menos atrai mais duas.
          </p>
        </>
      )}
      {janela === 'pesquisa' && (
        <>
          <p>{pista.nota}</p>
          <p>
            A cada R$ 1 acima de R$ 5, a procura cai em 10 pessoas. Cada real abaixo atrai mais 10.
            A divulgação soma 20 interessados, respeitando o público do evento.
          </p>
          <p>
            Com o plano atual, a procura prevista é de {r.procura} pessoas. Você pode atender até{' '}
            {plano.quantidade}.
          </p>
        </>
      )}
      {janela === 'contas' && (
        <>
          <p>
            Preparação de {plano.quantidade} copos a {brl(pista.taxa)} cada.
          </p>
          <p>
            {plano.quantidade} × {brl(pista.taxa)}
            {v ? ` + R$ 40 de transporte${plano.divulgar ? ' + R$ 50 de divulgação' : ''}` : ''} ={' '}
            <b>{brl(r.custo)}</b>
          </p>
          <p>
            {caixa >= r.custo
              ? `Depois do pagamento, ficam ${brl(caixa - r.custo)} no caixa antes das vendas.`
              : `Faltam ${brl(r.custo - caixa)} para cobrir os custos. Reduza a quantidade.`}
          </p>
        </>
      )}
      {janela === 'lucro' && (
        <>
          <p>Subtraia os gastos da receita. Se o resultado ficar negativo, houve prejuízo.</p>
          <p>
            {v
              ? `A previsão considera até ${r.vendas} aluguéis.`
              : `Se todos os ${plano.quantidade} copos forem vendidos, a conta será`}
          </p>
          <p>
            {brl(v ? r.receita : plano.quantidade * plano.preco)} − {brl(r.custo)} ={' '}
            <b>{brl(v ? r.lucro : plano.quantidade * plano.preco - r.custo)}</b>
          </p>
        </>
      )}
      {janela === 'equilibrio' && (
        <p>
          Você precisa de {r.equilibrio} aluguéis para cobrir os gastos. Divida {brl(r.custo)} por{' '}
          {brl(r.preco)} e arredonde para cima.{' '}
          {r.equilibrio > r.quantidade
            ? 'Sua capacidade está abaixo do ponto de equilíbrio. Reveja os custos ou o preço.'
            : ''}
        </p>
      )}
    </>
  )
}
