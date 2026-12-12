# Revisão integrada — Pensa na aula

Em qualificação. Não marca implantação como concluída.

## Cobertura do plano

1. Contratos e persistência canônica: tipo pensa/lesson-pensa, documento v1, provas de bytes, reserva/confirmação, fingerprints, enum/CHECKs gerados, exclusão e junção de perfil.
2. Editor: quadro manual único por sujeito/aula/bloco, semente editorial só na primeira entrada, IndexedDB com CAS e nonce, conta canônica, outra versão, coordenador de saída/avanço, versão futura protegida, suporte e prévia sem escrita.
3. Autoria/entrega: modelo visual temporário no Admin, finalidade, catálogo, duplicação, manifesto, ensaio; rotas GET/POST com execução comum, gate, seção/envio em dia, revisão docente e download preservado.
4. Faixas: resolvedor comum das quatro ferramentas, sete faixas, faixa desconhecida conservadora, contexto efetivo do servidor, sem alteração de dificuldade ou licença. Trocar faixa não muda a identidade do documento.
5. Provas integradas: resultados e pendências abaixo; integração em staging depende de SQL, tipos e CI.

## Achados e correções

- O canal adulto precisava envolver Pensa para impedir respostas tardias após troca de SID. Corrigido e regressão do escopo preservada.
- O layout e o leitor de blocos precisavam reconhecer o novo editor, evitando remontar entre partes ou desaparecer. Corrigido.
- A leitura BFF não pode transformar resposta upstream incompleta em quadro vazio. Agora recusa com 502.
- Readonly do formulário editorial precisava atravessar a prévia sem cast mutável. Fronteira recebe snapshot readonly e o transporte valida/clona o documento.
- A inclusão no catálogo deslocava o Conheça da posição prioritária existente. Ordem preservada e teste de regressão passou.
- Três expectativas explícitas de migração/limpeza/tipos precisavam incluir Pensa. Os 162 testes dirigidos dessas regras passaram após atualização.
- A prévia mostrava frase de sessão de suporte. A aula agora usa o rótulo genérico de visualização.

## Evidência remota

- CI completo inicial: https://github.com/informach/sistema-zero/actions/runs/48907777394 (candidata 774176cd7f). Detectou a ordem do catálogo; correção em 210acb3117. Demais jobs ainda em andamento neste checkpoint.
- Chromium real: https://github.com/informach/sistema-zero/actions/runs/48908158723 (38e341004a). Passou 21 combinações de sete faixas por três larguras, sem overflow nem chamadas à conta na prévia. Confirmou texto pendente impedindo envio, resposta perdida repetindo o mesmo nonce e documento, retomada após recarga, troca de faixa sem reset, isolamento entre alunos e entre dois blocos.
- Artefato pensa-aula-38e341004a45678f68df7feee694a3c2ba78c250: 22 imagens e medidas.json. Inspeção visual de Faísca a 390 e Realizador a 1440 confirmou CSS/fontes nativos e controles alcançáveis. Prévia fria Faísca/390: 1975 ms; retomada local: 1150 ms. Dados são de navegador isolado no runner, com BFF rotulado; não qualificam latência da rede/conta de staging nem SQL. Sem comparativo antes/depois do Pensa, que não existia como bloco.

## Verificação local dirigida

Core/Pensa: 50 testes da matriz, salvamento e editor. Core: 19 requisitos/seções. Members: 21 de integração HTTP Pensa/Molda; 162 regras de domínio e ciclo de dados. Shell: 16 rascunho/escopo/prévia, 59 HTTP/layout. Admin: 11 autoria/transporte/exportação/conformidade e 5 incluindo Conheça. Contagens se sobrepõem em alguns arquivos; não somar como testes únicos. Biome e diff conferidos em cada lote.

## Recuperação

Migração aditiva preserva documentos existentes. Em falha, manter objetos/rascunhos e reverter aplicativo à candidata anterior compatível; não remover valores de enum nem apagar quadros. Cópia local, histórico de 20 versões e Outra versão são preservados. Sem mudança de produção/main.

## Pendente

SQL real do novo tipo e da entrega composta, tipos/suítes remotas na candidata final, revisão dos resultados restantes e implantação/healthchecks/commit efetivo no staging local e remoto.

## Ampliação da revisão remota

A rodada 48908666967 validou tipos de Members e Escola. Identificou fixtures com viewer possivelmente ausente, watermark faltante e substituto de fetch sem a propriedade Bun preconnect; a fixture de autoria também precisava estreitar o conteúdo a Pensa. Corrigidos os testes, sem mudança no runtime. Os espelhos do Molda no Kids passam com o tipo novo preservando a exclusão deliberada da porta legada.

Prova ampliada de navegador: https://github.com/informach/sistema-zero/actions/runs/48910063571, candidata 93d301bc47. Passou também concorrência de duas páginas no mesmo contexto/IndexedDB: a segunda edição permaneceu visível no conflito; escolher a versão guardada foi explícito; uma edição posterior pôde ser retomada pela primeira página. Artefato inclui conflito-duas-abas.png. A prova SQL usa recusa LearningConflictError para tentativa de ler o mesmo nonce por outro sujeito, conforme o contrato compartilhado de recibos; não exige ausência inventada.

A bateria completa da Escola encontrou um ponto funcional: a aula da professora usa a porta `/api/members`, além do catchall do crachá que já havia sido incluído. Acrescentado o mesmo atalho GET/POST do Família, sem lógica própria. A prova de conformidade de todas as rotas de aula permanece intacta e é reexecutada após a correção. A integração inicial foi 579b54e8ca; a correção entra antes do deploy, que permanece condicionado ao CI da staging.

A rodada integrada encontrou duas fixtures finais desatualizadas: o Conheça não é mais o último valor do enum, embora continue não bloqueando a aula; o retorno simulado do RPC de uso precisava incluir a contagem zero de lesson-pensa, exigida pelo contrato real. Corrigidas as expectativas preservando as validações de protocolo. Os 3 testes de Conheça e os 7 do cliente HMAC (219 asserções) passaram. Nenhum runtime foi alterado por esses ajustes.
