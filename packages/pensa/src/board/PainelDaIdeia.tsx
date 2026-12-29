import type { AgeBand } from '@sistemazero/core/age-bands'
import type { PensaBoardNode } from '@sistemazero/core/pensa'
import {
  Ajuste,
  Ajustes,
  Botao,
  Caixinha,
  Campo,
  Desenho,
  desde,
  PainelDaFerramenta,
  Pedaco,
  Recolhivel,
} from '@sistemazero/ui/kids'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Copy,
  ExternalLink,
  Folder,
  Sparkles,
  Trash2,
  Waypoints,
} from 'lucide-react'
import { type ReactNode, useEffect, useRef } from 'react'
import type { Rascunho } from './rascunho'
import { TIPOS, TIPOS_NA_ORDEM } from './tipos-de-registro'

const PASSO = 40
const LEVAR = [
  { nome: 'Esquerda', icone: ArrowLeft, x: -PASSO, y: 0 },
  { nome: 'Direita', icone: ArrowRight, x: PASSO, y: 0 },
  { nome: 'Acima', icone: ArrowUp, x: 0, y: -PASSO },
  { nome: 'Abaixo', icone: ArrowDown, x: 0, y: PASSO },
] as const

/** A ideia escolhida no quadro: o que está escrito nela e o que dá para fazer com ela. */
export function PainelDaIdeia({
  node,
  faixa,
  valor,
  porGuardar,
  naoServe,
  parada,
  soVer,
  nova,
  ouvir,
  falar,
  aoMudar,
  aoGuardar,
  aoResolver,
  aoLevar,
  aoLigar,
  aoAgrupar,
  aoCopiar,
  aoTirar,
  aoPedirAoZappy,
  onFechar,
}: {
  node: PensaBoardNode
  faixa: AgeBand
  valor: Rascunho
  /** O que está escrito ainda não foi para o quadro. */
  porGuardar: boolean
  naoServe: string | null
  /** Guardando: dá para escrever, e o resto espera. */
  parada: boolean
  soVer: boolean
  /** Acabou de nascer: já começa a escrever. */
  nova: boolean
  ouvir?: ReactNode
  /** Falar em vez de escrever, no Explorador. */
  falar?: ReactNode
  aoMudar: (mudanca: Partial<Rascunho>) => void
  aoGuardar: () => void
  aoResolver: (resolvida: boolean) => void
  aoLevar: (dx: number, dy: number) => void
  aoLigar: () => void
  aoAgrupar: () => void
  aoCopiar: () => void
  aoTirar: () => void
  aoPedirAoZappy?: () => void
  onFechar: () => void
}) {
  const jovem = desde(faixa, 'construtor')
  // Na Faísca quem escreve é o adulto: o texto fica guardado até ele abrir.
  const doAdulto = faixa === 'faisca'
  const campo = useRef<HTMLTextAreaElement>(null)
  const comecar = nova && !doAdulto
  useEffect(() => {
    if (comecar) campo.current?.focus()
  }, [comecar])
  const texto = (
    <>
      <Campo
        ref={campo}
        linhas={3}
        rotulo={node.kind === 'image' ? 'Descrição da imagem' : 'O que você está pensando?'}
        value={valor.text}
        maxLength={4000}
        disabled={soVer}
        onChange={(e) => aoMudar({ text: e.target.value })}
      />
      {(ouvir && !porGuardar) || falar ? (
        <div className="kz-linha">
          {porGuardar ? null : ouvir}
          {falar}
        </div>
      ) : null}
    </>
  )
  const tipo = (
    <>
      <Ajustes nome="Tipo de registro" escrito colunas={2} disabled={parada}>
        {TIPOS_NA_ORDEM.map((id) => (
          <Ajuste
            key={id}
            nome={TIPOS[id].nome}
            desenho={<Desenho icone={TIPOS[id].icone} traco={2.5} />}
            escolhido={valor.role === id}
            onClick={() => aoMudar({ role: id })}
          />
        ))}
      </Ajustes>
      {faixa === 'arquiteto' && node.role === 'question' && node.kind === 'text' ? (
        <Caixinha
          checked={node.resolved === true}
          disabled={parada}
          onChange={(e) => aoResolver(e.target.checked)}
        >
          Dúvida resolvida
        </Caixinha>
      ) : null}
      <div className="pz-lado-a-lado">
        <Campo
          rotulo="Etiquetas"
          ajuda="Separe com vírgula."
          value={valor.labels}
          maxLength={480}
          disabled={parada}
          onChange={(e) => aoMudar({ labels: e.target.value })}
        />
        <Campo
          rotulo="Referência (link)"
          type="url"
          placeholder="https://"
          value={valor.reference}
          maxLength={2000}
          disabled={parada}
          onChange={(e) => aoMudar({ reference: e.target.value })}
        />
      </div>
    </>
  )
  const levar = (
    <Ajustes nome={jovem ? 'Mover e organizar' : 'Levar'} escrito colunas={4} disabled={parada}>
      {LEVAR.map(({ nome, icone, x, y }) => (
        <Ajuste
          key={nome}
          nome={nome}
          jeito="so-desenho"
          desenho={<Desenho icone={icone} traco={2.5} />}
          onClick={() => aoLevar(x, y)}
        />
      ))}
    </Ajustes>
  )
  const mudar = (
    <Ajustes nome="Mudar esta ideia" escrito={!jovem} colunas={2} disabled={parada}>
      <Ajuste nome="Ligar" desenho={<Desenho icone={Waypoints} />} onClick={aoLigar} />
      <Ajuste
        nome={jovem ? 'Duplicar' : 'Copiar'}
        desenho={<Desenho icone={Copy} />}
        disabled={porGuardar}
        onClick={aoCopiar}
      />
      {node.kind === 'group' ? null : (
        <Ajuste nome="Grupo" desenho={<Desenho icone={Folder} />} onClick={aoAgrupar} />
      )}
      <Ajuste
        nome={jovem ? 'Remover' : 'Tirar'}
        tirar
        desenho={<Desenho icone={Trash2} />}
        disabled={porGuardar}
        onClick={aoTirar}
      />
    </Ajustes>
  )
  return (
    <PainelDaFerramenta
      titulo={node.kind === 'group' ? 'Seu grupo' : 'Sua ideia'}
      quieto={comecar}
      onFechar={onFechar}
      pe={
        soVer ? undefined : (
          <Botao papel="terminar" cheio disabled={parada} onClick={aoGuardar}>
            Guardar a ideia
          </Botao>
        )
      }
    >
      {doAdulto ? <Recolhivel titulo="Escrever (para um adulto)">{texto}</Recolhivel> : texto}
      {naoServe ? (
        <p role="alert" className="kz-campo__ajuda" data-erro="">
          {naoServe}
        </p>
      ) : null}
      {jovem ? tipo : null}
      {jovem ? levar : mudar}
      {jovem ? mudar : levar}
      {jovem ? null : (
        <Pedaco nome="Mais opções" abre>
          {tipo}
        </Pedaco>
      )}
      {node.reference ? (
        <Botao
          papel="outro"
          icone={ExternalLink}
          como="a"
          href={node.reference}
          target="_blank"
          rel="noopener noreferrer"
        >
          Abrir referência
        </Botao>
      ) : null}
      {aoPedirAoZappy ? (
        <Botao papel="outro" icone={Sparkles} disabled={parada} onClick={aoPedirAoZappy}>
          Pedir uma ideia ao Zappy
        </Botao>
      ) : null}
    </PainelDaFerramenta>
  )
}
