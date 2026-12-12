# Cadastro de Matemática em staging

O cadastro usa as APIs oficiais de autoria, a identidade real de uma pessoa administradora ativa e o ambiente explícito de staging. Não executa SQL de escrita, não publica aulas/bibliotecas/trilhas e não altera produção. O único SQL é a consulta de autoridade do operador.

O catálogo `catalogo-staging.json` deriva dos nove cursos, dos módulos e dos manifestos existentes. Mantém as identidades das atividades; as oficinas distribuídas nas bibliotecas não são importadas outra vez como atividades novas. Simulados compartilhados entre percursos conservam suas identidades. A prova aplicável continua dependendo da matrícula escolar.

## Preparação

Gerar o catálogo com `python docs/aulas-interativas/matematica-olimpica/producao/preparar-cadastro.py` e formatar os JSONs/TypeScript com o Biome do repositório. Providenciar um recibo privado em `.cache/matematica-staging/operador.json`, com `environmentId` de staging e `actor.id` correspondente à pessoa autenticada da equipe. Esse recibo não contém senha nem token. A API consulta novamente situação e papel do operador a cada chamada.

O código de Matemática precisa estar implantado no Members e nos apps consumidores: ilustrações, ferramentas de representação e trilhas Realizador no Kids fazem parte dos contratos atuais. Uma implantação manual só deve ocorrer quando autorizada; o fluxo automático de CI/deploy continua sendo o caminho normal. A implantação manual desta sessão foi autorizada explicitamente pelo usuário.

## Execução

Executar, a partir da raiz, `bun docs/aulas-interativas/matematica-olimpica/producao/cadastrar-staging.ts <ação>` na ordem:

1. `probe`: registra a versão efetivamente em execução e o inventário inicial.
2. `area`: estende a área Matemática até Realizador, preservando nome, ordem e demais áreas.
3. `courses`: cadastra módulos/aulas, importa os manifestos em lotes e conserva vídeos como planejados.
4. `materials`: envia capa e apoios opcionais, confere os bytes privados por hash e associa os anexos à primeira aula. Resoluções/gabaritos não são anexados como consulta pública antes dos simulados.
5. `libraries`: aplica os 107 manifestos de biblioteca; arquivos de oficinas avulsas já distribuídas não são reaplicados.
6. `previews`: solicita uma prévia real de cada atividade para revisão no Admin.
7. `tracks`: cadastra as sete trilhas dos alunos e as duas formações de mediação separadas.
8. `audit`: relê cursos, aulas, anexos e matriz diretamente das APIs.

`--only=faisca` (ou outra faixa) limita os lotes das ações compatíveis. Recibos e operações ficam em `.cache/matematica-staging/`. Um lote já confirmado não é reaplicado; divergência de hash ou alteração editorial exige conferência, sem substituição silenciosa. Conflitos interrompem o item e ficam registrados para retomada.

O curso dos pais usa `learner: parents` no catálogo Kids, conforme o contrato da plataforma; sua trilha de mediação é adulta e separada das sete trilhas de alunos. Professores/educadores têm curso e trilha próprios. Os sete cursos dos alunos, incluindo Realizador, usam o catálogo de aprendizagem Kids que atualmente acolhe as sete faixas.

## Revisão pela plataforma

Abrir a [matriz de trilhas](https://admin-staging-f8fe.up.railway.app/admin/faixas/matriz), linha Matemática. Os cadastros são rascunhos para revisão da equipe; entrar nos cursos para conferir as partes e os apoios e nas bibliotecas para abrir as prévias interativas. Vídeos finais, escolha de avatar e voz ElevenLabs definitiva continuam como produção de mídia pendente.
