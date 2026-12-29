'use client'

import { Botao, Grade, Recado } from '@sistemazero/member-shell/components/kids'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import {
  type AcervoDoExplorador,
  type CriacaoDoAcervo,
  itensDaPagina,
  PaginaDoAcervo,
  somarAoAcervo,
} from '@/lib/acervo-explorador'
import { COM_INDICE_NA_CONTA, type RotaDoIndice } from '@/lib/ferramentas-do-criar'
import { NaoAbriu } from '../moldura/nao-abriu'
import { CartaoDaCriacao } from './cartao-da-criacao'
import { COM_CRIACOES, FERRAMENTA } from './ferramentas'
import {
  FaltouUmaParte,
  type FiltroDeFerramenta,
  FiltroPorFerramenta,
  VerMais,
} from './minhas-criacoes'

const PASSO = 6
const rotaDe = (id: FiltroDeFerramenta) =>
  COM_INDICE_NA_CONTA.find((item) => item.id === id)?.rota ?? null

/**
 * Minhas criações, inteiras: todas as ferramentas juntas, com o filtro. "Ver mais" mostra o que já
 * veio e, acabando, pede a próxima página à conta.
 */
export function TodasAsCriacoes({
  viewerId,
  inicial,
}: {
  viewerId: string
  inicial: AcervoDoExplorador
}) {
  const [itens, setItens] = useState(inicial.itens)
  const [cursores, setCursores] = useState(inicial.cursores)
  const [filtro, setFiltro] = useState<FiltroDeFerramenta>('todas')
  const [visiveis, setVisiveis] = useState(PASSO)
  const [ocupado, setOcupado] = useState(false)
  const [faltou, setFaltou] = useState(false)

  const escolhidos = filtro === 'todas' ? itens : itens.filter((item) => item.ferramenta === filtro)
  const faltaPedir = (Object.keys(cursores) as RotaDoIndice[]).filter(
    (rota) => filtro === 'todas' || rotaDe(filtro) === rota,
  )

  async function verMais() {
    if (ocupado) return
    setFaltou(false)
    if (escolhidos.length > visiveis) return setVisiveis((n) => n + PASSO)
    setOcupado(true)
    const respostas = await Promise.all(
      faltaPedir.map(async (rota) => {
        try {
          const resposta = await sessionFetch(
            `/api/plataforma/acervo/${rota}?cursor=${encodeURIComponent(cursores[rota] ?? '')}`,
            { headers: { 'x-sz-viewer': viewerId } },
          )
          if (!resposta.ok) return { rota, pagina: null }
          const pagina = PaginaDoAcervo.safeParse(await resposta.json())
          return { rota, pagina: pagina.success ? pagina.data : null }
        } catch {
          return { rota, pagina: null }
        }
      }),
    )
    let lista: readonly CriacaoDoAcervo[] = itens
    const proximos = { ...cursores }
    for (const { rota, pagina } of respostas) {
      if (!pagina) continue
      const id = COM_INDICE_NA_CONTA.find((item) => item.rota === rota)?.id
      const abre = itens.some((item) => item.ferramenta === id && item.href !== null)
      lista = somarAoAcervo(
        lista,
        itensDaPagina(rota, pagina, abre),
        pagina.restarted ? rota : undefined,
      )
      if (pagina.nextCursor) proximos[rota] = pagina.nextCursor
      else delete proximos[rota]
    }
    setItens([...lista])
    setCursores(proximos)
    setVisiveis((n) => n + PASSO)
    setFaltou(respostas.some((resposta) => !resposta.pagina))
    setOcupado(false)
  }

  if (!itens.length && !faltaPedir.length) {
    if (inicial.falhou)
      return (
        <NaoAbriu
          titulo="Suas criações não vieram agora"
          frase="Elas continuam guardadas."
          daPagina
        />
      )
    const titulo = 'Suas criações vão ficar aqui'
    const frase = 'Jogo, desenho, modelo, ideia ou música: tudo fica guardado.'
    return (
      <Recado
        daPagina
        pose="happy"
        titulo={titulo}
        ouvir={[`${titulo}.`, frase]}
        acoes={
          <Botao como={Link} papel="seguir" icone={Sparkles} href="/criar" prefetch={false}>
            Criar a primeira
          </Botao>
        }
      >
        {frase}
      </Recado>
    )
  }
  return (
    <>
      <FiltroPorFerramenta
        presentes={COM_CRIACOES}
        aberta={filtro}
        onAbrir={(id) => {
          setFiltro(id)
          setVisiveis(PASSO)
        }}
      />
      {inicial.falhou || faltou ? (
        <FaltouUmaParte tentarDeNovo={faltou ? () => void verMais() : undefined}>
          {faltou
            ? 'Não veio tudo agora. O que já apareceu continua aqui.'
            : 'Uma parte não veio agora. Ela continua guardada.'}
        </FaltouUmaParte>
      ) : null}
      {escolhidos.length ? (
        <Grade>
          {escolhidos.slice(0, visiveis).map((item) => (
            <li key={item.chave}>
              <CartaoDaCriacao
                criacao={{
                  kind: 'creation',
                  title: item.titulo,
                  href: item.href ?? '/criar',
                  description: '',
                  coverImageUrl: item.capa,
                  updatedAt: item.quando,
                  tool: item.ferramenta,
                }}
              />
            </li>
          ))}
        </Grade>
      ) : filtro !== 'todas' ? (
        <p className="kz-nome">Ainda não tem nada do {FERRAMENTA[filtro].nome} aqui.</p>
      ) : null}
      {escolhidos.length > visiveis || faltaPedir.length ? (
        <VerMais ocupado={ocupado && 'Buscando'} onClick={() => void verMais()} />
      ) : null}
    </>
  )
}
