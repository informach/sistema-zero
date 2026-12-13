# Retomada da revisão integral Família

Salvamento solicitado pelo usuário em13/12/2026,05:06UTC. **Revisão aberta;
interrompida para desligamento do computador. Não declarar concluída.**

## Onde retomar

- Workspace de trabalho: `C:/Users/tocha/projects/sistema-zero-review-continuity-20261210`.
- Branch local: `qa/familia-continuidade-20261210`.
- Último código: `464d0119fc06096b537e39311b27ff26b24dc307`.
- Backup remoto completo deste salvamento: `qa/familia-review-saved-20261213`.
- Candidata funcional remota: `qa/familia-notes-subject-expand-20261213`.
- Candidata de imagem: `qa/runtime-observation-batch-20261213`.
- Comparação preparada: `qa/runtime-observation-batch-native-20261213`.
- Evidências e scripts operacionais adicionais estão em
  `C:/Users/tocha/projects/sistema-zero/tmp/revisao-familia-2026-12-10`.
  Os checkpoints anteriores foram preservados. Evidências pequenas desta rodada
  também estão em `.audits/familia-checkpoint-20261213/` neste repositório.

Não fazer push indiscriminado para a branch remota original de continuidade:
ela possui gatilhos de diagnósticos de desempenho. Os refs acima preservam o
trabalho sem iniciar outra implantação ou duplicar medições.

## Objetivo e decisões preservadas

Revisar e corrigir integralmente a proposta Família do PDF e o guia pedagógico
DOCX dos Downloads. Faixas substituem a Jornada do Criador. Soluções na raiz,
sem código morto/duplicado, com desempenho, Railway e Cloudflare conferidos.

Autonomia aos18; dependência financeira até24completos, saída Kids aos25.
Preservar perfil físicoP, criador históricoA e conta titularD; nenhuma cópia de
histórico, licença fictícia ou Study fabricado. Contato próprio verificado e
testemunho dos responsáveis, sem veto parental permanente. Compartilhamento
revogável. Retirada de outro responsável, exclusão e junção exigem concordância
dos afetados; equipe apenas em disputa/recuperação.

Produção somente leitura; alterações e deploys de staging autorizados. Não
pedir novamente login Família/Cloudflare: usuário orientou continuar sem login.
SQL, tipos, builds, navegador e desempenho pesados somente no GitHub. Não usar
subagentes. Não editar DDL, snapshots ou perfis gerados manualmente.

## O que está efetivamente em staging

CI e deploy `49060810832` de `b6cee40a2c83a9ae942b328bc37d3899f96d01f5`
concluíram com sucesso. Às04:45UTC, leitura dentro dos oito processos confirmou
esse SHA: Auth, Members, Gateway, Hub, Família, Kids, Admin e Escola.

O Hub novo passou a marcar sua contenção histórica corretamente. O circuito
foi observado fechado sem reset. Nos logs04:30:48–04:32:48UTC, a rota
administrativa teve124requestIds/200 e nenhuma série503; a rota histórica
continuou122/503 previstos. Não é prova de carga ou de login de comprador.

Os cinco hosts Railway de staging responderam200 na saúde, com TLS1.3 e
certificados até24/02/2027. Cloudflare04:33UTC: Worker ativo
`02f4eead-c82b-4dff-b0d4-656966a6cb3e`,20bindings, três R2 no bucket
`sistemazero-studio-artifacts-staging`, catálogo Python
`791b5c533b7722660ef08566beb1966050fe31ed2270f258b5bdf25701738463`.
Nenhum Worker/R2 foi promovido por esta rodada.

O Git remoto de staging avançou depois para
`3423b2746607e087183db4e0217ab462dd46c4ea`, com transferências Python
limitadas/paralelas. Essa atualização foi integrada à candidata emd27aa21cae.
Seu CI `49065238977` consta cancelado; não usar como qualificação nem reverter
a atualização. A imagem pública `49065239078` passou, mas isso não autoriza
publicação de Worker sem os demais gates. Conferir novamente a origem na retomada.

Na conferência final do salvamento, `git ls-remote` mostrou staging ainda mais
adiante: **`bc87c99e8aa13212f9f4b4669aa454eb39326c82`**. Esse avanço posterior
**não está integrado à candidata464d nem foi revisado nesta rodada**. Fazer fetch,
comparar e preservar sua implementação antes da próxima qualificação/promoção;
se alterar a impressão digital, regenerar oficialmente e qualificar a combinação.
Não sobrescrever a staging com464d e não tomar a imagem b275 como imagem dessa
combinação futura. Os runs em execução podem concluir normalmente no GitHub.

## Correções privadas preservadas nesta rodada

1. Permissões entre responsáveis usam proposta e concordância, nunca escrita
   unilateral. Auth tem POST `/auth/profiles/:id/guardian-permission-changes`;
   PATCH legado recusa sem efeitos. Convites começam com a gestão já autorizada
   do emissor. Ampliação acima da prova original pede revisão protegida.
2. O navegador também usa POST próprio
   `/api/familia/children/:id/guardian-permission-changes`. BFF PATCH legado
   recusa antes de Auth; tela antiga não cria proposta incompatível. Escolhas
   ficam bloqueadas durante o envio. Navegador remoto agora cobre proposta,
   permissões intactas, retirada do pedido e fila vazia.
3. Concorrência da anotação: edição durante PUT não libera segundo envio nem
   recebe confirmação indevida; GET atrasado não repõe frase apagada.
4. Expansão compatível do armazenamento da anotação: tabela existente,
   namespace gerado e índice novo, chave antiga preservada e cerca que ainda
   impede notasP. RemoçõesD explicitamente limitadas ao namespaceD.
