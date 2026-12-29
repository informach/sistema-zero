# Consulta qualificada de acesso ao Clube e ao Mural

Unidade aditiva da P1-02/P1-03. O produtor privado está composto no Members; a
substituição conjunta dos consumidores do Hub continua uma entrega separada.
Não ativa venda, remoção adulta, oficinas ou uma guarda comercial nova.

`POST /members/internal/hub-access-check` usa o token interno do Members. Não
há rota no Gateway. Cabeçalhos de identidade humana/Bearer são recusados. O
corpo declara somente ator autenticado original, propósito e referências únicas
ordenadas. O Hub não escolhe pagador, papel, família ou sujeito de dados.

Core `/learning-identity/current-actor` qualifica as fontes já publicadas pelo
Auth: OwnRegular, Study, origem financeira V2 e ciclo de vida factual. É privado
no servidor, separado do barrel portátil. Members e Hub compartilham os mesmos
predicados, preservando seus códigos de erro. O registro privado e sua custódia
precisam concordar entre as fontes paralelas. A negativa factual é terminal;
falha, mistura de fatos ou relógio regressivo tornam a consulta indisponível.

A criança continua sendo P, o criador histórico é A, a sessão pode ser de B e a
licença legada vem de C atestado. Cnull conhecido não assume A ou B. O controle
do Clube é lido por P. A licença segue a decisão V1 existente, cuja leitura foi
reutilizada; o fim real de qualquer matrícula ativa estreita o recibo. Equipe
usa o papel atual atestado, sem matrícula, fonte comercial ou Study inventados.

A leitura SQL é uma transação repeatable-read somente de leitura. Antes de cada
consulta, statement_timeout e lock_timeout recebem o orçamento restante da
janela original; há conferência depois das consultas e do término da transação.
Erros privados não levam SQL, parâmetros ou causa ao transporte. Redirect HTTP
é recusado nos clientes privados para não encaminhar token e SID a outro host.

A resposta conserva identidade, geração UTC6, autorizador, versões, origem
financeira e as referências pedidas. Não conserva frames Auth nem concede
permissão durável para jobs. O cliente Hub compara o pedido integral e mantém
seu próprio prazo junto da janela original da operação até SQL. Não há cache de
permissão por B. `liveMural=unavailable` até a fonte qualificada das ocorrências
oficiais de P1-15/16; uma licença normal válida continua seguindo a regra atual.
Instituição não é assumida pelo Sistema Zero na ausência da fonte da fase2.

## Provas desta unidade

- Auth, Members e cliente Hub reais, três bancos descartáveis: 3cenários,
  25verificações. Incluem A/P/B/C distintos, exclusão A, licença C, controle P,
  Cnull, privado V2, papel atual, guarda revogada, fim real de matrícula,
  bloqueio SQL interrompido em2s e Auth indisponível.
- Fronteira e regressões dirigidas: 32cenários/133verificações. Não substituem
  aceite integrado do Hub geral ou navegador.
- Revisão independente reproduziu redirect307 com credencial/SID sintéticos e
  combinação indevida de origem privada com custódia institucional. As duas
  reproduções e oito testes do qualificador passaram após as correções:10/54.

Logs locais: `.tmp/p102-hub-access-real-reviewed.log`,
`.tmp/hub-access-reviewed-final-units.log` e
`.tmp/current-actor-independent-findings-green.log`. Rodar o probe Auth com
`P102_TEST_DATABASE_URL` e `P102_TEST_REQUIRED=1`; nenhuma conta ou cobrança real.

## Implantação e limite de aceite

Usa AUTH_BASE_URL/AUTH_INTERNAL_TOKEN no Members e no Hub e o token privado já
existente entre Hub e Members. Nenhuma variável nova ou migration. Publicar o
produtor e os DTOs antes de trocar os consumidores gerais. Sem Auth configurado,
o endpoint responde indisponível; ele nunca usa cabeçalhos ou IDs antigos como
alternativa. O corte dos consumidores exige sua própria revisão, migrations,
integração dos jobs/arquivos, tipos, SQL e CI global; esta unidade não encerra
P1-02, P1-03, P1-05, P1-09 ou P1-14.
