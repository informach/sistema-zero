import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { BarrasDoPc, Comando } from '@sistemazero/ui/kids/computador'
import { CalendarDays, Check, Clock3, Keyboard, LineChart, Play, TrendingUp } from 'lucide-react'
import { type ChangeEvent, useState } from 'react'
import { Balao, Botao, CampoDeLista, Cartao, Progresso } from '../../../kids'
import { type Historico, teclasParaRever } from './historico'
import { totalDeVisitas } from './licoes'
import { inicioDoPercurso, type Percurso } from './percurso'
import { tempoLegivel, toquesPorMinuto } from './ritmo'

const nomes: Record<AgeBand, string> = {
  faisca: 'Faísca',
  explorador: 'Explorador',
  construtor: 'Construtor',
  inventor: 'Inventor',
  arquiteto: 'Arquiteto',
  visionario: 'Visionário',
  realizador: 'Realizador',
}
const modos = {
  teclado: 'Teclado físico',
  tela: 'Teclas na tela',
  mista: 'Teclado físico e tela',
  campo: 'Campo de texto',
}
const series = [
  { id: 'ritmo', nome: 'Ritmo', titulo: 'Toques por minuto', unidade: '', icone: LineChart },
  { id: 'precisao', nome: 'Precisão', titulo: 'Acertos de primeira', unidade: '%', icone: Check },
  { id: 'tempo', nome: 'Tempo', titulo: 'Tempo de digitação', unidade: ' s', icone: Clock3 },
] as const
type Modo = 'abnt2' | 'tela'
type Indicador = (typeof series)[number]['id']

function dataLegivel(data: string, ano = true) {
  const [a, m, d] = data.split('-')
  return ano ? `${d}/${m}/${a}` : `${d}/${m}`
}

