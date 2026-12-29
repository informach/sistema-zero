# MP-05: preparação verificada, implementação em andamento

> Registro histórico da preparação. A implementação foi concluída depois; consultar [MP-05: código, revisão e evidências finais](MP-05.md).

Data: 29/11/2026. O MP-05 permanece aberto. Não existe ainda `createSimulation` nem execução multiplayer liberada.

## Preparação

- [x] Qualificar a restauração do estado físico completo de Rapier 0.36.1, incluindo os contatos e handles, com serialização Postcard 1.1.3 fixada.
- [x] Implementar o codec comum dos argumentos tipados e recusar ações que ultrapassam a largura de 16 números depois da codificação.
- [ ] Implementar a ABI de execução, regras, RNG, confirmação de comandos e checkpoint completo de partida.
- [ ] Conferir dez mil ticks no WASM por Bun, três navegadores e Python/Wasmtime 51.0.0, com memória, fuel e falhas.

O teste nativo mantém duas simulações com quatro corpos em contato. Restaura a segunda no tick 15, compara posições e velocidades em cada tick até 10.000 e compara os bytes de todo o mundo físico ao final. Passou em 6,45 s no build Rust de desenvolvimento. Isso prova restauração física; não prova ainda restauração de regras, RNG ou cursor de comandos.

Na conferência final dessa preparação passaram 4.627 testes do Core, zero falhas, 268.217 asserções, além dos typechecks Core, Studio e multiplayer-sim. A integração direcionada do Studio passou em 24 casos. `test-foundation.ts` passou com quatro testes Rust, três testes Python e os 38 testes finais Bun de contratos/ABI/transporte. O teste físico final levou 6,37 s. Biome, verificação do plano e `gen:bindings --check` passaram.

O [recibo do build desta preparação](MP-05-preparacao-build.json) registra duas compilações limpas iguais, fontes `41a2b8b256f8fac407dff487f8a89b18ae777b174f8ca528a71b6e1fda4ad6ae` e dependências/licenças. O WASM continua sendo o bootstrap de 97 bytes. A restauração física foi qualificada no Rust nativo; não se declara paridade WASM de física, que ainda depende da API pendente. O schema permanece `f098338fbe5909c3971b13086b5208180cddfb68113ff086359f9bd19fc6a263`; o gerador desta preparação é `3d0e750db2b706a1855f3ef678bdf2cc26ecb32bad2155037d8d7eb8a14ab77d`.

O codec preserva IDs e gerações de 32 bits com quatro palavras de 16 bits. Há vetor dourado explícito, casos em 65.535/65.536, bit de sinal e `0xffffffff`, além de bool, escolha, truncamento, getter e teto serializado. O teste de largura falhou antes da correção semântica. Descritores vêm de regras validadas; o resultado do codec não autoriza entidade ou identidade.

Os limites numéricos Rust agora são emitidos diretamente de `MULTIPLAYER_LIMITS_V1`. `Vec::with_capacity` prepara a capacidade física; ainda não é uma barreira de alocação ou um pool completo do kernel. Essas garantias pertencem à ABI e ao runtime pendentes.

O teste inicial da sessão WASM falhou pela ausência de `src/session`. O rascunho está guardado no worktree isolado, em `.cache/mp05-kernel-2d.pending.test.ts`; só será incorporado à suíte quando a API existir. Não foi marcado como aprovado, nem usado para encerrar MP-05. O cenário completo ainda deverá incluir coleta concorrente, spawn/despawn, seed e restore no WASM.

## Pontos que a continuação precisa cobrir

O estado público deve oferecer velocidade linear/angular, `playerBinding`, participantes conectados, placar, composição das equipes, progresso dos objetivos, resultado, prazos de fase/vez e estado do RNG público necessários à apresentação e à conciliação. O schema dono da ABI deve receber esses dados antes de implementar a sessão. Sem `playerBinding`, múltiplas entidades do mesmo dono não permitiriam resolver o avatar principal no cliente. Campos e RNG privados ficam exclusivamente no checkpoint autoritativo e na projeção autorizada por jogador. Nunca enviar o checkpoint completo de servidor como snapshot de previsão.

O IR deverá ganhar consultas tipadas de placar, progresso/conclusão de objetivo e pertencimento a equipe, além dos efeitos de atribuição de equipe e início/fim de rodada requeridos pelo catálogo de blocos. Não reproduzir esses dados em globais paralelas para contornar uma operação ausente. A implementação deve fechar as regras de composição inicial de equipes, mudança de rodada, resultado e fase no contrato e nos testes antes de apresentar esses blocos ao aluno.

A restauração deve verificar versão, regras, kernel, tamanho, checksum e invariantes antes de substituir a sessão atual. O formato deve carregar mundo físico, regras canônicas, campos públicos/privados, dois RNGs, IDs/gerações, fase/vez, efeitos pendentes e cursor de comandos. Falhas de combustível, memória e saída encerram a instância sem publicar estado parcial.

Fontes primárias conferidas: [serialização Rapier 0.36.1](https://github.com/dimforge/rapier/blob/v0.36.1/website/docs/user_guides/templates/serialization.mdx), [API Wasmtime Python](https://bytecodealliance.github.io/wasmtime-py/) e [versão Postcard](https://crates.io/crates/postcard/1.1.3). A própria fonte de `PhysicsWorld` da versão fixada foi lida para conferir quais workspaces são reconstruídos pelo Serde. O teste executável verifica o resultado da restauração.
