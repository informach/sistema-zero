# Cadastro de Matemática em staging

O cadastro usa as APIs oficiais de autoria, a identidade real de uma pessoa administradora ativa e o ambiente explícito de staging. Não executa SQL de escrita, não publica aulas/bibliotecas/trilhas e não altera produção. O único SQL é a consulta de autoridade do operador.

O catálogo `catalogo-staging.json` deriva dos nove cursos, dos módulos e dos manifestos existentes. Mantém as identidades das atividades; as oficinas distribuídas nas bibliotecas não são importadas outra vez como atividades novas. As provas compartilhadas têm edições de acesso por faixa, com origem e conteúdo matemático preservados. A prova aplicável continua dependendo da matrícula escolar.

## Preparação

Gerar o catálogo com `python docs/aulas-interativas-tecnico/matematica-olimpica/producao/preparar-cadastro.py` e formatar os JSONs/TypeScript com o Biome do repositório. Providenciar um recibo privado em `.cache/matematica-staging/operador.json`, com `environmentId` de staging e `actor.id` correspondente à pessoa autenticada da equipe. Esse recibo não contém senha nem token. A API consulta novamente situação e papel do operador a cada chamada.

O código de Matemática precisa estar implantado no Members e nos apps consumidores: ilustrações, ferramentas de representação e trilhas Realizador no Kids fazem parte dos contratos atuais. Uma implantação manual só deve ocorrer quando autorizada; o fluxo automático de CI/deploy continua sendo o caminho normal. A implantação manual desta sessão foi autorizada explicitamente pelo usuário.

## Execução

Executar, a partir da raiz, `bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/cadastrar-staging.ts <ação>` na ordem:

1. `probe`: registra a versão efetivamente em execução e o inventário inicial.
2. `area`: estende a área Matemática até Realizador, preservando nome, ordem e demais áreas.
3. `courses`: cadastra módulos/aulas, importa os manifestos em lotes e conserva vídeos como planejados.
4. `materials`: envia capa e apoios opcionais, confere os bytes privados por hash e associa os anexos à primeira aula. Resoluções/gabaritos não são anexados como consulta pública antes dos simulados.
5. `libraries`: aplica os 107 manifestos de biblioteca; arquivos de oficinas avulsas já distribuídas não são reaplicados.
6. `previews`: solicita uma prévia real de cada atividade para revisão no Admin.
7. `tracks`: cadastra as sete trilhas dos alunos e as duas formações de mediação separadas.
8. `audit`: relê cursos, aulas, anexos e matriz diretamente das APIs.

`--only=faisca` (ou outra faixa) limita os lotes das ações compatíveis. Recibos e operações ficam em `.cache/matematica-staging/`. Um lote já confirmado não é reaplicado; divergência de hash ou alteração editorial exige conferência, sem substituição silenciosa. Conflitos interrompem o item e ficam registrados para retomada.

O transporte padrão usa a CLI Railway. A opção `--admin` usa as rotas públicas do Admin com o estado autenticado salvo somente em `.cache/matematica-staging/admin-session.private.json`; a sessão, suas permissões e a proteção de origem continuam sendo conferidas pelo BFF. Não colocar esse arquivo no Git. Os limites das rotas continuam valendo. Depois da auditoria, `python docs/aulas-interativas-tecnico/matematica-olimpica/producao/registrar-cadastro.py` emite recibos sem copiar a sessão ou a identidade do operador.

O curso dos pais usa `learner: parents` no catálogo Kids, conforme o contrato da plataforma; sua trilha de mediação é adulta e separada das sete trilhas de alunos. Professores/educadores têm curso e trilha próprios. Os sete cursos dos alunos, incluindo Realizador, usam o catálogo de aprendizagem Kids que atualmente acolhe as sete faixas.

## Revisão pela plataforma

Abrir a [matriz de trilhas](https://admin-staging-f8fe.up.railway.app/admin/faixas/matriz), linha Matemática. Nos itens, usar **Abrir curso e aulas** ou **Testar atividades da biblioteca**. No teste, escolher variante/etapa, usar as peças, laboratórios ou respostas e clicar em **Conferir esta etapa**. A conferência privada lê a versão salva; não aceita um gabarito no pedido. O modo de teste não cria tentativa, progresso ou pontuação de aluno, nem substitui a revisão de outra pessoa para publicar. Vídeos finais, escolha de avatar e voz ElevenLabs definitiva continuam como produção de mídia pendente.

A prova de navegador real é `python docs/aulas-interativas-tecnico/matematica-olimpica/producao/conferir-cadastro-staging.py`, com Chrome autenticado no Admin e CDP em `localhost:9229`. Ela navega pela matriz, pelos nove cursos e pelas atividades de teste. Escreve evidências somente no cache; não publica nem altera conteúdos.

## Publicação em staging

A publicação foi expressamente autorizada pela titular e usa a política de homologação já integrada na plataforma. Executar `bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/publicar-staging.ts <ação>` com `activities`, `courses`, `libraries` e `tracks`. Publicar as atividades antes das bibliotecas e conferir as referências antes das trilhas. IDs de operação e recibos por atividade permitem retomada sem duplicação.

Depois, executar `cadastrar-staging.ts audit`, `registrar-cadastro.py` e `conferir-publicacao-staging.py`. O último requer a sessão real do Admin em Chrome/CDP. Vídeos planejados continuam pendentes e não são tratados como aulas gravadas. O estado atual está no [relatório de publicação](../pesquisa/PUBLICACAO-STAGING.md).

## Apostilas e atividades trocadas em 27/12/2026

Na aula 1, a apostila (PDF e Word) foi trocada pela atual em sete cursos: Construtor, Inventor, Arquiteto, Visionário, Realizador, pais e professores. O caderno de atividades (PDF e Word) foi trocado pelo atual nos cinco cursos de alunos, do Construtor ao Realizador. Só os anexos mudaram na aula publicada; o rascunho, com os vídeos ainda planejados, voltou a ser o de antes, com os anexos novos.

- **Como trocar de novo:** o rascunho destas aulas tem vídeo planejado e não passa na publicação. Traga o publicado para o rascunho, troque os anexos mantendo o `id` e o rótulo, publique e devolva o rascunho guardado (`structure`, `block`, `planned-videos` e `attachments`).
- **Faísca e Explorador:** sem apostila e sem atividades na aula. A apostila das duas faixas é para a área dos pais. O bloco de apoios do Explorador saiu da aula 1.
- **Antes de enviar o caderno de atividades:** rode `bun gerar.ts` em `caderno-de-desafios/` e compare com o PDF. Pergunta de jogo que muda depois da impressão deixa o caderno antigo. Os desenhos também: refaça as fotos (`fotos.mjs`) e compare com as anteriores.
