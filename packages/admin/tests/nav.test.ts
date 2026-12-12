import { describe, expect, test } from 'bun:test'
import { ChartColumnBig, Library, School } from 'lucide-react'
import {
  activeHref,
  CAIXA_TABS,
  COMUNIDADE_TABS,
  CURSOS_TABS,
  canAccessSection,
  FAIXAS_TABS,
  FAMILIAS_TABS,
  homeForRole,
  hrefFor,
  NAV_GROUPS,
  OFERTAS_TABS,
  ORIGEM_TABS,
  pathIsPlatformMixed,
  pathIsPlatformScoped,
  pathIsRoleRestricted,
  sectionForPath,
  TRANSICAO_TABS,
  visibleGroups,
  visibleTabs,
} from '../src/components/admin/nav'

const item = (label: string) => {
  const found = NAV_GROUPS.flatMap((group) => group.items).find((entry) => entry.label === label)
  if (!found) throw new Error(`item ${label} não está no menu`)
  return found
}

test('reversão nominal fica visível e acessível somente ao superadmin', () => {
  for (const role of ['superadmin', 'admin', 'staff', 'customer', 'professor']) {
    const allowed = role === 'superadmin'
    expect(canAccessSection(role, '/admin/juncoes')).toBe(allowed)
    expect(
      visibleGroups(role)
        .flatMap((group) => group.items)
        .some((entry) => entry.href === '/admin/juncoes'),
    ).toBe(allowed)
  }
})

test('revisão excepcional de responsáveis exige administração em toda a seção', () => {
  for (const role of ['superadmin', 'admin']) {
    expect(canAccessSection(role, '/admin/responsabilidades')).toBe(true)
    expect(
      visibleGroups(role)
        .flatMap((group) => group.items)
        .some((entry) => entry.href === '/admin/responsabilidades'),
    ).toBe(true)
  }
  for (const role of ['staff', 'customer', 'professor']) {
    expect(canAccessSection(role, '/admin/responsabilidades')).toBe(false)
    expect(
      visibleGroups(role)
        .flatMap((group) => group.items)
        .some((entry) => entry.href === '/admin/responsabilidades'),
    ).toBe(false)
  }
})

