import { describe, expect, test } from 'bun:test'
import { Layers, Library } from 'lucide-react'
import {
  activeHref,
  canAccessSection,
  homeForRole,
  hrefForPlatform,
  NAV_GROUPS,
  pathIsPlatformScoped,
  pathIsRoleRestricted,
  sectionForPath,
  visibleGroups,
} from '../src/components/admin/nav'

describe('nav — grupos e helpers de seção', () => {
  test('estrutura: as áreas da sala da equipe, na ordem turma → conteudo → instituicoes → negocio', () => {
    expect(NAV_GROUPS.map((g) => g.id)).toEqual(['turma', 'conteudo', 'instituicoes', 'negocio'])
    expect(NAV_GROUPS.map((g) => g.label)).toEqual(['Turma', 'Conteúdo', 'Instituições', 'Negócio'])
  })

  test('os nomes do menu são os das comunidades (23/10/2026)', () => {
    const labels = NAV_GROUPS.flatMap((g) => g.items.map((i) => i.label))
    expect(labels).toEqual([
      'Hoje',
      'Encontros',
      'Projetos',
      'Maestrias',
      'Projetos da Lenda',
      'Recados',
      'Moderação',
      'Alunos',
      'Cursos',
      'Oficinas',
      'Jornada',
      'Desafio do mês',
      'Conjuntos',
      'Mapa de habilidades',
      'Bibliotecas',
      'Jogo',
      'Cenários 3D',
      'Como fazer',
      'Clube e Comunidade',
      'Escolas e parceiras',
      'Visão geral',
      'Contas',
      'Vendas',
      'Notas fiscais',
      'Catálogo',
      'Campanhas',
      'Bolsas',
      'Origem das vendas',
      'Zappy e Pensa',
      'Atendimento',
      'Autorizações',
      'Verificação de idade',
      'Responsabilidade inicial',
      'Histórico de aprendizagem',
      'Auditoria',
    ])
  })

  test('activeHref resolve por longest-prefix (Alunos com as abas × Cursos)', () => {
    // /admin/membros é prefixo de todos; o mais longo vence. Ranking e Análises são abas de
    // Alunos e acendem o item Alunos.
    expect(activeHref('/admin/membros')).toBe('/admin/membros')
    expect(activeHref('/admin/membros/u-123')).toBe('/admin/membros')
    expect(activeHref('/admin/membros/cursos')).toBe('/admin/membros/cursos')
    expect(activeHref('/admin/membros/cursos/c-1/aulas/a-1')).toBe('/admin/membros/cursos')
    expect(activeHref('/admin/membros/analises')).toBe('/admin/membros')
    expect(activeHref('/admin/membros/ranking')).toBe('/admin/membros')
  })

  test('a Jornada é um item só: as telas Kids e Adultos acendem o mesmo item', () => {
    expect(activeHref('/admin/professor/jornada-kids')).toBe('/admin/professor/jornada-kids')
    expect(activeHref('/admin/professor/jornada-adulta')).toBe('/admin/professor/jornada-kids')
    const items = NAV_GROUPS.flatMap((g) => g.items)
    const jornada = items.find((i) => i.label === 'Jornada')
    expect(jornada && hrefForPlatform(jornada, 'kids')).toBe('/admin/professor/jornada-kids')
    expect(jornada && hrefForPlatform(jornada, 'adult')).toBe('/admin/professor/jornada-adulta')
    const hoje = items.find((i) => i.label === 'Hoje')
    expect(hoje && hrefForPlatform(hoje, 'adult')).toBe('/admin/professor')
  })

  test('activeHref: comunidade — moderação (item próprio) vence o match do grupo', () => {
    expect(activeHref('/admin/comunidade/moderacao')).toBe('/admin/comunidade/moderacao')
    expect(activeHref('/admin/comunidade/servidores')).toBe('/admin/comunidade/servidores')
    expect(activeHref('/admin/comunidade/servidores/s-1')).toBe('/admin/comunidade/servidores')
  })

  test('activeHref: /admin só casa exato; match de pagamentos/catálogo cobre as abas', () => {
    expect(activeHref('/admin')).toBe('/admin')
    expect(activeHref('/admin/pagamentos/assinaturas')).toBe('/admin/pagamentos/transacoes')
    expect(activeHref('/admin/catalogo/cupons')).toBe('/admin/catalogo/produtos')
    // Prefixo por SEGMENTO: /admin/membrosxyz não casa /admin/membros.
    expect(activeHref('/admin/membrosxyz')).toBeNull()
  })

  test('sectionForPath: cursos é conteudo, a ficha do aluno é turma, a visão geral é negocio', () => {
    expect(sectionForPath('/admin/professor/entregas')).toBe('turma')
    expect(sectionForPath('/admin/professor/maestrias')).toBe('turma')
    expect(sectionForPath('/admin/professor/recados')).toBe('turma')
    expect(sectionForPath('/admin/membros/u-123')).toBe('turma')
    expect(sectionForPath('/admin/membros/analises')).toBe('turma')
    expect(sectionForPath('/admin/membros/ranking')).toBe('turma')
    expect(sectionForPath('/admin/comunidade/moderacao')).toBe('turma')
    expect(sectionForPath('/admin/membros/cursos/c-1')).toBe('conteudo')
    expect(sectionForPath('/admin/comunidade/servidores')).toBe('conteudo')
    expect(sectionForPath('/admin/professor/desafio')).toBe('conteudo')
    expect(sectionForPath('/admin/professor/jornada-adulta')).toBe('conteudo')
    expect(sectionForPath('/admin/oficinas')).toBe('conteudo')
    expect(sectionForPath('/admin')).toBe('negocio')
    expect(sectionForPath('/admin/pagamentos/transacoes')).toBe('negocio')
    expect(sectionForPath('/admin/auditoria')).toBe('negocio')
    expect(sectionForPath('/fora-da-nav')).toBeNull()
  })

  test('visibleGroups filtra por papel (staff não vê Auditoria; grupos seguem abertos)', () => {
    const staff = visibleGroups('staff')
    expect(staff.map((g) => g.id)).toEqual(['turma', 'conteudo', 'instituicoes', 'negocio'])
    const negocioStaff = staff.find((g) => g.id === 'negocio')
    expect(negocioStaff?.items.map((i) => i.label)).not.toContain('Auditoria')
    const admin = visibleGroups('admin')
    expect(admin.find((g) => g.id === 'negocio')?.items.map((i) => i.label)).toContain('Auditoria')
    // Origem das vendas tem e-mails e faturamento: só a administração (25/11/2026).
    expect(negocioStaff?.items.map((i) => i.label)).not.toContain('Origem das vendas')
    expect(admin.find((g) => g.id === 'negocio')?.items.map((i) => i.label)).toContain(
      'Origem das vendas',
    )
  })

  test('canAccessSection + pathIsRoleRestricted: Auditoria e Origem das vendas restringem', () => {
    expect(pathIsRoleRestricted('/admin/auditoria')).toBe(true)
    expect(canAccessSection('staff', '/admin/autorizacoes')).toBe(false)
    expect(canAccessSection('admin', '/admin/autorizacoes')).toBe(true)
    expect(pathIsPlatformScoped('/admin/autorizacoes')).toBe(true)
    expect(pathIsRoleRestricted('/admin/origem-das-vendas')).toBe(true)
    expect(canAccessSection('staff', '/admin/origem-das-vendas')).toBe(false)
    expect(canAccessSection('admin', '/admin/origem-das-vendas')).toBe(true)
    expect(pathIsRoleRestricted('/admin/membros')).toBe(false)
    expect(pathIsRoleRestricted('/admin/professor/entregas')).toBe(false)
    expect(canAccessSection('staff', '/admin/auditoria')).toBe(false)
    expect(canAccessSection('admin', '/admin/auditoria')).toBe(true)
    expect(pathIsRoleRestricted('/admin/historico-aprendizagem')).toBe(true)
    expect(canAccessSection('staff', '/admin/historico-aprendizagem')).toBe(false)
    expect(canAccessSection('admin', '/admin/historico-aprendizagem')).toBe(true)
    expect(pathIsPlatformScoped('/admin/historico-aprendizagem')).toBe(false)
    expect(canAccessSection('staff', '/admin/pagamentos/transacoes')).toBe(true)
    // Path fora da nav é liberado (o gate binário do layout cobre).
    expect(canAccessSection('staff', '/admin/qualquer-coisa')).toBe(true)
  })

  test('homeForRole: 1º item visível do 1º grupo (Hoje, a entrada de todo mundo)', () => {
    expect(homeForRole('staff')).toBe('/admin/professor')
    expect(homeForRole('admin')).toBe('/admin/professor')
  })

  test('Hoje (/admin/professor) não rouba o ativo dos filhos (longest-prefix)', () => {
    expect(activeHref('/admin/professor')).toBe('/admin/professor')
    expect(activeHref('/admin/professor/entregas')).toBe('/admin/professor/entregas')
    expect(activeHref('/admin/professor/recados')).toBe('/admin/professor/recados')
  })

  test('pathIsPlatformScoped: ensino e negócio seguem a lente; infraestrutura e auditoria são compartilhadas', () => {
    // Escopadas pelo seletor Kids × Adultos.
    expect(pathIsPlatformScoped('/admin/professor')).toBe(true)
    expect(pathIsPlatformScoped('/admin/professor/entregas')).toBe(true)
    expect(pathIsPlatformScoped('/admin/professor/recados')).toBe(true)
    // Encontros lê a agenda sem plataforma: mostra as duas comunidades (e as salas também).
    expect(pathIsPlatformScoped('/admin/professor/ao-vivo')).toBe(false)
    expect(pathIsPlatformScoped('/admin/professor/ao-vivo/s-1')).toBe(false)
    expect(pathIsPlatformScoped('/admin/professor/ao-vivox')).toBe(true)
    expect(pathIsPlatformScoped('/admin/comunidade/moderacao')).toBe(true)
    expect(pathIsPlatformScoped('/admin/membros')).toBe(true)
    expect(pathIsPlatformScoped('/admin/membros/u-123')).toBe(true)
    expect(pathIsPlatformScoped('/admin/membros/crianca/p-1')).toBe(true)
    expect(pathIsPlatformScoped('/admin/membros/ranking')).toBe(true)
    // Editor de entidade fixa mostra a audiência REAL do curso e não muda de
    // conteúdo quando o seletor global troca.
    expect(pathIsPlatformScoped('/admin/membros/cursos/c-1')).toBe(false)
    expect(pathIsPlatformScoped('/admin/membros/cursos/c-1/aulas/a-1')).toBe(false)
    expect(pathIsPlatformScoped('/admin/membros/analises')).toBe(true)
    // As turmas dos cursos ao vivo seguem a plataforma do curso (14/10/2026).
    expect(pathIsPlatformScoped('/admin/oficinas')).toBe(true)
    // Como fazer segue a lente: cada comunidade tem a sua biblioteca (`audience=`).
    expect(pathIsPlatformScoped('/admin/como-fazer')).toBe(true)
    expect(pathIsPlatformScoped('/admin/como-fazer/t-1')).toBe(true)
    // Negócio segue a lente; infraestrutura e auditoria preservam escopo compartilhado.
    expect(pathIsPlatformScoped('/admin')).toBe(true)
    expect(pathIsPlatformScoped('/admin/usuarios')).toBe(false)
    expect(pathIsPlatformScoped('/admin/pagamentos/transacoes')).toBe(true)
    expect(pathIsPlatformScoped('/admin/catalogo/produtos')).toBe(true)
    expect(pathIsPlatformScoped('/admin/embaixadores')).toBe(true)
    expect(pathIsPlatformScoped('/admin/origem-das-vendas')).toBe(true)
    expect(pathIsPlatformScoped('/admin/pagamentos/assinaturas')).toBe(true)
    expect(pathIsPlatformScoped('/admin/comunidade/servidores')).toBe(false)
    expect(pathIsPlatformScoped('/admin/auditoria')).toBe(false)
    // As instituições não são de uma comunidade: a tela mostra todas.
    expect(pathIsPlatformScoped('/admin/instituicoes')).toBe(false)
    // Prefixo por SEGMENTO (não string crua).
    expect(pathIsPlatformScoped('/admin/membrosxyz')).toBe(false)
  })

  test('badgeKey: só Projetos/Recados/Moderação têm chip de contagem', () => {
    const withBadge = NAV_GROUPS.flatMap((g) => g.items)
      .filter((i) => i.badgeKey)
      .map((i) => [i.href, i.badgeKey])
    expect(withBadge).toEqual([
      ['/admin/professor/entregas', 'entregas'],
      ['/admin/professor/recados', 'recados'],
      ['/admin/comunidade/moderacao', 'moderacao'],
    ])
  })
})

