# Reutilização estrita do kernel no CI

Estado: componente de infraestrutura qualificado; não encerra nenhuma MP.

O produtor multiplayer-kernel já constrói o WASM duas vezes e valida fonte, toolchain, hash fixado e ABI. A suíte principal reconstruía o mesmo WASM. Agora ela depende do produtor, exige seu sucesso antes da preparação cara e recebe exclusivamente o artefato identificado pelo github.sha da mesma execução.

O modo MULTIPLAYER_REQUIRE_QUALIFIED_KERNEL=1 exige uma nova conferência pelo leitor canônico. Artefato ausente, antigo, adulterado ou fora da ABI reprova; não dispara uma reconstrução para esconder um erro na entrega. O valor da opção é estrito. O uso local sem a opção continua construindo duas vezes e passa pela mesma conferência. O override MULTIPLAYER_TEST_ARTIFACT continua proibido. Nenhum teste de domínio, transporte, Rust nativo ou paridade foi removido. A variável é do teste no CI, não de Railway ou do produto.

## Evidências

- [Qualificação completa](https://github.com/informach/sistema-zero/actions/runs/47493867495), fonte `c848259d1a551b622e157c0a0bd2d2a5b9f8f5e8`: sucesso. O consumidor usou o artefato qualificado em 47488215995 e recalculou o hash das fontes atuais, sem aceitar a revisão do produtor por confiança apenas.
- 617 testes Bun, 84.231 asserções, zero falhas e omissões. Os testes Rust nativos também executaram e passaram em 23 casos.
- Quatro replays de 10.000 ticks: corrida 2D, corrida 3D, voxel e híbrido. Hashes iguais em Bun, Chromium, Firefox, WebKit e Wasmtime.
- A barreira do produtor foi executada com success/failure/cancelled/skipped/ausente, e a entrega foi conferida com o nome da revisão atual. Verificações de fonte antiga, build não reproduzível, compilador diferente, hash, lock e ABI continuam ativas.
- Formatação global aprovada. Os quatro blobs finais foram comparados com a fonte qualificada antes do commit.
- A primeira tentativa 47492410927 reprovou porque o checkout restrito do ensaio omitia duas pastas de documentos que a conferência do plano exige. As pastas foram incluídas, a conferência foi antecipada e o ensaio completo repetido. O teste não foi afrouxado.

## Limite da medição

A etapa no CI canônico 47488215995 consumiu cerca de 12 min 22 s; o ensaio isolado final consumiu 15 min 10 s, com preparação e cache diferentes. Portanto, não há ganho de tempo total comprovado por essa comparação. O que foi comprovado é a eliminação das duas compilações redundantes do WASM, mantendo o conjunto completo de verificações. As compilações Rust exigidas pelos testes nativos continuam. A execução canônica seguinte permitirá observar o efeito no fluxo normal; não declarar uma porcentagem de melhora a partir destes dois runs.

Sem merge em staging, deploy ou banco compartilhado.
