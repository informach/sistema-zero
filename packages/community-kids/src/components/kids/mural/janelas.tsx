'use client'

import {
  Botao,
  Cartao,
  Festa,
  Foto,
  Janela,
  Ladrilho,
} from '@sistemazero/member-shell/components/kids'
import { ArrowLeft, Copy, Gamepad2, Image, Pencil, Play, Printer } from 'lucide-react'
import { toDataURL } from 'qrcode'
import { useEffect, useState } from 'react'
import type { JogoNoAr } from '@/lib/publicar-pedido'
import type { RemixLock } from '@/lib/remix-lock'
import type { HubThreadView } from '@/lib/types'
import { Rosto } from '../convivio/quem-fez'
import { useCrianca, useFaixa } from '../moldura/faixa'
import { Familia } from '../moldura/familia'
import { CopiarLink } from './copiar-link'

/** As janelas de um jogo do Mural: entrou, foi para a equipe, o cartão e a minha versão. */

/** Um adulto já tinha dito sim: não precisa pedir de novo. */
export function JanelaJaLiberado({ onFechar }: { onFechar: () => void }) {
  const titulo = 'Um adulto já liberou este jogo!'
  const frase = 'Agora é só tocar em Pôr no Mural.'
  return (
    <Janela
      pose="celebrating"
      titulo={titulo}
      frase={frase}
      ouvir={[titulo, frase]}
      onFechar={onFechar}
      acoes={(fechar) => <VoltarParaOMural onClick={fechar} />}
    />
  )
}

function VoltarParaOMural({ onClick }: { onClick: () => void }) {
  return (
    <Botao papel="seguir" icone={ArrowLeft} onClick={onClick}>
      Voltar para o Mural
    </Botao>
  )
}

const TODO_MUNDO = 'Agora todo mundo pode jogar o que você criou.'

/**
 * O jogo entrou no Mural: a festa, com o cartão e o endereço dele. Enquanto a equipe confere ainda
 * não há o que abrir, e a janela conta o que vem depois.
 */
export function JanelaNoAr({
  jogo,
  autor,
  onFechar,
  onVer,
}: {
  jogo: JogoNoAr
  autor: string | null
  onFechar: () => void
  onVer: () => void
}) {
  const crianca = useCrianca()
  const [cartao, setCartao] = useState(false)
  const { playUrl } = jogo
  if (!playUrl) return <FoiParaAEquipe onFechar={onFechar} />
  if (cartao)
    return (
      <CartaoDoJogo
        titulo={jogo.titulo}
        capa={jogo.capa}
        playUrl={playUrl}
        autor={autor}
        onFechar={() => setCartao(false)}
      />
    )
  const titulo = 'Seu jogo está no Mural!'
  return (
    <Festa
      cor="rosa"
      titulo={titulo}
      ouvir={[titulo, crianca ? 'Agora outras crianças podem jogar.' : TODO_MUNDO]}
      onFechar={onFechar}
      resumo={
        <Cartao solto className="w-full max-w-[23.75rem] p-2">
          <Foto src={jogo.capa} icone={Gamepad2} className="aspect-[16/10] w-full" />
        </Cartao>
      }
      acoes={() => (
        <>
          <Botao papel="seguir" icone={Image} onClick={onVer}>
            Ver no Mural
          </Botao>
          {crianca ? (
            <Botao papel="outro" icone={Image} onClick={() => setCartao(true)}>
              Fazer o cartão
            </Botao>
          ) : (
            <Botao
              como="a"
              papel="outro"
              icone={Play}
              href={playUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Jogar meu jogo
            </Botao>
          )}
          <CopiarLink titulo={jogo.titulo} playUrl={playUrl} />
        </>
      )}
    >
      {crianca ? `Agora outras crianças podem jogar “${jogo.titulo}”.` : TODO_MUNDO}
    </Festa>
  )
}

function FoiParaAEquipe({ onFechar }: { onFechar: () => void }) {
  const faixa = useFaixa()
  const titulo = 'Seu jogo foi para a equipe!'
  const frase = 'Ela olha cada jogo antes de ele aparecer no Mural. Não precisa mandar de novo.'
  return (
    <Janela
      figura={<Familia arte="recado" faixa={faixa} />}
      titulo={titulo}
      frase={frase}
      ouvir={[titulo, frase]}
      onFechar={onFechar}
      acoes={(fechar) => <VoltarParaOMural onClick={fechar} />}
    />
  )
}

/** O código que abre o jogo em outro aparelho. */
function useCodigo(playUrl: string) {
  const [codigo, setCodigo] = useState<{ url: string } | 'fazendo' | 'falhou'>('fazendo')
  useEffect(() => {
    let vivo = true
    toDataURL(new URL(playUrl, window.location.origin).href, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 480,
    })
      .then((url) => vivo && setCodigo({ url }))
      .catch(() => vivo && setCodigo('falhou'))
    return () => {
      vivo = false
    }
  }, [playUrl])
  return codigo
}

/**
 * O cartão com o código para outra pessoa jogar. "Imprimir" imprime só ele. Do Construtor em diante
 * ele serve para qualquer jogo do Mural, e por isso não leva o nome de ninguém.
 */