describe('nav — "Como fazer" (biblioteca de ajuda das comunidades)', () => {
  test('mora em Conteúdo, ao lado dos cursos, e o editor de um tutorial acende o item', () => {
    expect(sectionForPath('/admin/como-fazer')).toBe('conteudo')
    expect(sectionForPath('/admin/como-fazer/3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f')).toBe(
      'conteudo',
    )
    expect(activeHref('/admin/como-fazer/3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f')).toBe(
      '/admin/como-fazer',
    )
  })

  test('staff também vê (a equipe consulta; quem publica é o admin, e o gateway decide)', () => {
    const labels = visibleGroups('staff').flatMap((group) => group.items.map((item) => item.label))
    expect(labels).toContain('Como fazer')
  })
})

describe('nav — Conjuntos (Famílias e Escolas, lote 18)', () => {
  test('mora em Conteúdo, logo antes do Mapa de habilidades, como na prancha A1', () => {
    const conteudo = NAV_GROUPS.find((g) => g.id === 'conteudo')
    const items = conteudo?.items ?? []
    const index = items.findIndex((i) => i.label === 'Conjuntos')
    expect(items[index]?.href).toBe('/admin/conjuntos')
    expect(items[index + 1]?.label).toBe('Mapa de habilidades')
    expect(items[index]?.icon).toBe(Layers)
    expect(sectionForPath('/admin/conjuntos')).toBe('conteudo')
    expect(activeHref('/admin/conjuntos')).toBe('/admin/conjuntos')
  })

  test('é da equipe inteira: staff vê e entra (quem monta e publica é Admin, pela borda)', () => {
    const labels = visibleGroups('staff').flatMap((group) => group.items.map((item) => item.label))
    expect(labels).toContain('Conjuntos')
    expect(pathIsRoleRestricted('/admin/conjuntos')).toBe(false)
    expect(canAccessSection('staff', '/admin/conjuntos')).toBe(true)
    // Os conjuntos são sempre da comunidade das crianças: a tela não segue a lente.
    expect(pathIsPlatformScoped('/admin/conjuntos')).toBe(false)
  })
})

