import { CircleCheck, CodeXml, Gamepad2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { assinarHref, cursoHref } from '@/lib/familia-routes'
import { KidsHandoffButton } from '../../parents/kids-handoff-button'
import { Again } from '../flow'
import { Art, Listen, Outcome, type Props } from '../shared'
import type { Game } from './game'
import { Play } from './play'

type LinkTarget = { lessonId: string; profileId: string }
function Kids({ activity }: { activity: Props }) {
  const [dest, set] = useState<LinkTarget[] | null>()
  const [attempt, retry] = useState(0)
  useEffect(() => {
    if (activity.preview) return
    const controller = new AbortController()
    fetch('/api/familia/jogo-destino', { cache: 'no-store', signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw Error()
        set(await res.json())
      })
      .catch(() => {
        if (!controller.signal.aborted) set(null)
      })
    return () => controller.abort()
  }, [activity.preview, attempt])
  if (activity.preview)
    return (
      <button type="button" disabled>
        Ver uma aula do Kids
      </button>
    )
  if (dest === null)
    return (
      <button type="button" onClick={() => retry(attempt + 1)}>
        Consultar a aula do Kids de novo
      </button>
    )
  if (!dest) return <p role="status">Consultando a aula do Kids…</p>
  if (!dest.length)
    return (
      <a
        className="sz-btn-outline forest-kids"
        href={assinarHref(cursoHref(activity.courseSlug, activity.lessonId))}
      >
        Ver uma aula do Kids
      </a>
    )
  return (
    <KidsHandoffButton
      actionLabel="Ver uma aula do Kids"
      profileId={dest.length === 1 ? dest[0]?.profileId : undefined}
      next={cursoHref('cade-o-passaro', dest[0]?.lessonId)}
    />
  )
}
export function Finish({
  activity,
  model,
  to,
  girl,
}: {
  activity: Props
  model: Game
  to: string
  girl: boolean
}) {
  const [play, set] = useState(false)
  const child = girl ? 'sua filha' : 'seu filho'
  const pronoun = girl ? 'ela' : 'ele'
  const phrase = 'Fiz um jogo pra você! Duvido que ache o filhote de primeira.'
  const after = `Depois que ${pronoun} jogar, quem muda o jogo é ${pronoun}. Pergunte só “E se a pessoa for ${model.away[3]}?”`
  const notice = pronoun + ' fala “E se a pessoa fizer isso?” antes de você perguntar.'
  const skills = [
    [
      'Quando você criou',
      [
        ['Criatividade', 'Inventou o que tem em cada caminho.'],
        ['Planejamento', 'Pensou em que tela vem depois.'],
        ['Memória de trabalho', 'Lembrou pra onde cada placa leva.'],
      ],
    ],
    [
      'Quando você testou',
      [
        ['Controle inibitório', 'Jogou antes de passar ' + (girl ? 'pra ' : 'pro ') + child + '.'],
        ['Raciocínio', 'Achou em que tela o jogo travava.'],
      ],
    ],
    [
      'Quando você consertou',
      [
        ['Regulação emocional', 'Viu que travou e não apagou tudo.'],
        ['Flexibilidade', 'Mudou o que já tava pronto.'],
      ],
    ],
  ] as const
  const signals = [
    ['Deixa decidir', 'O caminho, o filhote e ' + model.other?.[1] + ' foram ideia sua.'],
    [
      'Mostra na hora o que aconteceu',
      'A ' + model.away[0].toLowerCase() + ' sem saída apareceu quando você jogou.',
    ],
    ['Ajuda quando a pessoa pede', 'O “Me dá uma pista” ficou do lado o tempo todo.'],
    ['Ensina um pedacinho de cada vez', 'Foi uma pergunta pra cada tela.'],
  ] as const
  return (
    <>
      <h3 data-step="">Um jogo de três telas, e você usou tudo isso</h3>
      <div className="fa-recap">
        {skills.map(([title, rows]) => (
          <article key={title} className="fa-summary fa-stack">
            <strong style={{ color: 'var(--blue)' }}>{title}</strong>
            {rows.map(([name, line]) => (
              <p key={name}>
                <b>{name}</b>
                <br />
                {line}
              </p>
            ))}
          </article>
        ))}
      </div>
      <Outcome
        labels={['A tela permitiu', 'Quem cria exercita', 'Onde isso ajuda']}
        texts={[
          'Ligar uma tela na outra, jogar na hora e mudar sem começar de novo.',
          'Pensar com a cabeça de quem vai jogar.',
          'Quando escreve um texto pra outra pessoa entender.',
        ]}
      />
      <section className="fa-home fa-stack">
        <div className="fa-line">
          <Art id="lar" />
          <div style={{ flex: '1 1 160px' }}>
            <h3>Leve pra casa</h3>
            <p>Pra jogar com {pronoun}, neste aparelho.</p>
          </div>
        </div>
        <div className="fa-paper fa-stack">
          <h3>“{phrase}”</h3>
          <p>{after}</p>
          <p>
            <b>Repare se</b>
            {notice}
          </p>
          <div className="fa-line">
            <button className="sz-btn" type="button" onClick={() => set(true)}>
              <Gamepad2 size={21} />
              Passar {to}
            </button>
            <Listen read={() => [phrase, after, 'Repare se', notice].join(' ')} />
          </div>
        </div>
      </section>
      {play && <Play model={model} close={() => set(false)} />}
      <h3>Ninguém te deu aula antes, e saiu um jogo</h3>
      <p>
        Esta atividade te orientou com os quatro sinais que a Helena mostrou. Procure por eles
        quando for escolher uma aula {to}.
      </p>
      <div className="fa-list">
        {signals.map(([title, text]) => (
          <div key={title} className="fa-summary">
            <b className="fa-line" style={{ flexWrap: 'nowrap' }}>
              <CircleCheck style={{ flexShrink: 0 }} color="#087a58" />
              {title}
            </b>
            <p>{text}</p>
          </div>
        ))}
      </div>
      <div className="fa-summary fa-line">
        <CodeXml size={46} color="var(--blue)" aria-hidden="true" />
        <p style={{ flex: '1 1 240px' }}>
          <b>
            {girl ? 'Se ela quiser criar um jogo só dela,' : 'Se ele quiser criar um jogo só dele,'}
          </b>{' '}
          as aulas do Sistema Zero Kids orientam cada passo, com esses mesmos quatro sinais. Você
          não precisa saber programar.
        </p>
        <Kids activity={activity} />
      </div>
      <Again activity={activity} />
    </>
  )
}
