# Envios duráveis da equipe por perfil — P1-02

> **For agentic workers:** usar executing-plans, implementar nesta sessão e revisar/corrigir antes de publicar. Continuar a etapa principal autorizada.

**Goal:** substituir o armazenamento e o worker de broadcasts dependentes da conta criadora por rascunho, confirmação e entrega nativos do perfil.

**Architecture:** duas tabelas aditivas guardam o envio e seus destinatários. O rascunho recebe seleções sucessivas de até 50 perfis do diretório Auth atual, sem limitar o tamanho total do público a 50. A confirmação própria da equipe sela conteúdo e manifesto. O worker consulta fatos Auth antes da transação e, sob locks, confere o propósito confirmado, integridade, namespace e ciclo antes de gravar conversa, mensagem e recibo juntos. A sessão que confirmou pode expirar: ela não é reutilizada como credencial de execução.

**Tech Stack:** Bun 1.3.11, TypeScript/Zod, PostgreSQL 16/Drizzle.

**Spec:** ADR007/008; conversas por sujeito e ciclo-destinatarios-jobs.md. Este componente é armazenamento/operação da equipe global do Sistema Zero, não concessão de atendimento institucional, licença ou política de formação de público.

## Restrições

- Sem navegador fornecendo origem, identidade, grant ou prova Auth. Serviços obtêm diretório/autoridade reais, com correlação da própria sessão.
- Seleção individual explícita e snapshots de nomes públicos; nenhuma dependência do login do criador, nenhum pagador promovido a responsável. Sem inferência de namespace pelo catálogo.
- Formação comercial dos públicos curso/todos e elegibilidade positiva continuam pré-requisitos da composição pública; não expor estes componentes antes dessa integração e do corte conjunto.
- Rascunho imutável no conteúdo; append é aditivo e idempotente por perfil, somente pelo autor. Depois da confirmação, não muda seleção/conteúdo. Confirmação exige próprio manage atual e hash observado do manifesto; prazo de prévia 30 minutos, verificado no servidor.
- Manifesto cobre comando, identidades, nomes e IDs estáveis de conversa/mensagem em ordem UUID. Confirmação repete o mesmo comando/ator como ACK, sem ressuscitar mensagens ou renovar autorização.
- Worker nunca faz HTTP segurando locks. Ordem contas → perfis/quota → envio/destinatários → conversas. Dados atuais indisponíveis mantêm pendência e erro explícito. Ausência/arquivo/admissão pendente/mudança de custódia/origem/apagamento local encerram a entrega sem fabricar perfil.
- Entrega e recibo são atômicos. Repetição/concorrrência não duplica; não adotar PK ocupada, nem recuperar destino apagado. Leitura é sequência individual, não comparação de timestamps.
- Só índices das duas tabelas novas; migrations publicadas <=0196 imutáveis. Gerar SQL/snapshot/journal pelo db:generate oficial. Não aplicar remotamente.
- Sem DI/rota pública/cron até produtores Auth implantados e consumidores/licença/corte qualificados. Não encerrar P1-02 ou021001 por esta preparação.

## Entregas

- [x] Contratos de rascunho, seleção, confirmação, lote de entrega, recibos e erros próprios. Duas tabelas e migration oficial.
- [x] Repositório: criação/append/preview/confirm/cancel; prova própria e prazo, manifesto e nonce completo, sem materialização.
- [x] Worker transacional: confirmação histórica legítima, fonte atual independente de SID, locks/lifecycle/integridade, cancelamentos explícitos e gravação atômica.
- [x] Serviços obtêm fontes reais antes de SQL; captura/correlação/prazo, sem fallback ou identidade fictícia.
- [x] Provas PostgreSQL de confirmação, seleção acima de50 por múltiplos lotes, concorrência/idempotência, expiração/rollback, ausência/terminal/custódia, criador cercado e UUID adulto igual, colisão e exclusão pós-entrega. Testes de serviço verificam fronteiras; não substituem SQL.
- [x] Revisão independente, correções, Biome/diff, regressões focadas e atualização de execução/checkpoint/CLAUDE. Publicar na staging; tipos/globais/browser no GitHub.

Evidências: SQL20/67; regressão SQL282/1247 em2 arquivos; serviço6/23 e regressão26/104 em10 arquivos. Revisão independente inicial/delta limpos. Migration0197_cuddly_mysterio oficial:2 tabelas novas, nenhum objeto anterior alterado no snapshot. Guia envios-duraveis-equipe.md. Qualificação remota deste novo SHA pendente; etapa principal continua aberta.
