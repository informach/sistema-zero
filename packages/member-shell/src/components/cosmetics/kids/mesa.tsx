'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { Check, Eye, Redo2 } from 'lucide-react'
import type { ComponentProps, KeyboardEventHandler, ReactNode } from 'react'
import {
  BarraDoEditor,
  Botao,
  BotaoComFigura,
  BotaoDeDesenho,
  Guardado,
  Janela,
  MesaDeMontar,
  Moedas,
  Selo,
  useChamarAdulto,
  Voltar,
} from '../../kids'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'

/** O que o personagem e o quarto do Kids têm igual: a barra, a compra e a falha de guardar. */

/** `prova`: há uma peça que custa moedas só experimentada. */
export type EstadoDaMesa = 'guardado' | 'guardando' | 'falhou' | 'prova'

interface UmPasso {
  fazer: () => void
  pode: boolean
}

export function MesaDoKids({
  faixa,
  titulo,
  ouvir,
  voltar,
  onVoltar,
  estado,
  onTentar,
  saldo,
  semLimite,
  desfazer,
  refazer,
  saindo,
  onPronto,
  ...mesa
}: {
  faixa: AgeBand
  titulo: string
  /** O que o Ouvir da barra diz. */
  ouvir: readonly string[]
  /** "Voltar para Meu espaço". */
  voltar: string
  onVoltar: () => void
  estado: EstadoDaMesa
  /** O botão de quando não guardou. */
  onTentar: () => void
  /** `null`: o número ainda não veio. */
  saldo: number | null
  semLimite: boolean
  desfazer: UmPasso
  /** Só no quarto, do Construtor em diante. */
  refazer?: UmPasso
  saindo: boolean
  onPronto: () => void
} & Omit<ComponentProps<typeof MesaDeMontar>, 'barra' | 'titulo' | 'moedas' | 'guardado'>) {
  const moedas = saldo === null ? null : <Moedas quantas={saldo} semLimite={semLimite} />
  const guardado =
    estado === 'prova' ? (
      <span role="status">
        <Selo tipo="premio" icone={Eye}>
          Só experimentando
        </Selo>
      </span>
    ) : (
      <Guardado estado={estado} onTentar={onTentar} />
    )
  const naFaisca = faixa === 'faisca'
  const voz = <ZappyOuvirButton textos={ouvir} compacto />
  return (
    <MesaDeMontar
      {...mesa}
      titulo={titulo}
      moedas={moedas}
      guardado={guardado}
      barra={
        <BarraDoEditor
          voltar={<Voltar como="button" rotulo={voltar} onClick={onVoltar} />}
          nome={titulo}
          guardado={
            naFaisca ? (
              voz
            ) : (
              <>
                {guardado}
                {voz}
              </>
            )
          }
          fim={
            <Botao papel="terminar" ocupado={saindo && 'Guardando'} onClick={onPronto}>
              Pronto!
            </Botao>
          }
        >
          {moedas}
          {naFaisca ? <span className="kz-editor__guardado">{guardado}</span> : null}
          <BotaoComFigura acao="desfazer" disabled={!desfazer.pode} onClick={desfazer.fazer} />
          {refazer ? (
            <BotaoDeDesenho
              rotulo="Refazer"
              icone={Redo2}
              disabled={!refazer.pode}
              onClick={refazer.fazer}
            />
          ) : null}
        </BarraDoEditor>
      }
    />
  )
}

/** A tela antes de abrir, ou quando não abriu: só o Voltar, o nome e o recado no meio. */
export function MesaFechada({
  montando,
  titulo,
  voltar,
  onVoltar,
  onKeyDown,
  children,
}: {
  /** O mesmo da mesa aberta: dá a altura da tela a cada lugar. */
  montando: 'personagem' | 'quarto'
  titulo: string
  voltar?: string
  onVoltar?: () => void
  onKeyDown?: KeyboardEventHandler
  children: ReactNode
}) {
  return (
    <div className="kz-montar" data-montando={montando} data-fechada onKeyDown={onKeyDown}>
      <h1 className="kz-so-leitor">{titulo}</h1>
      <BarraDoEditor
        voltar={
          voltar && onVoltar ? (
            <Voltar como="button" rotulo={voltar} onClick={onVoltar} />
          ) : undefined
        }
        nome={titulo}
      />
      <div className="kz-montar__meio">{children}</div>
    </div>
  )
}

