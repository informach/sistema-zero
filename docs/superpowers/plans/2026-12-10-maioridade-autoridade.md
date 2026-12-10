# Maioridade: encerramento da gestão infantil

**Decisão aprovada em 10/12/2026:** filhos permanecem no pacote e nos extras com os mesmos preços até 24 anos completos; saem ao fazer 25. Autonomia e consentimento do titular aos 18. O titular confirma contato próprio, os pais confirmam o vínculo do perfil e ele escolhe as permissões parentais revogáveis. Fluxo normal automático; equipe apenas nas exceções. A experiência Kids pode permanecer na faixa Realizador até a mudança para o Família aos 25. Não aplicar a cerca sem a continuidade própria nem inventar consentimentos anteriores.

**Objetivo:** encerrar a autoridade automática dos responsáveis no aniversário de 18 anos sem apagar ou transferir autoria; continuar o benefício familiar até os 25 mediante identidade própria e delegação opcional do titular.

**Arquitetura:** a idade civil de São Paulo limita a autoridade no Auth. Um predicado SQL compartilhado exclui maiores de idade; prazos factuais terminam na meia-noite do aniversário. Cadastro, autoria e histórico permanecem preservados. Não confundir acesso do aprendiz com gestão dos responsáveis.

**Tecnologias:** TypeScript, Bun, Drizzle/PostgreSQL. Fonte: proposta Família, página 15; o guia pedagógico substitui Jornada por faixas e não substitui a regra de guarda.

## Restrições

- Nenhuma cobrança, criação de conta ou transferência de autoria automática.
- Data ausente no legado não inventa nascimento nem confirmação de identidade.
- Não desativar leitores factuais nem contornar as verificações de sessão e guarda.
- Testes pesados e PostgreSQL descartável somente no GitHub.

## Entrega 1: limite factual de autoridade

- [ ] Criar `domain/profile/guardian-age.ts`: `guardianAgeDeadline(birthDate)` retorna o instante do aniversário de 18 anos em São Paulo ou `Infinity` quando a data legada não existe. Reutilizar `adultBirthday` e `saoPauloMidnight`.
- [ ] Criar `drizzle/guardian-age-state.ts`: `guardianMinorPredicate(now)` aplica `birth_date IS NULL OR birth_date > (diaCivil - interval '18 years')::date`. Campo sem função para conservar possibilidade de uso de índice.
- [ ] Aplicar o predicado e limitar os prazos nos leitores de autorização, diretório e cadastro parental, roster do Mural e contexto de consentimentos. Não aplicar a leitores históricos próprios do aprendiz.
- [ ] Bloquear edição e arquivamento pelo antigo dono no caminho legado depois da maioridade, lendo a data sob lock; preservar edição própria do aprendiz onde já permitida.
- [ ] Provar o limite em São Paulo, 29/02, instante anterior e exato da expiração, ponte legada e guarda canônica. SQL deve conferir que o perfil permanece ativo, com o mesmo criador e registros.
- [ ] Retirar a mensagem que promete continuidade da gestão infantil. Mostrar o procedimento assistido sem promessa de transferência ou cobrança.
- [ ] Rodar testes focais e CI remoto; registrar evidências na auditoria.

## Entrega 2: continuidade automática e exceções assistidas

Não encerrar F08 somente com a cerca etária. A continuidade exige consentimento do titular autenticado, confirmação complementar do vínculo pelos pais, decisão auditável e direito familiar compatível até os 25. O código de uso único prova posse do contato, não identidade civil isoladamente. Divergências e recuperação vão à equipe. A autoria infantil mantém seu identificador; o titular pode retirar permissões sem depender do pagador.
