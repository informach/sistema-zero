'use client'
import type { PublicFaiscaGameActivity } from '@sistemazero/core/learning'
import { FlaskConical, X } from 'lucide-react'
import { type ReactNode, useId, useRef, useState } from 'react'
import { Filtro, Fontes, Radio, Rega, Viveiro } from './computacao'
import { Estacao, Pesquisa } from './dados'
import { Casos, Datas, Feira, Saldos } from './financas'
import { Balanca, Caminhos, Escala, Inventar, Livros } from './matematica'

function selecionar(
  activity: PublicFaiscaGameActivity,
): { titulo: string; conteudo: ReactNode } | null {
  const c = activity.momentos[0]?.interaction.config
  switch (c?.mechanic) {
    case 'aula_ct_computacao':
      switch (c.cena) {
        case 'viveiro':
          return { titulo: 'O robô do viveiro', conteudo: <Viveiro /> }
        case 'rega':
          return { titulo: 'Programe a rega', conteudo: <Rega /> }
        case 'bits':
          return { titulo: 'Desenho pelo rádio', conteudo: <Radio /> }
        case 'fontes':
          return { titulo: 'De onde veio a notícia?', conteudo: <Fontes /> }
        case 'filtro':
          return { titulo: 'Boletim das aves', conteudo: <Filtro /> }
      }
      break
    case 'aula_con_produtos':
      return { titulo: 'Invente uma multiplicação', conteudo: <Inventar dividir={false} /> }
    case 'aula_con_divisao':
      return { titulo: 'Invente uma divisão', conteudo: <Inventar dividir /> }
    case 'aula_con_balanca':
      return { titulo: 'O segredo da balança', conteudo: <Balanca /> }
    case 'aula_con_caminhos':
      return { titulo: 'Dois caminhos até a estrela', conteudo: <Caminhos /> }
    case 'aula_con_ano': {
      const q = c.quadro
      if (q.tipo === 'dinheiro' && q.modo === 'repartir')
        return { titulo: 'Crie um problema com preços', conteudo: <Inventar dividir moeda /> }
      if (q.tipo === 'desenhar' && q.pede === 'escala')
        return { titulo: 'O mistério do telhado', conteudo: <Escala /> }
      if (q.tipo === 'ano') {
        switch (q.quadro.tipo) {
          case 'tabela':
            return { titulo: 'Repórter dos livros', conteudo: <Livros /> }
          case 'reta':
            return { titulo: 'Estação do tempo', conteudo: <Estacao /> }
          case 'pesquisa':
            return { titulo: 'Pesquisa com a turma virtual', conteudo: <Pesquisa /> }
        }
      }
      break
    }
    case 'aula_ct_financas': {
      if (c.previsao || c.revisao || c.apoio) break
      if (c.cena === 9) return { titulo: 'Dois saldos lado a lado', conteudo: <Saldos /> }
      if (c.cena === 15) return { titulo: 'A tempo do passeio', conteudo: <Datas /> }
      if (c.cena === 23) return { titulo: 'O placar da feira', conteudo: <Feira /> }
      const i = [13, 17, 19, 21].indexOf(c.cena)
      const titulo = [
        'Preço ou taxa?',
        'A regra dos cartões',
        'Calendário da poupança',
        'Quem deve devolver?',
      ][i]
      if (titulo) return { titulo: titulo, conteudo: <Casos indice={i} /> }
    }
  }
  return null
}

export function OficinaConstrutor({ activity }: { activity: PublicFaiscaGameActivity }) {
  const oficina = selecionar(activity)
  if (!oficina) return null
  const { titulo, conteudo } = oficina
  return (
    <Janela key={titulo + activity.momentos[0]?.interaction.prompt} titulo={titulo}>
      {conteudo}
    </Janela>
  )
}

// O treino vive ao lado da rodada. Abrir e voltar deixa as duas tentativas intactas.
function Janela({ titulo, children }: { titulo: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [iniciou, iniciar] = useState(false)
  const id = useId()
  return (
    <>
      <button
        type="button"
        className="oc-abrir"
        aria-haspopup="dialog"
        onClick={() => {
          iniciar(true)
          dialog.current?.showModal()
        }}
      >
        <FlaskConical aria-hidden />
        <span>Oficina · {titulo}</span>
        <small>Opcional</small>
      </button>
      <dialog ref={dialog} className="oc-janela" aria-labelledby={id}>
        <header>
          <h3 id={id}>{titulo}</h3>
          <button
            type="button"
            aria-label="Voltar à atividade"
            onClick={() => dialog.current?.close()}
          >
            <X aria-hidden />
          </button>
        </header>
        {iniciou && <div className="oc-conteudo">{children}</div>}
      </dialog>
    </>
  )
}
