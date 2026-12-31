import { Botao, BotaoDeDesenho, Ladrilho } from '@sistemazero/ui/kids'
import { CopyPlus, Download, Ellipsis, Headphones, Music, Play } from 'lucide-react'
import { efeito, iniciais, modelo, nomeLivre, nomes } from './efeitos'
import { trocarNaParte } from './escolha'
import { Onda } from './laboratorio'
import { id, note, sound, wav } from './musica'
import { ICONES_DOS_EFEITOS, Regua } from './pistas'
import { useVinculo } from './vinculo'
export function Variacoes({ audio, p, part, fx, sons, change, J, gerenciar, go, stop }) {
  const amostra = efeito(p, fx)
  const atual = sons[fx] ?? modelo(fx, p.fx[fx])
  const base = atual.origem ?? fx,
    original = sons[base] ?? modelo(base, p.fx[base])
  const pessoal = fx >= iniciais,
    l = atual.camadas[0],
    ref = original.camadas[0]
  const altura = Math.round(12 * Math.log2(l.frequencia[0][1] / ref.frequencia[0][1]))
  const dur = Math.round((100 * l.duracao) / ref.duracao)

  const vinculo = useVinculo({ p, fx, part, selecionar: J, alterar: change })
  function ouvir(i) {
    stop(false)
    J(i)
    sound(audio, p, note(2, i))
  }
  function variar(patch) {
    const camadas = atual.camadas.with(0, { ...l, ...patch })
    if (pessoal) {
      const { legado: _legado, ...editado } = atual
      return vinculo.editar({ ...editado, camadas })
    }
    const q = {
      ...atual,
      camadas,
      uid: id(),
      dono: p.id,
      origem: base,
      ...(!sons[base] && p.fx[base] ? { legado: p.fx[base] } : {}),
      nome: nomeLivre(sons, nomes[base]),
    }
    change({ ...p, laboratorio: [...sons, q] })
    J(sons.length)
  }
  function aplicar(i) {
    const destino = p.partes[i]
    const usados = [
      ...new Set(
        destino.notes
          .filter(
            (n) => n.track === 2 && n.pitch !== fx && (sons[n.pitch]?.origem ?? n.pitch) === base,
          )
          .map((n) => n.pitch),
      ),
    ]
    if (!usados.length) return
    const antes = usados.includes(base) ? base : usados[0]
    change({
      ...p,
      partes: p.partes.with(i, {
        ...destino,
        notes: trocarNaParte(destino.notes, antes, fx),
      }),
    })
    go(i)
  }
  function baixar() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([wav([amostra, amostra])], { type: 'audio/wav' }))
    a.download = `${atual.nome}.wav`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
  return (
    <section className="kz-carta son-cartao variacoes">
      <div className="line">
        <Ladrilho cor="roxo" icone={ICONES_DOS_EFEITOS[base] ?? Music} />
        <h2>{atual.nome}</h2>
        {pessoal && (
          <BotaoDeDesenho
            icone={Ellipsis}
            rotulo="Opções da variação"
            onClick={() => gerenciar(fx)}
          />
        )}
      </div>
      <select aria-label="Sons desta música" value={fx} onChange={(e) => ouvir(+e.target.value)}>
        <optgroup label="Modelos">
          {sons.slice(0, iniciais).map((s, i) => (
            <option key={nomes[i]} value={i}>
              {s?.nome ?? nomes[i]}
            </option>
          ))}
        </optgroup>
        {sons.length > iniciais && (
          <optgroup label="Nesta música">
            {sons.slice(iniciais).map((s, i) => (
              <option key={s.uid} value={i + iniciais}>
                {s.nome}
              </option>
            ))}
          </optgroup>
        )}
      </select>
      <Onda data={amostra} inicio={0} eco={l.eco > 0} />
      <div className="line">
        <Botao cheio papel="outro" icone={Play} onClick={() => ouvir(fx)}>
          Ouvir
        </Botao>
        <BotaoDeDesenho icone={Download} rotulo="Baixar efeito" onClick={baixar} />
      </div>
      {!pessoal ? (
        <>
          <Botao papel="projeto" cheio icone={CopyPlus} onClick={() => variar({})}>
            Criar variação
          </Botao>
          <p>O original continua igual. Escolha onde usar a sua versão.</p>
        </>
      ) : (
        <>
          {vinculo.aviso}
          <Regua
            rotulo="Altura"
            min={-12}
            max={12}
            valor={altura}
            onMudar={(v) =>
              variar({
                frequencia: ref.frequencia.map(([x, y]) => [
                  x,
                  Math.min(8000, Math.max(20, Math.round(y * 2 ** (v / 12)))),
                ]),
              })
            }
          />
          <Regua
            rotulo="Duração"
            min={40}
            max={200}
            passo={5}
            valor={dur}
            diz={`${dur}%`}
            onMudar={(v) => variar({ duracao: Math.round((v * ref.duracao) / 100) })}
          />
          <Regua rotulo="Eco" valor={l.eco} diz={`${l.eco}%`} onMudar={(eco) => variar({ eco })} />
          <button
            type="button"
            className="compareBase"
            onClick={() => {
              stop(false)
              sound(audio, p, note(2, base))
            }}
          >
            <Play size={16} />
            Ouvir original
          </button>
          {p.partes.map((b, i) => {
            const match = b.notes.some(
              (n) => n.track === 2 && n.pitch !== fx && (sons[n.pitch]?.origem ?? n.pitch) === base,
            )
            return match ? (
              <Botao
                cheio
                icone={Music}
                papel={i === part ? 'projeto' : 'outro'}
                key={'ABC'[i]}
                onClick={() => aplicar(i)}
              >
                Usar na parte {'AB'[i]}
              </Botao>
            ) : null
          })}
          <p>Toque na linha da variação para escolher onde ela vai tocar.</p>
        </>
      )}
      {sons.length > iniciais && (
        <div className="nesta">
          <b>Nesta música</b>
          {sons.slice(iniciais).map((s, i) => (
            <button
              type="button"
              key={s.uid}
              aria-pressed={fx === iniciais + i}
              onClick={() => ouvir(iniciais + i)}
            >
              {s.nome}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
export function Arranjo({ p, tracks, canais, part, go, C, previewTrack, solo }) {
  return (
    <div className="arranjo">
      <h2>Arranjo</h2>
      <p>Toque em uma parte para editar ou use o fone para ouvir uma pista.</p>
      <div className="mapa" style={{ '--quantidade': p.partes.length }}>
        <b>Pistas</b>
        {p.partes.map((_, i) => (
          <button type="button" key={'ABC'[i]} aria-pressed={i === part} onClick={() => go(i)}>
            Parte {'ABC'[i]}
          </button>
        ))}
        {tracks.map((c) => [
          <div className="line" key={`label${c}`}>
            <button
              type="button"
              onClick={() => previewTrack(c)}
              aria-pressed={solo === c}
              aria-label={`Ouvir só ${canais[c]}`}
            >
              <Headphones size={18} />
            </button>
            <b>{canais[c]}</b>
          </div>,
          ...p.partes.map((b, i) => {
            const events = b.notes.filter((n) => n.track === c)
            return (
              <button
                type="button"
                className="pattern"
                key={canais[c] + 'ABC'[i]}
                aria-label={`${canais[c]} da parte ${'ABC'[i]}`}
                onClick={() => {
                  go(i)
                  C(c)
                }}
              >
                {events.length ? (
                  <svg aria-hidden="true" viewBox="0 0 240 52" preserveAspectRatio="none">
                    {events.map((n) => (
                      <rect
                        key={n.id}
                        x={(n.start / (3840 * b.bars)) * 240}
                        y={42 - (n.pitch % 12) * 3.4}
                        rx="2"
                        height="6"
                        width={Math.max(4, (n.duration / (3840 * b.bars)) * 240 - 2)}
                        fill={['#1b5cf3', '#c8246f', '#6d3bf5', '#0e7c86'][c]}
                      />
                    ))}
                  </svg>
                ) : (
                  <span>+</span>
                )}
              </button>
            )
          }),
        ])}
      </div>
    </div>
  )
}
