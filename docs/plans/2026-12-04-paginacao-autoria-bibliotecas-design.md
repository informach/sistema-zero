# FAM-27 — acervo completo na autoria de bibliotecas

Fonte: proposta Família, bibliotecas livres e expansíveis, sem coleção fechada. O fluxo entregue
do Admin chama três arrays tratados como completos; Members aplica LIMIT200 em `listLibraries`,
`listActivities` e `listMaterials`. A biblioteca/atividade/material201 não pode ser administrada
por essa tela. A correção infantil FAM-18 não corrige o acervo de autoria.

## Decisão de desenho

Paginar as três listas de ponta a ponta, com contrato canônico no Core, query limitada e cursor
ligado ao tipo e à biblioteca, quando houver. Ordenação por campo imutável e UUID, conservando
microssegundos do PostgreSQL. Envelope `{items,nextCursor,hasMore}` explícito. O cursor deriva
do último candidato examinado; nenhuma lista parcial é apresentada como inventário completo.

Aumentar o teto deixa o mesmo defeito para depois; remover LIMIT ou buscar todas as páginas
automaticamente cria trabalho sem limite. A página é limitada e a interface oferece continuação,
preservando linhas já carregadas quando a próxima consulta falha.

Repo/serviços/HTTP/BFF/cliente mudam juntos para o contrato paginado. Não manter uma segunda
fonte de catálogo, copiar estado editorial ou criar fallback de página para array truncado.
Consumidores efetivos e testes devem ser inventariados antes de retirar o contrato anterior.
Métodos legados que ainda forem necessários precisam declarar overflow, sem falsa completude.

## Escopo e segurança

- Core: schemas/DTOs de consulta, cursor e páginas administrativas; resumo da atividade com
  fonte única, sem duplicar tipo divergente no Admin.
- Members: leitura paginada separada dos writers; contagens de bibliotecas em lote, sem N+1
  por item. Preservar getLibrary/getDraft/preview/review/material por ID e os writers existentes.
- HTTP/Gateway: query validada e permissões atuais da autoria preservadas. Staff continua lendo;
  Professor não ganha acesso; paginação não concede publicação ou acesso aos arquivos.
- Admin BFF e UI: transportar query e validar resposta; continuação em bibliotecas, atividades e
  materiais, inclusive seletores do rascunho. Troca de biblioteca/sessão descarta ACK antigo.
  Atualizar um item não remove referências já selecionadas nem troca sua versão silenciosamente.
- Preservar identidade visual do Admin, upload SHA-256, confirmação HMAC, licenças dos arquivos,
  revisões imutáveis, aprovação editorial e proteção de retirada. Nenhum novo preço ou biblioteca fixa.

Não exigir DDL sem demonstrar necessidade e reservar ordinal. Sem produção ou publicações reais.

## Plano de execução e provas

1. Registrar reserva de arquivos e reproduzir o corte201 nas três listas com PostgreSQL real.
2. Implementar contrato/reader/serviços e provar todas as páginas, microssegundos, empates,
   escopo do cursor e limite por consulta. Conferir paridade de contagens/versões.
3. Adaptar HTTP/BFF e seus consumidores; erro/versão antiga não vira lista vazia.
4. Adaptar navegação e seletores no Admin com testes de continuação, erro na próxima página,
   troca de biblioteca/sessão, edição após carregar páginas e material selecionado fora da primeira.
5. Repetir as provas relevantes de autoria/publicação/upload; Biome e diff check. CI faz tipos
   e navegador. Revisão independente, commit local e manifesto; coordenação integra/publica.

Arquivos de entrada: Core `activity-library/*`; Members `activity-library.repository.ts`, serviços
`activity-library-admin.service.ts`/`activity-authoring.service.ts` e `activity-library.routes.ts`;
Admin `server/activity-library.ts`, shims `api/activity-library/*`, `lib/activity-library.ts` e
`app/admin/bibliotecas/*`. A frente fecha os novos nomes e testes na reserva antes de editar.
