# Diretório e navegação parental por guarda

> Execução pela coordenação com `executing-plans`, uma unidade funcional por vez,
> revisão independente somente leitura e `verification-before-completion`.

**Objetivo:** a criança canônica aparecer e poder ser acompanhada nas páginas
reais dos responsáveis autorizados, inclusive quando B não comprou o plano e
não cadastrou a criança, sem dados inventados, perda de privacidade ou retorno
da autoridade financeira legada.

**Arquitetura:** fonte parental explícita no Auth, com sessão atual e snapshot
consistente; entradas legada e por guarda continuam discriminadas. O Members
autoriza cada leitura por ação e lê fatos do sujeito infantil. A interface usa
essas entradas e capacidades, sem convertê-las artificialmente em ProfileView.

**Stack:** Bun1.3.11, TypeScript, Core/Zod, Auth e Members/Drizzle/PostgreSQL16,
Gateway, member-shell e Kids/Next. Mesmos componentes, fontes e CSS do espaço.

**Especificação:** proposta comercial e técnica originais, somente leitura;
plano integral P1-02; ADR002 e ADR007; reviews048/issue003. Fontes técnicas:
`output/proposta-tecnica-familias-escolas-2026-11-29/fontes/02-identidade-acessos.md`
no checkout original; precedência em `docs/implantacao/fase-1/criterios-revisao-propostas.md`.

## Limites e decisões

- Não alterar ListProfilesService/listLegacyForSession para incluir custódias
  canônicas. As cercas atuais preservam a separação da sessão legada.
- Não fabricar nascimento, telefone, flags, identityConfirmed ou sortOrder para
  adaptar GuardedProfileSummary ao ProfileView antigo. Acompanhante não recebe
  automaticamente os campos privados ou a edição reservada ao principal.
- Guarda, permissão de ação, família financeira, licença, admissão e autoria
  são eixos distintos. Adicionar perfil usa fonte/capacidade, não a quantidade
  de crianças que uma pessoa acompanha. Compra própria não é requisito de guarda.
- Todas as leituras privadas usam sessão atual; efeitos dependentes da prova
  conservam a janela original de até2s, sem HTTP sob transação/locks SQL.
- A criança não vira o pagador/criador/guardião B. SQL e projeções leem
  learner_profile, inclusive se seu UUID coincide com um adulto ou A foi removido.
- Erro, ambiguidade, fonte indisponível e falta de atividade não são sinônimos.
  Não completar respostas ausentes com zeros, owned=false ou nível inicial.
- Não usar cache global de nomes entre sessões. Leituras de UI são snapshots;
  cada API continua autorizando a ação independentemente do diretório exibido.
- Não criar política de arquivamento global unilateral. A ação financeira
  legada fica restrita a legado comprovado. Transferência/revogação de guardião,
  saída de fonte e exclusão verificada são operações distintas da identidade.
- Nenhuma nova oferta, backfill real, purga remota ou ativação V2 decorre deste
  corte. A1+A2,046002/003 e homologação permanecem condições próprias.

## Evidência do problema e alternativas examinadas

Auth ListProfilesService chama listLegacyForSession, que exige custódiaNULL e
ausência de histórico de guarda. FamilyPage/ChildPage e o menu usam esse endpoint;
ChildPage redireciona quando não encontra o perfil. O componente de cadastro
com transporte controlado não exercita essa seleção real.

Ampliar o endpoint antigo devolveria autoridade financeira ao antigo proprietário.
Uma união no navegador seguida de cast para ProfileView inventaria campos e
esconderia permissões. O corte adotado explicita o contrato parental e leva a
mudança até a navegação e os leitores, preservando os contratos financeiros.

## Unidade1 — fonte parental coerente e transporte

**Arquivos previstos:**

- Core: `src/family-identity/parent-directory.ts` e export correspondente.
- Auth: porta/serviço `parent-learner-directory`, repositório Drizzle e rota;
  extrair apenas o leitor comum de perfis guardados de family.repository.ts.
