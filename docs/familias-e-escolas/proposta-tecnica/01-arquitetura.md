# 01 · Arquitetura e escopo

## 1. Mandato e resultado esperado

Construir uma plataforma em que a mesma criança mantenha identidade, projetos e Jornada do Criador ao participar da família, escola e instituição. Cada contexto concede somente os direitos contratados e o acompanhamento autorizado. As bibliotecas acrescentam experiências de construir, completar ou adaptar um jogo e depois testá-lo e jogá-lo; não substituem a formação base nem certificam automaticamente uma habilidade humana.

A implementação deverá permitir, de ponta a ponta: contratação; identificação dos beneficiários; matrícula e consentimentos; seleção de conteúdo; atribuição; execução e retomada; mediação; evidências; comunicação; faturamento; saída; continuidade e exportação. Operações interrompidas deverão ser recuperáveis sem duplicar criança, trabalho, cobrança ou acesso.

Esta especificação cobre produto e plataforma inteira. Não exige reescrever o monorepo, trocar frameworks ou criar um serviço para cada biblioteca. Os nomes de tabelas e portas aqui indicados são o modelo alvo; o SQL definitivo e os números de migração serão produzidos na implementação, contra o estado real então encontrado.

## 2. Base de análise e precedência

| Fonte | Papel nesta especificação |
|---|---|
| Nova proposta comercial, manual e guia de bibliotecas, revisão 7 | Define o serviço final proposto, seus limites e direitos |
| Conversa da direção | Define Jornada base, bibliotecas adicionais, autoria integral/parcial/adaptação e análise exclusiva da main |
| `origin/main@7fe1073a8` | Define a arquitetura e capacidades existentes a integrar |
| Documentação oficial das tecnologias | Fundamenta fronteiras de autorização e integração; não muda o negócio |

A revisão 7 consolida as decisões desta conversa e substitui exemplos comerciais anteriores conflitantes. Valores novos continuam hipóteses explícitas até publicação no catálogo. Presença em documentação não comprova disponibilidade. Inventário e conciliação da staging ficam para a preparação da implementação, fora desta entrega.

Orientação posterior da direção: o escopo é o produto completo. Homologação e ordem de construção não constituem oferta reduzida. Fiscal CNPJ automatizado, todas as jornadas operacionais e o conteúdo contratado são parte da entrega final; nenhuma funcionalidade é declarada pronta por existir apenas no caminho principal.

Correção posterior de negócio: parceria familiar oferece Jornada e criação livre com condição de preço; espaços sociais e ajuda seguem os vínculos. Biblioteca e organização de oficinas continuam adicionais, sem pacote implícito por vínculo. Completo direto de R$97 inclui Arquipélago; parceria adquire jogo avulso. As outras restrições do antigo Essencial não serão implementadas. Não há encontro obrigatório de 75 minutos/semana ou oficina presencial embutida. A grade contratada pela escola continua outro serviço, com calendário próprio. Faixas, mínimos e preços numéricos propostos estão no capítulo09, com hipóteses explícitas autorizadas pela direção.

### Diretrizes posteriores de implementação

A liberação é integral por público: famílias em F1, instituições parceiras em F2, escolas em F3, consolidação e expansão em F4. Conteúdo e implantação acompanham cada fase. Área dos responsáveis fica no Kids `/pais`; converter `packages/community` em portal institucional na F2, reutilizado por escolas na F3. Área de aluno adulto não integra o produto futuro: conferir direitos reais no início e resolver expiração ou alternativa individual aceita antes da retirada em F2; quatro compradores e 30 dias são hipóteses, não inventário comprovado. Não criar parceria fictícia.

Oficinas ao vivo, Arquipélago e Python não tiveram uso em produção segundo a direção. Seus modelos podem ser substituídos e legado removido sem adaptadores para usuários inexistentes; preservar dependências e dados de recursos compartilhados já produtivos. Migração compatível continua exigida para famílias, pagamentos, notas e projetos efetivamente em uso.

## 3. Base verificada na main