/** Trocar moedas por uma peça: a conta pronta, com quanto a pessoa fica. */
export function JanelaDaCompra({
  faixa,
  pergunta,
  nome,
  custa,
  figura,
  preco,
  saldo,
  semLimite,
  ocupado,
  onQuero,
  onAula,
  onFechar,
}: {
  faixa: AgeBand
  /** "Quer esta blusa?" */
  pergunta: string
  /** O nome da peça, embaixo da pergunta, quando ela não o diz. */
  nome?: string
  /** "A blusa custa": o começo da conta de quando faltam moedas. */
  custa: string
  figura: ReactNode
  preco: number
  saldo: number
  semLimite: boolean
  ocupado: boolean
  onQuero: () => void
  /** Vai para as aulas. Sem ele (dentro do jogo), só dá para fechar. */
  onAula?: () => void
  onFechar: () => void
}) {
  const falta = semLimite ? 0 : Math.max(0, preco - saldo)
  if (falta)
    return (
      <Janela
        pose="thinking"
        titulo={falta === 1 ? 'Falta 1 moeda' : `Faltam ${falta} moedas`}
        frase={
          faixa === 'faisca'
            ? 'Faça uma aula e ganhe mais.'
            : `${custa} ${preco} e você tem ${saldo}. Cada aula feita dá 5.`
        }
        ouvir={['Ainda faltam moedas.', 'Faça uma aula e ganhe mais.']}
        onFechar={onFechar}
        acoes={(fechar) => (
          <>
            {onAula ? (
              <Botao papel="seguir" onClick={onAula}>
                Fazer uma aula
              </Botao>
            ) : null}
            <Botao papel="outro" onClick={fechar}>
              {onAula ? 'Agora não' : 'Entendi'}
            </Botao>
          </>
        )}
      />
    )
  return (
    <Janela
      titulo={pergunta}
      frase={nome}
      figura={figura}
      ouvir={[pergunta, 'Você troca moedas por essa peça.']}
      onFechar={onFechar}
      acoes={(fechar) => (
        <>
          <Botao papel="seguir" icone={Check} ocupado={ocupado && 'Um instante'} onClick={onQuero}>
            Quero!
          </Botao>
          <Botao papel="outro" disabled={ocupado} onClick={fechar}>
            Agora não
          </Botao>
        </>
      )}
    >
      <p className="kz-secao kz-preco">
        <Moedas quantas={preco} /> {preco === 1 ? 'moeda' : 'moedas'}
      </p>
      {semLimite ? null : (
        <p className="kz-janela__frase">
          Você tem {saldo} e fica com {saldo - preco}.
        </p>
      )}
    </Janela>
  )
}

/** Não guardou: a escolha continua na tela, e daqui dá para tentar de novo. */
export function JanelaNaoGuardou({
  faixa,
  titulo,
  motivo,
  onTentar,
  onFechar,
}: {
  faixa: AgeBand
  /** "Ainda não guardei o quarto". */
  titulo: string
  /** Quando dá para a pessoa resolver ali: "Uma peça não cabe onde está. Mude o lugar dela." */
  motivo?: string
  onTentar: () => void
  onFechar: () => void
}) {
  const chamar = useChamarAdulto()
  // Na Faísca o segundo botão chama um adulto; quem quer continuar fecha a janela no X.
  const chamarAdulto = faixa === 'faisca' ? chamar : undefined
  const frase =
    motivo ??
    (faixa === 'faisca'
      ? 'Ele continua aqui na tela.'
      : 'Ele continua assim nesta tela. Tente de novo antes de sair.')
  return (
    <Janela
      semX={!chamarAdulto}
      pose="thinking"
      titulo={titulo}
      frase={frase}
      ouvir={[`${titulo}.`, frase]}
      onFechar={onFechar}
      acoes={(fechar) => (
        <>
          <Botao papel="denovo" onClick={onTentar}>
            Tentar de novo
          </Botao>
          {chamarAdulto ? (
            chamarAdulto({})
          ) : (
            <Botao papel="outro" onClick={fechar}>
              Continuar aqui
            </Botao>
          )}
        </>
      )}
    />
  )
}
