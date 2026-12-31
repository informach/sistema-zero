'use client'
import {
  Botao,
  BotaoDeAbertura,
  Cartao,
  EsperaCurta,
  Ladrilho,
  Linha,
  Lista,
  Quando,
  Recado,
  Selo,
  Tabela,
} from '@sistemazero/member-shell/components/kids'
import { Check, ChevronDown, Clock, Lightbulb, RotateCcw } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import {
  chaveDoDiario,
  type EntradaDoDiario,
  ESTADO_TEXTO,
  type EstadoDaHipotese,
  lerDiario,
  numerosDoDiario,
} from '@/lib/diario-de-testes'
import { diarioDaCrianca } from '@/lib/diario-na-conta'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { useJovem } from '../moldura/faixa'
import { Parte } from '../moldura/parte'
import { voltarPara } from '../nav'

/** O diário da conta, com o que este aparelho ainda não subiu; sem a conta, o do aparelho. */
function useDiario(viewerId: string) {
  const [diario, setDiario] = useState<EntradaDoDiario[] | null>(null)
  const [totais, setTotais] = useState<{ testes: number; confirmadas: number } | null>(null)
  useEffect(() => {
    let vivo = true
    try {
      setDiario(lerDiario(window.localStorage, chaveDoDiario(viewerId)))
    } catch {
      setDiario([])
    }
    void diarioDaCrianca(viewerId).then((lido) => {
      if (!vivo) return
      setDiario(lido.diario)
      setTotais(lido.totais)
    })
    return () => {
      vivo = false
    }
  }, [viewerId])
  return { diario, naConta: totais !== null, numeros: totais ?? numerosDoDiario(diario ?? []) }
}

const DO_ESTADO = {
  confirmada: ['feito', Check],
  'ainda-nao': ['premio', RotateCcw],
  aberta: ['lembrete', Clock],
} as const satisfies Record<EstadoDaHipotese, unknown>

function Estado({ de }: { de: EstadoDaHipotese }) {
  const [tipo, icone] = DO_ESTADO[de]
  return (
    <Selo tipo={tipo} icone={icone}>
      {ESTADO_TEXTO[de]}
    </Selo>
  )
}

const nomeDo = (teste: EntradaDoDiario) => teste.caso || teste.onde || 'Um teste'
const aconteceu = (teste: EntradaDoDiario) => teste.resultado || 'Falta testar.'

/** Os dois últimos testes, em Meu espaço. Sem nenhum, a parte não aparece. */
export function DiarioCurto({ viewerId }: { viewerId: string }) {
  const { diario } = useDiario(viewerId)
  if (!diario?.length) return null
  return (
    <Parte
      id="meu-diario"
      titulo="Meu diário"
      ver={{ href: '/perfil/diario', nome: 'Abrir o diário' }}
    >
      <Lista>
        {diario.slice(0, 2).map((teste) => (
          <Linha
            key={teste.id}
            icone={Lightbulb}
            cor="teal"
            nome={nomeDo(teste)}
            frase={
              <>
                {teste.hipotese}
                <br />
                <Quando de={teste.quando} />
              </>
            }
            lado={<Estado de={teste.estado} />}
          />
        ))}
      </Lista>
    </Parte>
  )
}

function Nome({ teste }: { teste: EntradaDoDiario }) {
  return teste.href ? (
    <Link
      href={teste.href}
      prefetch={false}
      className="-my-2 inline-flex min-h-11 items-center hover:underline"
    >
      {nomeDo(teste)}
    </Link>
  ) : (
    nomeDo(teste)
  )
}

/** No Inventor: o que a pessoa achava e o que aconteceu, lado a lado em cada cartão. */
function Cartoes({ testes }: { testes: readonly EntradaDoDiario[] }) {
  return (
    <Lista>
      {testes.map((teste) => (
        <li key={teste.id}>
          <Cartao className="kz-teste">
            <div className="kz-teste__alto">
              <Ladrilho icone={Lightbulb} cor="teal" />
              <span>
                <b className="kz-nome">
                  <Nome teste={teste} />
                </b>
                <span className="kz-apoio">
                  <Quando de={teste.quando} />
                </span>
              </span>
              <Estado de={teste.estado} />
            </div>
            <dl>
              <div>
                <dt className="kz-apoio">O que eu achava</dt>
                <dd>{teste.hipotese}</dd>
              </div>
              <div>
                <dt className="kz-apoio">O que aconteceu</dt>
                <dd>{aconteceu(teste)}</dd>
              </div>
            </dl>
          </Cartao>
        </li>
      ))}
    </Lista>
  )
}

/** Do Arquiteto em diante: uma tabela para comparar os testes. */
function EmTabela({ testes }: { testes: readonly EntradaDoDiario[] }) {
  return (
    <Tabela
      rotulo="Meu diário"
      primeira="O que testei"
      colunas={['Quando', 'O que eu achava', 'O que aconteceu', { nome: 'Resultado', fica: true }]}
      linhas={testes.map((teste) => ({
        id: teste.id,
        nome: <Nome teste={teste} />,
        resumo: (
          <>
            <Quando de={teste.quando} />
            <br />
            Eu achava: {teste.hipotese}
            <br />
            Aconteceu: {aconteceu(teste)}
          </>
        ),
        celulas: [
          <Quando key="quando" de={teste.quando} />,
          teste.hipotese,
          aconteceu(teste),
          <Estado key="estado" de={teste.estado} />,
        ],
      }))}
    />
  )
}

/** Meu diário, do Inventor em diante: os testes das investigações das aulas. */
export function MeuDiario({ viewerId }: { viewerId: string }) {
  const jovem = useJovem()
  const { diario, naConta, numeros } = useDiario(viewerId)
  const [todos, setTodos] = useState(false)
  const primeiros = jovem ? 10 : 4
  const vazio = diario !== null && diario.length === 0
  const testes = diario && !todos ? diario.slice(0, primeiros) : (diario ?? [])
  return (
    <>
      <AltoDaPagina
        titulo="Meu diário"
        frase={
          diario?.length
            ? `${numeros.testes === 1 ? '1 teste' : `${numeros.testes} testes`}, ${numeros.confirmadas === 1 ? '1 confirmado' : `${numeros.confirmadas} confirmados`}. Eles vêm das investigações das aulas.`
            : undefined
        }
        fala={['Meu diário', 'Aqui ficam o que você testou, o que achava e o que aconteceu.']}
        voltar={voltarPara('/perfil')}
      />
      {diario === null ? (
        <EsperaCurta>Abrindo o seu diário</EsperaCurta>
      ) : vazio ? (
        <Recado
          titulo="Seu diário começa na primeira investigação"
          ouvir={[
            'Seu diário começa na primeira investigação.',
            'Aqui ficam o que você testou, o que achava e o que aconteceu.',
          ]}
          acoes={
            <Botao como={Link} href="/trilhas" prefetch={false} papel="seguir">
              Ir para as aulas
            </Botao>
          }
        >
          Aqui ficam o que você testou, o que achava e o que aconteceu.
        </Recado>
      ) : (
        <>
          {jovem ? <EmTabela testes={testes} /> : <Cartoes testes={testes} />}
          {diario.length > testes.length ? (
            <div className="kz-acoes">
              <Botao
                papel="outro"
                icone={ChevronDown}
                como={BotaoDeAbertura}
                onAbrir={() => setTodos(true)}
              >
                Ver mais
              </Botao>
            </div>
          ) : null}
          {naConta ? null : <p className="kz-apoio m-0">Aqui estão os testes deste aparelho.</p>}
        </>
      )}
    </>
  )
}
