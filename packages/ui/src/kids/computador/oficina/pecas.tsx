import type { LinhaDoCombinado } from '@sistemazero/core/activity-games/oficina'
import { Check, Minus, Plus, RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import { Cartao } from '../../cartao'
import { Desenho } from '../../icone'
import { Ladrilho } from '../../ladrilho'
import { BotaoDeDesenho } from '../../quadrado'
import type { Icone } from '../../tipos'
import { CenaDaOficina, type Tema } from './cenas'

/** O que cada quadro recebe. Quem guarda as escolhas é a tela em volta: a aula, a biblioteca ou a janela. */
export type PropsDoQuadro = {
  dia: number
  onEscolher: (valor: string) => void
  /** Depois de Conferir, até a próxima escolha. */
  resultado?: 'certa' | 'quase'
  combinado: readonly LinhaDoCombinado[]
  parada: boolean
}

export const Carta = ({
  titulo,
  cena,
  ao,
  className = '',
  children,
}: {
  titulo?: string
  cena?: Tema
  /** Ao lado do título, em letra menor. */
  ao?: ReactNode
  className?: string
  children: ReactNode
}) => (
  <Cartao como="section" solto className={`kz-ofi-carta ${className}`} aria-label={titulo}>
    {titulo ? (
      <div className="kz-ofi-titulo">
        {cena ? <CenaDaOficina tema={cena} /> : null}
        <h3>{titulo}</h3>
        {ao ? <span>{ao}</span> : null}
      </div>
    ) : null}
    {children}
  </Cartao>
)

/** O que o pedido exige, à vista o tempo todo. Só o Conferir põe o sinal em cada linha. */
export function Combinado({
  titulo = 'O combinado',
  linhas,
  resultado,
}: {
  titulo?: string
  linhas: readonly LinhaDoCombinado[]
  resultado?: 'certa' | 'quase'
}) {
  return (
    <Carta titulo={titulo} className="kz-ofi-combinado">
      <ul>
        {linhas.map(({ texto, certo }) => (
          <li key={texto} data-estado={resultado && (certo ? 'certo' : 'rever')}>
            <i aria-hidden="true">
              {resultado ? (
                <Desenho icone={certo ? Check : RotateCcw} traco={certo ? 4 : 3.4} />
              ) : null}
            </i>
            <span>
              {texto}
              {resultado && certo ? <span className="kz-so-leitor">: certo</span> : null}
              {resultado && !certo ? <b> Reveja</b> : null}
            </span>
          </li>
        ))}
      </ul>
    </Carta>
  )
}

/** Três opções para uma pergunta, com a figura ou o número em destaque. */
export function Grupo({
  nome,
  opcoes,
  escolhida,
  rever,
  parada,
  onEscolher,
}: {
  nome: string
  opcoes: readonly { nome: string; apoio?: readonly string[]; figura?: ReactNode }[]
  escolhida: number
  rever: boolean
  parada: boolean
  onEscolher: (i: number) => void
}) {
  return (
    <div className="kz-ofi-grupo" role="group" aria-label={nome}>
      <h3>{nome}</h3>
      <div>
        {opcoes.map((o, i) => (
          <Cartao
            como="button"
            solto
            key={o.nome}
            type="button"
            className="kz-escolha kz-ofi-opcao"
            aria-pressed={i === escolhida}
            data-rever={(rever && i === escolhida) || undefined}
            disabled={parada}
            onClick={() => i !== escolhida && onEscolher(i)}
          >
            {o.figura}
            <b>{o.nome}</b>
            {o.apoio?.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </Cartao>
        ))}
      </div>
    </div>
  )
}

/** Um número que anda aos poucos, com o desenho, o nome e o que ele custa. */
export function Contador({
  icone,
  nome,
  apoio,
  valor,
  mostra = String(valor),
  min,
  max,
  passo = 1,
  rever,
  parada,
  onMudar,
}: {
  icone: Icone
  nome: string
  apoio: string
  valor: number
  /** Como ele aparece: "R$ 3". */
  mostra?: string
  min: number
  max: number
  passo?: number
  rever: boolean
  parada: boolean
  onMudar: (valor: number) => void
}) {
  return (
    <div className="kz-ofi-contador" role="group" aria-label={nome}>
      <Ladrilho icone={icone} cor="azul" />
      <span>
        <b>{nome}</b>
        <small>{apoio}</small>
      </span>
      <BotaoDeDesenho
        icone={Minus}
        rotulo={`Diminuir ${nome.toLowerCase()}`}
        disabled={parada || valor <= min}
        onClick={() => onMudar(Math.max(min, valor - passo))}
      />
      <output aria-live="polite" data-rever={rever || undefined}>
        {mostra}
      </output>
      <BotaoDeDesenho
        icone={Plus}
        rotulo={`Aumentar ${nome.toLowerCase()}`}
        disabled={parada || valor >= max}
        onClick={() => onMudar(Math.min(max, valor + passo))}
      />
    </div>
  )
}

/** As linhas da conta. A última é o resultado, na cor do que ele quer dizer. */
export function Conta({
  titulo,
  linhas,
}: {
  titulo: string
  linhas: readonly (readonly [nome: string, valor: string, tom?: 'bom' | 'rever' | 'forte'])[]
}) {
  return (
    <Carta titulo={titulo} className="kz-ofi-conta">
      <dl>
        {linhas.map(([nome, valor, tom]) => (
          <div key={nome} data-tom={tom}>
            <dt>{nome}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
    </Carta>
  )
}

/** Duas colunas: o que acontece de um lado, o que a pessoa escolhe do outro. Numa tela estreita, uma fila. */
export const Mesa = ({ quadro, children }: { quadro: string; children: ReactNode }) => (
  <div className="kz-ofi-mesa" data-quadro={quadro}>
    {children}
  </div>
)
export const Coluna = ({ children }: { children: ReactNode }) => (
  <div className="kz-ofi-coluna">{children}</div>
)