export function CartaoDoJogo({
  titulo,
  capa,
  playUrl,
  autor,
  onFechar,
}: {
  titulo: string
  capa: string | null
  playUrl: string
  autor: string | null
  onFechar: () => void
}) {
  const crianca = useCrianca()
  const codigo = useCodigo(playUrl)
  useEffect(() => {
    const limpar = () => {
      delete document.body.dataset.print
    }
    window.addEventListener('afterprint', limpar)
    return () => {
      window.removeEventListener('afterprint', limpar)
      limpar()
    }
  }, [])
  const nome = crianca ? 'O cartão do seu jogo' : 'Cartão do jogo'
  const convite = crianca
    ? 'Aponte a câmera para jogar.'
    : 'Aponte a câmera do celular para o código e jogue!'
  return (
    <Janela
      titulo={nome}
      ouvir={[`${nome}.`, convite]}
      onFechar={onFechar}
      acoes={(fechar) => (
        <>
          <Botao
            papel="outro"
            icone={Printer}
            disabled={typeof codigo === 'string'}
            onClick={() => {
              document.body.dataset.print = 'game-card'
              window.print()
            }}
          >
            Imprimir
          </Botao>
          <Botao papel="terminar" onClick={fechar}>
            Pronto!
          </Botao>
        </>
      )}
    >
      <Cartao solto className="game-card-print w-full max-w-[23.75rem] overflow-hidden text-start">
        <Foto src={capa} icone={Gamepad2} className="aspect-[16/10] w-full rounded-none" />
        <div className="flex items-center gap-4 p-4">
          <div className="min-w-0 flex-1">
            <p className="kz-secao m-0">{titulo}</p>
            {crianca && autor ? (
              <p className="m-0 mt-1 font-extrabold">Um jogo de {autor}</p>
            ) : null}
            <p className="kz-apoio m-0 mt-1">{convite}</p>
          </div>
          {typeof codigo === 'string' ? (
            <span
              role="status"
              className="kz-apoio grid size-28 flex-none place-items-center text-center"
            >
              {codigo === 'falhou' ? 'O código não apareceu agora.' : 'Desenhando o código'}
            </span>
          ) : (
            <img
              src={codigo.url}
              alt="Código para abrir o jogo"
              width={112}
              height={112}
              className="size-28 flex-none"
            />
          )}
        </div>
      </Cartao>
    </Janela>
  )
}

/** "Fazer a sua versão?": a cópia vai para o Estúdio e o nome de quem fez continua junto. */
export function JanelaDaVersao({
  thread,
  viewerId,
  autor,
  fazendo,
  onFazer,
  onFechar,
}: {
  thread: HubThreadView
  viewerId: string
  autor: string | null
  fazendo: boolean
  onFazer: () => void
  onFechar: () => void
}) {
  const titulo = 'Fazer a sua versão?'
  const quem = autor ?? 'quem fez'
  return (
    <Janela
      titulo={titulo}
      frase={`Você ganha uma cópia de “${thread.title}” para mudar. O jogo de ${quem} continua igual.`}
      ouvir={[
        titulo,
        'Você ganha uma cópia para mudar. O jogo de quem fez continua igual.',
        'O nome de quem fez aparece junto. Assim todo mundo sabe de onde veio a ideia.',
      ]}
      figura={
        <span className="relative">
          <Foto
            src={thread.coverImageUrl}
            icone={Gamepad2}
            className="aspect-[4/3] w-[calc(var(--fx-zappy)*1.8)]"
          />
          <Ladrilho icone={Pencil} cor="azul" className="absolute -right-3 -bottom-3" />
        </span>
      }
      onFechar={onFechar}
      presa={fazendo}
      acoes={(fechar) => (
        <>
          <Botao
            papel="seguir"
            icone={Copy}
            ocupado={fazendo && 'Fazendo a cópia'}
            onClick={onFazer}
          >
            Fazer a minha versão
          </Botao>
          <Botao papel="outro" disabled={fazendo} onClick={fechar}>
            Agora não
          </Botao>
        </>
      )}
    >
      <p className="m-0 flex items-center gap-3 rounded-(--fx-raio) bg-(--sz-ground-alt) p-3 text-start">
        {thread.isTeamGame ? null : <Rosto item={thread} viewerId={viewerId} />}
        <span>O nome de {quem} aparece junto. Assim todo mundo sabe de onde veio a ideia.</span>
      </p>
    </Janela>
  )
}

/** O jogo usa algo que ainda não chegou para a criança: ela pode jogar, a cópia espera. */
export function JanelaDaVersaoFechada({
  lock,
  playUrl,
  onFechar,
}: {
  lock: RemixLock
  playUrl: string
  onFechar: () => void
}) {
  const crianca = useCrianca()
  const titulo = lock.bandName ? 'Este jogo usa código' : 'Este jogo usa blocos novos'
  const frase = !lock.bandName
    ? 'Eles chegam nas suas trilhas. Jogar, você já pode!'
    : crianca
      ? `Mudar jogos com código chega na faixa ${lock.bandName}. Jogar, você já pode!`
      : `O código chega na faixa ${lock.bandName}. Você pode jogar e se inspirar nele à vontade!`
  return (
    <Janela
      pose="thinking"
      titulo={titulo}
      frase={frase}
      ouvir={[`${titulo}.`, frase]}
      onFechar={onFechar}
      acoes={(fechar) => (
        <>
          <Botao
            como="a"
            papel="seguir"
            icone={Play}
            href={playUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Jogar
          </Botao>
          <Botao papel="outro" onClick={fechar}>
            Ver outros jogos
          </Botao>
        </>
      )}
    />
  )
}
