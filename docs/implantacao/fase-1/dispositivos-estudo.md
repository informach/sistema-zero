# P1-02 — aparelho familiar e histórico de autorizações

Este bloco não encerra a P1-02. As rotas públicas de família/convites estão registradas no Gateway desde a A3 e a experiência parental ganhou consentimentos e cadastro canônico na A7 (02/12/2026), sem ativação real de famílias; admissão por fonte, aferição, exclusão adulta V2 e demais leitores permanecem abertos. A nova oferta continua fechada.

## Identidade e autoridade

O aparelho canônico pertence à família durável. Dois guardiões podem autorizar crianças dessa mesma família no mesmo navegador. A guarda atual de cada perfil continua obrigatória; uma família não recebe acesso por conhecer o aparelho da outra. Mesmo um adulto que acompanha crianças de duas famílias não pode misturar essas famílias numa credencial viva. O código recusado por esse conflito não é consumido.

O accountUserId do aparelho é somente o registro histórico de quem o cadastrou, anulável e sem FK destrutiva. O autorizador de cada grant é um adulto real, distinto do proprietário financeiro. A autorização atual vem desse grant, da sessão e da prova vigente; não vem do cadastrador do aparelho. Não criar conta artificial nem trocar o pagador para resolver a identidade.

Um guardião com organize_activities atual pode consultar e gerenciar as autorizações do perfil, inclusive as emitidas por outro guardião. A auditoria registra o ator da alteração; a autoria original do grant não muda. Renovar não transfere autoria nem supera retirada/expiração da guarda do autorizador. Para trocar o autorizador, emitir nova liberação.

Recuperação de custódia suspende o estudo: não emite código, não cria grant e não valida entrada/JWT/refresh. Mantém os poderes parentais atuais necessários à regularização. Custódia institucional provisória também não ganha acesso por este protocolo familiar.

## Slot e histórico

study_grants conserva exatamente a unicidade produtiva de device_id/profile_id. Guarda o slot atual ou seu último encerramento. Enquanto não encerrado e com o mesmo autorizador, uma liberação pode renovar esse slot. Encerramento ou troca de autorizador produz outro ID.

Ao substituir o slot, a mesma transação arquiva seu snapshot terminal em study_grant_history, encerra a sessão antiga, remove o slot anterior e insere o novo. Conserva ID original, autor, criação, vencimento e encerramento no arquivo. Erro em qualquer passo desfaz o arquivo, a troca e a revogação da sessão. Conflito de ID histórico não é ignorado nem sobrescrito.

Histórico nunca participa de activate, validateSession ou recuperação de código consumido. O código antigo continua apontando para o ID encerrado; não é redirecionado ao novo grant. A lista parental une slots e histórico num único snapshot SQL. Renovar ou renomear histórico devolve STUDY_GRANT_CLOSED/409; revogar algo já arquivado é um no-op autorizado, sem reescrever o snapshot.

A retenção do arquivo usa endedAt, o menor prazo entre vencimento original e revogação, durante os 90 dias previstos. archivedAt não reinicia a retenção. A purga contabiliza os arquivos removidos no total de grants. Esquecer o aparelho também elimina seus arquivos pela FK; o log de auditoria fica separado.

## Esquecer o aparelho

Exige SID parental atual e autenticação recente. Para apagar o aparelho inteiro, o ator precisa de organize_activities vigente em todos os perfis associados, inclusive no histórico retido. Acompanhante de apenas um dos filhos não remove os acessos dos demais. Pode gerenciar a autorização da criança que acompanha pelos comandos daquele perfil.

O protocolo trava ator → usuário → perfis em ordem → sessão → aparelho. Depois de travar o aparelho, confere novamente o conjunto de perfis; mudança concorrente de escopo interrompe a operação. Em aparelho vazio, o cadastrador atual ou a administração familiar habilitada pode removê-lo, com a mesma verificação de sessão/recência.

