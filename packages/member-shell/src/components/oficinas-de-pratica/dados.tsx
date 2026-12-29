import { Bike, Bus, Check, CloudSun, Footprints, Thermometer } from 'lucide-react'
import { useState } from 'react'
import { Desafio, Opcoes, posicao, Retorno } from './pecas'

const registros = [
  [1, 2, 0, 2, 2, 1, 0, 2],
  [0, 0, 1, 2, 0, 1, 0, 1],
  [2, 1, 0, 1, 2, 1, 1, 0],
] as const
const nomes = [
  ['A pé', 'Bicicleta', 'Ônibus'],
  ['5 min', '10 min', '15 min'],
]
const figuras = [Footprints, Bike, Bus]
export function Pesquisa() {
  const [tipo, trocar] = useState(0)
  const [rodada, sortear] = useState(0)
  const [feitas, coletar] = useState<number[]>([])
  const [anotadas, anotar] = useState<number[]>([])
  const [grafico, escolher] = useState(0)
  const valores = registros[rodada]!
  const rotulos = nomes[tipo]!
  const contagens = rotulos.map((_, i) => anotadas.filter((x) => x === i).length)
  const maior = contagens.indexOf(Math.max(...contagens))
  const fim = anotadas.length === valores.length
  const resposta = feitas.length > anotadas.length ? valores[feitas[anotadas.length]!] : undefined
  const [erro, avisar] = useState(false)
  function limpar() {
    coletar([])
    anotar([])
    avisar(false)
  }
  return (
    <>
      <Opcoes
        rotulo="O que você quer descobrir sobre a turma virtual?"
        itens={['Como chega à escola', 'Quanto tempo leva']}
        valor={tipo}
        mudar={(t) => {
          if (tipo !== t) {
            trocar(t)
            limpar()
          }
        }}
      />
      <div className="oc-quadro">
        <p>
          {fim
            ? 'Você registrou as oito respostas.'
            : resposta === undefined
              ? 'Escolha uma ficha para ver a resposta da turma virtual.'
              : 'Toque na coluna que combina com a resposta.'}
        </p>
        <div className="oc-opcoes">
          {valores.map((_, i) => (
            <button
              key={posicao('ficha', i)}
              type="button"
              disabled={feitas.includes(i) || resposta !== undefined}
              className="oc-ficha"
              aria-label={`Ficha ${i + 1}`}
              onClick={() => coletar([...feitas, i])}
            >
              {feitas.includes(i) ? <Check aria-hidden /> : i + 1}
            </button>
          ))}
        </div>
        {resposta !== undefined && (
          <strong role="status">Minha resposta é {rotulos[resposta]}.</strong>
        )}
        {fim && (
          <Opcoes
            rotulo="Veja os mesmos dados de outro jeito"
            itens={['Colunas', 'Figuras']}
            valor={grafico}
            mudar={escolher}
          />
        )}
        <div className="oc-colunas">
          {rotulos.map((r, i) => {
            const Icon = figuras[i]!
            return (
              <button
                type="button"
                key={r}
                disabled={resposta === undefined}
                onClick={() => {
                  avisar(i !== resposta)
                  if (i === resposta) anotar([...anotadas, i])
                }}
              >
                <b>{contagens[i]}</b>
                {Array.from({ length: contagens[i]! }, (_, j) =>
                  fim && grafico ? (
                    <span key={posicao('voto', j)}>{tipo ? '●' : <Icon aria-hidden />}</span>
                  ) : (
                    <i key={posicao('voto', j)} />
                  ),
                )}
                <span>{r}</span>
              </button>
            )
          })}
        </div>
        {erro && (
          <Retorno certo={false}>
            A ficha continua aberta. Procure o mesmo valor na base da coluna.
          </Retorno>
        )}
      </div>
      {fim && (
        <Desafio
          key={`${tipo}-${rodada}`}
          pergunta="Complete o seu relatório. Qual resposta apareceu mais?"
          opcoes={rotulos}
          correta={maior}
          pista="Compare a altura das três colunas e os totais."
          explicacao={
            'Quis saber ' +
            (tipo ? 'o tempo até a escola' : 'como a turma chega à escola') +
            '. De oito respostas, a mais frequente foi “' +
            rotulos[maior] +
            '”, com ' +
            contagens[maior] +
            ' votos. Isso vale para esta turma.'
          }
        />
      )}
      <button
        type="button"
        onClick={() => {
          limpar()
          sortear((rodada + 1) % registros.length)
        }}
      >
        Outra turma virtual
      </button>
    </>
  )
}

