'use client'

import { useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { filtroDeAcesso, ordemDosCursos } from './aprender-cursos'

type Campo = 'acesso' | 'ordem' | 'q'

// O catálogo já está na página. O Next acompanha replaceState sem buscar de novo
// os cursos, o progresso e as trilhas. Cada mudança lê a URL que o último toque gravou.
function atualizarEndereco(campo?: Campo, valor?: string) {
  const url = new URL(window.location.href)
  const params = url.searchParams
  if (params.get('aba') === 'minha-lista') {
    if (!params.has('acesso')) params.set('acesso', 'lista')
    params.delete('aba')
  }
  params.delete('nivel')
  if (!campo) {
    for (const chave of ['q', 'acesso', 'ordem']) params.delete(chave)
  } else if (!valor || (campo === 'ordem' && valor === 'recentes')) {
    params.delete(campo)
  } else {
    params.set(campo, valor)
  }
  window.history.replaceState(null, '', url)
}

export function useFiltrosDosCursos() {
  // Antes de o React assumir o formulário, o navegador pode mudar o texto
  // sem que a lista ou a URL recebam a edição.
  const [pronto, setPronto] = useState(false)
  useEffect(() => setPronto(true), [])
  const params = useSearchParams()
  const termo = params.get('q') ?? ''
  const [q, setQ] = useState(termo)
  // Uma navegação externa também pode mudar a busca. Durante a digitação,
  // descartar uma leitura do roteador que já ficou atrás do campo.
  useEffect(() => {
    if ((new URLSearchParams(window.location.search).get('q') ?? '') === termo) setQ(termo)
  }, [termo])

  return {
    pronto,
    q,
    acesso: filtroDeAcesso(params.get('acesso'), params.get('aba')),
    ordem: ordemDosCursos(params.get('ordem')),
    setFilter(campo: Campo, valor: string) {
      if (campo === 'q') setQ(valor)
      atualizarEndereco(campo, valor)
    },
    clearFilters() {
      setQ('')
      atualizarEndereco()
    },
  }
}
