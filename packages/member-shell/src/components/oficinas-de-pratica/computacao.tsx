import { Bird, Droplets, Shovel, Sprout } from 'lucide-react'
import { useState } from 'react'
import { Desafio, Opcoes, Passo, posicao, Retorno } from './pecas'

export function Viveiro() {
  const [n, mudar] = useState(3)
  const [m, colunas] = useState(4)
  const [limite, cerca] = useState(10)
  const [palpite, prever] = useState(12)
  const [teste, testar] = useState(false)
  const total = Math.min(n * m, limite)
  function ajustar(f: (n: number) => void) {
    return (v: number) => {
      f(v)
      testar(false)
    }
  }
  return (
    <>
      <p>
        O robô planta uma muda por espaço, uma fileira de cada vez. Quando chegar ao limite da
        cerca, ele para. Monte um canteiro.
      </p>
      <Passo nome="Fileiras" n={n} max={4} mudar={ajustar(mudar)} />
      <Passo nome="Espaços por fileira" n={m} max={5} mudar={ajustar(colunas)} />
      <Passo nome="Limite da cerca" n={limite} max={20} mudar={ajustar(cerca)} />
      <div className="oc-quadro">
        <div
          className="oc-grade"
          style={{
            gridTemplateColumns: `repeat(${m}, minmax(0, 1fr))`,
            width: `calc(${m} * var(--fx-toque) + ${(m - 1) * 5}px)`,
          }}
        >
          {Array.from({ length: n * m }, (_, i) => (
            <span key={posicao('muda', i)} data-ativo={teste && i < total}>
              {teste && i < total ? (
                <Sprout aria-label="Plantado" />
              ) : (
                <Shovel aria-label="Livre" />
              )}
            </span>
          ))}
        </div>
      </div>
      <Passo nome="Quantas vai plantar?" n={palpite} max={20} mudar={ajustar(prever)} />
      <button type="button" onClick={() => testar(true)}>
        Executar a regra
      </button>
      {teste && (
        <Retorno certo={palpite === total}>
          {n} × {m} dá {n * m} espaços.{' '}
          {total < n * m ? `A cerca fez o robô parar em ${total}.` : 'Couberam todas as mudas.'}{' '}
          {palpite === total ? 'Teste outro limite.' : 'Mude sua previsão e tente outra vez.'}
        </Retorno>
      )}
    </>
  )
}

export function Rega() {
  const [secos, trocar] = useState([true, false, true, false])
  const [se, condicao] = useState(0)
  const [acao, programar] = useState(0)
  const [rodou, executar] = useState(false)
  const regar = secos.map((seco) => (seco === (se === 0)) === (acao === 0))
  const falha = regar.findIndex((r, i) => r !== secos[i])
  return (
    <>
      <p>
        O robô deve regar só os vasos secos. Toque em um vaso para mudar a terra. Teste a regra
        também depois da mudança.
      </p>
      <div className="oc-opcoes">
        {secos.map((s, i) => (
          <button
            key={posicao('vaso', i)}
            type="button"
            onClick={() => {
              executar(false)
              trocar(secos.map((v, j) => (i === j ? !v : v)))
            }}
          >
            <Sprout aria-hidden />
            {i + 1} · {s ? 'Seco' : 'Úmido'}
            {rodou && (regar[i] ? <Droplets aria-label="Recebeu água" /> : ' · Pulou')}
          </button>
        ))}
      </div>
      <div className="oc-quadro">
        <strong>Repita para cada vaso</strong>
        <Opcoes
          rotulo="Se a terra estiver…"
          itens={['Seca', 'Úmida']}
          valor={se}
          mudar={(v) => {
            condicao(v)
            executar(false)
          }}
        />
        <Opcoes
          rotulo="Faça isto"
          itens={['Regar', 'Pular']}
          valor={acao}
          mudar={(v) => {
            programar(v)
            executar(false)
          }}
        />
        <p>Senão, {acao ? 'regue' : 'pule'} o vaso.</p>
      </div>
      <button type="button" onClick={() => executar(true)}>
        Testar o robô
      </button>
      {rodou && (
        <Retorno certo={falha < 0}>
          {falha < 0
            ? 'Funcionou! As gotas mostram onde caiu água. Consegue fazer o mesmo começando pela outra condição?'
            : 'Veja o vaso ' +
              (falha + 1) +
              '. ' +
              (secos[falha] ? 'Estava seco e ficou sem água.' : 'Já estava úmido e recebeu água.') +
              ' Troque uma das escolhas.'}
        </Retorno>
      )}
    </>
  )
}