const dias = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex']
const minimas = [14, 16, 13, 15, 17]
const maximas = [21, 24, 25, 23, 22]
export function Estacao() {
  const [valores, escrever] = useState<string[]>(Array(10).fill(''))
  const [enviado, enviar] = useState(false)
  const [tipo, trocar] = useState(0)
  const linhas = [minimas, maximas]
  const esperado = linhas.flat()
  const proximo =
    [0, 5, 1, 6, 2, 7, 3, 8, 4, 9].find((i) => Number(valores[i]) !== esperado[i]) ?? -1
  const dia = proximo === -1 ? 4 : proximo % 5
  const fim = proximo === -1
  return (
    <>
      <p>
        Copie as duas medidas do sensor para a planilha. A cada acerto, o sensor avança. Os gráficos
        usam o que você digita.
      </p>
      <div className="oc-quadro">
        <div className="oc-opcoes">
          <CloudSun aria-hidden />
          <strong>{dias[dia]}</strong>
          <span>Mínima {minimas[dia]} °C</span>
          <span>Máxima {maximas[dia]} °C</span>
        </div>
        <div className="oc-tabela">
          <Thermometer aria-hidden />
          {dias.map((d) => (
            <b key={d}>{d}</b>
          ))}
          {['Mín', 'Máx'].map((s, k) => (
            <div key={s} style={{ display: 'contents' }}>
              <b>{s}</b>
              {dias.map((d, i) => {
                const j = k * 5 + i
                return (
                  <input
                    key={d}
                    aria-label={`${s} ${d}`}
                    inputMode="numeric"
                    maxLength={2}
                    value={valores[j]}
                    data-atual={j === proximo}
                    onChange={(e) => {
                      const a = [...valores]
                      a[j] = e.target.value.replace(/\D/g, '').slice(0, 2)
                      escrever(a)
                      enviar(false)
                    }}
                  />
                )
              })}
            </div>
          ))}
        </div>
        <Opcoes
          rotulo="Gráfico da semana"
          itens={['Colunas', 'Linhas']}
          valor={tipo}
          mudar={trocar}
        />
        <svg
          viewBox="0 0 360 149"
          role="img"
          aria-label="Mínimas em azul e máximas em laranja, conforme a planilha"
        >
          {[0, 10, 20, 30].map((n) => (
            <g key={n}>
              <path d={`M23 ${121 - n * 3.6} h330`} stroke="#c2d5eb" />
              <text x={0} y={125 - n * 3.6} fontSize={12}>
                {n}
              </text>
            </g>
          ))}
          {dias.map((d, i) => (
            <text key={d} x={54 + 66 * i} y={142} fontSize={13} textAnchor="middle">
              {d}
            </text>
          ))}
          {['#3063bb', '#c65a16'].map((cor, k) => (
            <g key={cor} fill={cor}>
              {dias.map((d, i) => {
                const j = 5 * k + i
                if (!valores[j]) return null
                const x = 54 + 66 * i,
                  y = 121 - 3.6 * Math.min(30, Number(valores[j]))
                return tipo ? (
                  <g key={d}>
                    {i > 0 && valores[j - 1] && (
                      <line
                        stroke={cor}
                        strokeWidth={3}
                        x1={x - 66}
                        y1={121 - 3.6 * Math.min(30, Number(valores[j - 1]))}
                        x2={x}
                        y2={y}
                      />
                    )}
                    <circle cx={x} cy={y} r="4" />
                  </g>
                ) : (
                  <rect key={d} rx={3} x={x - 18 + k * 19} y={y} width={17} height={121 - y} />
                )
              })}
            </g>
          ))}
        </svg>
        <p>Azul · mínima　 Laranja · máxima</p>
      </div>
      {!fim && (
        <button type="button" onClick={() => enviar(true)}>
          Conferir registro
        </button>
      )}
      {enviado && !fim && (
        <Retorno certo={false}>
          Confira a {proximo < 5 ? 'mínima' : 'máxima'} de {dias[dia]}. Compare com o sensor.
        </Retorno>
      )}
      {fim && (
        <Desafio
          pergunta="Em que dia a diferença entre a máxima e a mínima foi maior?"
          opcoes={dias}
          correta={2}
          pista="Compare as duas medidas do mesmo dia. Qual par ficou mais distante?"
          explicacao="Na quarta, 25 menos 13 dá 12 graus. Foi a maior diferença da semana."
        />
      )}
    </>
  )
}
