import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { Comando, cabeNoTecladoDaFaixa, RodadaDeDigitacao } from '@sistemazero/ui/kids/computador'
import { ArrowLeft, RotateCcw, Timer } from 'lucide-react'
import { useRef, useState } from 'react'
import { Balao, Campo } from '../../kids'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import type { Medida } from './digitacao/historico'
import { useRelogio } from './digitacao/use-relogio'

const modelos = [
  'A',
  'casa azul',
  'Olá, João!',
  'Caixa 4 + 5 = 9',
  'Se (x > 0), use A.',
  'Preço unitário: R$ 12,50.',
  'Revisar o orçamento até 30/09.',
]
export function Treinar({
  n,
  faixa,
  som,
  chave,
  ativo,
  voltar,
  onInicio,
  onResultado,
}: {
  n: number
  faixa: AgeBand
  som: (frequencia: number) => void
  chave: string
  ativo: boolean
  voltar: () => void
  onInicio?: () => void
  onResultado?: (medida: Medida) => void
}) {
  const [frase, definir] = useState(modelos[n]!),
    [digitado, escrever] = useState(''),
    [erros, registrar] = useState(''),
    [comTempo, medir] = useState(false),
    [meta, objetivo] = useState('90'),
    [velocidade, metaDeRitmo] = useState('')
  const metaValida = Number.isInteger(+meta) && +meta >= 1 && +meta <= 100
  const comMetaDeRitmo = comTempo && velocidade !== ''
  const ritmoValido = !comMetaDeRitmo || (Number.isInteger(+velocidade) && +velocidade > 0)
  const chaveRecorde = `${chave}:precisao`
  const [melhor, guardar] = useState(() => {
    try {
      return Number(localStorage.getItem(chaveRecorde)) || 0
    } catch {
      return 0
    }
  })
  const relogio = useRelogio(ativo, onInicio)
  const primeiras = useRef(new Map<number, boolean>())
  const entradas = useRef(new Set<'teclado' | 'tela'>())
  const [vez, reiniciar] = useState(0)
  const [troca, avisar] = useState('')
  const texto = n === 0 ? frase.toLowerCase() : frase
  const fim = !!frase && digitado === frase
  const pedido =
    troca || (fim ? 'Conseguiu!' : n === 0 ? 'Toque na letra igual.' : 'Digite o texto da folha.')
  const teclado = !!texto && cabeNoTecladoDaFaixa(faixa, texto)
  const precisao = Math.round((100 * digitado.length) / Math.max(1, digitado.length + erros.length))
  const [ppm, ritmo] = useState(0)
  function repetir(f: string) {
    relogio.zerar()
    primeiras.current.clear()
    entradas.current.clear()
    reiniciar((v) => v + 1)
    avisar('')
    definir(f)
    escrever('')
    registrar('')
    ritmo(0)
  }
  function tentar(s: string) {
    if (fim || !ativo || !frase) return
    relogio.iniciar()
    if (!frase.startsWith(s)) {
      registrar(erros + (frase[digitado.length] ?? ''))
      return
    }
    escrever(s)
    if (s === frase) concluir(erros)
  }
  function concluir(falhas: string, toques?: number) {
    escrever(frase)
    registrar(falhas)
    const atual = Math.round((100 * frase.length) / (frase.length + falhas.length))
    const tempo = relogio.medir()
    const modo = !teclado
      ? 'campo'
      : entradas.current.size === 1
        ? [...entradas.current][0]!
        : 'mista'
    const velocidade =
      frase.length >= 30 && tempo.tempoMs >= 15000 && !tempo.interrompida && modo !== 'mista'
        ? Math.round((12000 * frase.length) / tempo.tempoMs)
        : 0
    ritmo(velocidade)
    // Guarde apenas contagens por tecla, sem o texto livre ou a ordem dos erros.
    const porTecla: Medida['erros'] = {}
    if (teclado) {
      for (const tecla of [...falhas].sort()) {
        if (tecla !== ' ') porTecla[tecla] = Math.min(500, (porTecla[tecla] ?? 0) + 1)
      }
    }
    onResultado?.({
      ...tempo,
      entrada: modo,
      alvos: frase.length,
      dePrimeira: teclado ? [...primeiras.current.values()].filter(Boolean).length : null,
      ...(toques === undefined ? {} : { toques: Math.min(10000, toques) }),
      ...(comTempo && velocidade ? { ritmo: velocidade } : {}),
      erros: porTecla,
      comDica: false,
    })
    if (atual > melhor) {
      guardar(atual)
      try {
        localStorage.setItem(chaveRecorde, String(atual))
      } catch {
        /* Prática sem armazenamento. */
      }
    }
  }
  return (
    <div className="kz-pc-projeto">
      <div className="kz-pc-linha">
        <Comando icone={ArrowLeft} onClick={voltar}>
          Voltar ao treino
        </Comando>
        {frase && <ZappyOuvirButton key={frase} textoLivre textos={[frase]} rotulo="Ouvir texto" />}
        {n >= 3 && (
          <Comando icone={Timer} ligado={comTempo} onClick={() => medir(!comTempo)}>
            Medir ritmo
          </Comando>
        )}
      </div>
      {n >= 3 && (
        <Campo
          rotulo="Seu texto para praticar"
          value={frase}
          maxLength={300}
          onChange={(e) => repetir(e.target.value)}
        />
      )}
      {n >= 5 && (
        <div className="kz-pc-linha">
          <Campo
            rotulo="Meta de precisão (%)"
            type="number"
            min={1}
            max={100}
            value={meta}
            onChange={(e) => objetivo(e.target.value)}
          />
          {comTempo && (
            <Campo
              rotulo="Meta de ritmo (palavras por minuto)"
              type="number"
              min={1}
              placeholder="Opcional"
              value={velocidade}
              onChange={(e) => metaDeRitmo(e.target.value)}
            />
          )}
          {!metaValida && <small>Escolha um número inteiro de 1 a 100 para a precisão.</small>}
          {!ritmoValido && (
            <small>Use um número inteiro positivo ou deixe a meta de ritmo em branco.</small>
          )}
        </div>
      )}
      {teclado ? (
        <>
          <Balao
            largo
            pose={fim ? 'celebrating' : troca ? 'thinking' : 'speaking'}
            ouvir={[pedido]}
          >
            {pedido}
          </Balao>
          <RodadaDeDigitacao
            key={vez}
            faixa={faixa}
            frase={texto}
            nivel={1}
            ativo={ativo}
            noPrograma
            mostrarRitmo={false}
            som={som}
            onPedido={() => {}}
            onResposta={(fala) => avisar(fala ? fala.join(' ') : '')}
            onTentativa={({ entrada, posicao, acertou }) => {
              relogio.iniciar()
              entradas.current.add(entrada)
              if (!primeiras.current.has(posicao)) primeiras.current.set(posicao, acertou)
            }}
            onFim={({ counts, hits, errors }) =>
              concluir(
                Object.entries(counts)
                  .map(([c, [, erros]]) => c.repeat(erros))
                  .join(''),
                hits + errors,
              )
            }
          />
        </>
      ) : (
        <>
          <p className="kz-pc-total">
            <strong>{digitado}</strong>
            <mark>{frase[digitado.length]}</mark>
            {frase.slice(digitado.length + 1)}
          </p>
          <Campo
            rotulo="Digite o texto acima"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={digitado}
            onPaste={(e) => e.preventDefault()}
            onChange={(e) => tentar(e.target.value)}
          />
        </>
      )}
      <output aria-live="polite">
        {!teclado && (fim ? 'Conseguiu! ' : erros ? 'Tente a tecla destacada. ' : '')}
        {n && digitado.length > 0
          ? `Precisão ${precisao}%. Melhor marca nesta faixa ${melhor}%.`
          : ''}
        {fim &&
          comTempo &&
          (ppm
            ? ` ${ppm} palavras por minuto.`
            : ' Use uma cópia de pelo menos 30 caracteres e 15 segundos para medir o ritmo.')}
        {n >= 5 &&
          fim &&
          metaValida &&
          ritmoValido &&
          (!comMetaDeRitmo || ppm > 0) &&
          (precisao >= +meta && (!comMetaDeRitmo || ppm >= +velocidade)
            ? ' Meta alcançada!'
            : ' Tente novamente no seu ritmo.')}
      </output>
      <div className="kz-pc-linha">
        <Comando
          icone={RotateCcw}
          onClick={() => repetir(n ? frase : 'AEIOU'[('AEIOU'.indexOf(frase) + 1) % 5]!)}
        >
          {n ? 'Recomeçar' : 'Outra letra'}
        </Comando>
        {n > 0 && erros && (
          <Comando
            icone={RotateCcw}
            onClick={() => repetir([...new Set(erros)].join(' ').repeat(2).slice(0, 100))}
          >
            Praticar teclas difíceis
          </Comando>
        )}
      </div>
    </div>
  )
}
