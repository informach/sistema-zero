# Revisão integrada — Pensa na aula

Cinco lotes concluídos e revisados. CI completo e deploy aprovados em `6aeff638ee14e0190d4e1cff19f612037feb4d3e`. Fonte integrada à staging local e remota, publicada e conferida: serviços, migração, autorização e sessão real de homologação. Nenhum bloqueio funcional aberto.

## Cobertura do plano

1. Contratos e persistência canônica: tipo pensa/lesson-pensa, documento v1, provas de bytes, reserva/confirmação, fingerprints, enum/CHECKs gerados, exclusão e junção de perfil.
2. Editor: quadro manual único por sujeito/aula/bloco, semente editorial só na primeira entrada, IndexedDB com CAS e nonce, conta canônica, outra versão, coordenador de saída/avanço, versão futura protegida, suporte e prévia sem escrita.
3. Autoria/entrega: modelo visual temporário no Admin, finalidade, catálogo, duplicação, manifesto, ensaio; rotas GET/POST com execução comum, gate, seção/envio em dia, revisão docente e download preservado.
4. Faixas: resolvedor comum das quatro ferramentas, sete faixas, faixa desconhecida conservadora, contexto efetivo do servidor, sem alteração de dificuldade ou licença. Trocar faixa não muda a identidade do documento.
5. Provas integradas: matriz, navegador real, concorrência, SQL real, quatro shards de tipos e todas as suítes do CI aprovados. Conferência da implantação abaixo.

## Achados e correções

- O canal adulto precisava envolver Pensa para impedir respostas tardias após troca de SID. Corrigido e regressão do escopo preservada.
- O layout e o leitor de blocos precisavam reconhecer o novo editor, evitando remontar entre partes ou desaparecer. Corrigido.
- A leitura BFF não pode transformar resposta upstream incompleta em quadro vazio. Agora recusa com 502.
- Readonly do formulário editorial precisava atravessar a prévia sem cast mutável. Fronteira recebe snapshot readonly e o transporte valida/clona o documento.
- A inclusão no catálogo deslocava o Conheça da posição prioritária existente. Ordem preservada e teste de regressão passou.
- Três expectativas explícitas de migração/limpeza/tipos precisavam incluir Pensa. Os 162 testes dirigidos dessas regras passaram após atualização.
- A prévia mostrava frase de sessão de suporte. A aula agora usa o rótulo genérico de visualização.

## Evidência remota

- CI completo inicial: https://github.com/informach/sistema-zero/actions/runs/48907777394 (candidata 774176cd7f). Detectou a ordem do catálogo; correção em 210acb3117. Rodada substituída pela qualificação final abaixo.
- Chromium real: https://github.com/informach/sistema-zero/actions/runs/48908158723 (38e341004a). Passou 21 combinações de sete faixas por três larguras, sem overflow nem chamadas à conta na prévia. Confirmou texto pendente impedindo envio, resposta perdida repetindo o mesmo nonce e documento, retomada após recarga, troca de faixa sem reset, isolamento entre alunos e entre dois blocos.
- Artefato pensa-aula-38e341004a45678f68df7feee694a3c2ba78c250: 22 imagens e medidas.json. Inspeção visual de Faísca a 390 e Realizador a 1440 confirmou CSS/fontes nativos e controles alcançáveis. Prévia fria Faísca/390: 1975 ms; retomada local: 1150 ms. Dados são de navegador isolado no runner, com BFF rotulado; não qualificam latência da rede/conta de staging nem SQL. Sem comparativo antes/depois do Pensa, que não existia como bloco.

## Verificação local dirigida

Core/Pensa: 50 testes da matriz, salvamento e editor. Core: 19 requisitos/seções. Members: 21 de integração HTTP Pensa/Molda; 162 regras de domínio e ciclo de dados. Shell: 16 rascunho/escopo/prévia, 59 HTTP/layout. Admin: 11 autoria/transporte/exportação/conformidade e 5 incluindo Conheça. Contagens se sobrepõem em alguns arquivos; não somar como testes únicos. Biome e diff conferidos em cada lote.

