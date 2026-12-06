# Recuperação da Jornada nativa em staging — 06/12/2026

## Resultado

Publicação manual autorizada pela Helena, restrita a staging, sobre a lógica nativa nova.
Fonte exata: `304507dd7da9191018396e3e94e0eb07200b3e3d`.
Run de publicação: https://github.com/informach/sistema-zero/actions/runs/47650086924 .
Recibo: `STAGING_MANUAL_RELEASE_VERIFIED`, `fullCi:false`.

| Serviço | Deployment novo | Resultado | Predecessor |
| --- | --- | --- | --- |
| Members |76f7c5cb-0927-4ffc-811b-df33eeaadcfb|SUCCESS|REMOVED|
| Kids |5f5c7224-0c03-4109-a5f6-ab9ba5e2267f|SUCCESS|REMOVED|

Auth e Gateway permaneceram nos deployments conferidos antes da operação. Produção não foi alterada.
A fonte manual contém somente esta correção sobre a baseline61c448e, sem antecipar outras entregas.

## Causa e mudança

O leitor nativo havia sido ativado com histórico ainda sem classificação e coorte de ranking
pendente. `me?ranking=true` recusava a Jornada inteira com503; sem ranking, o histórico recusava409.
Agora o serviço qualifica sujeito, geração, origem e leitura antes de responder. A pendência da
posição retorna `rankingUnavailable:true`; o perfil mostra mensagem própria. Não há posição
inventada, retorno parcial para falha de Auth, leitor antigo ou GET classificando histórico.

A revisão explícita utiliza os produtores factuais atuais do Auth, operador administrativo com
sessão regular real, prazo mínimo original, inventário fechado completo por domínio, hashes,
travas, recibos imutáveis e replay exato. A âncora de um domínio não adota os outros.
Também foi corrigido42P18 no inventário SQL (`table` parametrizada precisa de `::text`).

## Dados e aceite real

Foram lidos previews e aplicadas16 revisões: quatro domínios — gamification, curriculum,
persona e creations — da conta adulta relatada e seus três perfis. As fontes eram inequívocas.
Cada transação provou igualdade dos snapshots antes/depois; só âncoras e recibos foram inseridos.
Não foram reescritos projetos, atividade, conquistas, saldos, grants ou conclusões.

Na conta regular e no Study real do perfil observado: `gamification/me` com e sem ranking,
`studio/unlocks?audience=kids` e `access?refs=estudio-completo,pinta,molda&audience=kids`
responderam200. A conta de equipe recebeu apresentação nominal Kids. O perfil continuou com sua
Jornada coder, capacidades studio/pinta e54 blocos curriculares; não virou uma conta de equipe.
Eventos preservados: conta10 XP/2 moedas; perfil99 XP/55 moedas (contagens de eventos, não saldos).

A distinção de licença continua valendo: a conta da equipe tem acesso aos três produtos; na
sessão Study observada, as três refs retornaramfalse. A correção não concede assinatura nem
transforma papel do responsável em licença da criança. Isso é separado de indisponibilidade.

O teste visual de abrir/criar/salvar/reabrir Python ainda depende do retorno da usuária na aba
autenticada; não foi declarado aprovado. O chunk antigo d7b33ee havia retornado404; a página deve
ser atualizada para a versão ativa. Esse incidente de aba antiga não explicava os409/503.

## Qualificação e limites

- RED47646597213: mesma Jornada válida,200 sem ranking e503 com ranking.
- GREEN47649661304:66 testes focais, sem falhas:2 contrato,26 HTTP,5 contexto,5 SQL de revisão
  e28 SQL de leitores existentes. Typecheck Members passou na mesma fonte exata. Não é CI global.
- A árvore local com C3b foi qualificada no run47650197388: testes funcionais passaram.
  Typecheck encontrou seis erros em `activity-attempt.service.ts:772–804` — campos de permit
  tipados como{} — arquivo não alterado por esta correção. A árvore combinada NÃO está toda verde.
- Run47650234395, provas escolares adicionais:7 testes passaram. O beforeAll de
  `school-profile-provenance.test.ts` falhou com25P01 ao executar LOCK TABLE fora de transação
  no upgrade do harness. Migration/harness não foram alterados aqui; a falha não foi suprimida.
- Não regularizada a coorte inteira da plataforma, nem concluído ranking/league ou a migração
  geral das outras frentes. Os demais sujeitos exigem o mesmo processo de revisão.
- Nenhum build, typecheck, teste SQL ou processo pesado foi executado na máquina local.

## Integração e continuidade

Staging remota recebeu9a71512242. Staging local recebeuc8678867f3 e reconciliou esse mesmo remoto
no merge43e1c93f2f. A resolução conserva proveniência institucional, recusa de histórico escolar
legado e admissão prévia C3b, junto da qualificação por domínio. O CI padrão foi preservado.
O workflow isolado das branches de QA não foi integrado nas stagings.

A próxima onda canônica deve incluir estes commits e resolver os gates das demais frentes.
Não redeployar a baseline61c448e como se ela contivesse esta correção. Evidências operacionais
privadas ficam em `D:/sz-python-staging-20261206`; o recibo público sem dados pessoais está no
artefato do run de publicação. O operador é de execução explícita, não cron ou migração automática.
