import { Comando } from '@sistemazero/ui/kids/computador'
import { ArrowLeft, RotateCcw, Timer } from 'lucide-react'
import { useState } from 'react'
import { Campo } from '../../kids'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'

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
  chave,
  ativo,
  voltar,
}: {
  n: number
  chave: string
  ativo: boolean
  voltar: () => void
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
  const [inicio, iniciar] = useState(0)
  const chaveRecorde = chave + ':precisao'
  const [melhor, guardar] = useState(() => {
    try {
      return Number(localStorage.getItem(chaveRecorde)) || 0
    } catch {
      return 0
    }
  })
  const fim = !!frase && digitado === frase
  const precisao = Math.round((100 * digitado.length) / Math.max(1, digitado.length + erros.length))
  const [ppm, ritmo] = useState(0)
  function repetir(f: string) {
    definir(f)
    escrever('')
    registrar('')
    iniciar(0)
    ritmo(0)
  }
  function tentar(s: string) {
    if (fim || !ativo || !frase) return
    const agora = Date.now()
    if (!inicio) iniciar(agora)
    if (!frase.startsWith(s)) {
      registrar(erros + (frase[digitado.length] ?? ''))
      return
    }
    escrever(s)
    if (s === frase) {
      const atual = Math.round((100 * s.length) / (s.length + erros.length))
      ritmo(Math.round((12000 * s.length) / Math.max(1000, agora - (inicio || agora))))
      if (atual > melhor) {
        guardar(atual)
        try {
          localStorage.setItem(chaveRecorde, String(atual))
        } catch {
          /* Prática sem armazenamento. */
        }
      }
    }
  }
  return (
    <div className="kz-pc-painel">
      <div className="kz-pc-linha">
        <Comando icone={ArrowLeft} onClick={voltar}>
          Voltar ao treino
        </Comando>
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
      <div className="kz-pc-linha">
        <p className="kz-pc-total">
          <strong>{digitado}</strong>
          <mark>{frase[digitado.length]}</mark>
          {frase.slice(digitado.length + 1)}
        </p>
        {frase && <ZappyOuvirButton key={frase} textoLivre textos={[frase]} rotulo="Ouvir texto" />}
      </div>
      {n === 0 ? (
        <div className="kz-pc-linha">
          {Array.from('AEIOU').map((l) => (
            <Comando key={l} icone={ArrowLeft} destaque={l === frase} onClick={() => tentar(l)}>
              {l}
            </Comando>
          ))}
        </div>
      ) : (
        <Campo
          rotulo="Digite o texto acima"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          value={digitado}
          onPaste={(e) => e.preventDefault()}
          onChange={(e) => tentar(e.target.value)}
        />
      )}
      <output aria-live="polite">
        {fim ? 'Conseguiu! ' : erros ? 'Tente a tecla destacada. ' : ''}
        {n && digitado.length > 0
          ? `Precisão ${precisao}%. Melhor marca nesta faixa ${melhor}%.`
          : ''}
        {fim && comTempo && ` ${ppm} palavras por minuto.`}
        {n >= 5 &&
          fim &&
          metaValida &&
          ritmoValido &&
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