describe('nav — as cinco partes do menu (proposta de melhoria do admin, 03/12/2026)', () => {
  test('ordem das partes: dia a dia, pessoas, conteúdo, negócio e configuração', () => {
    expect(NAV_GROUPS.map((g) => g.id)).toEqual([
      'dia',
      'pessoas',
      'conteudo',
      'negocio',
      'configuracao',
    ])
    expect(NAV_GROUPS.map((g) => g.label)).toEqual([
      'Dia a dia',
      'Pessoas',
      'Conteúdo',
      'Negócio',
      'Configuração',
    ])
    // A primeira parte abre o menu sem título visível.
    expect(NAV_GROUPS.filter((g) => g.hideLabel).map((g) => g.id)).toEqual(['dia'])
  })

  test('os itens de cada parte, na ordem da proposta', () => {
    expect(NAV_GROUPS.map((g) => g.items.map((i) => i.label))).toEqual([
      ['Hoje', 'Caixa', 'Revisão da semana', 'Indicadores'],
      ['Famílias', 'Revisão de responsáveis', 'Reversão de junções', 'Escolas'],
      [
        'Publicação',
        'Faixas e trilhas',
        'Cursos',
        'Bibliotecas',
        'Oficinas',
        'Comunidade',
        'Como fazer',
        'Jogo',
      ],
      ['Vendas', 'Ofertas e preços', 'Origem das vendas', 'Custos de uso'],
      ['Equipe e filas', 'Fornecedores de IA', 'Políticas', 'Auditoria', 'Transição'],
    ])
  })

  test('nenhuma tela que saiu do menu ficou sem dono: cada uma acende o item que a juntou', () => {
    const casos: Array<[string, string]> = [
      ['/admin/hoje', '/admin/hoje'],
      ['/admin/professor/ao-vivo', '/admin/hoje'],
      ['/admin/professor/ao-vivo/s-1', '/admin/hoje'],
      ['/admin/caixa', '/admin/caixa'],
      ['/admin/professor/entregas', '/admin/caixa'],
      ['/admin/professor/lenda', '/admin/caixa'],
      ['/admin/professor/recados', '/admin/caixa'],
      ['/admin/atendimento', '/admin/caixa'],
      ['/admin/familias', '/admin/familias'],
      ['/admin/familias/f-1', '/admin/familias'],
      ['/admin/familias/conta/u-1', '/admin/familias'],
      ['/admin/membros', '/admin/familias'],
      ['/admin/membros/u-123', '/admin/familias'],
      ['/admin/membros/pais', '/admin/familias'],
      ['/admin/membros/ranking', '/admin/familias'],
      ['/admin/usuarios', '/admin/familias'],
      ['/admin/usuarios/remocao/u-1', '/admin/familias'],
      ['/admin/bolsas', '/admin/familias'],
      ['/admin/escolas', '/admin/escolas'],
      ['/admin/escolas/e-1', '/admin/escolas'],
      ['/admin/membros/cursos', '/admin/membros/cursos'],
      ['/admin/membros/cursos/c-1/aulas/a-1', '/admin/membros/cursos'],
      ['/admin/membros/analises', '/admin/membros/cursos'],
      ['/admin/mapa-de-habilidades', '/admin/membros/cursos'],
      ['/admin/conjuntos', '/admin/membros/cursos'],
      // Trilhas por faixa (U4): a Jornada saiu; o Tema do mês acende a Comunidade.
      ['/admin/professor/desafio', '/admin/comunidade/servidores'],
      ['/admin/comunidade/servidores/s-1', '/admin/comunidade/servidores'],
      ['/admin/comunidade/moderacao', '/admin/comunidade/servidores'],
      ['/admin/pagamentos/resumo', '/admin/pagamentos/resumo'],
      ['/admin/pagamentos/assinaturas', '/admin/pagamentos/resumo'],
      ['/admin/notas-fiscais', '/admin/pagamentos/resumo'],
      ['/admin/catalogo/cupons', '/admin/catalogo/ofertas'],
      ['/admin/catalogo/familias', '/admin/catalogo/ofertas'],
      ['/admin/embaixadores', '/admin/origem-das-vendas'],
      ['/admin/ia', '/admin/ia'],
      ['/admin/verificacao-de-idade', '/admin/autorizacoes'],
      ['/admin/responsabilidade-inicial', '/admin/autorizacoes'],
      ['/admin/membros/direitos', '/admin/historico-aprendizagem'],
      ['/admin/virada-das-criacoes', '/admin/historico-aprendizagem'],
      ['/admin/equipe', '/admin/equipe'],
      ['/admin/publicacao', '/admin/publicacao'],
      ['/admin/faixas', '/admin/faixas'],
      ['/admin/faixas/matriz', '/admin/faixas'],
      ['/admin/faixas/fora-de-trilha', '/admin/faixas'],
      ['/admin/faixas/recursos', '/admin/faixas'],
      ['/admin/faixas/cobertura', '/admin/faixas'],
      ['/admin/faixas/trilhas/nova', '/admin/faixas'],
      ['/admin/faixas/trilhas/t-1', '/admin/faixas'],
      ['/admin/duvidas', '/admin/caixa'],
    ]
    for (const [path, owner] of casos) expect([path, activeHref(path)]).toEqual([path, owner])
    // Prefixo por SEGMENTO: /admin/membrosxyz não casa /admin/membros.
    expect(activeHref('/admin/membrosxyz')).toBeNull()
    expect(activeHref('/fora-da-nav')).toBeNull()
  })

  test('sectionForPath: cada tela cai na parte do item dono', () => {
    expect(sectionForPath('/admin/professor/recados')).toBe('dia')
    expect(sectionForPath('/admin/membros/u-123')).toBe('pessoas')
    expect(sectionForPath('/admin/escolas/e-1')).toBe('pessoas')
    expect(sectionForPath('/admin/membros/cursos/c-1')).toBe('conteudo')
    expect(sectionForPath('/admin/comunidade/moderacao')).toBe('conteudo')
    expect(sectionForPath('/admin/notas-fiscais')).toBe('negocio')
    expect(sectionForPath('/admin/auditoria')).toBe('configuracao')
    expect(sectionForPath('/admin/membros/direitos')).toBe('configuracao')
    expect(sectionForPath('/fora-da-nav')).toBeNull()
  })

  test('trilhas por faixa (U4): a Jornada e as Maestrias saíram do menu e da Caixa', () => {
    const labels = NAV_GROUPS.flatMap((group) => group.items.map((entry) => entry.label))
    expect(labels.includes('Jornada')).toBe(false)
    expect(CAIXA_TABS.some((tab) => tab.href === '/admin/professor/maestrias')).toBe(false)
    expect(COMUNIDADE_TABS.map((tab) => tab.label)).toContain('Tema do mês')
    expect(sectionForPath('/admin/professor/jornada')).toBeNull()
  })

  test('lote FE: a tela antiga das trilhas saiu das abas de Cursos (as trilhas são da Matriz)', () => {
    expect(CURSOS_TABS.map((tab) => tab.label)).toEqual([
      'Cursos',
      'Mapa de habilidades',
      'Cenários 3D',
    ])
    const cursos = NAV_GROUPS.flatMap((group) => group.items).find(
      (entry) => entry.href === '/admin/membros/cursos',
    )
    expect(cursos?.alsoMatch?.includes('/admin/membros/trilhas')).toBe(false)
  })

  test('Hoje é a entrada de todo mundo', () => {
    expect(homeForRole('staff')).toBe('/admin/hoje')
    expect(homeForRole('admin')).toBe('/admin/hoje')
  })

  test('chips de contagem: a Caixa e a Comunidade (o que espera na Moderação)', () => {
    const withBadge = NAV_GROUPS.flatMap((g) => g.items)
      .filter((i) => i.badgeKey)
      .map((i) => [i.label, i.badgeKey])
    expect(withBadge).toEqual([
      ['Caixa', 'caixa'],
      ['Comunidade', 'moderacao'],
    ])
  })
})

