import * as T from '@sistemazero/core/course-tools/crises'
import { useSceneVoice } from '@sistemazero/member-shell/components/use-scene-voice'
import { ArrowRight, Phone, Siren, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AgreementForm } from './form'
import { Full, Option, Picture, Speech, src } from './parts'
import type { Context } from './workspace'

const scripts = {
  diminua: [
    'Diminua',
    'Menos barulho, menos pedido, menos gente. Se der, saia de onde vocês estão.',
    'Mandar parar de balançar ou de perguntar.',
  ],
  atenda: [
    'Atenda o pedido {dele/dela}',
    'Se {ele/ela} pedir ajuda ou pausa, responda na hora, mesmo que venha com grito.',
  ],
  lado: ['Fique do lado', 'Sem perguntar o que foi. Ofereça água e espere um pouco.'],
  seguro: [
    'Deixe o lugar seguro',
    'Tire de perto o que machuca e afaste os irmãos. Se {ele/ela} bate a cabeça, ponha algo macio no meio.',
    'Segurar com força.',
  ],
  baixe: ['Baixe o som e a luz', 'Desligue a televisão. Peça pras outras pessoas saírem.'],
  frase: ['“Tô aqui.”', 'Respire, abaixe e fique de lado. Fale baixo, e só isso.'],
  espere: [
    'Espere com {ele/ela}',
    'Pode demorar. Você já tá ajudando. De vez em quando, fale outra vez: “Tô aqui.”',
    'Explicar, ameaçar ou prometer alguma coisa.',
  ],
  espaco: [
    'Abra espaço',
    'Empurre o carrinho pro lado e tire de perto o que machuca. A compra pode esperar.',
    'Explicar pra quem tá olhando.',
  ],
  canto: [
    'Vá pra um canto quieto',
    'Se {ele/ela} consegue andar, vá com {ele/ela} pra perto da porta. Se não consegue, fique do lado {dele/dela}.',
  ],
  menos: [
    'Peça menos',
    'Pare as perguntas e deixe a tarefa pra depois. Travar também é crise, só que por dentro.',
    '“Responde!” e “olha pra mim!”',
  ],
  fora: [
    '“Tô aqui fora.”',
    'Fale uma vez, baixinho, e fique por perto. Menos luz e menos som também ajudam.',
  ],
  confira: [
    'Dê tempo',
    'De vez em quando, veja se {ele/ela} tá bem, sem cobrar resposta. Se parece desmaio ou convulsão, toque em Socorro.',
  ],
  passos: [
    'Dê um ou dois passos pra trás',
    'Saia do alcance do braço {dele/dela} e fique onde {ele/ela} te vê. Não é contra você. Se tem outro adulto em casa, peça pra trocar.',
    'Revidar, brigar ou segurar com força.',
  ],
} as const
const sequences = {
  subindo: ['diminua', 'atenda', 'lado'],
  crise: ['seguro', 'baixe', 'frase', 'espere'],
  rua: ['espaco', 'canto', 'frase', 'espere'],
  travada: ['menos', 'fora', 'confira'],
} as const
const entries = [
  ['subindo', 'Tá começando', 'Ainda dá pra aliviar.'],
  ['crise', 'Tá em crise', 'Grita, chora, se joga ou bate.'],
  ['travada', 'Travou', 'Ficou {quieto/quieta} e não responde.'],
] as const
export function Care(c: Context) {
  const { say, person, state, act, name } = c
  const [street, out] = useState(false)
  const [screen, go] = useState('home')
  const [mode, start] = useState<keyof typeof sequences>('crise')
  const [index, move] = useState(0)
  const [more, expand] = useState(false)
  const [topic, choose] = useState<keyof typeof T.ACOLHER>('naosei')
  const [help, rescue] = useState(false)
  const [sent, mark] = useState(false)
  const agreement = state.agreement ?? {}
  const suggestion = T.guidance(agreement, street, c.age)
  const voice = useSceneVoice()
  const phone = agreement.contacts?.find((p) => p.primary)
  const who = (c.girl ? 'a ' : 'o ') + name
  useEffect(() => {
    const images = Object.keys(scripts).map((id) => {
      const img = new Image()
      img.src = src(person, 'hora/' + id)
      return img
    })
    return () => {
      for (const img of images) img.onload = null
    }
  }, [person])
  const contact = phone && (
    <a href={'tel:' + phone.phone.replace(/[^+0-9]/g, '')}>
      <Phone size={16} />
      {phone.name}
    </a>
  )
  const emergency = (
    <button type="button" className="cr-alert" onClick={() => rescue(true)}>
      <Siren size={18} />
      Socorro
    </button>
  )
  const back = (
    <button type="button" onClick={() => go('home')}>
      Voltar
    </button>
  )
  if (help)
    return (
      <Full exit={() => rescue(false)}>
        <section>
          <button type="button" onClick={() => rescue(false)}>
            Voltar
          </button>
          <h2>Socorro</h2>
          <h3>SAMU</h3>
          <p>
            Se alguém se machucou feio, desmaiou, teve convulsão, tá com dificuldade pra respirar,
            engoliu remédio ou produto de limpeza, ou tentou tirar a própria vida. Ou se você não
            consegue manter todo mundo seguro.
          </p>
          <a className="cr-primary" href="tel:192">
            Ligar pro 192
          </a>
          {phone && (
            <>
              <h3>Alguém de confiança</h3>
              {contact}
            </>
          )}
          <h3>CVV</h3>
          <p>
            Pra você conversar com alguém quando ficar pesado demais. Atende de dia e de noite, e é
            de graça.
          </p>
          <a href="tel:188">Ligar pro 188</a>
          <h3>CAPS</h3>
          <p>
            Se as crises não passam ou voltam toda semana. Não precisa de encaminhamento. Se a sua
            cidade não tem, vá ao posto de saúde.
          </p>
          <a
            href="https://www.google.com/maps/search/?api=1&query=CAPS"
            target="_blank"
            rel="noreferrer"
          >
            Achar um CAPS perto
          </a>
          <h3>Marque um médico logo</h3>
          <p>
            {say(
              'Se o comportamento mudou de repente, se parece que {ele/ela} tem dor, se {ele/ela} se machuca nas crises ou deixou de fazer coisas que já fazia.',
            )}
          </p>
        </section>
      </Full>
    )
  if (screen === 'form') return <AgreementForm {...c} close={() => go('home')} />
  if (screen === 'home')
    return (
      <section className="cr-setup">
        <div className="cr-stack">
          <div className="cr-two">
            {['Em casa', 'Na rua'].map((s, i) => (
              <Option key={s} label={s} on={street === !!i} click={() => out(!!i)} />
            ))}
          </div>
          {entries.map(([k, title, detail]) => (
            <button
              type="button"
              className={'cr-gate ' + k}
              key={k}
              onClick={() => {
                start(k === 'crise' && street ? 'rua' : k)
                move(0)
                go('steps')
              }}
            >
              <Picture id={'hora/' + k} person={person} />
              <span>
                <b>{title}</b>
                <small>{say(detail)}</small>
              </span>
              <ArrowRight />
            </button>
          ))}
          <div className="cr-row">
            {contact}
            {emergency}
          </div>
        </div>
        <div className="cr-stack">
          <h2>Na calma</h2>
          <button type="button" onClick={() => go('form')}>
            {Object.values(agreement).some((v) => (Array.isArray(v) ? v.length : !!v))
              ? 'O combinado d' + who
              : 'Montar o combinado d' + who}
            <small>Seis perguntas, num dia tranquilo</small>
          </button>
          <button type="button" onClick={() => go('share')}>
            {say('Mandar pra quem cuida {dele/dela}')}
          </button>
          <button type="button" className="cr-link" onClick={c.choose}>
            Mudar quem aparece
          </button>
        </div>
      </section>
    )
  if (screen === 'share') {
    const info = T.caregiver(name, agreement)
    return (
      <section>
        <h2>O combinado d{who}</h2>
        <p>{info.signs.join(', ')}</p>
        <p>{suggestion.help}</p>
        <p>{say(suggestion.request)}</p>
        <p>{info.phrase}</p>
        <p>{info.avoid}</p>
        {info.contacts.map((p) => (
          <p key={p.phone}>
            {p.name} {p.phone}
          </p>
        ))}
        <button type="button" onClick={() => act({ op: 'share' })}>
          Criar link com os telefones
        </button>
        {state.shared && (
          <button type="button" onClick={() => act({ op: 'revoke' })}>
            Parar de compartilhar
          </button>
        )}
        {back}
      </section>
    )
  }
  if (screen === 'talk')
    return (
      <section>
        <h2>O que foi difícil?</h2>
        <div className="cr-two">
          {(Object.keys(T.ACOLHER) as (keyof typeof T.ACOLHER)[])
            .filter((k) => more || ['barulho', 'nao', 'parar', 'errou', 'naosei'].includes(k))
            .map((k) => (
              <Option
                key={k}
                on={topic === k}
                label={k === 'naosei' ? 'Não sei' : T.ANTES[k][0]!}
                click={() => choose(k)}
              />
            ))}
        </div>
        {!more && (
          <button type="button" onClick={() => expand(true)}>
            Ver outras
          </button>
        )}
        <Speech title="Primeiro, acolha" text={say(T.ACOLHER[topic])} />
        <Speech title="Depois, mostre outro jeito" text={say(suggestion.after)} />
        {back}
      </section>
    )
  if (screen === 'after')
    return (
      <section>
        <h2>Passou. Respire você também.</h2>
        <p>
          {say(
            'Ofereça água e um canto quieto. O corpo {dele/dela} ainda tá voltando, então não precisa perguntar nada agora.',
          )}
        </p>
        <button type="button" onClick={() => go('talk')}>
          Ver o que falar
        </button>
        {c.unlocked.includes('diario') && (
          <button
            type="button"
            disabled={sent}
            onClick={async () => {
              if (await act({ op: 'evening' })) mark(true)
            }}
          >
            {sent ? 'Lembrete guardado' : 'Me lembre à noite'}
          </button>
        )}
        {back}
      </section>
    )
  const line = say('{Ele/Ela} tá em crise. Só precisa de um espacinho, por favor.')
  const close = () => {
    voice.parar()
    go('steps')
  }
  if (screen === 'people')
    return (
      <Full exit={close}>
        <section className="cr-people">
          <button type="button" onClick={close}>
            Fechar
          </button>
          <h1>{line}</h1>
          {voice.temVoz && (
            <button type="button" onClick={() => voice.falar([line])}>
              Falar em voz alta
            </button>
          )}
        </section>
      </Full>
    )
  const sequence = sequences[mode]
  const id = screen === 'hit' ? 'passos' : sequence[index]!
  const [title, desc, avoid] = scripts[id]
  const green =
    id === 'atenda'
      ? suggestion.request
      : id === 'frase'
        ? suggestion.hug
        : ['canto', 'baixe', 'diminua'].includes(id)
          ? suggestion.help
          : ''
  const last = index === sequence.length - 1
  return (
    <Full exit={() => go('home')}>
      <section className="cr-step">
        <header>
          <button type="button" className="cr-link" aria-label="Fechar" onClick={() => go('home')}>
            <X />
          </button>
          {contact}
          {emergency}
        </header>
        <progress value={index + 1} max={sequence.length} aria-label="Passo" />
        {id === 'frase' ? (
          <div className="cr-row">
            <i className="cr-breath" />
            <strong>
              Puxe o ar devagar.
              <br />
              Solte mais devagar ainda.
            </strong>
          </div>
        ) : (
          <Picture person={person} id={'hora/' + id} />
        )}
        <h1>{id === 'frase' && agreement.phrase ? agreement.phrase : say(title)}</h1>
        <p>{say(desc)}</p>
        {green && (
          <div className="cr-green">
            <small>Com {who}, ajuda</small>
            {say(green)}
          </div>
        )}
        {avoid && (
          <div className="cr-avoid">
            <small>Evite</small>
            {avoid}
          </div>
        )}
        {['seguro', 'canto', 'baixe'].includes(id) && (
          <button type="button" onClick={() => go('hit')}>
            {say('{Ele/Ela} tá me batendo')}
          </button>
        )}
        {id === 'espaco' && (
          <button type="button" onClick={() => go('people')}>
            Mostrar uma frase pras pessoas
          </button>
        )}
        <footer>
          {id === 'passos' ? (
            <button type="button" className="cr-primary" onClick={close}>
              Voltar pro passo
            </button>
          ) : last ? (
            <>
              {mode === 'subindo' ? (
                <button
                  type="button"
                  onClick={() => {
                    start(street ? 'rua' : 'crise')
                    move(0)
                  }}
                >
                  Subiu mesmo assim
                </button>
              ) : (
                <button type="button" onClick={() => move(0)}>
                  Voltar ao começo
                </button>
              )}
              <button type="button" className="cr-primary" onClick={() => go('after')}>
                {mode === 'subindo' ? 'Acalmou' : 'Passou'}
              </button>
            </>
          ) : (
            <div className="cr-row">
              {index > 0 && (
                <button aria-label="Voltar" type="button" onClick={() => move(index - 1)}>
                  ←
                </button>
              )}
              <button type="button" className="cr-primary" onClick={() => move(index + 1)}>
                Próximo <ArrowRight />
              </button>
            </div>
          )}
        </footer>
      </section>
    </Full>
  )
}