5. Fonte do apelido no Hub usa a identidade qualificada, inclusive P/D com
   UUIDigual; não consulta o apelido da conta para um perfil nem ignora janela.

QA `49064531635`/fa4758e809 e QA `49066952636`/188d1b6e07 passaram20grupos.
QA `49068898616`/b624564336 também passou20grupos. **A extensão mais recente
do POST navegador/BFF ainda está no QA `49069779799`, em execução no salvamento.**
Focais locais mais recentes: BFF18/109, DOM5/25, apelidos/privacidade14/63.
O CI completo privado foi substituído durante as correções; não há FULL fresco
aprovado da fonte464d. O FULL antigo131633c609/49059292150 passou, mas não
qualifica as mudanças posteriores. Rodar novo FULL após resolver o QA atual.

## Migrações: primeira onda ainda não aplicada

Auth oficiais0062/0063/0064 e Members0332/0333 continuam privadas. Preflight
staging04:33UTC:3consentimentos compatíveis, FK validada, governança privada
ausente; anotações0linhas/8192bytes, chave antiga presente, colunas novas ausentes.

Members `0333_course_next_step_subject_expand.sql` foi gerado oficialmente em
`49064842387`, fonte d104148d8ec673a2bbd00c0c502b13144816a5f2.
SHA256 `6e07059cbea26c93365ffb0e1ad6465d1408efa1ccc74f70771e0b00a935be84`.
Prefixo do journal, snapshot anterior, delta exclusivo e chave antiga conferidos.

O teste SQL travou ao passar uma Query preguiçosa diretamente a rejects do Bun.
Reprodução com a classe real do postgres.js confirmou; `.execute()` antes da
asserção corrigiu a causa. QA188 passou os três casos SQL. Não aumentar timeout
nem alterar a migração para resolver esse problema de fixture.

**Duas implantações reais:** implantar/confirmar todos os escritores da expansão
antes de gerar/aplicar a contração e habilitar notasP. Não juntar as duas ondas.

## Executor: próxima qualificação, nenhuma promoção antecipada

42f passou32amostras/160veredictos, mas foi bloqueado por tempo. Perfil pareado
`49065220390` confirmou35d30.989,25ms vs42f32.652,75ms (+5,37%). Diagnósticos
SwiftShaderINI não mudaram threads e foram descartados. Não alterar relógios,
FPS, passos, critérios, posições ou orçamento para forçar aprovação.

Candidata atual agrupa valores do mesmo checkpoint, até6por chamada, mantendo
leitores de texto/console separados e paralelos.9casos/21asserções focais passaram.
Inclui a otimização pública das transferências Python. Perfil **oficial** gerado
em `49068466933`, fonte d27aa21cae2c4e70106e2dd130ad7c0003890f2c;
11saídas comparadas, somente o perfil mudou:

- Imagem fonte: `b27593f5aacb92ba76a5f0a6c79509069ad54cb8`.
- Run da imagem: `49068687598` — em execução, testes de missões Python no salvamento.
- SHA256 do arquivo de perfil: `88315070bb065d24e8217c1dde38640881d3ed07ed8986c0088ddfb64348ccc9`.
- runtimeFingerprint: `43b965ef9734b1c2da1f31481e2bca79ee3bf1192a61ca2390dcafc0e8e033ba`.

**Ainda não foram disparados os novos32casos nem a comparação.** Ao retomar:
conferir run/imagejobSUCCESS e origem exata; usar ref
`qa/runtime-observation-batch-native-20261213`, que já pina essa imagem.
Disparar `objectives-gameplay-diagnostics.yml` com image_run49068687598,
image_sha b27593f5aacb92ba76a5f0a6c79509069ad54cb8,
native_image=true, qualification=true, capture_diagnostic=false.
Disparar `runtime-gameplay-comparison.yml` no mesmo ref. Conferir os JSONs
pequenos: jobSUCCESS não prova ganho. Não baixar imagens grandes localmente.

Os runs anteriores49066592589/49067962425 e FULLs supersedidos foram cancelados
por esta revisão antes de publicar, pois o código mudou ou staging avançou.
Não cancelar ondas compartilhadas. SDK/catálogo oficial precisa ser publicado
pelo pipeline correto antes de ativar Worker qualificado; preservar seu source
original0d087, os bytes oficiais e as credenciais existentes.

## Pendências do objetivo geral

F08 continua **OFF**. Faltam planos legados de jogos do Pensa (acervo de quadros
não os inclui;2planosKids reais foram inventariados), transporte/produtores Own
do Hub e anotaçõesP após a primeira onda. Schemas Pensa subject/history estão
isolados, sem DI/geração: não ativar V2 cegamente nem inventar atorStudy.

No Hub, identificar experiência adulta pela variante de entrega, preservando
namespace físicoP. Conferir acordos da comunidade, fonte de identidade pública,
licenças por espaço/ação e produtores antes de habilitar seleção; não bastam
mudanças de cabeçalho ou SDK global. Ainda não foi implementada essa fatia.

Fechar a matriz D01–D26, incluindo comércio/Escola/privacidade e desempenho
autenticado. Ofertas297/3190 e extras49,90/539 permanecem rascunhos: não inventar
aprovação, cobrança, envio ou aceite. O histórico de denúncias continua protegido.
Próxima implantação privada exige QA/FULL exatos, migrações oficiais, preservação
da staging atual e conferência efetiva depois do deploy. Não encerrar a revisão
apenas com o salvamento ou com aprovação dos testes.
