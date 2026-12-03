# Materialização da identidade infantil — P1-02

O produtor Members recebe o aprendiz pendente com custódia familiar comprovada
pelo Auth, operationId e snapshot histórico do criador. Não recebe conquistas,
licenças ou identidade de responsável atual. Reutiliza a reconciliação pedagógica
existente, com o mesmo perfil e snapshot; não fabrica conta nem troca o criador.

POST `/members/internal/kids-journey/materializations` usa a DI real e exige
MEMBERS_PROFILE_ADMISSION_TOKEN; recusa Bearer e qualquer x-auth-*. Corpo Core
estrito, resposta privada sem cache, 202 enquanto a política não estiver pronta,
409 para conflito de identidade/operação. Não existe entrada pública no Gateway.

0186_third_fabian_cortez, gerada pelo CLI oficial, cria somente duas tabelas:
canonical_learner_profiles registra identidade, snapshot e encerramento terminal;
learner_materialization_operations fixa nonce/perfil/hash mesmo antes do seed e
conserva o primeiro checkpoint de sucesso. Retry reconcilia a política atual sem
reescrever o comando original. O CHECK exige versão e conclusão ambas presentes
ou ambas ausentes, inclusive diante da lógica SQL de NULL.

Ordem: operação → conta histórica → perfil infantil → quota → gamificação →
política. A cerca de exclusão do login não encerra a criança. O inicializador
legado recusa classificação canônica. A purga legada confere escopo antes dos
efeitos e novamente após adquirir as quotas, antes dos DELETEs; conserva a cerca
de captura antes dessas quotas. Uma recusa desfaz toda a transação, inclusive a
cerca inserida. Isso fecha a disputa em que uma materialização termina durante a
espera de uma purga de outro login que recebeu o perfil como alvo.

Provas locais: 14 testes/60 asserções SQL reais, 49/256 de regressão da Jornada e
purga e 5/18 da rota legada. Incluem criador removido com UUID compartilhado ou
distinto, nonce adulterado, seed indisponível/retomada, cerca infantil terminal,
disputa real de locks e servidor real. Reviews019 registra os três achados e
RED/GREEN. Logs em D:/sistema-zero-review-fase1-20261129-evidencias.

Os rascunhos inéditos0186 foram retirados pelo CLI oficial antes de regenerar a
versão final. Não reaproveitar bancos locais onde esses rascunhos foram aplicados.
Migrações publicadas até0185 permanecem intactas. Preflight de01:03UTC em
01/12/2026 foi somente leitura: nomes novos ausentes, Members staging8ad/prodd726.
Reconciliação do journal de produção continua obrigatória antes de promoção.

Este bloco não ativa criação familiar. Faltam consumidor Auth/tentativas/worker,
integração dos demais escritores e leitores LearningOwner, arquivo infantil,
remoção adultaV2 e UX. A classificação não concede autorização de acesso e não
substitui guarda, idade, custódia ou licença. P1-02 continua em execução.