describe('nav — papéis', () => {
  test('a equipe não vê Políticas nem Auditoria; vê Origem das vendas e Transição pelas abas abertas', () => {
    const staff = visibleGroups('staff').flatMap((g) => g.items.map((i) => i.label))
    expect(staff).not.toContain('Políticas')
    expect(staff).not.toContain('Auditoria')
    expect(staff).toContain('Origem das vendas')
    expect(staff).toContain('Transição')
    // A equipe vê Equipe e filas (e registra a própria ausência); o resto é da administração.
    expect(staff).toContain('Equipe e filas')
    const admin = visibleGroups('admin').flatMap((g) => g.items.map((i) => i.label))
    expect(admin).toContain('Políticas')
    expect(admin).toContain('Auditoria')
  })

  test('Origem e Histórico de aprendizagem continuam só da administração', () => {
    expect(pathIsRoleRestricted('/admin/origem-das-vendas')).toBe(true)
    expect(canAccessSection('staff', '/admin/origem-das-vendas')).toBe(false)
    expect(canAccessSection('admin', '/admin/origem-das-vendas')).toBe(true)
    expect(canAccessSection('staff', '/admin/embaixadores')).toBe(true)
    expect(pathIsRoleRestricted('/admin/embaixadores')).toBe(false)
    expect(pathIsRoleRestricted('/admin/historico-aprendizagem')).toBe(true)
    expect(canAccessSection('staff', '/admin/historico-aprendizagem')).toBe(false)
    expect(canAccessSection('admin', '/admin/historico-aprendizagem')).toBe(true)
    // Lote V7b-admin: a virada das criações é só da administração.
    expect(pathIsRoleRestricted('/admin/virada-das-criacoes')).toBe(true)
    expect(canAccessSection('staff', '/admin/virada-das-criacoes')).toBe(false)
    expect(canAccessSection('admin', '/admin/virada-das-criacoes')).toBe(true)
    expect(canAccessSection('superadmin', '/admin/virada-das-criacoes')).toBe(true)
    expect(canAccessSection('staff', '/admin/membros/direitos')).toBe(true)
  })

  test('Políticas e Auditoria restringem todas as telas que juntaram', () => {
    for (const path of [
      '/admin/autorizacoes',
      '/admin/verificacao-de-idade',
      '/admin/responsabilidade-inicial',
      '/admin/auditoria',
    ]) {
      expect(pathIsRoleRestricted(path)).toBe(true)
      expect(canAccessSection('staff', path)).toBe(false)
      expect(canAccessSection('superadmin', path)).toBe(true)
    }
    expect(canAccessSection('staff', '/admin/pagamentos/transacoes')).toBe(true)
    expect(pathIsRoleRestricted('/admin/membros')).toBe(false)
    // Path fora da nav é liberado (o gate binário do layout cobre).
    expect(canAccessSection('staff', '/admin/qualquer-coisa')).toBe(true)
  })

  test('quem não abre a primeira aba vai direto para a que pode abrir', () => {
    expect(hrefFor(item('Origem das vendas'), 'staff', 'kids')).toBe('/admin/embaixadores')
    expect(hrefFor(item('Origem das vendas'), 'admin', 'kids')).toBe('/admin/origem-das-vendas')
    expect(hrefFor(item('Transição'), 'staff', 'kids')).toBe('/admin/membros/direitos')
    expect(hrefFor(item('Transição'), 'admin', 'kids')).toBe('/admin/historico-aprendizagem')
  })
})