| Capacidade existente | Evidência de código | Consequência |
|---|---|---|
| Perfil infantil estável e proprietário familiar | `packages/auth/src/domain/profile/profile.aggregate.ts` | Preservar IDs; ampliar custódia e responsáveis |
| Criação idempotente e admissão durável | `packages/auth/src/application/profiles/create-profile.service.ts` e `profile-admission.service.ts` | Reutilizar admissão; não cadastrar contas familiares fictícias |
| Catálogo de produtos, ofertas, pacotes e limite de perfis | `packages/catalog/src/domain/product/fulfillment.ts`, `domain/offer/offer.aggregate.ts` | Ampliar fulfillment para direitos de coleções e planos |
| Snapshot financeiro V1 | `packages/funnel/src/server/purchased-offer-snapshot.ts` | Evoluir sem reinterpretar compras históricas |
| Cancelamento durável e recuperação de assinatura | `packages/payments/src/application/cancel-subscription/cancel-subscription.service.ts` | Reutilizar intenção persistida, consulta e reconciliação |
| Outbox e entregas deduplicadas | `packages/payments/src/infrastructure/persistence/drizzle/outbox.repository.ts` | Aplicar entrega pelo menos uma vez com consumidores idempotentes |
| Autoria estruturada e revisão por conteúdo | `packages/core/src/learning/authoring.ts`, `packages/members/src/domain/learning/published-lesson-revisions.ts` | Reutilizar editor; guardar publicação completa imutável |
| Editor da aula com direito local | `packages/members/src/application/studio/authorize-lesson-runtime.service.ts` | Ampliar contexto, sem conceder editor livre |
| Projetos privados com reserva/upload/commit | `packages/members/src/domain/creations/creation.ts` | Preservar armazenamento, recibos e revisões |
| Verificação estrutural e executável | `packages/members/src/application/learning/section-progression.service.ts` | Extrair núcleo compartilhado; não duplicar avaliador |
| Materiais autenticados e publicação moderada | `application/get-attachment-download/get-attachment-download.service.ts` no Members; `application/showcase/showcase.service.ts` no Hub | Acrescentar escopo e audiência, preservando controles existentes |

Não foram encontrados na main os modelos completos da proposta para serviço institucional, vínculos institucionais, turmas, atribuições, bibliotecas/revisões/variantes, coleção licenciada, tentativas contextuais, segundo responsável, crachá institucional ou contratos por vagas. Esses são requisitos de construção neste desenho.

As ferramentas Studio, Pensa, Pinta e Molda existem como capacidades da plataforma; isso não comprova que todos os formatos estejam integrados ao player contextual. Studio/Pinta são a base inicial comprovada dos rascunhos de aula. Cada integração adicional exige qualificação de editor, autorização, salvamento, validação e exportação.

## 4. Problemas estruturais a resolver

1. **Identidade contextual insuficiente:** um projeto por bloco/perfil não separa duas atribuições do mesmo conteúdo. A tentativa precisa de identidade própria e contexto verificável.
2. **Licença confundida com produto:** um curso, uma coleção e uma vaga têm direitos e prazos diferentes. A autorização precisa resolver recurso, ação, beneficiário, origem e tempo.
3. **Publicação mutável:** hash identifica conteúdo, mas não garante que uma revisão antiga possa ser recuperada. Atribuições e contratos precisam apontar para documentos e ativos preservados.
4. **Cobrança e entrega incompletamente congeladas:** o snapshot financeiro atual não congela todos os itens pedagógicos e limites. Pagamento e concessão precisam consumir o mesmo contrato comprado.
5. **Encerramento com vários relógios:** fim da matrícula, retirada do profissional, conclusão por 30 dias, exportação por 90 dias e licença independente são fatos distintos.
6. **Dados globais expostos por conveniência:** painel institucional não pode usar um relatório familiar irrestrito. O recorte deve nascer no contrato e na consulta.

## 5. Arquitetura alvo

```text
Família / Criança / Professor / Profissional / Equipe interna
                     |
     Community / Community Kids / Admin
        rotas finas + BFFs do member-shell
                     |
                API Gateway
        JWT/HMAC + identidade confiável + limites
                     |
       +-------------+---------------+----------------+
       |             |               |                |
      Auth      Institutions       Members         Comércio
   identidade   matrícula/turma   conteúdo/tentativa  Catalog
   responsáveis atribuição/plano projeto/evidência  Funnel
   sessão       contrato/fatura  licença efetiva     Payments
       |             |               |                |
       +------ contratos versionados / outbox-inbox --+
                     |               |
                Hub / Messaging    Studio runtime
                Fiscal             R2 privado
```

**Decisão A01 — manter a arquitetura atual.** Bun/TypeScript ESM, serviços Elysia com domínio/aplicação/infraestrutura/interfaces, frontends Next e bibliotecas compartilhadas. O Core permanece sem framework e sem importação de serviços. Não introduzir Effect, um segundo ORM ou outro motor de jogos para realizar este projeto.

