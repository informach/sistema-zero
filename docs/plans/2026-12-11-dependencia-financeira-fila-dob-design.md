# F08 — mudanças de nascimento sem varredura contínua de toda a população

Trabalho autorizado, não implementado/qualificado ainda. Complementa o desenho
financeiro. O benefício depende sempre do fato Auth corrente; esta fila contém
somente dicas para atualizar os metadados e agendar reconciliação de vagas.

O ciclo atual20fontes×20perfis limita trabalho por operação, mas revisitar todos
os conhecidos após60s não é suficiente para crescimento ou para priorizar DOB
alterado com um grande backlog inicial. Não implantar esse agendamento como final.

## Produtor Auth durável

1. Tabela privada de dicas pendentes, por profileId, com profileAgeVersion,
   changedAt, claimId e leaseUntil. Sem nascimento/nome/guarda e sem concessão.
   Não ligar o evento à permanência do perfil por FK que possa apagar trabalho.
2. O gravador central de detalhes publica na MESMA transação quando ageVersion
   muda de fato num perfil de custódia family_account. Upsert coalescente mantém
   a maior versão e limpa a lease ao chegar nova mudança. As duas escritas de
   DOB institucional são só provisional/familyIdNULL, não têm dependência familiar;
   documentar/testar esse limite, e revisar demais caminhos de mudança de idade.
3. Endpoints S2S estritos e versionados claim/ack, token interno e consumer=members.
   Claim usa FOR UPDATE SKIP LOCKED, lote<=100, lease5min e nonce. Não segura
   transação durante HTTP. ACK apaga apenas profileId+ageVersion+claimId iguais;
   atualização de DOB posterior ao claim nunca é perdida pelo ACK anterior.
4. O pedido/transporte/SQL têm janela física2s e orçamento restante. Claim perdido
   pode ser repetido após a lease, sem alterar dados pedagógicos. ACK é uma nova
   operação operacional, não renovação de identidade/licença. Nada desta fila
   pode servir de fato financeiro ou autorização parental.

## Consumidor Members e prioridade

1. Persistir dica em tabela própria (profileId, ageVersion, receivedAt), coalescer
   apenas versão maior; repetição da mesma versão conserva o instante original.
   Só ACK do Auth depois desse commit durável. Não depender de memória, webhook
   best-effort ou timestamp/cursor de sequência que possa saltar commit atrasado.
2. Selecionar fontes/alocações financeiras ativas dos perfis pendentes primeiro.
   Preparar Auth atual fora dos locks, source→allocation+CAS do gravador existente.
   Priorizar candidatos desses perfis na pré-leitura por fonte: consulta IN usa
   índiceativo source/profile, depois completar até20 com os candidatos ordinários.
   O conjunto final de fatos continua<=100. Evitar CASE+sort de100000 linhas.
3. Manter a dica enquanto existir alocação financeira ativa sem a versão factual
   correspondente ou sem processedHintVersion suficiente. Esse contador captura
   somente a dica vista na pré-leitura ANTES do Auth RPC; timestamps não resolvem
   a corrida entre réplicas com relógios divergentes. Apagar com CAS da versão da
   dica processada. Fato unknown pode concluir o processamento capturado, mas
   conserva capacidade e metadados financeiros; nunca inventar ageVersion. Dica
   nova durante a consulta não pode desaparecer por causa do probe anterior.
4. O fallback periódico dos conhecidos pode ser diário; cachedcut vencido merece
   fila curta própria, com retry limitado para unknown. Índices existentes de
   due e probe suportam as duas consultas. Revisar plano real em PostgreSQL na
   nuvem com volume representativo, não apenas inferir eficiência pelo LIMIT.
5. Ciclo sob lock de sessão existente, HTTP fora de SQL. Prioridade não pode
   impedir a recuperação de legadoNULL nem a continuidade independente30/90.

## Provas necessárias antes de implantação

- Alteração real de DOB no Auth gera dica atomicamente; rollback não deixa dica.
- Claim concorrente não duplica; lease perdida recupera; ACK antigo não apaga
  versão nova; callback lento/relógio civil parado não renova o prazo.
- Members commit antesACK; repetir mesma dica é idempotente; queda entrecommit e
  ACK recupera sem perder o novoDOB ou zerar o progresso da fila.
- Perfil com mais fontes ativas que o lote avança sem varrer a população toda;
  dica nova durante reconciliação não desaparece; unknown não libera vaga.
- Fato Auth realmente produzido e consumido no teste integrado, sem apresentar
  frames sintéticos como prova dessa integração.
- Gerar migrations oficialmente (Auth0072 após0071; Members0327 não aplicada pode
  ser regenerada a partir0326 com backup), sem editar SQL/meta/journal gerados.
- Tipos, PostgreSQL, concorrência, navegador e perfil pesado somente na nuvem.

Não fecha F08: a ponte adulta histórica, demais leitores e o uso do corte corrente
na continuidade ativa antes do worker permanecem no desenho principal.