describe('nav — Instituições (Famílias e Escolas, lote 11)', () => {
  test('grupo entre Conteúdo e Negócio, com Escolas e parceiras; a página da instituição acende o item', () => {
    const group = NAV_GROUPS.find((g) => g.id === 'instituicoes')
    expect(group?.items.map((i) => [i.label, i.href])).toEqual([
      ['Escolas e parceiras', '/admin/instituicoes'],
    ])
    expect(sectionForPath('/admin/instituicoes')).toBe('instituicoes')
    const detail = '/admin/instituicoes/3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
    expect(sectionForPath(detail)).toBe('instituicoes')
    expect(activeHref(detail)).toBe('/admin/instituicoes')
  })

  test('é da equipe inteira: staff vê e entra (quem cria e convida é Admin, pelo gateway)', () => {
    const labels = visibleGroups('staff').flatMap((group) => group.items.map((item) => item.label))
    expect(labels).toContain('Escolas e parceiras')
    expect(pathIsRoleRestricted('/admin/instituicoes')).toBe(false)
    expect(canAccessSection('staff', '/admin/instituicoes')).toBe(true)
  })
})

describe('nav — Bibliotecas de atividades (P1-10)', () => {
  test('mora em Conteúdo, depois do Mapa de habilidades, e a equipe inteira vê', () => {
    const conteudo = NAV_GROUPS.find((g) => g.id === 'conteudo')
    const items = conteudo?.items ?? []
    const index = items.findIndex((i) => i.label === 'Bibliotecas')
    expect(items[index]?.href).toBe('/admin/bibliotecas')
    expect(items[index - 1]?.label).toBe('Mapa de habilidades')
    expect(items[index]?.icon).toBe(Library)
    expect(sectionForPath('/admin/bibliotecas')).toBe('conteudo')
    expect(activeHref('/admin/bibliotecas')).toBe('/admin/bibliotecas')
    const labels = visibleGroups('staff').flatMap((group) => group.items.map((item) => item.label))
    expect(labels).toContain('Bibliotecas')
  })
})
