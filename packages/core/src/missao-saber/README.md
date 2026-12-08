# Conversão editorial do Missão Saber

Este módulo é privado de autoria e geração. Os JSONs em `snapshot/` contêm o catálogo autoral com
soluções e **não devem ser importados por componentes de aluno**. Nenhum arquivo está no barrel
público do Core, e o conversor recebe o snapshot como argumento; o carregamento de arquivos fica
somente em `scripts/missao-saber/`.

- `source/`: contratos puros da revisão de origem, sem Next.js, banco ou serviços.
- `snapshot.ts`: contrato da captura, origem fixada e conferência das revisões e identidades.
- `markings.ts`: classificação inicial por área e faixa sugerida, sem autorização ou BNCC inferida.
- `converter.ts`: transformação determinística em manifestos nativos, investigações abertas,
  índices e referências das trilhas. Não publica nem cria aprovação editorial.
- `snapshot/index.json`: metadados, ledger de revisão original e hashes das 59 partes.

As identidades são da fonte, sem UUIDs do destino. A substituição `:` → `.` é injetiva porque
as identidades aceitas da fonte não contêm ponto; a conversão rejeita o restante em vez de limpar
caracteres e permitir colisões. As variantes e etapas usam chaves estáveis, para o importador
reaproveitar os UUIDs de uma importação anterior.

O teste `packages/core/tests/missao-saber-converter.test.ts` percorre os 3.308 itens, confere a
equivalência das soluções e das devolutivas, o resultado de justificativa, a separação dos bancos,
os limites, a cobertura e o ciclo de importação/exportação. A documentação de uso e os arquivos
gerados ficam em `docs/aulas-interativas/manifestos-bibliotecas/expansao-missao-saber/acervo/`.
