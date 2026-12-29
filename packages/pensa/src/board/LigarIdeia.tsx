import type { PensaBoardDocument, PensaBoardNode } from '@sistemazero/core/pensa'
import {
  Botao,
  BotaoDeDesenho,
  Campo,
  Escolhas,
  Linha,
  Lista,
  PainelDaFerramenta,
  Pedaco,
} from '@sistemazero/ui/kids'
import { Check, Unlink } from 'lucide-react'
import { useState } from 'react'
import { freeBoardArt } from './faisca/model'
import { aparenciaDoRegistro, nomeDoRegistro } from './tipos-de-registro'

/** Uma ideia ligada a outra, com uma palavra no meio: "acontece na". */
export function LigarIdeia({
  node,
  document: doc,
  parada,
  aoLigar,
  aoDesligar,
  aoVoltar,
  onFechar,
}: {
  node: PensaBoardNode
  document: PensaBoardDocument
  parada: boolean
  aoLigar: (id: string, palavra: string) => void
  aoDesligar: (id: string) => void
  /** Volta para a ideia: "Agora não", e depois de ligar. */
  aoVoltar: () => void
  onFechar: () => void
}) {
  const [escolhida, setEscolhida] = useState<string | null>(null)
  const [palavra, setPalavra] = useState('')
  const art = freeBoardArt(doc)
  const nomeDe = (outro: PensaBoardNode) => nomeDoRegistro(outro, art.get(outro.id)?.name)
  const outras = doc.nodes.filter((outro) => outro.id !== node.id)
  const ligacoes = doc.links.flatMap((link) => {
    const outroId = link.from === node.id ? link.to : link.to === node.id ? link.from : undefined
    const outro = doc.nodes.find((item) => item.id === outroId)
    return outro ? [{ link, outro }] : []
  })
  return (
    <PainelDaFerramenta
      titulo="Ligar a outra ideia"
      onFechar={onFechar}
      pe={
        <>
          <Botao
            papel="projeto"
            icone={Check}
            cheio
            disabled={parada || !escolhida}
            onClick={() => {
              if (!escolhida) return
              aoLigar(escolhida, palavra.trim())
              aoVoltar()
            }}
          >
            Ligar ideias
          </Botao>
          <Botao papel="outro" cheio onClick={aoVoltar}>
            Agora não
          </Botao>
        </>
      }
    >
      <Lista>
        <Linha {...aparenciaDoRegistro(node)} nome={nomeDe(node)} />
      </Lista>
      {ligacoes.length ? (
        <Pedaco nome="Já está ligada">
          <Lista>
            {ligacoes.map(({ link, outro }) => (
              <Linha
                key={link.id}
                {...aparenciaDoRegistro(outro)}
                nome={nomeDe(outro)}
                frase={link.label || undefined}
                lado={
                  <BotaoDeDesenho
                    rotulo={`Desligar de ${nomeDe(outro)}`}
                    icone={Unlink}
                    menor
                    disabled={parada}
                    onClick={() => aoDesligar(link.id)}
                  />
                }
              />
            ))}
          </Lista>
        </Pedaco>
      ) : null}
      <Pedaco nome="Escolha uma ideia">
        {outras.length ? (
          <Escolhas
            rotulo="Escolha uma ideia"
            emLinha
            colunas={1}
            desligada={parada}
            escolhidas={escolhida ? [escolhida] : []}
            onEscolher={setEscolhida}
            opcoes={outras.map((outro) => {
              const { icone, cor } = aparenciaDoRegistro(outro)
              return { id: outro.id, texto: nomeDe(outro).slice(0, 60), figura: { icone, cor } }
            })}
          />
        ) : (
          <p className="kz-apoio">Faça mais uma ideia para ligar as duas.</p>
        )}
      </Pedaco>
      <Campo
        rotulo="O que liga as duas?"
        value={palavra}
        maxLength={120}
        disabled={parada}
        onChange={(e) => setPalavra(e.target.value)}
      />
    </PainelDaFerramenta>
  )
}

const SEM_GRUPO = 'sem-grupo'

/** Em que grupo a ideia fica. */
export function GrupoDaIdeia({
  node,
  document: doc,
  parada,
  aoEscolher,
  aoVoltar,
  onFechar,
}: {
  node: PensaBoardNode
  document: PensaBoardDocument
  parada: boolean
  aoEscolher: (grupo: string | null) => void
  aoVoltar: () => void
  onFechar: () => void
}) {
  const grupos = doc.nodes.filter((item) => item.kind === 'group')
  return (
    <PainelDaFerramenta titulo="Grupo" onFechar={onFechar}>
      {grupos.length ? (
        <Escolhas
          rotulo="Grupo"
          emLinha
          colunas={1}
          desligada={parada}
          escolhidas={[node.groupId ?? SEM_GRUPO]}
          onEscolher={(id) => {
            aoEscolher(id === SEM_GRUPO ? null : id)
            aoVoltar()
          }}
          opcoes={[
            ...grupos.map((grupo) => ({
              id: grupo.id,
              texto: grupo.text || 'Meu grupo',
              figura: { icone: aparenciaDoRegistro(grupo).icone, cor: 'teal' as const },
            })),
            {
              id: SEM_GRUPO,
              texto: 'Sem grupo',
              figura: { icone: aparenciaDoRegistro(node).icone, cor: 'cinza' as const },
            },
          ]}
        />
      ) : (
        <p className="kz-apoio">Faça um grupo para juntar as ideias nele.</p>
      )}
    </PainelDaFerramenta>
  )
}
