# F17 — reversão manual de junção, conferência nominal

Ainda em qualificação. Preparação privada, sem implantação em staging/produção.

## Origem e prova

O repositório aceitava `staffId` sem sessão, conta ou conferência. RED5677835791,
QA48867601120/job150275060365: usuário ausente foi aceito e a fila alterada.
A tentativa anterior74fa131743 falhou numa fixture e não prova esse achado.

## Correção candidata

- Caso explícito de disputa/recuperação, justificativa, par/run, resumo limitado,
  nonce/hash, pedido repetível e prazo15min; a janela factual continua sendo2s.
- Conta superadmin atual, senha preparada, sessão regular própria e autenticação
  recente relidas no SQL. Impedimento para criador, responsável, titular adulto
  ou membro da família dos perfis. Conta/escola/par/perfis/run/caso na ordem comum.
- Confirmação grava caso e fila atomicamente. Replay devolve o recibo; não reabre
  falha posterior. Compensação automática e arrendamento do worker preservados.
- Gateway explícito e BFF com origem, limite, SID documental e DTO correlacionado.
  O envio ao Gateway confere o mesmo SID antes e depois de refresh; proteção
  reaproveitada na revisão de responsáveis e na renovação operacional.
- Admin `/admin/juncoes`, restrito a superadmin: referência, perfis, motivo,
  contagens e etapas; confirmação explícita, step-up existente, consulta após
  resposta perdida. Hook comum de sessão/respostas atrasadas com a renovação.

## Migração

Auth0071_profile_merge_staff_cases, gerada pelo script oficial após correção do
schema. SHA c9bdc2c644928687dc79e0dda671ea992a49ff32cc664ab81ad258004e4dd693;
when1797023218254; prevId confere0070. Só tabela, FK cascade do run e seus índices.
Não exige backfill; não muda runs existentes. Rollback do aplicativo não apaga a
tabela nem o histórico dos casos. A remoção definitiva do run remove seus casos.

O primeiro SQL privado828e9ca14c continha parâmetro `$1` em CHECK, além de permitir
NULL na data de confirmação. Não foi implantado. Schema corrigido e0071 regenerada
oficialmente em fb66187ad1; o arquivo e o journal não foram editados à mão. Backup
local: qa-familia-staff-schema-before-regeneration-828e-20261211.

## Evidências e limites

fb66187ad1/QA48875901031: cadeia SQL150304765931 SUCCESS, incluindo17 testes112
asserções da junção. Demais11 jobs passaram; tipos Gateway falhou no tipo de uma
tupla de teste (string possivelmente ausente), corrigida com tupla explícita.
Não classificar a execução inteira como verde. Disparo manual retornou422 porque
esse workflow roda por push; o push já o iniciou, sem necessidade de duplicar.

Focais atuais:58 testes367 asserções em nove arquivos, zero falhas. Incluem
Gateway, Core, trabalhador, BFF, SID no transporte e regressões de renovação,
responsáveis, step-up e menu. A primeira execução após acrescentar o destino no
menu apontou sua lista esperada desatualizada; lista e acesso por papel ajustados.

24eb783975/QA48878571495: SUCCESS nos13 jobs, incluindo todos os tipos. SQL
chain150313743925:19 testes120 asserções da junção, inclusive espera física
dividida entre leitura/preparo e consulta recusada depois de COMMIT físico tardio
com relógio civil parado. Interface150313743867 SUCCESS nas larguras320/390/768/1280,
fontes/CSS reais, step-up sem repetição automática, consulta após confirmação
incerta e resposta tardia após troca da sessão. Capturas320 inspecionadas; dados
somem na troca de sessão. A fixture visual controla HTTP e não substitui o SQL.

A conferência visual motivou exibir a referência integral da junção também no
resumo, pois o campo de entrada fica truncado no celular. O refinamento precisa
ser incluído na próxima qualificação integrada. Revisão integral/F08/F47, demais
efeitos dos pares e deploy geral continuam abertos.