**Decisão A02 — criar um único domínio institucional.** `packages/institutions` será um serviço com schema próprio. Escola e instituição parceira compartilham cadastro, pessoas e infraestrutura; diferem por políticas, contrato e permissões. Não haverá cópia do serviço para clínica ou escola.

**Decisão A03 — conteúdo, evidência e bolsas ficam em Members.** Institutions referencia atividades, atribuições e tentativas. Não armazena outra cópia autoritativa do projeto ou do progresso. Members também é dono canônico de programas, orçamento e concessões de bolsas; owner platform atende famílias em F1 sem depender de Institutions, e owner institution representa patrocínio em F2 sem duplicar esse domínio.

**Decisão A04 — capacidades explícitas.** Plano exibido na tela é projeção comercial. A decisão de acesso usa direitos positivos e delimitados; ausência de classificação nunca concede plano completo.

**Decisão A05 — coordenação durável entre serviços.** Uma transação por proprietário de dados, eventos/comandos com identidade estável e reconciliação. Não simular uma transação distribuída mantendo lock de banco durante HTTP.

**Decisão A06 — revisão fixada na execução.** Atividade, variante, template, critérios e runtime são fixados na tentativa. Correção editorial publica outra revisão; retirada de segurança é uma operação explícita.

**Decisão A07 — identidades são estáveis, direitos são temporários.** Encerrar contrato não troca identidade nem apaga trabalho automaticamente. Conservação segue finalidade e retenção por categoria; não há promessa de armazenamento perpétuo. O mediador não recebe acesso ao contexto familiar.

## 6. Autoridade de cada domínio

| Dono canônico | Dados e decisões | Não deve duplicar |
|---|---|---|
| Auth | Conta adulta, conta familiar durável, membros, perfil, custódia, responsáveis, consentimentos, vínculos e sessões | Cobrança, seleção de tarefa, critérios pedagógicos |
| Institutions | Instituição/unidade, equipe, matrícula, turma, atribuição, acompanhamento, pedidos de agenda, contrato e fechamento de vagas | Identidade infantil, arquivo do projeto, autorização monetária e reserva canônica de oficina |
| Members | Publicações, licenças/alocações, tentativas/evidências, aprendizagem e agenda/reservas canônicas do live para ambos os owners | Preço ou liquidação do pagamento |
| Catalog | Produto/oferta, preço, componentes, revisões de condições e disponibilidade de venda | Ficha pedagógica ou tentativa |
| Funnel | Pedido, cotação, aceite, snapshot comprado e coordenação compra→entrega | Ledger de dinheiro e regra de progresso |
| Payments | Cobrança, assinatura, ciclo pago, estorno, conciliação e comprovantes monetários | Aprovação de matrícula e aprendizagem |
| Fiscal | Tomador, documento fiscal, emissão, cancelamento/substituição e reconciliação fiscal | Recalcular a compra pelo catálogo atual |
| Hub | Espaços, publicação sanitizada, moderação, denúncias e recursos | Notas de acompanhamento e projeto privado inteiro |
| Messaging | Entrega por template, preferências, resultado e dedupe | Decidir elegibilidade ou guardar conversa pedagógica |
| Core | DTOs/validadores e políticas puras compartilháveis | Acesso ao banco, HTTP ou dependência de aplicativo |

Oficinas institucionais, detalhadas no capítulo08, usam o motor live existente no Members. Institutions organiza delegação operacional, pacote e pedidos de agenda; Members/live mantém a agenda, reservas e quotas canônicas para instituições e equipe Sistema Zero. Sistema Zero mantém autoria exclusiva do conteúdo. A instituição seleciona cursos/atividades publicados e conduz encontros presenciais sem vídeo ou online com transmissão, por pacote separado. Não há CMS institucional de cursos/atividades.

Uma fatura institucional é apurada por Institutions; Payments é a autoridade do que foi cobrado, pago ou devolvido. Uma coleção editorial é publicada no Members; seu preço é publicado no Catalog. Uma matrícula é do Institutions; seu vínculo autenticável é mantido no Auth por comando idempotente.

## 7. Centralização e mudanças nos consumidores

