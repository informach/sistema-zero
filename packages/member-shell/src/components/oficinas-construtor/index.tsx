'use client'
import type { PublicFaiscaGameActivity } from '@sistemazero/core/learning'
import { FlaskConical, X } from 'lucide-react'
import { type ReactElement, useId, useRef, useState } from 'react'

// A aula monta só o botão. A matéria escolhida carrega no primeiro uso da oficina.
type Oficina = { titulo: string; carregar: () => Promise<ReactElement> }

function selecionar(activity: PublicFaiscaGameActivity): Oficina | null {
  const c = activity.momentos[0]?.interaction.config
  switch (c?.mechanic) {
    case 'aula_ct_computacao':
      switch (c.cena) {
        case 'viveiro':
          return {
            titulo: 'O robô do viveiro',
            carregar: () => import('./computacao').then(({ Viveiro }) => <Viveiro />),
          }
        case 'rega':
          return {
            titulo: 'Programe a rega',
            carregar: () => import('./computacao').then(({ Rega }) => <Rega />),
          }
        case 'bits':
          return {
            titulo: 'Desenho pelo rádio',
            carregar: () => import('./computacao').then(({ Radio }) => <Radio />),
          }
        case 'fontes':
          return {
            titulo: 'De onde veio a notícia?',
            carregar: () => import('./computacao').then(({ Fontes }) => <Fontes />),
          }
        case 'filtro':
          return {
            titulo: 'Boletim das aves',
            carregar: () => import('./computacao').then(({ Filtro }) => <Filtro />),
          }
      }
      break
    case 'aula_con_produtos':
      return {
        titulo: 'Invente uma multiplicação',
        carregar: () => import('./matematica').then(({ Inventar }) => <Inventar dividir={false} />),
      }
    case 'aula_con_divisao':
      return {
        titulo: 'Invente uma divisão',
        carregar: () => import('./matematica').then(({ Inventar }) => <Inventar dividir />),
      }
    case 'aula_con_balanca':
      return {
        titulo: 'O segredo da balança',
        carregar: () => import('./matematica').then(({ Balanca }) => <Balanca />),
      }
    case 'aula_con_caminhos':
      return {
        titulo: 'Dois caminhos até a estrela',
        carregar: () => import('./matematica').then(({ Caminhos }) => <Caminhos />),
      }
    case 'aula_con_ano': {
      const q = c.quadro
      if (q.tipo === 'dinheiro' && q.modo === 'repartir')
        return {
          titulo: 'Crie um problema com preços',
          carregar: () => import('./matematica').then(({ Inventar }) => <Inventar dividir moeda />),
        }
      if (q.tipo === 'desenhar' && q.pede === 'escala')
        return {
          titulo: 'O mistério do telhado',
          carregar: () => import('./matematica').then(({ Escala }) => <Escala />),
        }
      if (q.tipo === 'ano') {
        switch (q.quadro.tipo) {
          case 'tabela':
            return {
              titulo: 'Repórter dos livros',
              carregar: () => import('./matematica').then(({ Livros }) => <Livros />),
            }
          case 'reta':
            return {
              titulo: 'Estação do tempo',
              carregar: () => import('./dados').then(({ Estacao }) => <Estacao />),
            }
          case 'pesquisa':
            return {
              titulo: 'Pesquisa com a turma virtual',
              carregar: () => import('./dados').then(({ Pesquisa }) => <Pesquisa />),
            }
        }
      }
      break
    }
    case 'aula_ct_financas': {
      if (c.previsao || c.revisao || c.apoio) break
      if (c.cena === 9)
        return {
          titulo: 'Dois saldos lado a lado',
          carregar: () => import('./financas').then(({ Saldos }) => <Saldos />),
        }
      if (c.cena === 15)
        return {
          titulo: 'A tempo do passeio',
          carregar: () => import('./financas').then(({ Datas }) => <Datas />),
        }
      if (c.cena === 23)
        return {
          titulo: 'O placar da feira',
          carregar: () => import('./financas').then(({ Feira }) => <Feira />),
        }
      const i = [13, 17, 19, 21].indexOf(c.cena)
      const titulo = [
        'Preço ou taxa?',
        'A regra dos cartões',
        'Calendário da poupança',
        'Quem deve devolver?',
      ][i]
      if (titulo)
        return {
          titulo: titulo,
          carregar: () => import('./financas').then(({ Casos }) => <Casos indice={i} />),
        }
    }
  }
  return null
}

export function OficinaConstrutor({ activity }: { activity: PublicFaiscaGameActivity }) {
  const oficina = selecionar(activity)
  if (!oficina) return null
  return <Janela key={oficina.titulo + activity.momentos[0]?.interaction.prompt} {...oficina} />
}

// O treino vive ao lado da rodada. Abrir e voltar deixa as duas tentativas intactas.
function Janela({ titulo, carregar }: Oficina) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [conteudo, mostrar] = useState<ReactElement | 'abrindo' | 'erro' | null>(null)
  const id = useId()
  function preparar() {
    if (conteudo && conteudo !== 'erro') return
    mostrar('abrindo')
    void carregar().then(mostrar, () => mostrar('erro'))
  }
  return (
    <>
      <button
        type="button"
        className="oc-abrir"
        aria-haspopup="dialog"
        onClick={() => {
          preparar()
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
        <div className="oc-conteudo">
          {conteudo === 'abrindo' ? (
            <p role="status">Abrindo a oficina…</p>
          ) : conteudo === 'erro' ? (
            <>
              <p role="alert">
                Não deu para abrir a oficina agora. Você pode continuar a atividade.
              </p>
              <button type="button" onClick={preparar}>
                Tentar de novo
              </button>
            </>
          ) : (
            conteudo
          )}
        </div>
      </dialog>
    </>
  )
}
