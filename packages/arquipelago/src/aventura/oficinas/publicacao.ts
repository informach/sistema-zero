import { emblemas, type Plano } from '../autoria'
import type { Estado, Pagina } from '../contratos'
import { locais } from '../expedicoes'
import { cuidadosDoBosque } from '../habitats'
import { animal, type Edicao, ordem } from './sessao'
export function publicacao(
  g: Pick<Estado, 'pets'>,
  pagina: (id: number) => Pagina,
  guardar: (p: Pagina) => boolean,
) {
  function rascunho(a: Edicao) {
    const p = pagina(a.id)
    if (a.visitante) return false
    const novo: Pagina = {
      ...p,
      recorde: a.recorde ?? p.recorde,
      visitas: a.visitas ?? p.visitas,
      rascunho: {
        faixa: a.faixa,
        pecas: emblemas(a.id, a.d),
        desvio: !!('ensaio' in a.d && a.d.ensaio),
      },
      obras: a.id === 10 ? { ...p.obras, rascunho: a.arte ?? undefined } : undefined,
      desenhos: { ...p.desenhos, rascunho: { ...a.d } },
    }
    if (!guardar(novo)) {
      a.recado = 'Não foi possível guardar. Seu desenho continua aberto.'
      return false
    }
    return true
  }
  function publicar(a: Edicao) {
    if (!a.concluido || a.visitante) return
    const p = pagina(a.id),
      d: Plano = { ...a.d },
      antes = g.pets
    if (animal(a.id) && d.protecao) d.manejo = cuidadosDoBosque[a.id - 12]![3]

    const assinatura = emblemas(a.id, d)
    const igual =
      p.obras?.atual === (a.arte ?? undefined) &&
      JSON.stringify(p.desenhos?.atual) === JSON.stringify(d)
    const novo: Pagina = {
      ...p,
      recorde: a.recorde ?? p.recorde,
      visitas: a.visitas ?? p.visitas,
      atual: assinatura,
      primeira: p.primeira ?? assinatura,
      anterior: igual ? p.anterior : p.atual,
      rascunho: undefined,
      obras:
        a.id === 10
          ? {
              atual: a.arte ?? undefined,
              primeira: p.primeira ? p.obras?.primeira : (a.arte ?? undefined),
              anterior: igual ? p.obras?.anterior : p.obras?.atual,
            }
          : undefined,
      desenhos: {
        primeira: p.primeira ? p.desenhos?.primeira : d,
        anterior: igual ? p.desenhos?.anterior : p.desenhos?.atual,
        atual: d,
      },
    }
    const bicho = ordem[a.id - 12]
    if (animal(a.id) && bicho !== undefined && !antes.includes(bicho)) g.pets = [...antes, bicho]
    let gravado = false
    try {
      gravado = guardar(novo)
    } finally {
      if (!gravado) g.pets = antes
    }
    if (gravado) {
      a.concluido = false
      a.revendo = true
      a.campo = false
      a.ensaioCampo = false
      a.recado =
        (animal(a.id) ? 'Descoberta no álbum. ' : 'Criação guardada. ') +
        (animal(a.id) && d.protecao
          ? cuidadosDoBosque[a.id - 12]![4] + '. Procure seu visitante na praça da Faísca.'
          : a.id === 1 && d.tracoIris
            ? 'As pegadas levam ao lago e à Festa das margens.'
            : ((
                {
                  0: 'Procure a curva do barquinho no Lago da Lua e no Vale.',
                  3: 'Sua fita mostra o vento do Mirante até o primeiro salto.',
                  9: 'As pedras mostram o caminho do parque até a torre.',
                  20: 'Veja a cobertura que cresceu na Vila Cogumelo.',
                } as Partial<Record<number, string>>
              )[a.id] ?? locais[a.id]!.resultado))
      a.mudou = false
    } else {
      a.recado = 'Seu desenho continua aberto. Confira o espaço no perfil.'
    }
  }
  return { rascunho, publicar }
}
