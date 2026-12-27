import { Botao, Desenho, Figura, Janela, ZappyDaCasa } from '@sistemazero/ui/kids'
import { Dizer } from '@sistemazero/ui/kids/galeria'
import { Box, Check, Paintbrush } from 'lucide-react'
import type { JSX } from 'react'
import { createPortal } from 'react-dom'
import { FiguraDaGaveta } from './FiguraDaGaveta'
import { nomeFalado } from './useArrumacao'
import { type CenaTrazerProps, useTrazer } from './useTrazer'

/** A janela da Faísca. Tocar traz a criação. Segurar lê o nome na voz do aparelho. */
export function CenaTrazer(props: CenaTrazerProps): JSX.Element | null {
  const g = useTrazer(props)
  const { host, onClose } = props
  const icone = g.mesa ? Box : Paintbrush
  const janela = (
    <Janela
      titulo={g.titulo}
      largura={g.vazio ? 'comum' : 'larga'}
      ouvir={<Dizer frases={[g.titulo]} rotulo="Ouvir a pergunta" />}
      onFechar={onClose}
      aEsquerda
    >
      <div
        ref={g.painel}
        className="kz-trazer-criacao"
        data-sz-cena-gaveta={g.mesa ? 'molda' : g.filtro}
      >
        {g.erro ? <p role="alert">{g.erro}</p> : null}
        {g.lista.fase === 'carregando' ? (
          <p role="status">Carregando…</p>
        ) : g.lista.fase === 'erro' ? (
          <>
            <p role="alert">{g.fraseDoErro}</p>
            {g.lista.modulo ? (
              g.precisaGuardar ? (
                <p>Guarde o jogo antes de atualizar a página.</p>
              ) : (
                <Botao papel="outro" onClick={() => window.location.reload()}>
                  Atualizar a página
                </Botao>
              )
            ) : null}
            <Botao papel="denovo" onClick={g.recarregar}>
              Tentar de novo
            </Botao>
          </>
        ) : g.vazio ? (
          <>
            <Figura zappy>
              <ZappyDaCasa jeito="happy" />
            </Figura>
            <div className="kz-linha">
              <b className="kz-secao">{g.convite}</b>
              <Dizer frases={[g.convite]} />
            </div>
            {g.abrirEditor ? (
              <Botao
                papel="seguir"
                grande
                icone={icone}
                aria-label={g.novoNome}
                onClick={g.abrirEditor}
              >
                {g.mesa ? 'Modelar' : 'Desenhar'}
              </Botao>
            ) : null}
          </>
        ) : (
          <div className="kz-trazer-criacao__grade">
            {g.itens.map((item) => {
              const nome = nomeFalado(item.nome)
              const ocupado = g.trazendo === item.id
              return (
                <Botao
                  key={item.id}
                  papel="outro"
                  aria-label={nome}
                  aria-busy={ocupado || undefined}
                  disabled={g.trazendo !== null && !ocupado}
                  data-sz-cena-gaveta-item={item.id}
                  onClick={() => void g.trazer(item)}
                  {...g.segurar(item)}
                >
                  <span className="kz-trazer-criacao__figura">
                    <FiguraDaGaveta item={item} />
                    {g.estado(item) === 'no-jogo' ? <Desenho icone={Check} /> : null}
                  </span>
                  {ocupado ? 'Trazendo…' : nome}
                </Botao>
              )
            })}
            {g.abrirEditor ? (
              <Botao papel="outro" aria-label={g.novoNome} onClick={g.abrirEditor}>
                <span className="kz-trazer-criacao__figura">
                  <Desenho icone={icone} />
                </span>
                {g.mesa ? 'Modelar outro' : 'Desenhar outro'}
              </Botao>
            ) : null}
          </div>
        )}
      </div>
    </Janela>
  )
  return host ? createPortal(janela, host) : janela
}
