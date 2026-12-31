import { SONORA } from '@sistemazero/core/activity-games/sonora'
import { Balao, Botao, BotaoDeDesenho, desde, Ladrilho, ZappyDaCasa } from '@sistemazero/ui/kids'
import { Dizer } from '@sistemazero/ui/kids/galeria'
import {
  ChevronRight,
  Copy,
  Download,
  Lightbulb,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Volume2,
} from 'lucide-react'
import { useState } from 'react'
import { Arte, Espaco } from './arte'
import { canais, copiarPista, efeitos, sample, tambores, timbres, tipos } from './motor.js'
import { corDoSom, ICONES_DOS_EFEITOS, iconeDoSom, Regua } from './pistas'

export const LETRAS = 'ABCDEFGH'
const DICAS_DA_GRADE = [
  'Toque nas casas para criar uma melodia. Cada coluna é um passo.',
  'Combine os sons na mesma coluna para criar uma batida.',
  'Escolha um efeito e marque quando ele vai tocar.',
  'Use poucas notas graves para dar apoio à melodia.',
  'Use Solo para ouvir uma pista por vez.',
]
const DICAS_DA_SEQUENCIA = [
  'Toque nas cores para montar sua música!',
  'Toque nos tambores para criar uma batida!',
  'Escolha um som para sua música!',
]
export const dicaDoCanal = (sequencia, canal) =>
  (sequencia ? DICAS_DA_SEQUENCIA : DICAS_DA_GRADE)[canal]

function Cartao({ titulo, frases, className = '', children }) {
  return (
    <section className={`kz-carta son-cartao ${className}`}>
      {titulo ? (
        <div className="kz-linha">
          <h2 className="kz-nome">{titulo}</h2>
          {frases ? <Dizer frases={[titulo, ...frases.map((f) => `${f}.`)]} /> : null}
        </div>
      ) : null}
      {children}
    </section>
  )
}

function Onda({ p, n }) {
  const onda = sample(p, 2, n)
  const riscos = Array.from({ length: 56 }, (_, i) => {
    let maior = 0
    for (let j = Math.floor((i * onda.length) / 56); j < ((i + 1) * onda.length) / 56; j += 4)
      maior = Math.max(maior, Math.abs(onda[j] || 0))
    const meia = Math.min(24, maior * 50)
    return `M${i * 4 + 3} ${27 - meia}v${meia * 2 + 0.1}`
  })
  return (
    <svg className="son-onda" viewBox="0 0 226 54" aria-hidden="true">
      <path d={riscos.join('')} />
    </svg>
  )
}

/** O som que a criança escolhe agora: o instrumento, os sons para experimentar ou o efeito. */
export function Sons({
  p,
  faixa,
  canal,
  editar,
  ouvir,
  fx,
  audio,
  resumo,
  flash,
  destacar,
  baixarEfeito,
}) {
  const sequencia = SONORA[p.band].sequencia > 0
  // Do Arquiteto em diante o Ouvir sai da tela.
  const comOuvir = !desde(faixa, 'arquiteto')
  if (canal === 0)
    return (
      <Cartao
        titulo={desde(faixa, 'construtor') ? 'Instrumentos' : 'Escolha o som'}
        frases={comOuvir ? timbres : null}
      >
        <div className="son-escolhas" data-instrumentos="">
          {timbres.map((nome, i) => (
            <button
              type="button"
              key={nome}
              className="son-ficha"
              aria-pressed={p.som === i}
              onClick={() => {
                editar((q) => (q.som = i))
                audio.nota({ ...p, som: i }, 0, 2)
              }}
            >
              <Arte n={i} />
              <span>{nome}</span>
            </button>
          ))}
        </div>
      </Cartao>
    )
  if (canal === 1 || (canal === 2 && sequencia)) {
    const nomes = canal === 1 ? tambores : efeitos
    return (
      <Cartao
        titulo={
          sequencia ? (
            <span className="ouca">
              <Volume2 />
              Só ouvir
            </span>
          ) : (
            'Toque os sons'
          )
        }
        frases={null}
      >
        <div className="son-escolhas">
          {nomes.map((nome, i) => {
            const Icone = iconeDoSom(canal, i)
            return (
              <button
                type="button"
                key={nome}
                className="son-ficha"
                aria-label={`Experimentar ${nome}`}
                data-flash={flash === i || undefined}
                onClick={() => {
                  ouvir(canal, i)
                  destacar(i)
                }}
              >
                <span className="son-bolinha" style={{ '--cor': corDoSom(sequencia, i) }}>
                  <Icone aria-hidden="true" />
                </span>
                <span>{nome}</span>
              </button>
            )
          })}
        </div>
      </Cartao>
    )
  }
  if (canal === 2) {
    const efeito = p.fx[fx]
    const mudar = (campo) => (v) => editar((q) => (q.fx[fx][campo] = v))
    return (
      <Cartao className="son-lab">
        <div className="kz-linha">
          <Ladrilho icone={ICONES_DOS_EFEITOS[fx]} cor="roxo" />
          <h2 className="kz-nome">{efeitos[fx]}</h2>
        </div>
        <Onda p={p} n={fx} />
        <Regua rotulo="Altura" valor={efeito.altura} min={-12} max={12} onMudar={mudar('altura')} />
        <div className="polos">
          <span>Grave</span>
          <span>Agudo</span>
        </div>
        <Regua
          rotulo="Duração"
          valor={efeito.dur}
          min={40}
          max={200}
          passo={5}
          diz={`${efeito.dur}%`}
          onMudar={mudar('dur')}
        />
        <div className="polos">
          <span>Curto</span>
          <span>Longo</span>
        </div>
        <Regua rotulo="Eco" valor={efeito.eco} diz={`${efeito.eco}%`} onMudar={mudar('eco')} />
        <p className="usos">O ajuste vale para todos os sons de {efeitos[fx]} nesta música.</p>
        <Botao
          papel="outro"
          cheio
          icone={Play}
          onClick={() =>
            audio.nota({ ...p, fx: p.fx.with(fx, { altura: 0, dur: 100, eco: 0 }) }, 2, fx)
          }
        >
          Ouvir original
        </Botao>
        <div className="son-dupla">
          <Botao papel="outro" cheio icone={Play} onClick={() => ouvir(2, fx)}>
            Meu ajuste
          </Botao>
          <BotaoDeDesenho
            icone={RotateCcw}
            rotulo="Restaurar efeito"
            onClick={() => editar((q) => (q.fx[fx] = { altura: 0, dur: 100, eco: 0 }))}
          />
        </div>
        <Botao papel="outro" cheio icone={Download} onClick={baixarEfeito}>
          Baixar efeito
        </Botao>
      </Cartao>
    )
  }
  return (
    <Cartao titulo={canal === 3 ? 'Baixo' : resumo} className="son-texto">
      <p>
        {canal === 3
          ? 'As notas do baixo soam duas oitavas abaixo da melodia.'
          : !SONORA[p.band].mixagem
            ? 'Toque em uma parte para editar. Use o fone para ouvir só uma pista.'
            : 'Ajuste cada pista. O controle Pan move o som para a esquerda ou para a direita.'}
      </p>
      {SONORA[p.band].mixagem ? (
        <Botao
          papel="outro"
          cheio
          icone={RotateCcw}
          onClick={() =>
            editar((q) => {
              q.pan = [0, 0, 0, 0]
              q.vol = [79, 57, 60, 52]
              q.mudo = [false, false, false, false]
              q.solo = -1
              q.swing = 0
            })
          }
        >
          Zerar ajustes
        </Botao>
      ) : null}
    </Cartao>
  )
}

