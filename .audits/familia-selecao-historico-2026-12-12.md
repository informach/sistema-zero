# Seleção do histórico na Família — implementação em andamento

O titular entra com sua conta regular D e escolhe seu perfil histórico P. A seleção é intenção:
o Members deve obter do Auth a titularidade atual em toda operação. `SessionUser.id` continua D.
P conserva o criador A, a autoria, os objetos, as aulas e o histórico existentes.

- URL por aba: `perfilDeEstudo=P`; nenhum cookie global de perfil.
- Links e navegação preservam a seleção. Trocar a seleção abre outro documento completo,
  encerrando filas e solicitações da montagem anterior.
- A borda valida a intenção e usa a constante Core `x-learning-profile-id`. O documento fixa
  perfil e SID; chamadas do navegador levam ambos. O gateway não transforma isso em autoridade.
- `LearningDeliveryActor` usa `owned_learner_profile`, mantendo conta D e sessão regular.
  Refresh preserva a intenção e recusa troca do SID, inclusive dentro da mesma conta.
- O namespace físico dos artefatos de P continua infantil. A apresentação e a autorização
  pedagógica são adultas. Isso não cria token, matrícula nem vaga infantil.
- Chaves locais, filas, caches e rascunhos precisam distinguir D/P/SID. Cabeçalhos documentais
  continuam separados dos identificadores físicos devolvidos pelas provas privadas.

Implementado: construtor do ator selecionado e duas pontes de sessão; 28 testes passaram.
Helpers de URL, extração de intenção e chave D/P/SID; transporte fixa a seleção no documento,
rejeita SID/perfil divergentes e não envia a seleção a destinos externos. 13 testes/50 asserções
passaram na prova de domínio e transporte. A meta documental ainda não é emitida pela interface.
Pendente: integrar seleção HTTP/URL na borda, navegação, contexto e chaves do cliente,
correlação das provas e integração visual com a continuidade.

Pontos concretos encontrados: `captureFreeToolAccessRead` ainda constrói somente o ator da conta;
`captureCourseDownloadRead` exige que o sujeito seja `SessionUser.id`; a porta causal do Pinta
confunde apresentação com audiência física. Corrigir esses contratos antes de liberar a seleção.
O namespace do R2 só vem da identidade atestada pelo Members, nunca da seleção do navegador.

Qualificação obrigatória: conta própria/Owned/Kids/suporte separados, seleção malformada,
troca de SID/perfil, refresh, outra aba, cancelamento e ACK tardio, acesso independente da licença,
catálogo, aula, progresso, criações, rascunhos, download/exportação e histórico após o corte.
Esta auditoria não declara a interface concluída nem implantação em staging.