- Auth: `src/composition-root.ts`, `interfaces/http/server.ts` e mapeamento
  explícito do perfil legado, centralizando seu DTO de leitura quando necessário.
- Gateway: configuração familiar e testes de autorização/contrato.
- member-shell: factory `routes/parent-learner-directory.ts`, export e testes.
- Kids: shim privado e client/server `parent-learner-directory`.

**Interfaces planejadas:**

`ParentLearnerDirectoryEntry` é uma união de `legacy_profile` com seu DTO
legado explícito e `guarded_profile` com GuardedProfileSummary. Não é um tipo
genérico de sujeito para matrícula/cobrança. `ParentLearnerDirectoryPage` contém
as entradas e o cursor UUID; leitura de um ID devolve somente entrada autorizada.
Serviço consome VerifiedActor e paginação/ID, produz a página/entrada validada.

- [x] Acrescentar contrato estrito de página/entrada; rejeitar duplicata,
  campos privados na entrada canônica, cursor inválido e resposta de outro alvo.
- [x] Ler guardas e legado no mesmo snapshot read-only com readForCurrentParent.
  Reaproveitar o predicado de autoridade vigente, inclusive histórico de guarda,
  conta/sessão, prazo do lookahead e exclusão lógica. Sem chamada N+1 por perfil.
- [x] Paginar de modo estável, com pending/ready explícitos e sem depender da
  existência/atividade do cadastrador histórico. Acompanhante de outra conta entra
  pelo seu vínculo atual; antigo pagador sem guarda não entra pelo namespace novo.
- [x] Montar serviço, rota real, Gateway, BFF e leitura SSR; erros desconhecidos
  continuam indisponibilidade. Sessão do documento e respostas privadas/no-store.
- [x] SQL real: legado/canônico juntos; B sem compra; A removido; transferência;
  revogação e expiração durante projeção; SID alheio/revogado/suporte; mais de100
  entradas, lookahead e cursor; nenhuma migração/materialização em leitura.

## Unidade2 — acompanhamento por sujeito e permissão

**Arquivos previstos:** `application/guardians`, respectivas portas/readers
Drizzle, composição/rotas Members, Gateway e transporte member-shell. Reutilizar
GuardianCourseProgressReader, withGuardianLearningRead e GuardianCoverageService;
não chamar GetChildrenStatsService com o criador como se fosse o ator atual.

**Interfaces planejadas:** consulta do responsável recebe ParentProfileActor e
IDs, autoriza read_progress por perfil, produz resultado discriminado entre
dados lidos, falta de permissão, pendência de materialização e indisponibilidade.
O retrato inclui apenas fatos de aprendizagem/gamificação/entregas do sujeito;
cobertura de ferramentas vem do serviço próprio de cobertura, sem simular Study.

- [x] Inventariar as consultas do dashboard legado e extrair projeções puras
  reaproveitáveis. Permanecem separadas da autorização financeira existente.

  Fontes locais preparadas em GuardianDashboardReader, sem DI/HTTP do dashboard.
  Reuso da projeção KidsJourneyQueryService com executor do snapshot; guias e
  provas em progresso-parental.md. Cobertura/ferramentas, jogos, ranking, DTO
  público completo e integração das páginas continuam pendentes nesta unidade.
- [ ] Compor o leitor de progresso por guarda já preparado e criar o retrato
  nativo necessário à página. Ler identidade durável Members e namespace infantil;
  não materializar, premiar, reconciliar ou alterar acesso durante relatório.
- [ ] Propagar a prova até o último SQL/projeção. Operações externas opcionais
  ficam fora da transação e respeitam o mesmo prazo; ausência é explicitada.
- [ ] Remover preenchimento artificial de ausências no BFF novo. Diferenciar
  criança sem atividade de dado inacessível/não qualificado. Falha de uma criança
  não autoriza nem atribui dados de outra.
