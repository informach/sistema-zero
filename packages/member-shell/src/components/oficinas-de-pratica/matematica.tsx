import { ArrowRight, ArrowUp, PackageOpen, Star, TreePine } from 'lucide-react'
import { useState } from 'react'
import { Desafio, Opcoes, Passo, posicao, Retorno } from './pecas'

const reais = (n: number) => `R$ ${(n / 100).toFixed(2).replace('.', ',')}`
export function Inventar({ dividir, moeda = false }: { dividir: boolean; moeda?: boolean }) {
  const [operacao, trocar] = useState(Number(dividir))
  const [tema, escolher] = useState(0)
  const [n, quantidade] = useState(4)
  const [valor, ajustar] = useState(moeda ? 250 : 6)
  const [resposta, digitar] = useState('')
  const [tentou, testar] = useState(false)
  function reiniciar() {
    testar(false)
    digitar('')
  }
  const item = (moeda ? ['sucos', 'livros'] : ['figurinhas', 'sementes'])[tema]
  const formatar = moeda ? reais : String
  const total = n * valor
  const numero = resposta.trim().replace(',', '.')
  const certo =
    (moeda ? /^\d+(\.\d{1,2})?$/ : /^\d+$/).test(numero) &&
    Math.round(Number(numero) * (moeda ? 100 : 1)) === (operacao ? valor : total)
  return (
    <>
      <p>Escolha as peças da história. Depois descubra qual número ficou escondido.</p>
      <Opcoes
        rotulo="Tema"
        itens={moeda ? ['Sucos', 'Livros'] : ['Figurinhas', 'Sementes']}
        valor={tema}
        mudar={(i) => {
          escolher(i)
          reiniciar()
        }}
      />
      <Opcoes
        rotulo="O que você quer perguntar?"
        itens={['Qual é o total?', 'Quanto em cada um?']}
        valor={operacao}
        mudar={(i) => {
          trocar(i)
          reiniciar()
        }}
      />
      <Passo
        nome={moeda ? 'Itens' : 'Pacotes'}
        n={n}
        min={2}
        max={9}
        mudar={(v) => {
          quantidade(v)
          reiniciar()
        }}
      />
      <Passo
        nome={operacao ? 'Total' : moeda ? 'Preço por item' : 'Em cada pacote'}
        min={(moeda ? 25 : 2) * (operacao ? n : 1)}
        max={(moeda ? 500 : 15) * (operacao ? n : 1)}
        salto={(moeda ? 25 : 1) * (operacao ? n : 1)}
        n={operacao ? total : valor}
        mostrar={formatar}
        mudar={(v) => {
          ajustar(operacao ? v / n : v)
          reiniciar()
        }}
      />
      <div className="oc-quadro">
        <div className="oc-opcoes">
          {Array.from({ length: n }, (_, i) => (
            <PackageOpen key={posicao('pacote', i)} aria-hidden />
          ))}
        </div>
        <p>
          {moeda
            ? operacao
              ? `Paguei ${reais(total)} por ${n} ${item} de mesmo preço. Quanto custou cada um?`
              : `Comprei ${n} ${item} por ${reais(valor)} cada. Quanto paguei ao todo?`
            : operacao
              ? `Distribuí ${total} ${item} em ${n} pacotes iguais. Quantas ficaram em cada um?`
              : `Tenho ${n} pacotes com ${valor} ${item} em cada. Quantas tenho ao todo?`}
        </p>
        <label>
          Minha resposta {moeda ? 'em reais' : ''}{' '}
          <input
            inputMode={moeda ? 'decimal' : 'numeric'}
            maxLength={8}
            value={resposta}
            onChange={(e) => {
              digitar(e.target.value)
              testar(false)
            }}
          />
        </label>
      </div>
      <button type="button" disabled={!resposta.trim()} onClick={() => testar(true)}>
        Conferir solução
      </button>
      {tentou && (
        <Retorno certo={certo}>
          {certo
            ? (operacao
                ? `${formatar(total)} ÷ ${n} = ${formatar(valor)}`
                : `${n} × ${formatar(valor)} = ${formatar(total)}`) +
              '. Troque a pergunta e confira pela operação inversa.'
            : operacao
              ? 'Divida o total em partes iguais. Multiplique sua resposta por ' +
                n +
                ' para conferir.'
              : `Some ${formatar(valor)} uma vez para cada uma das ${n} partes.`}
        </Retorno>
      )}
    </>
  )
}