describe('nav — abas', () => {
  test('abas restritas a papel ou a público só aparecem para quem pode e no filtro certo', () => {
    expect(visibleTabs(ORIGEM_TABS, 'staff', 'kids').map((t) => t.label)).toEqual(['Campanhas'])
    expect(visibleTabs(ORIGEM_TABS, 'admin', 'kids').map((t) => t.label)).toEqual([
      'Origem',
      'Campanhas',
    ])
    expect(visibleTabs(FAMILIAS_TABS, 'staff', 'adult').map((t) => t.label)).not.toContain('Pais')
    expect(visibleTabs(FAMILIAS_TABS, 'staff', 'kids').map((t) => t.label)).toContain('Pais')
    // A tela de preços familiares mostra à equipe o próprio aviso; a aba fica para todos no Kids.
    expect(visibleTabs(OFERTAS_TABS, 'staff', 'kids').map((t) => t.label)).toContain(
      'Preços familiares',
    )
    expect(visibleTabs(OFERTAS_TABS, 'admin', 'adult').map((t) => t.label)).not.toContain(
      'Preços familiares',
    )
    expect(visibleTabs(TRANSICAO_TABS, 'staff', 'adult').map((t) => t.label)).toEqual(['Direitos'])
    expect(visibleTabs(TRANSICAO_TABS, 'admin', 'adult').map((t) => t.label)).toEqual([
      'Histórico de aprendizagem',
      'Direitos',
      'Virada das criações',
    ])
    expect(visibleTabs(CURSOS_TABS, 'staff', 'kids').map((t) => t.label)).not.toContain(
      'Cenários 3D',
    )
  })

  test('toda aba aponta para uma tela que acende o mesmo item do menu', () => {
    const grupos: Array<[readonly { href: string }[], string]> = [
      [FAMILIAS_TABS, '/admin/familias'],
      [ORIGEM_TABS, '/admin/origem-das-vendas'],
      [OFERTAS_TABS, '/admin/catalogo/ofertas'],
      [TRANSICAO_TABS, '/admin/historico-aprendizagem'],
    ]
    for (const [tabs, owner] of grupos) {
      for (const tab of tabs) expect([tab.href, activeHref(tab.href)]).toEqual([tab.href, owner])
    }
  })
})

