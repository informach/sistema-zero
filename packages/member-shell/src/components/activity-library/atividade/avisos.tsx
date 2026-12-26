'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { FamiliaDaCasa } from '@sistemazero/ui/kids'
import { ArrowRight, DoorOpen, Eye, Play } from 'lucide-react'
import { useState } from 'react'
import { AvisoDeFalha, Botao, BotaoComFigura, Janela } from '../../kids'
import { type AtividadeNaTela, ehJovem, VoltarDaAtividade } from './tela'

type Falta = ActivityPlayerView['missing'][number]

/** A pessoa pediu para concluir e ainda há uma parte por fazer: qual, e o caminho até ela. */
export function FaltaUmaParte({
  item,
  etapa,
  so,
  jovem,
  onIr,
  onFechar,
}: Readonly<{
  item: Falta
  /** "Jogar", "Testar", "Parte 2". */
  etapa: string
  /** É a única coisa que falta. */
  so: boolean
  jovem: boolean
  onIr: () => void
  onFechar: () => void
}>) {
  const guardado = jovem
    ? 'O que você construiu está guardado.'
    : 'O que você montou está guardado.'
  const [titulo, frase] = {
    playtest: jovem
      ? ['Falta testar uma vez', `Teste a versão mais recente. ${guardado}`]
      : [so ? 'Falta só jogar uma vez' : 'Falta jogar uma vez', guardado],
    authored_revision: ['Falta mudar do seu jeito', guardado],
    system_check: ['Falta conferir', guardado],
    learner_declaration: ['Falta contar como foi', guardado],
    interactive_response: [
      so ? 'Falta só uma parte' : 'Ainda faltam partes',
      'O que você já respondeu está guardado.',
    ],
    authorized_confirmation: [
      'Falta uma pessoa da equipe confirmar',
      'O que você fez está guardado. Depois que confirmarem, dá para concluir.',
    ],
  }[item.kind] as [string, string]
  return (
    <Janela
      pose="thinking"
      titulo={titulo}
      frase={frase}
      ouvir={[`${titulo}.`, frase]}
      onFechar={onFechar}
      acoes={(fechar) =>
        item.kind === 'authorized_confirmation' ? (
          <Botao papel="seguir" onClick={fechar}>
            Entendi
          </Botao>
        ) : (
          <Botao
            papel="seguir"
            grande
            icone={item.kind === 'playtest' ? Play : ArrowRight}
            iconeNoFim={item.kind !== 'playtest'}
            onClick={onIr}
          >
            {etapa}
          </Botao>
        )
      }
    />
  )
}

/** O fim da atividade: a cena do prêmio até o Inventor; depois, o Zappy festejando. */
export function FimDaAtividade({
  naTela,
  comProjeto,
  onVer,
}: Readonly<{ naTela: AtividadeNaTela; comProjeto: boolean; onVer: () => void }>) {
  const jovem = ehJovem(naTela.faixa)
  const titulo = jovem ? 'Você concluiu esta atividade' : 'Você conseguiu!'
  const obra = jovem ? 'projeto' : 'jogo'
  const frase = comProjeto
    ? `O seu ${obra} continua guardado.`
    : 'As suas respostas continuam guardadas.'
  return (
    <Janela
      semX
      soPede
      pose="celebrating"
      figura={jovem ? undefined : <FamiliaDaCasa cena="premio" />}
      titulo={titulo}
      frase={frase}
      ouvir={[titulo, frase]}
      onFechar={onVer}
      acoes={
        <>
          <VoltarDaAtividade naTela={naTela} grande />
          {/mapa/i.test(naTela.voltar.label) ? null : (
            <Botao papel="outro" icone={Eye} onClick={onVer}>
              {comProjeto ? `Ver meu ${obra}` : 'Ver minhas respostas'}
            </Botao>
          )}
        </>
      }
    />
  )
}

export function RecomecarDoZero({
  ocupado,
  onFicar,
  onRecomecar,
}: Readonly<{ ocupado: boolean; onFicar: () => void; onRecomecar: () => void }>) {
  const titulo = 'Quer começar tudo de novo?'
  const frase = 'Você volta para o começo. O que já fez continua guardado.'
  return (
    <Janela
      pose="speaking"
      titulo={titulo}
      frase={frase}
      ouvir={[titulo, frase]}
      presa={ocupado}
      onFechar={onFicar}
      acoes={(fechar) => (
        <>
          <Botao papel="seguir" grande icone={Play} disabled={ocupado} onClick={fechar}>
            Continuar o meu
          </Botao>
          <BotaoComFigura acao="recomecar" grande disabled={ocupado} onClick={onRecomecar} />
        </>
      )}
    />
  )
}

/** O Voltar com uma resposta que não chegou a ser guardada. */
export function SairSemGuardar({
  onTentar,
  onSair,
  onFicar,
}: Readonly<{ onTentar: () => void; onSair: () => void; onFicar: () => void }>) {
  const titulo = 'A sua resposta ainda não foi guardada'
  const frase = 'Pode ser a internet.'
  return (
    <Janela
      pose="thinking"
      titulo={titulo}
      frase={frase}
      ouvir={[`${titulo}.`, frase]}
      onFechar={onFicar}
      acoes={
        <>
          <Botao papel="denovo" onClick={onTentar}>
            Tentar de novo
          </Botao>
          <Botao papel="outro" icone={DoorOpen} onClick={onSair}>
            Sair assim mesmo
          </Botao>
        </>
      }
    />
  )
}

/** A mesma atividade andou em outro aparelho ou em outra aba. */
export function MudouEmOutroLugar({
  frase = 'O que você fez lá está guardado. Vamos seguir de lá?',
  ocupado,
  onSeguir,
}: Readonly<{
  frase?: string
  ocupado: boolean
  /** Lê de novo o que está guardado. `false`: não deu, e a janela continua. */
  onSeguir: () => Promise<boolean>
}>) {
  const [falhou, setFalhou] = useState(false)
  const titulo = 'Você mexeu em outro lugar'
  return (
    <Janela
      semX
      soPede
      pose="happy"
      titulo={titulo}
      frase={frase}
      ouvir={[`${titulo}.`, frase]}
      onFechar={() => {}}
      acoes={
        <Botao
          papel="seguir"
          icone={ArrowRight}
          ocupado={ocupado && 'Abrindo'}
          onClick={async () => {
            setFalhou(false)
            if (!(await onSeguir())) setFalhou(true)
          }}
        >
          Seguir de lá
        </Botao>
      }
    >
      {falhou ? <AvisoDeFalha>Não abriu agora. Tente de novo.</AvisoDeFalha> : null}
    </Janela>
  )
}
