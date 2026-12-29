import type { MachineFile } from '@sistemazero/core/activity-games/simulador'
import { aoAlcance } from '@sistemazero/core/activity-games/simulador'
import { ArquivosEmFiguras, Comando, LugarVazio, PecaDoPc } from '@sistemazero/ui/kids/computador'
import { CheckCheck, Headphones, Send, Speaker, Users, Wifi, WifiOff } from 'lucide-react'
import { type ChangeEvent, type KeyboardEvent, useState } from 'react'
import { Campo, Desenho, desde, Interruptor, Ladrilho } from '../kids'
import { Janela, naTela, semInternet, type Tela } from './comum'
import { tocarSom } from './som'

/* ══ Ajustes ══ */
export function Ajustes(tela: Tela) {
  const { s, c, faixa, act } = tela
  const saida = s.values.saida
  const desligada = semInternet(s)
  // O som que se ouve na troca é o da missão: o canto do passarinho, a música da vila.
  const som = c.files.find((f) => f.kind === 'som')
  const nuvem = s.files.find((f) => f.folder === 'nuvem' && f.kind !== 'pasta')
  const escolher = (qual: 'Fones' | 'Caixas') => {
    if (act('saida', qual, qual === 'Fones' ? 'Só você ouve.' : 'A turma toda ouve.'))
      tocarSom(som?.art, qual)
  }
  const sons = (
    <div className="kz-saidas-de-som" role="group" aria-label="De onde sai o som">
      <PecaDoPc
        figura={<Ladrilho icone={Headphones} cor="roxo" />}
        nome="Fones"
        frase={faixa === 'faisca' ? undefined : 'Só você ouve'}
        escolhida={saida === 'Fones'}
        onClick={() => escolher('Fones')}
      />
      <PecaDoPc
        figura={<Ladrilho icone={Speaker} cor="laranja" />}
        nome="Caixa de som"
        frase={faixa === 'faisca' ? undefined : 'A turma toda ouve'}
        escolhida={saida === 'Caixas'}
        onClick={() => escolher('Caixas')}
      />
    </div>
  )
  const jovem = desde(faixa, 'construtor')
  // Até o Explorador é um assunto por vez: a internet só entra na missão que começa sem ela.
  if (!jovem && !c.offline)
    return (
      <Janela tela={tela}>
        <div className="kz-programa__centro">{sons}</div>
      </Janela>
    )
  return (
    <Janela tela={tela}>
      <div className="kz-ajustes-do-pc">
        <ul className="kz-lista">
          <Interruptor
            icone={desligada ? WifiOff : Wifi}
            cor={desligada ? 'cinza' : 'verde'}
            nome="Internet"
            frase={
              desligada
                ? `Desligada. O que está em Este PC continua abrindo.${
                    nuvem ? ` ${nuvem.name} está na Nuvem e espera a internet voltar.` : ''
                  }`
                : 'Ligada. A Nuvem, o Navegador e as Mensagens funcionam.'
            }
            ligado={!desligada}
            onMudar={(ligar) => act('net', ligar ? 'on' : 'off')}
          />
        </ul>
        {jovem ? (
          <div>
            <b className="kz-nome">De onde sai o som?</b>
            {sons}
          </div>
        ) : null}
      </div>
    </Janela>
  )
}

/* ══ Mensagens ══ */
export function Mensagens(tela: Tela) {
  const { c, s, faixa, act } = tela
  const v = s.values
  const recado = v['rascunho:Mensagens'] ?? ''
  const anexos = s.files.filter(
    (f) => f.kind !== 'pasta' && f.folder !== 'lixo' && (aoAlcance(s, f) || f.id === v.anexo),
  )
  const enviado = v.enviado ? s.files.find((f) => f.id === v.enviadoId) : undefined
  const igual = enviado && recado === v.enviado && v.anexo === v.enviadoId
  const lugar = (f: MachineFile) =>
    anexos.some((x) => x.id !== f.id && x.name === f.name)
      ? f.folder === 'nuvem'
        ? 'na Nuvem'
        : 'em Este PC'
      : undefined
  return (
    <Janela tela={tela}>
      <div className="kz-mensagem-do-pc">
        <div>
          <span className="kz-linha">
            <span className="kz-apoio">Para</span>
            <b className="kz-destino-do-pc">
              <Desenho icone={Users} />
              {c.mail?.to ?? 'Equipe da reserva'}
            </b>
          </span>
          {c.mail?.notes ? (
            <div className="kz-recados-prontos" role="group" aria-label="Recado">
              {c.mail.notes.map((t) => (
                <button
                  key={t}
                  type="button"
                  className="kz-resposta-do-pc"
                  aria-pressed={recado === t}
                  onClick={() => act('rascunho:Mensagens', t)}
                >
                  {t}
                </button>
              ))}
            </div>
          ) : (
            <Campo
              rotulo="Recado"
              linhas={desde(faixa, 'arquiteto') ? 3 : 4}
              maxLength={140}
              value={recado}
              placeholder="Escreva só sobre a missão"
              onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                act('rascunho:Mensagens', e.target.value)
              }
            />
          )}
        </div>
        <div>
          <b className="kz-nome">Anexo</b>
          {anexos.length ? (
            <ArquivosEmFiguras
              rotulo="Escolha o anexo"
              arquivos={anexos.map((f) => ({
                ...naTela(tela, f, [v.anexo ?? '']),
                nota: lugar(f) ?? f.note,
                novo: false,
              }))}
              onEscolher={(id) => act('anexo', id)}
            />
          ) : (
            <LugarVazio>Nenhum arquivo para anexar.</LugarVazio>
          )}
        </div>
      </div>
      <div className="kz-programa__pe" data-em-linha>
        {enviado && igual ? (
          <span role="status" className="kz-feito-do-pc">
            <Desenho icone={CheckCheck} traco={3} />
            Recado enviado com {enviado.name}
          </span>
        ) : (
          <span className="kz-apoio">É um treino: o recado fica só aqui.</span>
        )}
        <Comando
          icone={Send}
          disabled={!!igual}
          destaque={!!recado.trim() && !!v.anexo && !igual}
          onClick={() => act('enviar', recado, 'Recado de treino enviado.')}
        >
          Enviar
        </Comando>
      </div>
    </Janela>
  )
}

