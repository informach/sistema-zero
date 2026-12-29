import { CampoComId, CampoDeListaComId } from '../campo'
import { LinhasDoAdulto } from '../jogo/fim'
import { InterruptorComId, Lista } from '../lista'
import { type EstadoDoOuvir, Ouvir } from '../ouvir'
import { Recolhivel } from '../recolhivel'
import type { CorDeFuncao } from '../regua'
import { type BotaoDoJogo, Cru, type DesenhoDoJogo, desenho, type Liga, UmBotao } from './botao'

/** O que cabe numa gaveta ou na carta do fim. O jogo escolhe os blocos; o desenho é sempre este. */
export type Bloco =
  | { titulo: string }
  | { texto: string; discreto?: boolean }
  /** Uma ideia por linha: "O que se aprende", "Como ajudar", "Para perguntar", "Na BNCC". */
  | {
      linhas: readonly { titulo: string; texto: string; icone: DesenhoDoJogo; cor: CorDeFuncao }[]
    }
  | {
      campo: { nome: string; rotulo: string; valor: string; liga?: Liga }
      ajuda?: string
      dica?: string
      ate?: number
      linhasDoCampo?: number
    }
  | {
      lista: { nome: string; rotulo: string; liga?: Liga }
      opcoes: readonly { valor: string; nome: string; escolhida?: boolean }[]
    }
  | { chave: { nome: string; rotulo: string; ligada: boolean; liga: Liga } }
  /** O que foi testado, cada um com o seu Retomar. */
  | { itens: readonly { titulo: string; texto?: string; botao?: BotaoDoJogo }[] }
  | { botoes: readonly BotaoDoJogo[] }
  | { ouvir: Liga; estado?: EstadoDoOuvir }
  | { recolhido: string; aberto?: boolean; dentro: readonly Bloco[] }
  /** O que só aquele jogo tem: o laboratório, uma tabela, um desenho. */
  | { cru: string }

function UmBloco({ bloco }: { bloco: Bloco }) {
  if ('titulo' in bloco) return <h3 className="kz-nome">{bloco.titulo}</h3>
  if ('texto' in bloco)
    return (
      <p className={bloco.discreto ? 'kz-apoio' : undefined}>
        <Cru html={bloco.texto} />
      </p>
    )
  if ('linhas' in bloco)
    return (
      <LinhasDoAdulto
        itens={bloco.linhas.map((linha) => ({
          ...linha,
          icone: desenho(linha.icone),
          texto: <Cru html={linha.texto} />,
        }))}
      />
    )
  if ('campo' in bloco)
    return (
      <CampoComId
        {...bloco.campo.liga}
        id={bloco.campo.nome}
        rotulo={bloco.campo.rotulo}
        ajuda={bloco.ajuda}
        placeholder={bloco.dica}
        maxLength={bloco.ate}
        linhas={bloco.linhasDoCampo ?? 3}
      >
        {bloco.campo.valor}
      </CampoComId>
    )
  if ('lista' in bloco)
    return (
      <CampoDeListaComId {...bloco.lista.liga} id={bloco.lista.nome} rotulo={bloco.lista.rotulo}>
        {bloco.opcoes.map(({ valor, nome, escolhida }) => (
          <option key={valor} value={valor} selected={escolhida}>
            {nome}
          </option>
        ))}
      </CampoDeListaComId>
    )
  if ('chave' in bloco)
    return (
      <Lista>
        <InterruptorComId
          id={bloco.chave.nome}
          nome={bloco.chave.rotulo}
          ligado={bloco.chave.ligada}
          liga={bloco.chave.liga}
        />
      </Lista>
    )
  if ('itens' in bloco)
    return (
      <ul className="kz-linhas-do-adulto">
        {bloco.itens.map(({ titulo, texto, botao }, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: dois testes podem ter o mesmo título
          <li key={i} data-com-botao={botao ? '' : undefined}>
            <span>
              <b className="kz-nome">
                <Cru html={titulo} />
              </b>
              {texto ? <Cru html={texto} /> : null}
            </span>
            {botao ? <UmBotao botao={botao} /> : null}
          </li>
        ))}
      </ul>
    )
  if ('botoes' in bloco)
    return (
      <div className="kz-linha">
        {bloco.botoes.map((botao) => (
          <UmBotao key={botao.nome} botao={botao} />
        ))}
      </div>
    )
  if ('ouvir' in bloco) return <Ouvir {...bloco.ouvir} estado={bloco.estado} />
  if ('recolhido' in bloco)
    return (
      <Recolhivel titulo={bloco.recolhido} emLinha aberto={bloco.aberto}>
        <Conteudo blocos={bloco.dentro} />
      </Recolhivel>
    )
  return <Cru html={bloco.cru} />
}

export const Conteudo = ({ blocos }: { blocos: readonly Bloco[] }) => (
  <>
    {blocos.map((bloco, i) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: a ordem dos blocos é a da tela
      <UmBloco key={i} bloco={bloco} />
    ))}
  </>
)
