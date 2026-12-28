import { CupSoda, IceCreamCone, Store, TrendingDown, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { Desafio, Opcoes, Passo, posicao } from './pecas'

export function Placar() {
  return (
    <div className="oc-placar">
      <span>
        <IceCreamCone aria-hidden />
        Sorveteria
        <TrendingDown aria-hidden />
        Caiu
      </span>
      <span>
        <CupSoda aria-hidden />
        Loja de sucos
        <TrendingUp aria-hidden />
        Subiu
      </span>
      <span>
        <Store aria-hidden />
        Grupo
        <TrendingUp aria-hidden />
        Subiu
      </span>
    </div>
  )
}

export function Feira() {
  const [a, alterar] = useState(8)
  const [b, mudar] = useState(14)
  const total = a + b
  return (
    <>
      <p>
        Na nossa feira de faz de conta, cada loja começou com 10 pontos. O placar começou com 20.
        Ele soma os pontos das duas lojas. Mude uma delas.
      </p>
      <Passo nome="Sorveteria" n={a} max={15} min={5} mudar={alterar} />
      <Passo nome="Loja de sucos" n={b} max={15} min={5} mudar={mudar} />
      <div className="oc-quadro">
        <b>
          Agora · {a} + {b} = {total} pontos
        </b>
      </div>
      <Desafio
        key={`${a}-${b}`}
        pergunta="O que aconteceu com o placar desde o começo?"
        opcoes={['Caiu', 'Ficou igual', 'Subiu']}
        correta={Math.sign(total - 20) + 1}
        pista="Compare a soma com 20, não com 10."
        explicacao="O placar mostra o conjunto. Veja se uma loja consegue cair enquanto a soma sobe. Na bolsa, o índice também mostra o conjunto, mas a conta dele é diferente."
      />
    </>
  )
}

const periodos = ['Início', 'Após um período', 'Após dois períodos']
export function Saldos() {
  const [tempo, mudar] = useState(0)
  return (
    <>
      <p>
        Os dois planos de brincadeira começam com R$ 200 e rendem 10% por período. Avance para
        comparar o que acontece.
      </p>
      <Passo nome="Períodos" min={0} max={2} n={tempo} mudar={mudar} />
      {['Simples · a base é sempre R$ 200', 'Compostos · a base é o saldo anterior'].map(
        (nome, i) => (
          <div className="oc-quadro" key={nome}>
            <strong>{nome}</strong>
            <table>
              <tbody>
                {periodos.slice(0, tempo + 1).map((p, j) => (
                  <tr key={p}>
                    <th scope="row">{p}</th>
                    <td>R$ {[200, 220, 240 + i * 2][j]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ),
      )}
      {tempo === 2 && (
        <Desafio
          pergunta="Quanto entrou no segundo período do plano composto?"
          opcoes={['R$ 20', 'R$ 22', 'R$ 42']}
          correta={1}
          pista="A segunda passagem começa em 220 e vai até 242."
          explicacao="O plano composto usou 220 como base e somou 22. O simples usou 200 de novo e somou 20."
        />
      )}
    </>
  )
}

export function Datas() {
  const [dia, mudar] = useState(0)
  return (
    <>
      <p>
        Hoje é dia 3. Os dois cartões têm o valor do passeio. Veja a partir de quando o dinheiro
        fica disponível.
      </p>
      <div className="oc-quadro">
        <strong>A · livre desde o dia 3</strong>
        <strong>B · livre a partir do dia 20</strong>
        <div className="oc-calendario">
          {Array.from({ length: 25 }, (_, i) => (
            <span key={posicao('dia', i)} data-prazo={i === (dia ? 24 : 4)}>
              {i + 1}
              {i === 2 ? ' A' : i === 19 ? ' B' : ''}
            </span>
          ))}
        </div>
      </div>
      <Opcoes
        rotulo="Quando será o passeio?"
        itens={['Dia 5', 'Dia 25']}
        valor={dia}
        mudar={mudar}
      />
      <Desafio
        key={dia}
        pergunta="Em qual cartão o dinheiro estará livre a tempo?"
        opcoes={['Só A', 'A e B', 'Só B']}
        correta={dia}
        pista="O dia do passeio vem antes ou depois do dia 20? O cartão A já está livre."
        explicacao={
          dia
            ? 'No dia 25, os dois já estão livres. Além do prazo, vale conferir os riscos.'
            : 'Só A serve. Para liberar B, ainda faltam 15 dias. Agora mude a data do passeio.'
        }
      />
    </>
  )
}

const casos = [
  [
    'O preço e a taxa',
    ['Boletim 1', 'Boletim 2'],
    [
      'Pão de R$ 2 para R$ 3. Taxa de 10% para 10%.',
      'Pão de R$ 2 para R$ 2. Taxa de 10% para 12%.',
    ],
    'Que número mudou?',
    ['O preço do pão', 'A taxa de juros'],
    'Veja o antes e o depois de cada número.',
    'Uma taxa pode mudar sem o preço do pão mudar naquele dia.',
  ],

  [
    'Dois cartões',
    ['Cartão amarelo', 'Cartão azul'],
    ['A taxa combinada é de 8% ao ano.', 'A taxa acompanha um número que muda.'],
    'Qual é a regra deste cartão?',
    ['Taxa combinada desde o início', 'Taxa que segue uma referência'],
    'Procure a pista que diz se o número pode mudar.',
    'Uma taxa definida é prefixada. A que segue uma referência é pós-fixada.',
  ],
  [
    'Calendário do depósito',
    ['4 de abril', '6 de abril'],
    ['Depositei em 5 de março. Hoje é 4 de abril.', 'Depositei em 5 de março. Hoje é 6 de abril.'],
    'Já passou o primeiro aniversário do depósito?',
    ['Ainda não', 'Já passou'],
    'Compare a data de hoje com 5 de abril.',
    'O primeiro aniversário é em 5 de abril. Poder retirar e completar o mês são coisas diferentes.',
  ],
  [
    'Quem fez a promessa?',
    ['Cartão verde', 'Cartão lilás'],
    [
      'O banco emitiu um CDB e prometeu devolver o dinheiro com juros.',
      'Uma empresa emitiu uma debênture e prometeu devolver o dinheiro com juros.',
    ],
    'Quem deve devolver o dinheiro neste caso?',
    ['O banco', 'A empresa'],
    'Leia quem emitiu o papel.',
    'O emissor é quem assumiu a dívida. O nome do papel ajuda a reconhecer quem é.',
  ],
] as const
export function Casos({ indice }: { indice: number }) {
  const [i, mudar] = useState(0)
  const [rotulo, itens, historias, pergunta, opcoes, pista, explicacao] = casos[indice]!
  return (
    <>
      <p>Experimente os dois exemplos inventados. O que muda de um para o outro?</p>
      <Opcoes rotulo={rotulo} itens={itens} valor={i} mudar={mudar} />
      <div className="oc-quadro">
        <strong>{historias[i]}</strong>
      </div>
      <Desafio
        key={historias[i]}
        pergunta={pergunta}
        opcoes={[...opcoes]}
        correta={i}
        pista={pista}
        explicacao={explicacao}
      />
    </>
  )
}