describe('nav — filtro de público (Família × Kids)', () => {
  test('ensino e negócio seguem o filtro; infraestrutura e auditoria são das duas comunidades', () => {
    // O Hoje mostra as duas comunidades (Caixa, encontros e o dia de ontem).
    expect(pathIsPlatformScoped('/admin/hoje')).toBe(false)
    expect(pathIsPlatformScoped('/admin/professor/entregas')).toBe(true)
    expect(pathIsPlatformScoped('/admin/professor/recados')).toBe(true)
    // Encontros lê a agenda sem comunidade: mostra as duas (e as salas também).
    expect(pathIsPlatformScoped('/admin/professor/ao-vivo')).toBe(false)
    expect(pathIsPlatformScoped('/admin/professor/ao-vivo/s-1')).toBe(false)
    expect(pathIsPlatformScoped('/admin/comunidade/moderacao')).toBe(true)
    expect(pathIsPlatformScoped('/admin/membros')).toBe(true)
    expect(pathIsPlatformScoped('/admin/membros/ranking')).toBe(true)
    expect(pathIsPlatformScoped('/admin/mapa-de-habilidades')).toBe(true)
    // Os direitos são da Comunidade dos Criadores: o selo diz isso e o filtro some.
    expect(pathIsPlatformScoped('/admin/membros/direitos')).toBe(false)
    // O editor de um curso mostra a audiência REAL do curso e não muda com o filtro.
    expect(pathIsPlatformScoped('/admin/membros/cursos/c-1')).toBe(false)
    expect(pathIsPlatformScoped('/admin/oficinas')).toBe(true)
    expect(pathIsPlatformScoped('/admin/como-fazer/t-1')).toBe(true)
    expect(pathIsPlatformScoped('/admin/pagamentos/resumo')).toBe(true)
    expect(pathIsPlatformScoped('/admin/pagamentos/transacoes')).toBe(true)
    expect(pathIsPlatformScoped('/admin/catalogo/produtos')).toBe(true)
    expect(pathIsPlatformScoped('/admin/origem-das-vendas')).toBe(true)
    expect(pathIsPlatformScoped('/admin/usuarios')).toBe(false)
    expect(pathIsPlatformScoped('/admin/comunidade/servidores')).toBe(false)
    expect(pathIsPlatformScoped('/admin/auditoria')).toBe(false)
    expect(pathIsPlatformScoped('/admin/historico-aprendizagem')).toBe(false)
    expect(pathIsPlatformScoped('/admin/conjuntos')).toBe(false)
    expect(pathIsPlatformScoped('/admin/membrosxyz')).toBe(false)
  })

  test('Custos de uso é das duas comunidades, com o progresso do Pensa por público', () => {
    expect(pathIsPlatformScoped('/admin/ia')).toBe(false)
    expect(pathIsPlatformMixed('/admin/ia')).toBe(true)
    expect(pathIsPlatformMixed('/admin/auditoria')).toBe(false)
  })
})

