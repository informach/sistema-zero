import { useMemo } from 'react'
import type { App } from '../pessoal/catalogo'
import { type Arquivo, copia, type Disco, dependentes } from '../pessoal/modelo'
import Aplicativos from './main'
import { gravarItem, type Item, item, listar, tipos } from './modelo'

interface Props {
  app: App
  arquivo?: Arquivo
  disco: Disco
  abrir: (app: App, f?: Arquivo) => void
  registrar: (fn: (d: Disco) => Disco) => void
  ativo: boolean
  perfil: string
  situacao: string
  avisar: (t: string) => void
  fechar: () => void
  minimizar: () => void
  maximizar: () => void
  ampliado: boolean
  sincronizar: () => void
  posicoes: Map<string, number>
}

export default function Pessoal({
  app,
  arquivo,
  disco,
  abrir,
  registrar,
  ativo,
  perfil,
  situacao,
  avisar,
  fechar,
  minimizar,
  maximizar,
  ampliado,
  sincronizar,
  posicoes,
}: Props) {
  const files = useMemo(() => listar(disco), [disco])
  const doc =
    arquivo && !arquivo.lixo ? (files.find((f) => f.id === arquivo.id) ?? item(arquivo)) : null
  const write = (f: Item) => {
    const previo = disco.arquivos.find((a) => a.id === f.id)
    if (f.trash && previo && dependentes(previo, disco.arquivos).length) {
      avisar('Retire o vínculo nos outros documentos antes de enviar à Lixeira.')
      return false
    }
    registrar((d) => gravarItem(d, f))
  }
  function launch(index: number, f?: Item & { copyOf?: string }) {
    const nome = tipos[index]
    if (!nome) return
    if (!f || nome === 'Arquivos' || nome === 'Calculadora') {
      abrir(nome)
      return
    }
    const antes = disco.arquivos.find((a) => a.id === (f.copyOf ?? f.id))
    const destino = antes
      ? f.copyOf
        ? copia(antes, disco.arquivos)
        : antes
      : gravarItem(disco, f).arquivos[0]
    if (destino) abrir(nome, destino)
  }
  return (
    <Aplicativos
      app={tipos.findIndex((a) => a === app)}
      files={files}
      doc={doc}
      write={write}
      launch={launch}
      end={fechar}
      minimize={minimizar}
      maximize={maximizar}
      full={ampliado}
      active={ativo}
      profile={perfil}
      status={situacao}
      sync={sincronizar}
      positions={posicoes}
    />
  )
}
