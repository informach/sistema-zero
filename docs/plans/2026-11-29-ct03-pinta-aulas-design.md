# CT03 — Pinta regional nas aulas

Atualizado em 29/11/2026. Execução autorizada na retomada técnica; escopo de código, sem criar ou publicar aulas reais. Base da candidata: a5fa02017, que já inclui a primeira onda de apelido/voz e a segunda de exemplos/medição. Todo build, instalação, teste, typecheck e navegador 3D roda no GitHub.

## Resultado exigido

O mesmo bloco de aula deve abrir o modelo, permitir editar o documento admitido pela oficina, guardar na conta, reabrir em outro contexto sem dados locais, entregar uma cópia imutável ao professor e retomar essa entrega. Cada caminho preserva raiz, peças, mapas ligados, regras e projeção. Os destinos mantêm suas capacidades reais por motor; não prometer projeção em exportador que a recusa.

## Decisões

Usar o codec nativo da oficina e o transporte já existente de criações. Não ampliar o corpo HTTP/JSONB para transportar o mundo inteiro. O inventário de rascunhos permanece lesson-pinta, isolado por conta, perfil, público e bloco; não entra na galeria pessoal e não cria outra fila causal da oficina livre. A entrega e o modelo inicial usam referências pequenas a bytes imutáveis, com hash, tamanho, formato e raiz conferidos.

O envelope da aula acrescenta somente a identidade da raiz ao arquivo nativo completo. A proposta é format=pinta-lesson, version=1, rootId e gallery, onde gallery é o documento pinta-gallery produzido pelo codec existente. Não selecionar raiz por updatedAt ou pela posição do item no backup: as dependências podem aparecer primeiro e ser editadas depois. O escritor chama workshopAssetBundleToJson e o leitor readPintaWorkshopBackup; ambos recusam o pacote inteiro se houver avisos, IDs duplicados, raiz ausente ou fechamento incompleto. O limite do arquivo nativo continua sendo o existente; o cabeçalho da aula é pequeno e limitado separadamente.

A persistência do bloco continua no mesmo banco e na mesma autoridade transacional. A raiz ganha metadado explícito e revisão observada; importar ou restaurar confirma raiz e dependências juntas, mantendo a cópia anterior até concluir. As capturas usam uma única leitura coerente, com os codecs e chunks existentes. Não usar campos de layout para esconder a raiz nem criar outro gravador.

O handle da aula passa a capturar/confirmar o documento inteiro, incluindo sessões regionais. A moldura continua sem galeria pessoal, clipboard global ou biblioteca pessoal de paletas. O host reutiliza a orquestração focal/avançada do editor; não duplicar a implementação de edição regional dentro do bloco.

A revisão confirmada do rascunho pode ser selecionada para entrega. O servidor valida dono, bloco, audiência, revisão e revisão do conteúdo da aula antes de copiar os blobs para um snapshot imutável. Reutilizar a cópia durável existente das entregas, sem fingir que o bloco virou atividade de galeria nem aceitar chaves R2 fornecidas pelo cliente. Editar o rascunho depois não altera a entrega já feita. Professor, ficha, aula ao vivo, cadeia e retomada devem ler o mesmo snapshot.

O modelo inicial regional é um arquivo imutável próprio da autoria do bloco, com upload direto e escopo de leitura da aula. Não reutilizar um arquivo privado arbitrário de aluno nem guardar links externos sem validação. O modelo legado continua legível; novas gravações migram pelo caminho canônico confirmado.

## Ordem de implementação e publicação

1. Codec puro e testes de preservação do envelope/fechamento, sem React, estado ou renderer no grafo do servidor.
2. Metadado de raiz e operações transacionais do bloco, migração/recuperação legada, captura e CAS entre abas.
3. Transporte e cópia imutável de modelo/entrega; propriedade, integridade e revisão do conteúdo conferidas no servidor.
4. Editor único e todos os consumidores Admin/MemberShell, salvamento na conta, conflito, revisão e retomada.
5. Provas completas em fixtures técnicas e CI; publicar primeiro o leitor compatível, conservando a escrita anterior. Só a promoção seguinte habilita o novo escritor e a autoria regional. Ao final, existe uma implementação ativa nova e leitura compatível dos dados históricos.

A versão da nuvem é específica do rascunho da aula; não elevar a constante global legada do Pinta livre para contornar o problema. Documentos nativos 9 exigem declaração compatível com 8. Páginas antigas devem ser recusadas pelo servidor e não sobrescrever o item novo. A fonte anterior à ativação precisa conseguir ler o novo envelope, para que uma reversão não deixe os bytes inacessíveis. Nenhuma flag permanente de oficina antiga/nova.

## Fontes já conferidas

- packages/pinta/src/lesson/PintaLesson.tsx: handle e semeadura atuais são de um asset legado.
- packages/pinta/src/state/persistence.ts: autoridade compartilhada, revisões, chunks e transação do banco.
- packages/pinta/src/state/workshopPersistence.ts: política nativa 9 e persistência da oficina.
- packages/pinta/src/export/workshopDocument.ts: codecs de arquivo e fechamento existentes.
- packages/member-shell/src/components/pinta/lesson-pinta-draft.ts: raiz atualmente escolhida pela data e substituição de um desenho.
- packages/member-shell/src/lib/lesson-draft-transport.ts: reserva, PUT e commit existentes; falta transportar/repassar a versão do documento completo.
- packages/members/src/application/submit-studio-project/submit-studio-project.service.ts: contrato legado e teto JSONB.
- packages/members/src/application/learning/gallery-delivery.service.ts: cópia imutável durável a reutilizar com autorização própria do bloco.

## Provas obrigatórias

- Contraprova: codec legado recusa o documento regional; o novo reabre dados iguais sem perder peças, colisões, regras ou projeção.
- Raiz com dependência mais recente/primeira no arquivo continua sendo a raiz declarada.
- IDs duplicados, referência ausente, versão futura, payload inválido ou tamanho acima do teto recusam por inteiro.
- Banco, quota ou PUT indisponível conserva a versão anterior e não confirma entrega/selo de conta.
- Duas abas com revisão defasada não sobrescrevem silenciosamente a versão nova; backup e conflito guardam documentos completos.
- Dono/perfil/público/bloco errados, modelo privado externo, revisão alterada e aula sem acesso não conseguem ler, substituir ou entregar o arquivo.
- Criar/abrir, editar, salvar, limpar o contexto local, reabrir, entregar, editar de novo e restaurar a entrega; conferir separadamente o editor do professor e a cadeia.

Estado: base de codec/raiz/editor/transporte e retenção SQL qualificada em 43890a3ba / 46337450756 (95 casos e tipos). Serviço e rotas de entrega completa implementados em 772d3432b, com provas funcionais verdes; a rodada ainda requer correção de formatação e tipos. Produtor nativo em implementação. Autoria, recuperação integral e consumidores ainda pendentes; nada CT03 foi ativado ou publicado em produção.