describe('nav — conteúdo', () => {
  test('Faixas e trilhas: em Conteúdo, para a equipe toda, sem filtro de público', () => {
    const faixas = item('Faixas e trilhas')
    expect(faixas.icon).toBe(ChartColumnBig)
    expect(faixas.href).toBe('/admin/faixas')
    expect(faixas.roles).toBeUndefined()
    expect(faixas.teaching).toEqual({ href: '/admin/faixas/guia' })
    expect(sectionForPath('/admin/faixas/matriz')).toBe('conteudo')
    expect(pathIsRoleRestricted('/admin/faixas/trilhas/t-1')).toBe(false)
    expect(canAccessSection('staff', '/admin/faixas/recursos')).toBe(true)
    // O professor não abre (fica fora da lista de permitidos dele).
    expect(canAccessSection('professor', '/admin/faixas')).toBe(false)
    // Uma organização só para o Kids, o Família e o Escola.
    expect(pathIsPlatformScoped('/admin/faixas')).toBe(false)
    expect(pathIsPlatformScoped('/admin/faixas/trilhas/t-1')).toBe(false)
    expect(FAIXAS_TABS.map((tab) => [tab.label, tab.href])).toEqual([
      ['Faixas', '/admin/faixas'],
      ['Referencial pedagógico', '/admin/faixas/guia'],
      ['Matriz de trilhas', '/admin/faixas/matriz'],
      ['Atividades fora de trilha', '/admin/faixas/fora-de-trilha'],
      ['Recursos das ferramentas', '/admin/faixas/recursos'],
      ['Cobertura da BNCC', '/admin/faixas/cobertura'],
    ])
    expect(visibleTabs(FAIXAS_TABS, 'staff', 'kids')).toHaveLength(6)
  })

  test('Bibliotecas e Como fazer moram em Conteúdo e a equipe inteira vê', () => {
    expect(item('Bibliotecas').icon).toBe(Library)
    expect(sectionForPath('/admin/bibliotecas')).toBe('conteudo')
    expect(sectionForPath('/admin/como-fazer/3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f')).toBe(
      'conteudo',
    )
    const labels = visibleGroups('staff').flatMap((group) => group.items.map((i) => i.label))
    expect(labels).toContain('Bibliotecas')
    expect(labels).toContain('Como fazer')
  })

  test('Conjuntos saíram do menu e ficam guardados para o Escola, abertos à equipe', () => {
    const labels = NAV_GROUPS.flatMap((group) => group.items.map((i) => i.label))
    expect(labels).not.toContain('Conjuntos')
    expect(pathIsRoleRestricted('/admin/conjuntos')).toBe(false)
    expect(canAccessSection('staff', '/admin/conjuntos')).toBe(true)
  })

  test('sem console de instituições (proposta Família, 03/12/2026)', () => {
    const hrefs = NAV_GROUPS.flatMap((group) => group.items.map((i) => i.href))
    expect(hrefs.some((href) => href.startsWith('/admin/instituicoes'))).toBe(false)
    expect(sectionForPath('/admin/instituicoes')).toBeNull()
  })

  test('Escolas (Sistema Zero Escola, lote G) mora em Pessoas: a equipe vê, o professor não', () => {
    expect(item('Escolas').icon).toBe(School)
    expect(item('Escolas').roles).toEqual(['superadmin', 'admin', 'staff'])
    for (const role of ['superadmin', 'admin', 'staff']) {
      const labels = visibleGroups(role).flatMap((group) => group.items.map((i) => i.label))
      expect([role, labels.includes('Escolas')]).toEqual([role, true])
      expect([role, canAccessSection(role, '/admin/escolas/e-1')]).toEqual([role, true])
    }
    const professor = visibleGroups('professor').flatMap((g) => g.items.map((i) => i.label))
    expect(professor).not.toContain('Escolas')
    expect(canAccessSection('professor', '/admin/escolas')).toBe(false)
    expect(canAccessSection('customer', '/admin/escolas')).toBe(false)
  })
})

describe('nav — papel Professor (Lote 16)', () => {
  test('o menu reduzido: Hoje, Caixa (as dúvidas), Indicadores, Publicação e os cursos dele', async () => {
    const { visibleGroups } = await import('../src/components/admin/nav')
    const items = visibleGroups('professor').flatMap((group) =>
      group.items.map((item) => [item.label, item.href]),
    )
    expect(items).toEqual([
      ['Hoje', '/admin/hoje'],
      ['Caixa', '/admin/duvidas'],
      ['Indicadores', '/admin/indicadores'],
      ['Publicação', '/admin/publicacao'],
      ['Faixas e trilhas', '/admin/faixas/guia'],
      ['Cursos', '/admin/meus-cursos'],
    ])
  })

  test('o resto do painel fica fechado para ele (lista de permitidos)', async () => {
    const { canAccessSection, homeForRole, teachingMayOpen } = await import(
      '../src/components/admin/nav'
    )
    expect(homeForRole('professor')).toBe('/admin/hoje')
    for (const path of [
      '/admin/hoje',
      '/admin/duvidas',
      '/admin/publicacao',
      '/admin/meus-cursos',
      '/admin/faixas/guia',
    ])
      expect([path, canAccessSection('professor', path)]).toEqual([path, true])
    for (const path of [
      '/admin/caixa',
      '/admin/faixas',
      '/admin/faixas/recursos',
      '/admin/faixas/guia-outra',
      '/admin/familias',
      '/admin/pagamentos/transacoes',
      '/admin/membros/cursos',
      '/admin/revisao',
      '/admin/equipe',
      '/admin/conjuntos',
      '/admin/auditoria',
    ]) {
      expect([path, canAccessSection('professor', path)]).toEqual([path, false])
      expect(teachingMayOpen(path)).toBe(false)
    }
    // A equipe continua como antes.
    expect(canAccessSection('staff', '/admin/familias')).toBe(true)
  })
})