const acoes = ['Somar 2', 'Tirar 2', 'Dobrar', 'Dividir por 2']
const mudarValor = (v: number, i: number) => [v + 2, v - 2, v * 2, v / 2][i]!
export function Balanca() {
  const [esq, a] = useState(0)
  const [dir, b] = useState(1)
  const [teste, mostrar] = useState(false)
  const x = mudarValor(8, esq),
    y = mudarValor(8, dir)
  const altura = teste ? Math.sign(y - x) * 18 : 0
  return (
    <>
      <p>
        De um lado temos 5 + 3. Do outro, 8. Faça uma mudança de cada lado para manter o equilíbrio.
        Depois tente de outro jeito.
      </p>
      <svg
        role="img"
        aria-label={teste ? `${x} de um lado e ${y} do outro` : 'Balança equilibrada'}
        viewBox="0 0 330 115"
      >
        <path fill="#087e7c" d="M165 49l-26 58h52z" />
        <path
          stroke="#163963"
          strokeWidth="6"
          strokeLinecap="round"
          d={`M60 ${53 - altura}L270 ${53 + altura}`}
        />
        {[60, 270].map((n, i) => (
          <g key={n} transform={`translate(${n} ${53 + (i ? altura : -altura)})`}>
            <path d="M-46 0h92Q40 26 0 26T-46 0" fill="#ffc15b" />
            <text textAnchor="middle" y={-9} fontWeight={800}>
              {teste ? (i ? y : x) : i ? '8' : '5 + 3'}
            </text>
          </g>
        ))}
      </svg>
      <Opcoes
        rotulo="Lado esquerdo"
        itens={acoes}
        valor={esq}
        mudar={(v) => {
          a(v)
          mostrar(false)
        }}
      />
      <Opcoes
        rotulo="Lado direito"
        itens={acoes}
        valor={dir}
        mudar={(v) => {
          b(v)
          mostrar(false)
        }}
      />
      <button type="button" onClick={() => mostrar(true)}>
        Testar o equilíbrio
      </button>
      {teste && (
        <Retorno certo={x === y}>
          {x === y
            ? `Os dois lados valem ${x}. A mesma operação em ambos preservou a igualdade.`
            : `O lado com ${Math.max(x, y)} pesou mais. Compare as operações.`}
        </Retorno>
      )}
    </>
  )
}

export function Escala() {
  const [x, largura] = useState(2)
  const [y, altura] = useState(1)
  const [teste, ver] = useState(false)
  return (
    <>
      <p>
        Amplie o telhado azul. Deixe o verde maior, com a mesma inclinação do azul. Compare os
        cantos marcados em amarelo.
      </p>
      <div className="oc-quadro">
        <svg
          role="img"
          aria-label={`Telhado ampliado ${x} vezes na largura e ${y} na altura`}
          viewBox="0 0 360 175"
        >
          {Array.from({ length: 23 }, (_, i) => (
            <path
              key={posicao('linha', i)}
              d={`M${4 + 16 * i} 0v160M4 ${16 * i}h352`}
              stroke="#cbdfed"
            />
          ))}
          {[
            [52, 1, 1],
            [244, x, y],
          ].map(([p = 0, w = 1, h = 1], i) => (
            <g key={p} transform={`translate(${p} 144)`}>
              <path
                d={`M${-32 * w} 0L0 ${-32 * h}L${32 * w} 0Z`}
                strokeLinejoin="round"
                strokeWidth="3"
                fill={i ? '#70dfbb' : '#8bbcf8'}
                stroke="#193e64"
              />
              <path
                d={`M${-32 * w} 0h22a22 22 0 0 0 ${22 * (w / Math.hypot(w, h) - 1)} ${(-22 * h) / Math.hypot(w, h)}Z`}
                fill="#ffbb32"
                stroke="#865203"
              />
            </g>
          ))}
        </svg>
      </div>
      <Passo
        nome="Largura ×"
        n={x}
        max={3}
        mudar={(v) => {
          largura(v)
          ver(false)
        }}
      />
      <Passo
        nome="Altura ×"
        n={y}
        max={3}
        mudar={(v) => {
          altura(v)
          ver(false)
        }}
      />
      <button type="button" onClick={() => ver(true)}>
        Comparar cantos
      </button>
      {teste && (
        <Retorno certo={x === y && x > 1}>
          {x === y
            ? x > 1
              ? 'Mesmo ângulo! Os lados cresceram na mesma proporção. Ache outra ampliação.'
              : 'Os cantos são iguais, mas ainda falta ampliar.'
            : x > y
              ? 'Ficou mais achatado. Aumente a altura ou diminua a largura.'
              : 'Ficou mais pontudo. Compare os dois multiplicadores.'}
        </Retorno>
      )}
    </>
  )
}

