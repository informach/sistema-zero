# MP-31: inicialização do player no build de produção

Estado: correção local revisada e qualificada. A MP-31 continua aberta para a publicação Multiplayer completa.

## Defeito e causa

O CI principal do `1cd50f637` reprovou o primeiro caso de publicação Pro: o quadro não era montado. O erro real, confirmado no trace e reproduzido isoladamente, era `TypeError: i is not a function` na inicialização de um chunk. O tempo da asserção não foi alterado.

O source map apontou o inicializador de `core/project.ts` chamado pelo barril `core/index.ts`. O grafo estático dos módulos não mostrava um ciclo de volta desse projeto ao barril. O ciclo era criado pelo agrupamento do build: `studio-editor-contracts` continha `preview/scriptIntegrity.ts`, mas sua dependência sem imports, `@sistemazero/core/security/sha256`, ficava no chunk carregado sob demanda de `JavaScriptProjectPlayer`. O contrato precisava do player para inicializar seu SHA-256, enquanto o player dependia dos contratos por meio do registro de extensões.

A correção acrescenta somente o SHA-256 puro ao agrupamento de contratos já existente. Não inclui uma árvore inteira de dependências, não muda a implementação de hash, não altera a fonte do jogo e não aumenta os limites do pacote. A alteração isolada da importação do player foi testada e não corrigiu o caso; ela foi descartada.

## Provas em conferência

- Reprodução original: [47345380975](https://github.com/informach/sistema-zero/actions/runs/47345380975), sobre o código de `1cd50f637`.
- Candidato: `dd82a1b1418da3e778543827d7bc717bff04e169`.
- Rodada: [47348643878](https://github.com/informach/sistema-zero/actions/runs/47348643878).
- O controle restaura a produção histórica e exige a falha real. Depois aplica somente o ajuste de agrupamento nessa mesma produção e exige sucesso. As fontes são restauradas byte a byte antes de testar o candidato integrado.
- Os três casos de navegador do candidato integrado cobrem artefato Pro construído pelo host com teclado e áudio reais, publicação Pro permanente com armazenamento isolado e o player Clássico executando a fonte da criança.
- Os tipos completos do Estúdio passaram. Os nove testes do componente passaram, assim como a guarda do pacote inicial, com suas 53 asserções e todos os limites preservados. Os dois jobs terminaram com sucesso. A versão histórica falhou como esperado; com apenas a configuração ajustada, o mesmo caso histórico passou. Os três casos do candidato integrado passaram em 20,4 segundos. A configuração foi comparada byte a byte com o candidato, e o teste foi comparado após remover somente os instrumentos declarados de diagnóstico, sem diferença nas asserções.

Os mapas de fonte, a cópia do diretório de diagnóstico e o controle histórico são instrumentos da branch de QA. Não entram na implementação do produto. Não houve deploy nem acesso a banco compartilhado.