export function EvolucaoPessoal({
  faixa,
  percurso,
  historico,
  estrelas,
  situacao,
  medir,
  revisar,
}: {
  faixa: AgeBand
  percurso: Percurso
  historico: Historico
  estrelas: number
  situacao: string
  medir: (modo: Modo) => void
  revisar: () => void
}) {
  const [desdeInicio, verPercurso] = useState(false)
  const [faixaVista, verFaixa] = useState(faixa)
  const pequena = faixa === 'faisca' || faixa === 'explorador'
  const [ritmoVisivel, verRitmo] = useState(!pequena)
  const [modo, escolher] = useState<Modo>(pequena ? 'tela' : 'abnt2')
  const [indicador, mudar] = useState<Indicador>('ritmo')
  const faixasComRegistro = AGE_BANDS.filter((f) => percurso.faixas[f])
  const comeco = inicioDoPercurso(percurso)
  const diasDesdeInicio = new Set(Object.values(percurso.faixas).flatMap((f) => f.dias)).size
  const licoesDesdeInicio = Object.values(percurso.faixas).reduce(
    (n, f) => n + Object.keys(f.visitas).length,
    0,
  )
  const daFaixa = percurso.faixas[faixa]
  const selecionadaFaixa = faixasComRegistro.includes(faixaVista)
    ? faixaVista
    : (faixasComRegistro.at(-1) ?? faixa)
  const selecionada = percurso.faixas[selecionadaFaixa]
  const dias = daFaixa?.dias.length ?? 0
  const feitas = Object.keys(historico.visitas).length
  const paraRever = teclasParaRever(historico)
  const ultimas = new Map(historico.registros.map((r) => [r.entrada, r]))
  const medidas = daFaixa?.referencias[modo] ?? []
  const inicio = medidas[0]
  const atual = medidas.at(-1)
  const serie = series.find((m) => m.id === indicador)!
  const ultimosPontos = medidas.length > 5 ? [medidas[0]!, ...medidas.slice(-4)] : medidas
  const diz = dias ? 'Veja o que você já treinou.' : 'Seu treino vai aparecer aqui.'
  const contar =
    situacao === 'sincronizado'
      ? 'Histórico guardado na conta.'
      : situacao === 'sincronizando'
        ? 'Sincronizando seu histórico…'
        : situacao === 'sem-copia'
          ? 'Não deu para guardar neste aparelho.'
          : 'Histórico neste aparelho. Vamos sincronizar quando houver conexão.'

  function grafico() {
    if (ultimosPontos.length < 2) return null
    return (
      <>
        <BarrasDoPc
          titulo={serie.titulo}
          unidade={serie.unidade}
          destaque={ultimosPontos.length - 1}
          maximo={indicador === 'precisao' ? 100 : undefined}
          barras={ultimosPontos.map((r, i) => ({
            nome:
              i === 0 ? 'Começo' : i === ultimosPontos.length - 1 ? 'Atual' : `${i + 1}ª medição`,
            valor:
              indicador === 'ritmo'
                ? (toquesPorMinuto(r) ?? 0)
                : indicador === 'precisao'
                  ? Math.round((100 * (r.dePrimeira ?? 0)) / Math.max(1, r.alvos))
                  : Math.round((r.tempoMs ?? 0) / 1000),
          }))}
        />
        <details>
          <summary>Todas as medições comparáveis</summary>
          <dl>
            {medidas.map((r, i) => (
              <div key={r.id}>
                <dt>
                  {i === 0 ? 'Começo' : i === medidas.length - 1 ? 'Atual' : `${i + 1}ª medição`} ·{' '}
                  {dataLegivel(r.dia)}
                </dt>
                <dd>
                  {toquesPorMinuto(r)} toques por minuto · {tempoLegivel(r.tempoMs ?? 0)} ·{' '}
                  {r.dePrimeira} de {r.alvos} de primeira
                </dd>
              </div>
            ))}
          </dl>
        </details>
      </>
    )
  }

  return (
    <>
      <Balao largo ouvir={[diz]}>
        {diz}
      </Balao>
      <div className="kz-pc-linha">
        <Comando icone={TrendingUp} ligado={!desdeInicio} onClick={() => verPercurso(false)}>
          Nesta faixa
        </Comando>
        <Comando icone={CalendarDays} ligado={desdeInicio} onClick={() => verPercurso(true)}>
          Desde o começo
        </Comando>
      </div>
      {desdeInicio ? (
        <Cartao como="section" className="kz-pc-projeto">
          <h2>Meu percurso</h2>
          {comeco ? (
            <p>
              <b>Primeiro treino registrado</b> · {dataLegivel(comeco.inicio)} na faixa{' '}
              {nomes[comeco.faixa]}
            </p>
          ) : (
            <p>O primeiro dia de prática vai aparecer aqui.</p>
          )}
          <p>
            {diasDesdeInicio} {diasDesdeInicio === 1 ? 'dia' : 'dias'} de prática ·{' '}
            {licoesDesdeInicio} {licoesDesdeInicio === 1 ? 'lição concluída' : 'lições concluídas'}
          </p>
          {faixasComRegistro.length > 0 && (
            <>
              <div className="kz-pc-linha" role="group" aria-label="Faixas do seu percurso">
                {faixasComRegistro.map((f) => (
                  <Comando
                    key={f}
                    icone={f === faixa ? Play : Check}
                    ligado={f === selecionadaFaixa}
                    onClick={() => verFaixa(f)}
                  >
                    {nomes[f]}
                  </Comando>
                ))}
              </div>
              {selecionada && (
                <p aria-live="polite">
                  <b>{nomes[selecionadaFaixa]}</b> · {selecionada.dias.length} dias ·{' '}
                  {Object.keys(selecionada.visitas).length} lições · {selecionada.classicas.length}{' '}
                  estrelas
                </p>
              )}
              {faixasComRegistro.length > 1 && (
                <BarrasDoPc
                  titulo="Dias de prática por faixa"
                  destaque={faixasComRegistro.indexOf(selecionadaFaixa)}
                  barras={faixasComRegistro.map((f) => ({
                    nome: nomes[f],
                    valor: percurso.faixas[f]!.dias.length,
                  }))}
                />
              )}
            </>
          )}
        </Cartao>
      ) : (
        <>
          <div className="kz-dig-evolucao">
            <Cartao como="section">
              <h2>Seu percurso · {nomes[faixa]}</h2>
              <Progresso feito={feitas} total={totalDeVisitas} rotulo="Lições concluídas" />
              <dl>
                <div>
                  <dt>Dias de prática</dt>
                  <dd>{dias}</dd>
                </div>
                <div>
                  <dt>Lições concluídas</dt>
                  <dd>
                    {feitas} de {totalDeVisitas}
                  </dd>
                </div>
                <div>
                  <dt>Estrelas das primeiras missões</dt>
                  <dd>{estrelas} de 12</dd>
                </div>
              </dl>
            </Cartao>
            <Cartao como="section">
              <h2>Teclas para revisar</h2>
              {paraRever.length ? (
                <>
                  <p className="kz-dig-teclas">
                    {paraRever.map((tecla) => (
                      <kbd key={tecla}>{tecla}</kbd>
                    ))}
                  </p>
                  <Botao papel="outro" icone={Keyboard} onClick={revisar}>
                    Revisar agora
                  </Botao>
                </>
              ) : (
                <p>As teclas que pedem mais prática aparecem depois de algumas visitas.</p>
              )}
            </Cartao>
          </div>
          {pequena && (
            <Cartao como="section" className="kz-pc-projeto">
              <h2>Meus dias de prática</h2>
              {dias ? (
                <BarrasDoPc
                  titulo="Dias de prática no mês"
                  destaque={contarPorMes(daFaixa!.dias).length - 1}
                  barras={contarPorMes(daFaixa!.dias)}
                />
              ) : (
                <p>Faça uma rodada para começar.</p>
              )}
              <Botao
                papel="outro"
                icone={TrendingUp}
                aria-expanded={ritmoVisivel}
                onClick={() => verRitmo(!ritmoVisivel)}
              >
                {ritmoVisivel ? 'Ocultar detalhes' : 'Ver tempo e ritmo'}
              </Botao>
            </Cartao>
          )}
          {ritmoVisivel && (
            <Cartao como="section" className="kz-pc-projeto">
              <h2>Seu ritmo</h2>
              <div className="kz-pc-linha">
                <CampoDeLista
                  rotulo="Forma de digitar"
                  value={modo}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                    escolher(e.currentTarget.value === 'tela' ? 'tela' : 'abnt2')
                  }
                >
                  <option value="abnt2">Teclado físico ABNT2</option>
                  <option value="tela">Teclas na tela</option>
                </CampoDeLista>
                <Botao papel="seguir" icone={Clock3} onClick={() => medir(modo)}>
                  Medir meu ritmo
                </Botao>
              </div>
              <p>
                Faça a medição no mesmo tipo de teclado. O gráfico aparece a partir de duas medições
                comparáveis.
              </p>
              {inicio && atual ? (
                <div className="kz-dig-evolucao">
                  <div>
                    <h3>Começo · {dataLegivel(inicio.dia)}</h3>
                    <p>
                      {toquesPorMinuto(inicio)} toques por minuto ·{' '}
                      {tempoLegivel(inicio.tempoMs ?? 0)}
                    </p>
                    <p>
                      {inicio.dePrimeira} de {inicio.alvos} de primeira
                    </p>
                  </div>
                  {medidas.length > 1 && (
                    <div>
                      <h3>Atual · {dataLegivel(atual.dia)}</h3>
                      <p>
                        {toquesPorMinuto(atual)} toques por minuto ·{' '}
                        {tempoLegivel(atual.tempoMs ?? 0)}
                      </p>
                      <p>
                        {atual.dePrimeira} de {atual.alvos} de primeira
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <p>Depois da primeira medição, você verá aqui o tempo, o ritmo e os acertos.</p>
              )}
              {medidas.length >= 2 && (
                <div className="kz-pc-linha">
                  {series.map((s) => (
                    <Comando
                      key={s.id}
                      icone={s.icone}
                      ligado={indicador === s.id}
                      onClick={() => mudar(s.id)}
                    >
                      {s.nome}
                    </Comando>
                  ))}
                </div>
              )}
              {grafico()}
            </Cartao>
          )}
          {(!pequena || ritmoVisivel) && (
            <div className="kz-dig-evolucao">
              {Object.entries(modos).map(([entrada, rotulo]) => {
                const ultimo = ultimas.get(entrada as Historico['registros'][number]['entrada'])
                if (!ultimo) return null
                return (
                  <Cartao como="section" key={entrada}>
                    <h2>{rotulo}</h2>
                    <dl>
                      <div>
                        <dt>Acertos de primeira</dt>
                        <dd>
                          {ultimo.dePrimeira === null
                            ? 'Texto revisado'
                            : `${ultimo.dePrimeira} de ${ultimo.alvos}`}
                        </dd>
                      </div>
                      {ultimo.tempoMs !== undefined && (
                        <div>
                          <dt>Tempo ativo</dt>
                          <dd>{tempoLegivel(ultimo.tempoMs)}</dd>
                        </div>
                      )}
                      {ultimo.ritmo && (
                        <div>
                          <dt>Ritmo da última rodada</dt>
                          <dd>{ultimo.ritmo} palavras por minuto</dd>
                        </div>
                      )}
                      <div>
                        <dt>Dica solicitada</dt>
                        <dd>{ultimo.comDica ? 'Sim' : 'Não'}</dd>
                      </div>
                    </dl>
                  </Cartao>
                )
              })}
            </div>
          )}
        </>
      )}
      ;
      <p className="kz-apoio" role="status">
        {contar}
      </p>
    </>
  )
}

function contarPorMes(dias: readonly string[]) {
  const meses = new Map<string, number>()
  for (const dia of dias) {
    const mes = dia.slice(0, 7)
    meses.set(mes, (meses.get(mes) ?? 0) + 1)
  }
  return [...meses]
    .slice(-4)
    .map(([mes, valor]) => ({ nome: `${mes.slice(5)}/${mes.slice(2, 4)}`, valor }))
}