function Grade({ bits, mudar }: { bits: boolean[]; mudar: (b: boolean[]) => void }) {
  return (
    <div className="oc-grade">
      {bits.map((b, i) => (
        <button
          type="button"
          key={posicao('pixel', i)}
          aria-label={`Linha ${1 + Math.floor(i / 3)}, coluna ${1 + (i % 3)}`}
          aria-pressed={b}
          onClick={() => mudar(bits.map((v, j) => (i === j ? !v : v)))}
        />
      ))}
    </div>
  )
}
export function Radio() {
  const [origem, desenhar] = useState([false, true, false, true, true, true, false, true, false])
  const [pacote, enviar] = useState<boolean[] | null>(null)
  const [inverter, mudar] = useState(0)
  const [copia, pintar] = useState<boolean[]>(Array(9).fill(false))
  const [tentou, conferir] = useState(false)
  const erro = copia.findIndex((v, i) => v !== Boolean(pacote?.[i] !== !!inverter))
  return (
    <>
      {pacote ? (
        <>
          <p>
            Leia uma linha por vez, da esquerda para a direita. Pinte a grade usando a legenda do
            receptor.
          </p>
          <Opcoes
            rotulo="Legenda do receptor"
            itens={['1 pinta · 0 vazio', '0 pinta · 1 vazio']}
            valor={inverter}
            mudar={(v) => {
              mudar(v)
              conferir(false)
            }}
          />
          <div className="oc-opcoes">
            <div className="oc-codigo">
              {[0, 3, 6].map((i) => (
                <div key={posicao('linha', i)}>
                  {pacote
                    .slice(i, i + 3)
                    .map(Number)
                    .join(' ')}
                </div>
              ))}
            </div>
            <Grade
              bits={copia}
              mudar={(v) => {
                pintar(v)
                conferir(false)
              }}
            />
          </div>
          <button type="button" onClick={() => conferir(true)}>
            Comparar as grades
          </button>
          {tentou && (
            <>
              <Retorno certo={erro < 0}>
                {erro < 0
                  ? inverter
                    ? 'A legenda trocou os espaços vazios pelos pintados. Os números enviados continuam iguais.'
                    : 'O desenho chegou igual! Troque a legenda e reconstrua.'
                  : 'Confira a linha ' +
                    (Math.floor(erro / 3) + 1) +
                    ', coluna ' +
                    ((erro % 3) + 1) +
                    '. Qual número pinta?'}
              </Retorno>
              <div className="oc-opcoes">
                {[origem, copia].map((b, k) => (
                  <div key={k ? 'recebido' : 'enviado'}>
                    <strong>{k ? 'Recebido' : 'Enviado'}</strong>
                    <div className="oc-grade">
                      {b.map((v, i) => (
                        <span key={posicao('pixel', i)} data-ativo={v} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
          <button type="button" onClick={() => enviar(null)}>
            Editar o original
          </button>
        </>
      ) : (
        <>
          <p>
            Toque nos quadrinhos para criar um desenho. O rádio envia 1 para cada quadrinho pintado
            e 0 para cada vazio.
          </p>
          <Grade bits={origem} mudar={desenhar} />
          <button
            type="button"
            onClick={() => {
              enviar(origem)
              pintar(Array(9).fill(false))
              conferir(false)
              mudar(0)
            }}
          >
            Transmitir desenho
          </button>
        </>
      )}
    </>
  )
}

const avisos = [
  [
    'Equipe da ponte · dia 15',
    'Terminamos o reparo. Liberamos a passagem hoje às 9 horas.',
    'Registro da equipe que fez o reparo.',
  ],
  ['Mural dos passeios · dia 15', 'Já dá para atravessar!', 'Cópia do aviso da equipe da ponte.'],
  [
    'Guarda da reserva · dia 15',
    'Às 10 horas percorri a ponte. Está aberta.',
    'Observação durante a ronda.',
  ],
  ['Jornal da trilha · dia 12', 'Ponte fechada para reparo.', 'Relato de três dias atrás.'],
]
export function Fontes() {
  const [itens, selecionar] = useState<number[]>([])
  const certo = itens.includes(0) && itens.includes(2)
  return (
    <>
      <p>
        Três dias depois, já é dia 15. A ponte reabriu? Escolha dois avisos fictícios de hoje que
        confirmem a notícia por caminhos diferentes. Toque de novo para desmarcar.
      </p>
      {avisos.map(([autor, texto, origem], i) => (
        <button
          className="oc-aviso"
          type="button"
          key={autor}
          aria-pressed={itens.includes(i)}
          disabled={itens.length === 2 && !itens.includes(i)}
          onClick={() =>
            selecionar(itens.includes(i) ? itens.filter((v) => v !== i) : [...itens, i])
          }
        >
          <strong>{autor}</strong>
          <span>{texto}</span>
          <small>{origem}</small>
        </button>
      ))}
      {itens.length === 2 &&
        (certo ? (
          <Desafio
            pergunta="O que os dois relatos permitem dizer?"
            opcoes={[
              'Sempre esteve aberta',
              'Estava aberta às 10 horas',
              'Vai estar aberta amanhã',
            ]}
            correta={1}
            pista="Só dá para confirmar o que alguém observou. Veja a hora da ronda."
            explicacao="O reparo terminou e a guarda confirmou a passagem. Os avisos não preveem amanhã."
          />
        ) : (
          <Retorno certo={false}>
            {itens.includes(3)
              ? 'O jornal é anterior ao reparo. Confira a data.'
              : 'O mural repetiu outra fonte. Procure dois relatos de quem esteve lá.'}
          </Retorno>
        ))}
    </>
  )
}
const fichas = [
  'Tucano · hoje',
  'Sabiá · ontem',
  'Sabiá · hoje',
  'Tucano · ontem',
  'Tucano · hoje',
  'Sabiá · hoje',
]
export function Filtro() {
  const [ave, mudar] = useState(0)
  const [dia, alterar] = useState(0)
  const [mais, adicionar] = useState(false)
  const [rodou, executar] = useState(false)
  const lista = fichas.slice(0, mais ? 6 : 4)
  const especie = ['Tucano', 'Sabiá'][ave]!
  const data = ['hoje', 'ontem'][dia]!
  const contar = (x: string) => x === `${especie} · ${data}`
  const total = lista.filter(contar).length
  return (
    <>
      <p>
        Monte um boletim. O filtro só aceita uma ficha quando as duas pistas combinam. Cada ficha é
        uma observação.
      </p>
      <Opcoes
        rotulo="Ave"
        itens={['Tucano', 'Sabiá']}
        valor={ave}
        mudar={(v) => {
          mudar(v)
          executar(false)
        }}
      />
      <Opcoes
        rotulo="Dia"
        itens={['Hoje', 'Ontem']}
        valor={dia}
        mudar={(v) => {
          alterar(v)
          executar(false)
        }}
      />
      <div className="oc-quadro">
        {lista.map((s, i) => (
          <div className="oc-opcoes" key={posicao('ficha', i)}>
            <Bird aria-hidden />
            {i + 1}. {s} {rodou && (contar(s) ? '✓ Entra' : '· Fica fora')}
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          adicionar(!mais)
          executar(false)
        }}
      >
        {mais ? 'Retirar as duas últimas' : 'Receber mais duas fichas'}
      </button>
      {rodou ? (
        <Retorno certo>
          Boletim · {especie}, {data}. Entraram {total} de {lista.length} fichas.{' '}
          {mais ? 'Troque o dia e compare.' : 'Receba mais duas e teste a mesma regra.'}
        </Retorno>
      ) : (
        <button type="button" onClick={() => executar(true)}>
          Aplicar o filtro
        </button>
      )}
    </>
  )
}
