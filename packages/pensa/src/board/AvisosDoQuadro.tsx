import { AvisoDaBarra, Botao } from '@sistemazero/ui/kids'
import { Dizer } from '@sistemazero/ui/kids/galeria'
import { Download } from 'lucide-react'
import type { usePensaBoard } from './usePensaBoard'

const NA_ABA = [
  'Guardado neste aparelho, nesta aba.',
  'Deixe a aba aberta. Quando a internet voltar, vou tentar guardar na sua conta.',
] as const

const SEM_REDE = [
  'Sem internet. Sua edição continua nesta janela.',
  'Mantenha o quadro aberto. Quando a internet voltar, vou tentar guardar na sua conta.',
] as const

const NAO_GUARDOU = [
  'Não consegui guardar.',
  'Seu quadro continua aberto. Tente de novo antes de sair.',
] as const

/** Embaixo da barra: a sessão que só olha, o que não foi guardado e o que acabou de não dar. */
export function AvisosDoQuadro({
  estado,
  soVer,
  aula,
  temporario = false,
  aviso,
  aoBaixar,
}: {
  estado: ReturnType<typeof usePensaBoard>
  soVer: boolean
  aula: boolean
  temporario?: boolean
  aviso: string
  aoBaixar: () => void
}) {
  // A gravação que falhou deixa o quadro por guardar; o resto do que dá errado já diz o que é.
  const naoGuardou = estado.error && estado.dirty
  const mensagem = estado.guardedInTab ? NA_ABA : estado.waitingForNetwork ? SEM_REDE : NAO_GUARDOU
  return (
    <>
      {soVer ? (
        <AvisoDaBarra
          estado="falta"
          titulo={
            aula
              ? 'Este quadro está em modo de visualização.'
              : 'A sessão de suporte permite somente consultar.'
          }
        />
      ) : null}
      {temporario && !aula && !soVer && !estado.error && !estado.dirty && !estado.busy ? (
        <AvisoDaBarra
          estado="aqui"
          titulo="Somente nesta prévia."
          acao={
            <Botao papel="outro" icone={Download} onClick={aoBaixar}>
              Baixar uma cópia
            </Botao>
          }
        >
          Este quadro não vai para a sua conta. Baixe uma cópia antes de sair.
        </AvisoDaBarra>
      ) : null}
      {estado.error ? (
        <AvisoDaBarra
          estado={estado.waitingForNetwork ? 'aqui' : 'falhou'}
          titulo={naoGuardou ? mensagem[0] : estado.error}
          ouvir={<Dizer frases={naoGuardou ? mensagem : [estado.error]} />}
          acao={
            <>
              <Botao papel="denovo" disabled={estado.busy} onClick={() => void estado.save()}>
                Tentar de novo
              </Botao>
              <Botao papel="outro" icone={Download} onClick={aoBaixar}>
                Baixar minha edição
              </Botao>
            </>
          }
        >
          {naoGuardou ? mensagem[1] : null}
        </AvisoDaBarra>
      ) : null}
      {aviso ? <AvisoDaBarra estado="falta" titulo={aviso} /> : null}
    </>
  )
}