Conserva o menor validUntil de SID, recência, associação, guardas e provas até concluir a validação final. Expiração durante a consulta de outro filho, gravação ou auditoria faz rollback do DELETE e do log. VerifiedParentSession inclui expiresAt para não perder o prazo do SID quando não há perfil associado.

## Migração e ativação

1. Publicar a expansão aditiva e o produtor, mantendo ausentes as rotas públicas novas de guardiões/convites. A migration0038_chief_kylun é gerada pelo CLI oficial: tabela nova de histórico, family_id, referência histórica anulável do cadastrador e constraints. Não remove o índice único produtivo e não cria índice em tabela ativa. Índices novos pertencem somente à tabela criada no mesmo arquivo.
2. Qualificar tipos e SQL no GitHub. O pipeline canônico implanta o produtor; não cancelar gates nem executar rollout paralelo. A falha do preDeploy mantém a versão anterior; não executar apply manual em produção.
3. Confirmar o Auth no SHA preparado, ready e sem escritores anteriores atendendo. Registrar evidência do deployment e do encerramento das réplicas anteriores. Um resultado SQL verde ou smoke de uma réplica não substitui essa prova.
4. Somente depois executar backfill, ensaio remoto do protocolo novo ou integrar/publicar rotas, BFF e telas de guardiões. Nenhuma família real é ativada por esta documentação ou pelo preflight. A P1-20 exige preparar também o produtor de produção antes da abertura da oferta completa.

A publicação da expansão preserva o SQL legado de único autorizador. Durante a janela de convivência, não se declara ativada a nova garantia de terminalidade nem se introduz autoria compartilhada pelo fluxo público. A garantia nova vale prospectivamente após a retirada comprovada dos escritores antigos. Antes disso, as rotas públicas novas permanecem fisicamente ausentes, sem backfill ou ensaio que introduza esse tráfego. As provas de SQL legado não alegam comprovar a retirada operacional das réplicas.

O backfill explícito preserva uma sessão existente enquanto migra irmãos em itens separados. Um aparelho legado só recebe family_id quando todos os grants não revogados estiverem na mesma família canônica. Até esse ponto, a ponte de leitura continua limitada ao cadastrador/autorizador/proprietário histórico coincidentes e exige a guarda canônica atual para cada perfil já convertido. Perfil com custódia NULL continua exigindo ausência de todo histórico de guardião. Não há correção oculta no startup nem reabertura pelo antigo proprietário.

Rollback antes da ativação conserva a expansão e o índice original. Depois da ativação/histórico real, o alvo de rollback precisa compreender o arquivo e a terminalidade; não voltar ao binário antigo que reabria o último grant encerrado. Corrigir por avanço quando não houver versão compatível qualificada. Não apagar arquivos, colunas ou snapshots para desfazer um rollout. IDs infantis e projetos ficam preservados.

A exclusão legada do novo binário elimina seus aparelhos sem família antes de remover o adulto. O protocolo familiar V2 deve preservar aparelhos da família e limpar o snapshot do adulto conforme sua decisão de remoção; esse trabalho continua aberto. A versão anterior consegue concluir sua ordem SQL sem uma nova ação de FK interferindo: eventual credencial legada órfã não autoriza porque a conta atual deixou de existir, e sai pela retenção. Isso não equivale a implementar exclusão familiar V2.

## Evidência

[Preflight somente leitura em staging](evidencias/p1-02/device-migration-preflight.json): Auth8ad59ead, 38aparelhos, 45grants, zero códigos/famílias, zero pares duplicados e índice original válido. Sem identificar usuários, exportar credenciais ou escrever dados.

Provas locais com PostgreSQL real incluem: guardiões distintos no mesmo aparelho, duas famílias do mesmo adulto, troca de autorizador, preservação de sessão de outro filho, retorno privado após expiração, esquecimento integral, expiração durante a última validação de dois filhos e de aparelho vazio, recuperação de custódia, SQL ON CONFLICT antigo, ordem antiga de exclusão, rollback entre arquivo/inserção e retenção original. Os relatórios da etapa registram as contagens frescas. Qualificação remota e implantação deste novo commit ainda precisam conclusão.