export function Caminhos() {
  const [rota, andar] = useState([6])
  const [rotas, guardar] = useState<string[]>([])
  const [repetiu, avisar] = useState(false)
  const atual = rota[rota.length - 1]!
  function mover(v: number) {
    const nova = [...rota, v]
    andar(nova)
    if (v === 2) {
      const chave = nova.join('')
      avisar(rotas.includes(chave))
      if (!rotas.includes(chave)) guardar([...rotas, chave])
    }
  }
  return (
    <>
      <p>
        Chegue à estrela sem passar pela árvore. Encontre dois caminhos diferentes. Só pode subir ou
        ir para a direita.
      </p>
      <div className="oc-grade">
        {Array.from({ length: 9 }, (_, i) => (
          <span key={posicao('casa', i)} data-ativo={rota.includes(i)}>
            {i === 4 ? (
              <TreePine aria-label="Árvore" />
            ) : i === 2 ? (
              <Star aria-label="Chegada" />
            ) : i === atual ? (
              '●'
            ) : rota.includes(i) ? (
              rota.indexOf(i) + 1
            ) : null}
          </span>
        ))}
      </div>
      <div className="oc-opcoes">
        <button type="button" disabled={atual < 3 || atual === 7} onClick={() => mover(atual - 3)}>
          <ArrowUp aria-hidden />
          Subir
        </button>
        <button
          type="button"
          disabled={atual % 3 === 2 || atual === 3}
          onClick={() => mover(atual + 1)}
        >
          Direita
          <ArrowRight aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => {
            andar([6])
            avisar(false)
          }}
        >
          Voltar ao início
        </button>
      </div>
      {rotas.map((r) => (
        <strong key={r}>Caminho {r === '63012' ? '↑ ↑ → →' : '→ → ↑ ↑'}</strong>
      ))}
      {atual === 2 && (
        <Retorno certo={!repetiu}>
          {repetiu
            ? 'Esse caminho já está guardado. Troque o primeiro passo.'
            : rotas.length === 1
              ? 'Guardado! Volte ao início e troque o primeiro passo.'
              : 'Achou os dois! A árvore impede virar no meio, então a primeira escolha determina o caminho.'}
        </Retorno>
      )}
    </>
  )
}

const leituras = [
  [12, 18, 15],
  [20, 14, 26],
  [16, 22, 19],
]
export function Livros() {
  const [turma, mudar] = useState(1)
  const dados = leituras[turma]!
  const maior = dados.indexOf(Math.max(...dados))
  const meses = ['Março', 'Abril', 'Maio']
  return (
    <>
      <p>
        Quantos livros cada turma leu? Compare os três meses e escolha a conclusão que os dados
        permitem.
      </p>
      <Opcoes rotulo="Turma" itens={['3º ano', '4º ano', '5º ano']} valor={turma} mudar={mudar} />
      <div className="oc-quadro">
        <div className="oc-colunas">
          {dados.map((v, i) => (
            <div key={meses[i]}>
              <strong>{v}</strong>
              <i style={{ height: v * 5 }} />
              {meses[i]}
            </div>
          ))}
        </div>
      </div>
      <Desafio
        key={turma}
        pergunta="Qual frase podemos publicar no jornal da escola?"
        opcoes={[
          'Março teve mais leituras.',
          'O maior número foi em abril.',
          'Maio ficou em primeiro lugar.',
          'A turma vai ler mais em junho.',
        ]}
        correta={maior}
        pista="Compare as três alturas. Junho ainda não aparece no gráfico."
        explicacao={
          meses[maior] +
          ' foi o destaque, com ' +
          dados[maior] +
          ' livros. Troque a turma e compare.'
        }
      />
    </>
  )
}
