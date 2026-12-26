# Primeira visita ao Família em staging

Em 26/12, após a troca da réplica de `cc42c18a7f`, a primeira navegação para
`/minha-familia/criancas` levou 6,82 s. O serviço registrou 5.111 ms para
responder. As consultas observadas no Gateway nesse intervalo demoraram no
máximo 233 ms cada. As primeiras quatro respostas seguintes do servidor levaram
de 332 a 426 ms. Oito navegações com a aplicação já carregada tiveram mediana
de 1,18 s até o primeiro conteúdo. São medições diferentes.

## Mudança e limites

- A visão geral e o Início usam as mesmas leituras das rotas de responsável por
  meio de `parent-reads`. O diretório do Auth já lido durante a renderização
  serve às estatísticas dentro da mesma requisição. O Members continua decidindo
  o acesso atual ao progresso de cada criança. A sessão do documento continua
  obrigatória onde já era exigida.
- A lista de convites do Multiplayer usa a mesma verificação da conta adulta.
  Ler pedidos não exige carregar a publicação de jogos, os editores ou a sala.
- Só na imagem de staging, a primeira sonda de saúde aguarda a renderização
  local de `/login` em IPv6, sem credenciais. As sondas concorrentes compartilham
  a tentativa. O limite é de dez segundos. Se falhar, a saúde continua seguindo
  o contrato anterior. O evento `familia.login_warmup` informa resultado e tempo.
  Nenhum HTML, cookie ou dado de perfil é armazenado para outra visita.

## Conferência a cada implantação

1. Verificar o evento no log do serviço community. Medir a primeira abertura
   autenticada de Minha família após a troca de réplica antes de rodar a bateria.
   Conferir a duração da resposta HTTP e o tempo do navegador separadamente.
2. Repetir em oito contextos novos, alternando 390 e 1440 px. Reportar mediana e
   máximo do primeiro conteúdo. Não incluir o acesso inicial nessa mediana.
3. Conferir a conta sem crianças, a guarda antiga, a guarda atual com permissões
   parciais, o suporte e a troca de sessão. Verificar que uma falha parcial não
   aparece como zero e que uma aprovação continua exigindo o responsável.
4. Executar os testes do Família, os testes de responsáveis e Multiplayer em
   member-shell e a verificação de tipos. Ao promover, decidir o uso da sonda
   na infraestrutura de produção depois de medir o custo de inicialização.