| Tema | Centralizar | Manter específico |
|---|---|---|
| Acesso | Contratos puros no Core; decisão efetiva no serviço dono do recurso | BFF traduz a decisão para a interface; não inventa permissão |
| Execução de objetivos | Núcleo do avaliador atual extraído por porta | Adaptador de aula e adaptador de atividade |
| Salvamento | Protocolo atual de criações/R2 e controle de revisão | Resolvedor de identidade/contexto de cada projeto |
| Cobertura de crianças | Licença e alocações transacionais no Members | Limites comerciais na oferta comprada |
| Relatórios | Fatos de prática versionados | DTO familiar e DTO institucional distintos |
| Calendário e dinheiro | Funções puras no Core, operações duráveis no Payments | Política versionada por contrato |

Os guards de frontend, APIs, SQL de listagem, publicação e assistente deverão usar o mesmo vocabulário de direitos. Não basta corrigir uma tela e deixar a rota de download ou a consulta de ranking com outra interpretação.

## 8. Estrutura proposta de código

```text
packages/core/src/
  institutions/        contratos institucionais e estados
  learning-context/    contexto, tentativa e evidência
  activity-library/    ficha, revisão, variante e coleção
  access-rights/       recursos, ações e decisão pura
  family-commerce/     períodos, componentes e cálculos
packages/institutions/src/
  domain/              agregados, políticas e ports
  application/         casos de uso por módulo
  infrastructure/      Drizzle, clients, workers
  interfaces/http/     DTOs, rotas e erros
  composition-root.ts
packages/members/src/
  domain/activity-library/     conteúdo editorial
  domain/activity-attempts/    execução e evidências
  domain/access-rights/        licenças e alocações
  application/activity-library/
  application/activity-attempts/
packages/member-shell/src/
  components/institutions/     telas compartilhadas
  components/activity-library/ player e descoberta
  server/institutions/         BFFs e DTOs de servidor
```

Os subpaths públicos novos serão `@sistemazero/core/institutions`, `/learning-context`, `/activity-library`, `/access-rights` e `/family-commerce`. Exportar schemas, tipos, políticas puras e erros estáveis. Não exportar repositórios de serviço nem usar o barrel raiz para acoplar aplicativos. `contratos.ts` acompanha esta proposta como amostra verificável do contrato público, antes de sua implementação no Core.

## 9. Condições arquiteturais de aceite

Uma criança participa de duas instituições e de uma coleção doméstica com o mesmo perfil, três tentativas separadas e nenhum vazamento de projetos ou anotações. A coleção continua funcionando após o cancelamento do plano base. Uma atividade não libera ferramenta livre nem promove posto. O profissional removido deixa de ler imediatamente os dados; a família continua a exportar o que lhe foi prometido. Um pagamento reentregue não duplica licença. Um reinício de worker não duplica cobrança.

## 10. Referências técnicas

A autorização deve ser verificada no ponto de leitura/escrita, além das verificações de navegação. Referência: [Next.js — Authentication](https://nextjs.org/docs/app/guides/authentication).

RLS é uma barreira adicional de isolamento e exige atenção aos papéis que podem contorná-la. Referência: [PostgreSQL — Row Security Policies](https://www.postgresql.org/docs/16/ddl-rowsecurity.html).

As capacidades de estorno e recorrência devem ser homologadas contra o contrato real do provedor. Referência: [Efí — API de cartão](https://dev.efipay.com.br/docs/api-cobrancas/cartao/). A especificação não pressupõe uma função do provedor que ainda não tenha sido demonstrada em homologação.

## 11. Capacidade institucional e execução contextual

O produto final suporta turma institucional presencial de até 40 alunos e formato online `classroom` de até 40, com até quatro educadores por unidade. Online `guided_group` permanece opção de até oito para mediação intensiva; oficina oficial Sistema Zero tem lotação própria. Escola usa `classroom` por padrão. Não herdar o teto de oito do live histórico para turmas, matrículas, atribuições ou editor presencial.

Members/live mantém o motor de oficina, mas publica um perfil de capacidade por formato: mídia do professor, assinaturas dos alunos, fila de palavra, turnos de áudio, limites e custos. Câmera desligada não significa conexão gratuita. Classroom não depende de galeria de quarenta câmeras; projetos, execução e salvamento continuam individuais. A capacidade só é ofertada após qualificação de carga e aparelhos, conforme capítulos 05/06/08, como parte do produto completo.

Aula da Jornada tem execução identificada e origem verificada, mesmo no curso comum ainda não concluído. Fonte de pagamento não escolhe essa origem. Curso atribuído por escola, clínica e estudo próprio conserva projetos/ajuda/IA separados; o fato global de conclusão da Jornada é deduplicado. O manifesto publicado fixa aulas/partes e as oficinas selecionam explicitamente o que cada encontro entrega.