- [ ] SQL real: B vê o histórico correto de P originado em A; UUID adulto/infantil
  igual; mudança de catálogo; revogação; timeout e expiração durante leitura;
  pendência; negativa e falta de licença sem negar o histórico permitido.

## Unidade3 — percurso parental completo

**Arquivos previstos no Kids:**

- `pais/page.tsx`, `parents-client.tsx`, `familia/page.tsx`, `familia/family-client.tsx`.
- `crianca/[id]/page.tsx`, `child-client.tsx`, `acompanhamento/page.tsx`.
- `_components/parent-shell.tsx`, `child-card.tsx`, `use-children-stats.ts`,
  `child-progress.tsx`, `profile-editor.tsx`; ProfileForm apenas no que for comum.
- Helpers de navegação/apresentação com os dois casos tipados explicitamente.

- [x] Início/Família/menu/ficha usam a fonte parental. Resumo comum contém só
  identidade e admissão declaradas. Nome privado/nascimento/telefone não são
  inferidos a partir de campos ausentes ou de um papel genérico de conta.
- [x] Separar apresentação do cadastro canônico do ProfileView legado. Formulário
  privado só é solicitado quando a ação é permitida; acompanhante vê as ações
  delegadas, sem editor que sempre terminaria em404.
- [x] Derivar abas/ações das permissões existentes e manter a verificação nos
  endpoints. Curso/admissão/aparelho/acompanhamento não são liberados pela lista.
- [x] Corrigir capacidade/guia: acompanhar crianças não consome automaticamente
  vagas de compra própria nem impõe assinatura ao convidado. Criar perfil segue
  o fluxo por fonte já preparado.
- [x] Substituir cache global do menu por estado vinculado à sessão/documento,
  com invalidação em troca/revogação/falha. Nenhum nome da sessão anterior reaparece.
- [ ] Provar página e navegação reais contra o produtor Auth, além dos testes
  de componente. Manter identidade dos responsáveis e viewport320/390/768/1280.

## Unidade4 — fronteiras adjacentes e aceite integrado

- [ ] Auditar todos os consumidores encontrados no inventário048: conta/planos,
  inscrição por código, seleção de participante e oficinas. Leitura financeira
  mantém a autoridade financeira própria; nem toda criança guardada pode ser
  atribuída a qualquer compra, fonte ou inscrição. Registrar a rota competente
  de seleção de cada domínio, sem união universal de perfis.
- [ ] Preservar entrada Study e seletores de suporte. Não reabrir select legado
  para perfil canônico nem inferir irmãos/visitas por pagador ou guardião comum.
- [ ] Testes dirigidos, revisão independente e regressão dos contratos afetados.
  Tipos/build/navegador e SQL completo no GitHub; não repetir validações pesadas
  locais ou dispensar o CI global. Corrigir todos os achados deste recorte.
- [ ] Qualificar os leitores e os escritores A1+A2 como corte conjunto antes de
  ativar coorte. Só então retomar o roteiro de staging e A8. Registrar SHAs,
  migrações efetivas, variáveis e provas; não confundir push, mock e implantação.
- [ ] Fechar048003 somente quando a criança canônica e B percorrem as páginas
  reais e leem o histórico correto, com revogação/privacidade provadas. A fase
  permanece aberta até seus demais requisitos e aceites integrais.

Unidades1 e percurso local da3 preparados e testados, com revisão independente.
Dashboard local da2 composto; fontes externas ainda pendentes. Isso ainda
não qualifica navegador integrado, corte ou implantação. Evidências e limites em
`docs/implantacao/fase-1/diretorio-parental.md`. Regularização etária de perfis
existentes é outra unidade da A7; o diagnóstico está em afericao-etaria.md e
deve conservar declaração insuficiente, políticas publicadas e revisão humana.