/** As partes da música, do Inventor em diante. */
function CopiarPista({ p, parte, canal, editar, irParte }) {
  const [destino, set] = useState(null)
  const substituir = destino !== null && p.partes[destino]?.[tipos[canal]].length > 0
  function copiar(j) {
    editar((q) => copiarPista(q.partes[parte], q.partes[j], canal))
    irParte(j)
  }
  return (
    <div className="son-copia">
      <b>
        Copiar {canais[canal]} de {LETRAS[parte]} para
      </b>
      {substituir ? (
        <>
          <Botao papel="outro" onClick={() => copiar(destino)}>
            Substituir em {LETRAS[destino]}
          </Botao>
          <Botao papel="outro" onClick={() => set(null)}>
            Cancelar
          </Botao>
        </>
      ) : (
        p.partes.map((_, i) =>
          i === parte ? null : (
            <button
              type="button"
              className="son-ficha"
              key={LETRAS[i]}
              aria-label={`Copiar ${canais[canal]} para ${LETRAS[i]}`}
              onClick={() => (p.partes[i][tipos[canal]].length ? set(i) : copiar(i))}
            >
              {LETRAS[i]}
            </button>
          ),
        )
      )}
    </div>
  )
}
export function Partes({ p, parte, irParte, duplicar, remover, canal, editar }) {
  const cabem = SONORA[p.band].partes
  const cheia = p.partes.length >= cabem
  return (
    <Cartao className="son-partes">
      <div className="kz-linha">
        <h2 className="kz-nome">Partes</h2>
        <b className="kz-apoio kz-solto">
          {p.partes.length} de {cabem}
        </b>
      </div>
      <div className="son-letras">
        {p.partes.map((_, i) => (
          <button
            type="button"
            key={LETRAS[i]}
            className="son-ficha"
            aria-label={`Parte ${LETRAS[i]}`}
            aria-pressed={i === parte}
            onClick={() => irParte(i)}
          >
            {LETRAS[i]}
          </button>
        ))}
        {cheia ? null : (
          <button
            type="button"
            className="son-ficha"
            aria-label="Nova parte"
            onClick={() => duplicar(false)}
          >
            <Plus aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="son-dupla">
        <Botao papel="outro" cheio icone={Copy} disabled={cheia} onClick={() => duplicar(true)}>
          Duplicar
        </Botao>
        <BotaoDeDesenho
          icone={Trash2}
          rotulo={`Excluir parte ${LETRAS[parte]}`}
          disabled={p.partes.length === 1}
          onClick={remover}
        />
      </div>
      {canal !== 4 && p.partes.length > 1 && p.partes[parte][tipos[canal]].length > 0 && (
        <CopiarPista
          key={`${canal}-${parte}-${p.partes.length}`}
          {...{ p, parte, canal, editar, irParte }}
        />
      )}
    </Cartao>
  )
}

/** A dica das outras telas da Faísca e do Explorador: o Zappy, a frase e o Ouvir. */
export function DicaDoZappy({ emCima, children }) {
  return (
    <div className="son-dica">
      <Balao
        emCima={emCima}
        largo
        quem={<ZappyDaCasa jeito="speaking" />}
        ouvir={<Dizer frases={[children]} rotulo="Ouvir o Zappy" />}
      >
        {children}
      </Balao>
    </div>
  )
}

/** No Construtor a dica fica na cena do Zappy, que dança com a música. */
export function CenaDoZappy({ tocando, aoAbrir }) {
  return (
    <button type="button" className="kz-carta son-cena" onClick={aoAbrir}>
      <Espaco playing={tocando} />
      <span className="kz-linha">
        <Lightbulb aria-hidden="true" />
        Dica do Zappy
        <ChevronRight aria-hidden="true" className="kz-solto" />
      </span>
    </button>
  )
}
