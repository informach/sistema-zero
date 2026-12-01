# Recuperação durável do cadastro e da troca de fonte

Objetivo044001/003: resposta perdida/recarga não cria outra criança nem outra
troca automaticamente. Ajustes pertencem à coordenação; proposta comercial e
identidades visuais existentes permanecem critérios de aceite.

## Contrato e persistência

- Reutilizar profileCreationIntents e profileAdmissionChanges como recibos
  canônicos (userId+requestId e hashes existentes). Sem outra fila de admissão.
- Recuperação por kind=create|change +nonce, com estados not_observed,
  closed_without_effect, resultado registrado disponível ou registrado sem
  autorização atual para seus detalhes. Perda de responsabilidade não vira
  inexistência. Nunca confiar em família/perfil enviados pelo browser.
- Criação recuperada pode fornecer FamilyProfilePreparation somente com
  custódia/responsabilidade/gestão atuais; troca identifica tentativa registrada
  e exige consultar a admissão atual antes de novo comando. Rótulo corrente da
  criança e família somente sob autorização atual; sem DOB, formulário ou hash
  do comando original. Rótulo nunca é persistido no navegador.
- ACK explícito/idempotente com acknowledgedAt nullable nas duas tabelas.
  GET não reconhece nada. Lista própria de não reconhecidos, paginada por tipo,
  recupera resultados entre sessões. ACK não apaga recibo nem libera nonce.
- Encerramento negativo pequeno: PK(userId,kind,requestId), closedAt; sem
  profileId/attemptId/payload fictício. Sem backfill de ACK nem TTL que reabra
  comandos. Migration Auth0049 reservada, somente gerador oficial.

## Concorrência e autorização

- prepare: profile:ator→users UPDATE→sessão→família/membership. change já usa
  profile:ator→users UPDATE→família/perfil→sessão. Não introduzir inversão.
- Ambos verificam nonce encerrado sob a cerca de ator antes de efeitos.
  close_if_uncommitted usa essa mesma cerca e sessão parental atual: recibo
  existente prevalece; só ausência comprovada sob lock permite tombstone.
- POST ganhou a cerca: fechamento retorna registrado. Fechamento ganhou:
  POST tardio é recusado. GET not_observed sozinho nunca permite novo nonce.
- Leituras usam readForCurrentParent, RR readonly, validade original/finalguard.
  Não chamar helpers com FOR UPDATE numa leitura readonly. Escritas usam
  withCurrentParentCommand e desfazem tombstone/ACK/auditoria ao vencer prazo.
- DTO mínimo sempre por ator próprio; perfil/apoio/impersonação não são sessão
  parental. Responsabilidade/família mudadas preservam o fato histórico sem
  expor detalhes ou conceder leitura pedagógica. Nenhuma RPC sob locks.

## API e experiência

- GET /auth/parents/profile-requests (kind/cursor/limit), GET /:kind/:requestId,
  POST /:kind/:requestId/close-if-uncommitted e POST acknowledgement.
  Gateway/BFF seguem sessão parental, CSRF e private,no-store; campos estritos.
- Congelar nonce e comando completo em memória antes de enviar; bloquear
  edição enquanto envio/resultado incerto. Retry usa corpo e nonce originais.
- Guardar apenas referências opacas, versionadas e vinculadas à conta atual;
  não guardar nome/nascimento/declarações/token. Não limpar a referência
  automaticamente antes de resolver ou fechar sob a cerca do servidor.
- Uma chave de armazenamento por nonce, com Web Locks no check+registro antes
  do envio, impede que duas abas com o formulário aberto criem dois comandos.
  Sem coordenação disponível o envio fica bloqueado com orientação. Resultados
  encontrados só no servidor também são lembrados antes de ACK; resposta perdida
  do próprio reconhecimento não libera formulário novo. Sem TTL de incerteza.
- Resultado cancelled tem reconhecimento explícito e retorno à Família, sem
  criar outro perfil automaticamente. Atualização de fontes limpa a seleção;
  envio exige versão presente no inventário atual e capacidade disponível.
- Na recarga, recuperar antes do formulário novo. Resultado encontrado retoma
  perfil existente; comando perdido sem resultado permite nova consulta ou
  fechamento cercado explícito. Só closed_without_effect abre novo formulário.
- Recuperar trocas do mesmo modo e ler admissão atual. Lista do servidor cobre
  ACK perdido e troca de sessão; lista vazia não prova ausência de POST em voo.
- Famílias para criação precisam de fonte canônica administrável/paginada,
  com identificação compreensível e escolha explícita. Não escolher o primeiro
  vínculo nem promover membro apenas financeiro. Essa parte fecha044003.
- Reutilizar ParentShell/ações/estilos Kids dos pais. Sem códigos técnicos ou
  IDs expostos como rótulos de produto. Falhas têm retomada e ajuda claras.

## Provas e entrega

- SQL real: ACK perdido, sessão nova, mesma criação/troca, resultado histórico
  separado da tentativa atual; isolamento entre usuários e perda de guarda.
- Ambas ordens da corrida close/POST; atraso real e replay, sem tombstone
  contraditório; timeout/recuo de relógio desfazem escritas e ACK/auditoria.
- BFF/Gateway: origem/CSRF/identidade/correlação/DTOs/no-store; sem usuário
  autoritativo no body. Sem worker em GET/list/ACK/close.
- Browser GitHub: criação confirmada/ACK perdido→recarga→mesmo perfil;
  troca confirmada/ACK perdido→recarga→mesma tentativa e consulta atual;
  comando perdido→fechamento→novo formulário sem corrida tardia.
- Review independente somente leitura, tipos e CI completos no GitHub;
  confirmar SHA efetivamente implantado. Não habilitar ofertas/purga nem
  declarar P1-02/P1-03 concluídas antes dos aceites integrados.
