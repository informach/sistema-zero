import {
  capitalInicial,
  demanda,
  dinheiro,
  eventoDaVez,
  maximoDeCopos,
  type Plano,
  pistaDoDia,
  simular,
} from '@sistemazero/core/activity-games/oficina'
import { CloudRain, Coins, CupSoda, Megaphone, PartyPopper, Sun } from 'lucide-react'
import { type CSSProperties, useId } from 'react'
import { Desenho } from '../../icone'
import { Ladrilho } from '../../ladrilho'
import { Feira } from './arte'
import { Carta, Coluna, Combinado, Conta, Contador, Mesa, type PropsDoQuadro } from './pecas'

type Props = PropsDoQuadro & { plano: Plano; rever: 'quantidade' | 'preco' | 'divulgar' | null }
const escrever = (p: Plano) => [p.quantidade, p.preco, Number(p.divulgar)].join(',')
const copos = (n: number) => `${n} ${n === 1 ? 'copo' : 'copos'}`
const pessoas = (n: number) => `${n} ${n === 1 ? 'pessoa' : 'pessoas'}`
const tomDe = (n: number) => (n > 0 ? 'bom' : 'rever')

/** Construtor: quantos copos preparar e por quanto vender. */
export function Limonada({
  dia,
  plano,
  rever,
  imagem,
  resultado,
  combinado,
  parada,
  onEscolher,
}: Props & { imagem: string }) {
  const { clima, meta, taxa } = pistaDoDia(dia)
  const caixa = capitalInicial('construtor', dia)
  const r = simular(false, dia, plano, caixa)
  const mudar = (p: Partial<Plano>) => onEscolher(escrever({ ...plano, ...p }))
  const Clima = /chuva/i.test(clima) ? CloudRain : /festa/i.test(clima) ? PartyPopper : Sun
  const receita = resultado ? r.receita : plano.quantidade * plano.preco
  const lucro = receita - r.custo
  return (
    <Mesa quadro="limonada">
      <Coluna>
        <div className="kz-carta kz-carta--branca kz-ofi-cena">
          <Feira
            price={plano.preco}
            day={/chuva/i.test(clima) ? 1 : /festa/i.test(clima) ? 2 : 0}
            imagem={imagem}
            sold={resultado === 'certa' ? r.vendas : null}
          />
          <span className="kz-ofi-clima">
            <Desenho icone={Clima} />
            <span>{clima}</span>
          </span>
        </div>
        {resultado ? (
          <Combinado linhas={combinado} resultado={resultado} />
        ) : (
          <dl className="kz-ofi-placas">
            {(
              [
                ['Previsão', pessoas(r.procura), `a R$ ${plano.preco}`],
                ['Meta', copos(meta), 'ou mais'],
                ['No caixa', dinheiro(caixa), 'para gastar'],
              ] as const
            ).map(([nome, valor, apoio]) => (
              <div key={nome} className="kz-carta kz-carta--branca">
                <dt>{nome}</dt>
                <dd>
                  <b>{valor}</b>
                  <span>{apoio}</span>
                </dd>
              </div>
            ))}
          </dl>
        )}
      </Coluna>
      <Coluna>
        <Carta className="kz-ofi-controles">
          <Contador
            icone={CupSoda}
            nome="Copos"
            apoio={`${dinheiro(taxa)} cada`}
            valor={plano.quantidade}
            min={1}
            max={maximoDeCopos('construtor', dia)}
            rever={resultado === 'quase' && rever === 'quantidade'}
            parada={parada}
            onMudar={(quantidade) => mudar({ quantidade })}
          />
          <Contador
            icone={Coins}
            nome="Preço"
            apoio="por copo"
            valor={plano.preco}
            mostra={dinheiro(plano.preco)}
            min={1}
            max={6}
            rever={resultado === 'quase' && rever === 'preco'}
            parada={parada}
            onMudar={(preco) => mudar({ preco })}
          />
        </Carta>
        <Conta
          titulo={resultado ? 'Como foi o dia' : 'A conta, se vender tudo'}
          linhas={[
            ...(resultado
              ? ([
                  ['Copos vendidos', `${r.vendas} de ${plano.quantidade}`],
                  ['Sobras', String(r.sobra), r.sobra ? 'rever' : undefined],
                ] as const)
              : []),
            ['Entra', dinheiro(receita)],
            ['Sai', dinheiro(r.custo)],
            ['Lucro', dinheiro(lucro), tomDe(lucro)],
          ]}
        />
      </Coluna>
    </Mesa>
  )
}

