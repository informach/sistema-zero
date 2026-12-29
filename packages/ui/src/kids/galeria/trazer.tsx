'use client'

import { FolderOpen, Upload } from 'lucide-react'
import { useRef } from 'react'
import { Botao } from '../botao'
import { Janela } from '../janela'
import { Ladrilho } from '../ladrilho'
import { Dizer } from './partes'

/**
 * Escolher um arquivo do aparelho. O `campo` fica escondido na tela da ferramenta, e qualquer botão
 * chama `escolher`: é um campo só para todos os lugares que trazem arquivo.
 */
export function useEscolherArquivo({
  nome,
  rotulo,
  aceita,
  varios = false,
  onArquivo,
}: {
  nome: string
  rotulo: string
  /** Os tipos que servem: ".json,application/json". */
  aceita: string
  /** Um mapa vem com as imagens dele: dá para escolher tudo de uma vez. */
  varios?: boolean
  onArquivo: (arquivo: File, todos: readonly File[]) => void
}) {
  const ref = useRef<HTMLInputElement>(null)
  return {
    escolher: () => ref.current?.click(),
    campo: (
      <input
        ref={ref}
        type="file"
        hidden
        name={nome}
        aria-label={rotulo}
        accept={aceita}
        multiple={varios}
        onChange={({ target }) => {
          const todos = [...(target.files ?? [])]
          target.value = ''
          if (todos[0]) onArquivo(todos[0], todos)
        }}
      />
    ),
  }
}

/** Trazer uma criação de um arquivo, até o Explorador: soltar ou escolher, com um adulto. */
export function JanelaDeTrazer({
  titulo,
  frase,
  escolher,
  onArquivo,
  onFechar,
}: {
  titulo: string
  frase: string
  escolher: () => void
  onArquivo: (arquivo: File) => void
  onFechar: () => void
}) {
  return (
    <Janela
      titulo={titulo}
      frase={frase}
      ouvir={<Dizer frases={[titulo, frase]} />}
      onFechar={onFechar}
      acoes={(fechar) => (
        <Botao papel="outro" grande onClick={fechar}>
          Agora não
        </Botao>
      )}
    >
      <div
        className="kz-solte"
        onDragOver={(evento) => evento.preventDefault()}
        onDrop={(evento) => {
          evento.preventDefault()
          const arquivo = evento.dataTransfer.files[0]
          if (arquivo) onArquivo(arquivo)
        }}
      >
        <Ladrilho icone={Upload} cor="cinza" />
        <b className="kz-nome">Solte o arquivo aqui</b>
        <Botao papel="denovo" icone={FolderOpen} onClick={escolher}>
          Escolher o arquivo
        </Botao>
      </div>
    </Janela>
  )
}
