# Fidelidade do HTTP nos testes do Admin

CI completo48908393861, SHA b9e2835bf8: ci-pacotes150417166235 encontrou somente
o teste profile-merge-revert-handlers negativo de origem com403 esperado/200.
As provas focadas de F17 haviam passado por executarem antes dos testes DOM.

Causa reproduzida sem mock: Request nativo conserva sec-fetch-site=same-site;
depois de GlobalRegistrator, HappyDOM Request remove esse header proibido para
JavaScript de navegador. A entrada real do BFF é uma requisição do servidor e
recebe esse header do navegador. A implementação do controle de origem está
correta; a mistura de runtimes tornava o teste uma requisição diferente.

Adicionado preload Bun documentado para capturar ServerRequest antes de qualquer
registro DOM. O teste de reversão usa explicitamente esse construtor de entrada
do servidor. O job misto de QA iniciado na raiz também carrega o preload. Não
foram alterados o controle de origem, expectativa403, limites ou demais recusas.

Verificação local leve: bun --no-env-file test tests/api-cancellation.test.ts
tests/profile-merge-revert-handlers.test.ts, cwd packages/admin:9 pass/33 asserts.
O primeiro arquivo registra HappyDOM; o segundo continua recebendo same-site e
provando sua recusa. Nenhum teste foi separado, removido ou pulado para passar.
Ainda precisa repetir o CI completo acumulado e qualificar o SHA final.

Referência oficial: https://bun.com/docs/runtime/bunfig#test-preload