/* ══ Calculadora ══ */
const SINAIS: Record<string, string> = {
  ':': 'dividido por',
  x: 'vezes',
  '-': 'menos',
  '+': 'mais',
}
const DO_TECLADO: Record<string, string> = { '/': ':', '*': 'x', Enter: '=', '.': ',', Delete: 'C' }

/**
 * A conta escrita como se fala: "240 + 18". Com `%`, a segunda parte é uma porcentagem: 260 x 5%.
 * Fica fora do registro da missão, porque é rascunho.
 */
export function Calculadora(tela: Tela) {
  const [conta, mudar] = useState({ a: '', sinal: '', b: '' })
  const { a, sinal, b } = conta
  const valor = (t: string) => {
    const n = Number(t.replace('%', '').replace(',', '.'))
    return t.endsWith('%') ? n / 100 : n
  }
  const resolver = () => {
    const [x, y] = [valor(a), valor(b)]
    // "200 + 10%" é 200 e mais dez por cento de 200, como na calculadora de verdade.
    const parte = b.endsWith('%') && '+-'.includes(sinal) ? x * y : y
    const r = { '+': x + parte, '-': x - parte, x: x * parte, ':': x / parte }[sinal] ?? x
    return Number.isFinite(r) ? String(+r.toFixed(6)).replace('.', ',') : ''
  }
  const tocar = (t: string) => {
    if (t === 'C') return mudar({ a: '', sinal: '', b: '' })
    if (t === 'Backspace')
      return mudar(
        b
          ? { ...conta, b: b.slice(0, -1) }
          : sinal
            ? { ...conta, sinal: '' }
            : { ...conta, a: a.slice(0, -1) },
      )
    if (/^[0-9,%]$/.test(t)) {
      const qual = sinal ? 'b' : 'a'
      const antes = conta[qual]
      if (antes.length >= 10 || antes.endsWith('%') || (t === ',' && antes.includes(','))) return
      if (t === '%' && !antes) return
      return mudar({ ...conta, [qual]: t === ',' && !antes ? '0,' : antes + t })
    }
    if (!a) return
    if (!sinal || !b) return t === '=' ? undefined : mudar({ ...conta, sinal: t })
    const r = resolver()
    if (!r) {
      tela.dizer('Não dá para dividir por zero.')
      return
    }
    mudar({ a: r, sinal: t === '=' ? '' : t, b: '' })
  }
  const comPorcento = desde(tela.faixa, 'arquiteto')
  const teclas = [
    ...'789:456x123-',
    ...(comPorcento ? ['0', ',', '%', '+', 'C', '='] : ['C', '0', '=', '+']),
  ]
  return (
    <Janela tela={tela} estreita onAumentar={undefined}>
      <div
        className="kz-calculadora-do-pc"
        role="group"
        aria-label="Calculadora"
        onKeyDown={(e: KeyboardEvent) => {
          const t = DO_TECLADO[e.key] ?? (e.key === 'X' ? 'x' : e.key)
          // Enter numa tecla focada continua apertando a tecla.
          if (e.key === 'Enter' && e.target instanceof HTMLButtonElement) return
          if (e.ctrlKey || e.metaKey || !(teclas.includes(t) || t === 'Backspace')) return
          e.preventDefault()
          tocar(t)
        }}
      >
        <output aria-label="Conta" aria-live="polite">
          {[a || '0', sinal, b].filter(Boolean).join(' ')}
        </output>
        <div>
          {teclas.map((t) => (
            <button
              key={t}
              type="button"
              aria-label={t === 'C' ? 'Limpar' : t === '=' ? 'igual' : SINAIS[t]}
              data-numero={/[0-9,]/.test(t) || undefined}
              data-larga={(comPorcento && (t === 'C' || t === '=')) || undefined}
              onClick={() => tocar(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
    </Janela>
  )
}