const PRECOS = [3, 4, 5, 6, 7, 8]

/** Visionário: a procura em cada preço, a quantidade preparada e a divulgação. */
export function CopoCircular({
  dia,
  plano,
  rever,
  resultado,
  combinado,
  parada,
  onEscolher,
}: Props) {
  const evento = eventoDaVez(dia)
  const r = simular(true, dia, plano, capitalInicial('visionario', dia))
  const mudar = (p: Partial<Plano>) => onEscolher(escrever({ ...plano, ...p }))
  const procura = PRECOS.map((p) => demanda(evento, p, plano.divulgar))
  const maior = Math.max(...procura, plano.quantidade)
  const id = useId()
  return (
    <Mesa quadro="copos">
      <Coluna>
        <Carta
          cena="copos"
          titulo="Quantas pessoas alugam em cada preço"
          className="kz-ofi-procura"
        >
          <p>{evento.publico} visitantes. Toque numa barra para usar o preço.</p>
          <div
            className="kz-ofi-barras"
            style={{ '--ofi-preparados': plano.quantidade / maior } as CSSProperties}
          >
            {PRECOS.map((preco, i) => (
              <button
                key={preco}
                type="button"
                aria-pressed={preco === plano.preco}
                aria-label={`${dinheiro(preco)}: ${pessoas(procura[i] ?? 0)}`}
                disabled={parada}
                onClick={() => preco !== plano.preco && mudar({ preco })}
              >
                <b>{procura[i]}</b>
                <i style={{ '--ofi-parte': (procura[i] ?? 0) / maior } as CSSProperties} />
                <span>{dinheiro(preco)}</span>
              </button>
            ))}
          </div>
          <p className="kz-ofi-legenda">Copos que você preparou: {plano.quantidade}</p>
        </Carta>
        <Combinado linhas={combinado} resultado={resultado} />
      </Coluna>
      <Coluna>
        <Carta className="kz-ofi-controles">
          <Contador
            icone={CupSoda}
            nome="Copos preparados"
            apoio={`${dinheiro(evento.taxa)} cada`}
            valor={plano.quantidade}
            min={10}
            max={maximoDeCopos('visionario', dia)}
            passo={10}
            rever={resultado === 'quase' && rever === 'quantidade'}
            parada={parada}
            onMudar={(quantidade) => mudar({ quantidade })}
          />
          <Contador
            icone={Coins}
            nome="Preço do aluguel"
            apoio="por copo"
            valor={plano.preco}
            mostra={dinheiro(plano.preco)}
            min={3}
            max={8}
            rever={resultado === 'quase' && rever === 'preco'}
            parada={parada}
            onMudar={(preco) => mudar({ preco })}
          />
          <button
            type="button"
            role="switch"
            aria-checked={plano.divulgar}
            aria-labelledby={id}
            aria-describedby={`${id}-apoio`}
            className="kz-ofi-contador kz-ofi-divulgar"
            disabled={parada}
            onClick={() => mudar({ divulgar: !plano.divulgar })}
          >
            <Ladrilho icone={Megaphone} cor="azul" />
            <span>
              <b id={id}>Divulgar na entrada</b>
              <small id={`${id}-apoio`}>R$ 50, traz mais 20 pessoas</small>
            </span>
            <span className="kz-chave" aria-hidden="true" />
          </button>
        </Carta>
        <Conta
          titulo={resultado ? 'Como foi o evento' : 'A previsão'}
          linhas={[
            resultado
              ? ['Copos alugados', `${r.vendas} de ${plano.quantidade}`]
              : ['Procura', pessoas(r.procura)],
            ['Custo total', dinheiro(r.custo)],
            ['Alugar para empatar', copos(r.equilibrio)],
            ['Resultado', dinheiro(r.lucro), tomDe(r.lucro)],
          ]}
        />
      </Coluna>
    </Mesa>
  )
}
