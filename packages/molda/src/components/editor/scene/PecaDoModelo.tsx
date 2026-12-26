import { Ajuste } from '@sistemazero/ui/kids'
import { Eye, EyeOff, Lock, LockOpen, Minus, Pencil, Plus } from 'lucide-react'
import type { JSX, ReactNode } from 'react'

/** A peça escolhida, no alto da coluna: a cor dela, o nome (que o lápis muda) e onde ela está. */
export function PecaEscolhida({
  cor,
  nome,
  onde,
  children,
  mudarNome,
}: {
  /** A cor da peça; `null` sem nenhuma escolhida. */
  cor: string | null
  nome: string
  onde?: string | null
  /** Outras frases dela: "Em cima da lâmpada, centrada." */
  children?: ReactNode
  mudarNome?: {
    rotulo: string
    campo: string
    guardar: string
    aberto: boolean
    valor: string
    limite: number
    abrir(): void
    escrever(valor: string): void
    confirmar(): void
    desistir(): void
  }
}): JSX.Element {
  return (
    <div className="mld-peca">
      <span className="mld-peca__cor" style={{ background: cor ?? 'transparent' }} aria-hidden />
      {mudarNome?.aberto ? (
        <form
          className="mld-peca__nome"
          onSubmit={(event) => {
            event.preventDefault()
            mudarNome.confirmar()
          }}
        >
          <input
            type="text"
            name="pieceName"
            className="kz-campo__caixa"
            aria-label={mudarNome.campo}
            value={mudarNome.valor}
            maxLength={mudarNome.limite}
            // biome-ignore lint/a11y/noAutofocus: o campo abre pelo lápis, para escrever já
            autoFocus
            onChange={(event) => mudarNome.escrever(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return
              event.preventDefault()
              event.stopPropagation()
              mudarNome.desistir()
            }}
          />
          <Ajuste type="submit">{mudarNome.guardar}</Ajuste>
        </form>
      ) : (
        <div className="mld-peca__nome">
          <h2 className="kz-nome">{nome}</h2>
          {mudarNome ? (
            <Ajuste
              jeito="so-desenho"
              nome={mudarNome.rotulo}
              desenho={<Pencil aria-hidden />}
              onClick={mudarNome.abrir}
            />
          ) : null}
        </div>
      )}
      {onde ? <p className="mld-peca__onde kz-apoio">{onde}</p> : null}
      {children}
    </div>
  )
}

/** Uma medida que anda de pouco em pouco: a largura, a velocidade, quantas aulas. */
export function Passo({
  nome,
  desenho,
  valor,
  menos,
  mais,
  onMudar,
}: {
  nome?: string
  desenho?: ReactNode
  /** No meio dos dois botões. Quando a conta já está no `nome`, não se repete. */
  valor?: ReactNode
  /** O que o leitor de tela diz em cada botão. */
  menos: string
  mais: string
  onMudar(aumenta: boolean): void
}): JSX.Element {
  return (
    <div className="mld-passo">
      {desenho}
      {nome ? <span className="mld-passo__nome">{nome}</span> : null}
      <Ajuste
        jeito="so-desenho"
        nome={menos}
        desenho={<Minus aria-hidden />}
        onClick={() => onMudar(false)}
      />
      {valor === undefined ? null : <b>{valor}</b>}
      <Ajuste
        jeito="so-desenho"
        nome={mais}
        desenho={<Plus aria-hidden />}
        onClick={() => onMudar(true)}
      />
    </div>
  )
}

/** Uma linha da lista de partes: escolher, esconder e travar. */
export function LinhaDaParte({
  nome,
  cor,
  escolhida,
  dentro = false,
  escondida = false,
  travada = false,
  esconder,
  travar,
  onEscolher,
  children,
}: {
  nome: string
  /** O grupo não tem cor. */
  cor?: string
  escolhida: boolean
  /** Dentro de um grupo. */
  dentro?: boolean
  escondida?: boolean
  travada?: boolean
  esconder?: { rotulo: string; onClick(): void }
  travar?: { rotulo: string; onClick(): void }
  onEscolher(): void
  children?: ReactNode
}): JSX.Element {
  return (
    <div className="mld-parte" data-dentro={dentro || undefined} data-on={escolhida || undefined}>
      <button
        type="button"
        className="mld-parte__nome"
        aria-pressed={escolhida}
        data-escondida={escondida || undefined}
        onClick={onEscolher}
      >
        {cor ? <span className="mld-parte__cor" style={{ background: cor }} /> : null}
        <b>{nome}</b>
      </button>
      {children}
      {esconder ? (
        <button
          type="button"
          className="mld-parte__botao"
          aria-pressed={escondida}
          aria-label={esconder.rotulo}
          onClick={esconder.onClick}
        >
          {escondida ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
        </button>
      ) : null}
      {travar ? (
        <button
          type="button"
          className="mld-parte__botao"
          aria-pressed={travada}
          aria-label={travar.rotulo}
          onClick={travar.onClick}
        >
          {travada ? <Lock aria-hidden /> : <LockOpen aria-hidden />}
        </button>
      ) : null}
    </div>
  )
}
