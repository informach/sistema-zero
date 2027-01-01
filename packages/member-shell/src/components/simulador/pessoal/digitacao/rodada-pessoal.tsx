import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import {
  Comando,
  cabeNoTecladoDaFaixa,
  enterDaDigitacao,
  RodadaDeDigitacao,
} from '@sistemazero/ui/kids/computador'
import { ArrowLeft, ArrowRight, Keyboard, Lightbulb, RotateCcw, Timer, Type } from 'lucide-react'
import {
  type ChangeEvent,
  type ClipboardEvent,
  type CompositionEvent,
  useEffect,
  useRef,
  useState,
} from 'react'
import { Balao, Botao, Campo } from '../../../kids'
import { ZappyOuvirButton } from '../../../zappy-ouvir-button'
import type { Medida } from './historico'

type Props = {
  ativo: boolean
  faixa: AgeBand
  titulo: string
  texto: string
  dica: string
  nivel: number
  editar?: boolean
  som: (f: number) => void
  onFim: (medida: Medida) => void
  onVoltar: () => void
  onAvancar: () => void
  avancar: string
}

type Tentativa = Parameters<
  NonNullable<React.ComponentProps<typeof RodadaDeDigitacao>['onTentativa']>
>[0]

export function RodadaPessoal({
  ativo,
  faixa,
  titulo,
  texto,
  dica,
  nivel,
  editar,
  som,
  onFim,
  onVoltar,
  onAvancar,
  avancar,
}: Props) {
  const [usarCampo, mudarEntrada] = useState(!!editar || !cabeNoTecladoDaFaixa(faixa, texto))
  const [mostrarDica, ajudar] = useState(false)
  const [medirRitmo, medir] = useState(false)
  const [troca, responder] = useState('')
  const [resultado, terminar] = useState<Medida | null>(null)
  const [vez, repetir] = useState(0)
  const [digitado, escrever] = useState(editar ? rascunho(texto) : '')
  const primeiros = useRef(new Map<number, Tentativa>())
  const entradas = useRef(new Set<Tentativa['entrada']>())
  const medicao = useRef({ inicio: 0, comDica: false, interrompida: false })
  const terminou = useRef(false)
  const compondo = useRef(false)
  const botaoDeAvanco = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!ativo) {
      if (medicao.current.inicio) medicao.current.interrompida = true
      return
    }
    const verificar = () => {
      if (medicao.current.inicio && document.hidden) medicao.current.interrompida = true
    }
    document.addEventListener('visibilitychange', verificar)
    return () => {
      if (medicao.current.inicio) medicao.current.interrompida = true
      document.removeEventListener('visibilitychange', verificar)
    }
  }, [ativo])

  useEffect(() => {
    if (!resultado) return
    const botao = botaoDeAvanco.current
    botao?.focus({ preventScroll: true })
    botao?.scrollIntoView({ block: 'nearest' })
  }, [resultado])

  function reiniciar(campo = usarCampo) {
    terminou.current = false
    compondo.current = false
    medicao.current = { inicio: 0, comDica: mostrarDica, interrompida: false }
    primeiros.current.clear()
    entradas.current.clear()
    responder('')
    terminar(null)
    escrever(editar ? rascunho(texto) : '')
    mudarEntrada(campo)
    repetir((anterior) => anterior + 1)
  }

  function terminarRodada(medida: Medida) {
    if (terminou.current) return
    terminou.current = true
    responder('')
    terminar(medida)
    onFim(medida)
  }

  function tentar(tentativa: Tentativa) {
    if (!medicao.current.inicio) medicao.current.inicio = performance.now()
    if (!primeiros.current.has(tentativa.posicao))
      primeiros.current.set(tentativa.posicao, tentativa)
    entradas.current.add(tentativa.entrada)
  }

  function digitarNoCampo(valor: string) {
    if (!ativo || terminou.current) return
    escrever(valor)
    if (compondo.current) return
    const normal = valor.normalize('NFC')
    if ((faixa === 'faisca' ? normal.toLowerCase() : normal) !== texto) return
    terminarRodada({
      entrada: 'campo',
      alvos: texto.length,
      dePrimeira: null,
      erros: {},
      comDica: medicao.current.comDica,
    })
  }

  const numerosDaFaisca = faixa === 'faisca' && /^[123]+$/.test(texto)
  const pequeno = faixa === 'faisca' || faixa === 'explorador'
  const instrucoes = editar
    ? 'Ajuste o texto no campo até ficar igual ao modelo.'
    : numerosDaFaisca
      ? 'Agora apareceram os números. Toque no número igual ao da folha.'
      : pequeno
        ? 'Toque na tecla que aparece na folha.'
        : 'Digite o texto da folha.'
  const pedido = resultado
    ? pequeno
      ? 'Conseguiu! Vamos para a próxima?'
      : 'Rodada completa.'
    : instrucoes
  const precisao =
    resultado && resultado.dePrimeira !== null && resultado.alvos
      ? Math.round((100 * resultado.dePrimeira) / resultado.alvos)
      : null

  return (
    <>
      <Balao
        largo
        ouvir={[titulo, pedido, ...(mostrarDica ? [dica] : [])]}
        apoio={titulo}
        pose={resultado ? 'celebrating' : troca || mostrarDica ? 'thinking' : 'speaking'}
        resposta={
          mostrarDica && !resultado
            ? { tipo: 'dica', texto: dica }
            : troca
              ? { tipo: 'quase', texto: troca }
              : null
        }
      >
        {pedido}
      </Balao>

      <div className="kz-pc-projeto">
        <div className="kz-pc-linha">
          <Comando icone={ArrowLeft} onClick={onVoltar}>
            {resultado ? 'Voltar' : 'Pausar'}
          </Comando>
          {!resultado && (
            <>
              <Comando
                icone={Lightbulb}
                ligado={mostrarDica}
                onClick={() => {
                  if (!mostrarDica) medicao.current.comDica = true
                  ajudar(!mostrarDica)
                }}
              >
                Dica
              </Comando>
              {!pequeno && !usarCampo && texto.length >= 30 && (
                <Comando icone={Timer} ligado={medirRitmo} onClick={() => medir(!medirRitmo)}>
                  Medir ritmo
                </Comando>
              )}
              {!editar && cabeNoTecladoDaFaixa(faixa, texto) && (
                <Comando icone={usarCampo ? Keyboard : Type} onClick={() => reiniciar(!usarCampo)}>
                  {usarCampo ? 'Usar teclado da atividade' : 'Usar campo de texto'}
                </Comando>
              )}
            </>
          )}
          <ZappyOuvirButton textos={[texto]} rotulo="Ouvir texto" />
        </div>
        {usarCampo && (
          <>
            <p className="kz-pc-total">{texto}</p>
            <Campo
              linhas={texto.length > 55 ? 3 : 2}
              rotulo={editar ? 'Texto para corrigir' : 'Digite o texto da folha'}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              maxLength={texto.length + 60}
              value={digitado}
              disabled={!ativo || !!resultado}
              onPaste={(e: ClipboardEvent<HTMLTextAreaElement>) => e.preventDefault()}
              onCompositionStart={() => {
                compondo.current = true
              }}
              onCompositionEnd={(e: CompositionEvent<HTMLTextAreaElement>) => {
                compondo.current = false
                digitarNoCampo(e.currentTarget.value)
              }}
              onChange={(e: ChangeEvent<HTMLTextAreaElement>) => digitarNoCampo(e.target.value)}
            />
          </>
        )}
      </div>
      {!usarCampo && (
        <RodadaDeDigitacao
          key={vez}
          faixa={faixa}
          frase={texto}
          nivel={nivel}
          ativo={ativo && !resultado}
          noPrograma
          ajuda={mostrarDica}
          mostrarRitmo={false}
          som={som}
          onPedido={() => {}}
          onResposta={(fala) => responder(fala?.join(' ') ?? '')}
          onTentativa={tentar}
          onFim={({ chars, counts }) => {
            const tipo = entradas.current.size === 1 ? [...entradas.current][0]! : 'mista'
            const segundos = (performance.now() - medicao.current.inicio) / 1000
            const ritmo =
              medirRitmo &&
              texto.length >= 30 &&
              segundos >= 60 &&
              !medicao.current.interrompida &&
              tipo !== 'mista'
                ? Math.round((chars / 5) * (60 / segundos)) || undefined
                : undefined
            terminarRodada({
              entrada: tipo,
              alvos: chars,
              dePrimeira: [...primeiros.current.values()].filter((t) => t.acertou).length,
              erros: Object.fromEntries(
                Object.entries(counts)
                  .filter(([, [, trocas]]) => trocas > 0)
                  .map(([letra, [, trocas]]) => [letra, Math.min(500, trocas)]),
              ),
              ...(ritmo ? { ritmo } : {}),
              comDica: medicao.current.comDica,
            })
          }}
        />
      )}
      {resultado && (
        <div className="kz-pe-no-programa">
          {!pequeno && precisao !== null && (
            <span role="status">
              {precisao}% de primeira
              {resultado.ritmo ? ` · ${resultado.ritmo} palavras por minuto` : ''}
            </span>
          )}
          <Botao papel="denovo" icone={RotateCcw} onClick={() => reiniciar()}>
            Fazer de novo
          </Botao>
          <Botao
            {...enterDaDigitacao}
            ref={botaoDeAvanco}
            papel="seguir"
            icone={ArrowRight}
            onClick={onAvancar}
          >
            {avancar}
          </Botao>
        </div>
      )}
    </>
  )
}

function rascunho(texto: string) {
  const semAcentos = texto.normalize('NFD').replace(/\p{M}/gu, '')
  if (semAcentos !== texto) return semAcentos
  return texto[0]?.toLowerCase() !== texto[0]
    ? texto[0]?.toLowerCase() + texto.slice(1)
    : texto.slice(0, -1)
}
