# MP-41: recebimento da entrega pygame-ce

Estado: recebida, sem integração ou aceite. A prioridade da frente principal continua sendo MP-30 à MP-38. Esta conferência é somente de inventário, histórico e pendências; não substitui a revisão do código nem a execução dos testes.

- Branch: `feat/multiplayer-pygame-mp41`.
- Base: `58e9ee246`, da MP-40 externa, anterior às correções da integração principal.
- Último commit: `bdf113da5`.
- Inventário conferido por Git: dez commits novos, 34 arquivos alterados, 4.308 inclusões e 1.055 exclusões. Não incorporar os treze commits herdados da MP-40 novamente.
- Worktree preservada: `C:/Users/tocha/projects/sistema-zero-mp41-pygame`.

## Cuidados obrigatórios na integração

1. Preservar a correção da MP-40 principal que mostra o valor privado real e os rótulos declarados das escolhas. A entrega renomeia a implementação para `pythonCanvasRuntimeBridge.ts`; a correção precisa acompanhar essa extração.
2. Conferir o isolamento dos três canais Python e o encerramento da porta, inclusive conclusão, erro, troca de execução e `pygame.quit()`.
3. Executar novamente kernel e CPython depois da revisão, cem ciclos, regressões, tipos completos e navegador. O relatório externo distingue as execuções anteriores da versão final; não somar resultados anteriores como se qualificassem o candidato final.
4. Incluir o teste CPython no job com pygame-ce 2.5.7 real. Um teste pulado porque falta a biblioteca não qualifica o interpretador.
5. Preservar a prova com a regra original da estrela. A marca `pega` da fixture evita o caso, mas não constitui correção do kernel.

## Defeito do kernel informado

O relatório e a prova externa registram que duas naves encostando na mesma estrela no mesmo tick, com transformação, ponto e objetivo, encerram a sala com `RUNTIME_BUDGET_EXCEEDED`. A frente principal ainda precisa reproduzir e identificar a causa. Não atribuir o defeito apenas a custo de operação com base no nome do erro: o kernel também usa essa categoria para outras falhas de execução.

A correção deve preservar os limites determinísticos e passar pela compilação reproduzível e qualificação oficial do WASM. O caso permanece pendência de kernel para qualquer aceite online; a mudança da fixture não o encerra.

Não houve push da branch externa, merge, deploy ou acesso a banco por este recebimento. A MP-42 pode seguir na outra sessão pelo roteiro já entregue, sem pressupor o aceite da MP-41.

## Antecipação isolada

A falha real do CI individual motivou antecipar a criação tardia da camada em `pgzero/renderer.ts`, proveniente de `135d83b17`. A reprodução nova mostrou dois canvases antes da correção e um depois, com a camada nascendo normalmente ao receber a partida. A revisão integral da MP-41, o canal pygame-ce, os adaptadores e as outras mudanças continuam pendentes. Ver o complemento do recibo da MP-40.