## Recuperação

Migração aditiva preserva documentos existentes. Em falha, manter objetos/rascunhos e reverter aplicativo à candidata anterior compatível; não remover valores de enum nem apagar quadros. Cópia local, histórico de 20 versões e Outra versão são preservados. Sem mudança de produção/main.

## Qualificação final da fonte integrada

[CI completo da staging](https://github.com/informach/sistema-zero/actions/runs/48913967692), commit `6aeff638ee14e0190d4e1cff19f612037feb4d3e`: agregador `ci`, quatro shards de tipos, seis partes de testes, banco PostgreSQL real, Kids/Escola e suítes Chromium/Firefox/WebKit aprovados. O job `deploy-staging` e o workflow completo concluíram com `success`. As rodadas anteriores abaixo são histórico de achados corrigidos, não a qualificação final.

O banco real executou os casos novos de intent/objeto Pensa e de entrega composta com nota, evidência, confirmação e isolamento de sujeito. A rodada anterior [48910823964](https://github.com/informach/sistema-zero/actions/runs/48910823964) também concluiu todo o job de banco; a candidata integrada repetiu a prova. Testes SQL pulados não foram usados como evidência.

Prova Chromium na mesma fonte integrada [48913967814](https://github.com/informach/sistema-zero/actions/runs/48913967814), commit `6aeff638ee`: 21 combinações das sete faixas em 390/820/1440, preview sem gravação, texto pendente, resposta de envio perdida, retomada, troca de faixa, dois alunos, dois blocos e duas páginas reais compartilhando IndexedDB. Usa BFF explicitamente simulado; não representa autenticação nem latência de conta real. A matriz unitária das quatro ferramentas cobre as 28 combinações ferramenta/faixa.

Artefato dessa fonte: `pensa-aula-6aeff638ee14e0190d4e1cff19f612037feb4d3e`, 23 imagens (incluindo conflito de duas abas) e `medidas.json`. Editor utilizável nas 21 prévias entre 1472 e 2622 ms; retomada local 1591 ms; duas tentativas de entrega usaram o mesmo corpo/operação após resposta perdida. Medidas do runner com BFF isolado, sem comparação de rede de staging. O bloco Pensa não existia antes para medir uma versão anterior equivalente.

A revisão final percorreu contrato → autoria → manifesto → player → rascunho → entrega → gate → leitura docente, incluindo Escola, prévia e suporte. Preservados modelo editorial, trabalho anterior, licença da aula, estilos nativos e canais de armazenamento canônico. Nenhum achado funcional aberto após as correções registradas. Publicação de conteúdo curricular não faz parte da implantação do código.

Conferidos rótulos dos campos/seletores, texto das ações, alertas de erro, estados de espera e diálogos compartilhados. A inspeção visual cobriu controles alcançáveis e ausência de overflow; não é declarada uma auditoria assistiva completa de toda a plataforma.

## Implantação e conferência do ambiente

Members publicado em `6aeff638ee14e0190d4e1cff19f612037feb4d3e`. Consulta SSH somente leitura, com guarda explícita do ID do ambiente staging e transação readonly, confirmou os enums `lesson-pensa` e `pensa`, journal `1797032245802` da migração 0327 e os três CHECKs validados contendo o novo tipo (`creation_subject_erasures_prefixes_ck`, `lesson_creation_intents_tool_ck`, `lesson_creation_objects_metadata_ck`). Recibo local privado: `.cache/pensa-staging/db-published.json`, sem URL de banco ou credenciais.

Gateway, Members, Admin, Família, Kids e Escola: deployments `SUCCESS` com `meta.commitHash` igual a `6aeff638ee14e0190d4e1cff19f612037feb4d3e`.

Conferências reais após a publicação:

- GET da nova rota sem sessão: `401` JSON `UNAUTHORIZED` em Família, Kids e Escola.
- Sessão real de homologação no Família, com viewer/SID válidos: aula inexistente devolve `404` JSON `LESSON_NOT_FOUND`; antes da publicação era `404` HTML por rota ausente. Trocar o viewer no mesmo pedido é recusado com `409`.
- Mesmo curso de referência: `200`, duas ligações de aula e nenhum erro de JavaScript; 4084 ms antes e 4024 ms depois até a leitura da página.
- Mesma aula e caminho final: `200`, navegação presente e nenhum erro de JavaScript; 6714 ms antes e 5872 ms depois até o shell. A captura inicial ocorreu antes da montagem do iframe; a leitura complementar aguardou explicitamente o iframe e confirmou vídeo/navegação em 5221 ms, sem erro. Não é uma medição de reprodução integral do vídeo.
- São amostras pontuais da mesma conta/rota, não percentis nem prova de desempenho sob carga. Não houve sinal de regressão nesses fluxos. O editor novo foi medido separadamente no runner, com os limites acima.

Recibos locais ignorados: `.cache/pensa-staging/routes-after.json`, `unauth-after.json`, `course-after.json`, `lesson-after.json`, `lesson-ready.json` e captura da aula. Nenhuma entrega real de aluno, mensagem a professor ou publicação de curso foi enviada para testar o código.

Rollout geral concluído, incluindo `funnel`; job `deploy-staging` e workflow completo com `success`. Checagem final do Railway: 27 serviços, zero com falhas/alertas, zero falhas recentes e nenhum trabalho de implantação pendente.

O commit de fechamento do plano e desta revisão é exclusivamente documental. A fonte de aplicativo qualificada e efetivamente publicada é `6aeff638ee`; avançar a branch com esses registros não significa que um runtime diferente tenha sido testado. As sessões e recibos privados permanecem fora do Git.

## Ampliação da revisão remota

A rodada 48908666967 validou tipos de Members e Escola. Identificou fixtures com viewer possivelmente ausente, watermark faltante e substituto de fetch sem a propriedade Bun preconnect; a fixture de autoria também precisava estreitar o conteúdo a Pensa. Corrigidos os testes, sem mudança no runtime. Os espelhos do Molda no Kids passam com o tipo novo preservando a exclusão deliberada da porta legada.

Prova ampliada de navegador: https://github.com/informach/sistema-zero/actions/runs/48910063571, candidata 93d301bc47. Passou também concorrência de duas páginas no mesmo contexto/IndexedDB: a segunda edição permaneceu visível no conflito; escolher a versão guardada foi explícito; uma edição posterior pôde ser retomada pela primeira página. Artefato inclui conflito-duas-abas.png. A prova SQL usa recusa LearningConflictError para tentativa de ler o mesmo nonce por outro sujeito, conforme o contrato compartilhado de recibos; não exige ausência inventada.

A bateria completa da Escola encontrou um ponto funcional: a aula da professora usa a porta `/api/members`, além do catchall do crachá que já havia sido incluído. Acrescentado o mesmo atalho GET/POST do Família, sem lógica própria. A prova de conformidade de todas as rotas de aula permanece intacta e é reexecutada após a correção. A integração inicial foi 579b54e8ca; a correção entra antes do deploy, que permanece condicionado ao CI da staging.

A rodada integrada encontrou duas fixtures finais desatualizadas: o Conheça não é mais o último valor do enum, embora continue não bloqueando a aula; o retorno simulado do RPC de uso precisava incluir a contagem zero de lesson-pensa, exigida pelo contrato real. Corrigidas as expectativas preservando as validações de protocolo. Os 3 testes de Conheça e os 7 do cliente HMAC (219 asserções) passaram. Nenhum runtime foi alterado por esses ajustes.
