# Staging: equipe na Study e cursos nativos

## Regra e causa

Administração acessa os cursos gravados sem matrícula comercial e sem prazo. Ao selecionar
um perfil, continua estudando nesse perfil: não vira prévia, conta adulta ou progresso fictício.
A permissão é provada pelo papel atual do ator no Auth, dentro da janela factual de dois
segundos; não vem do pagador, criador histórico ou apenas do papel no token.

Dois bloqueios distintos foram reproduzidos:

1. A coleção exigia matrícula comercial também da equipe; retornava200 sem cursos.
2. O emissor conserva intencionalmente o papel administrativo na Study. O detalhe confundia
   esse papel com pedido de prévia regular e recusava o perfil com403; o Kids exibia404.
   A primeira qualificação remota de acesso usou o papel comum de aluno e não detectou essa
   segunda condição. O teste de regressão e o aceite posterior usam o papel real da conta.

O roteamento da prévia agora exige SID regular; Study permanece no leitor nativo, com identidade,
progresso e permissão atual separados. Curso e aula não inventam uma origem comercial para
o acesso interno. As autorizações dos demais alunos, fontes de acesso e regras editoriais continuam
sob os mesmos leitores e provas atuais.

## Evidência remota

- RED inicial:47656130706. A prova factual administrativa ausente recusava o acesso.
- Primeira candidata `febb49de057019dc75f59676e61cb24b25cd0e73`: run47657741055,
  94 testes, SQL/HTTP real e tipos Auth/Members passaram.
- Primeira publicação manual:47658183998, recibo `STAGING_MANUAL_RELEASE_VERIFIED`.
  Auth8e7f7456-550d-4bcc-b31c-027b9dfedbbc e Members0fcf533c-7839-4a32-af25-9065fdc1dcc1
  terminaramSUCCESS; seus predecessores foramREMOVED. O controlador conserva ACKs sem repetir POST.
- RED do papel real na Study:47659399245,19 testes passam e o caso novo falha comACCESS_DENIED.
- Candidata de correção do papel: `dbbf780bbaf02ac6b61340ae7cbad221496356c0`,
  qualificação47659739081:96 testes e tipos Auth/Members passaram.
- Árvore local com vagas por perfil e Jornada única:96 testes e tipos Auth/Members passaram
  em47658843220. A segunda integração preservou essas regras:98 testes e tipos Auth/Members
  passaram no run47659884227. O merge local781c6d6e72 tem a mesma árvore de produto qualificada
  em b82ea08429; a comparação dos arquivos `packages/` foi vazia.
- Segunda publicação manual47660187073:SUCCESS, fonte `dbbf780bbaf02ac6b61340ae7cbad221496356c0`,
  Members076057b3-eeb8-448c-a9af-8b03d1774796. O Auth da primeira onda foi preservado.
  Integração remota de produto em dc68618d4a, contendo também o ajuste inicial d96e998f99.

## Histórico do perfil de teste

A Jornada do segundo perfil exigiu quatro recibos explícitos de revisão por domínio. Depois,
a coleção identificou uma aula da missão Jardim com três fatos já tipados, porém sem vínculo
de aula/sujeito. A prévia oficial conferiu identidade única, criador, curso compatível e ausência
de divergência. A classificação oficial registrou somente o vínculo e sua decisão auditável.
Os hashes dos três fatos antes/depois ficaram idênticos, sem preenchimento de proveniência,
conclusão, recompensa ou alteração de projeto. Nenhuma classificação silenciosa foi adicionada aGET.

## Aceite e limites

Antes da segunda publicação, ambas as contas respondiam200 na Jornada e listavam oito cursos.
Com o papel real de equipe, o detalhe ainda retornava403 — problema reproduzido acima.
Às14:24UTC, na fonte corrigida, as Study reais dos três perfis disponíveis das duas contas
responderam200 nas12 consultas: Jornada com ranking, coleção, detalhe e primeira aula. Cada
coleção trouxe oito cursos e incluiu `cade-todo-mundo`; o detalhe trouxe um módulo e três aulas,
com `viewMode:study` e `accessReason:staff`. A aula trouxe `commerceAccessSource:null`.
O quarto perfil não tinha Study atual e não foi simulado como se tivesse.

Essas consultas levam o papel administrativo real que o emissor conserva no token Study;
não o substituem pelo papel comum de cliente. Tempos internos observados52–170ms, sem alegação
de medição da página completa, do carregamento do Estúdio ou do computador da criança.
Aceite visual confirmado pela Helena após a segunda publicação: curso na URL com `?de=inicio`
e primeira aula abriram no perfil Criador(a), posto Construtor. A navegação da aula ainda exibiu
a resposta anterior até um Ctrl+F5; a Helena então confirmou expressamente sua abertura.
A ferramenta de abas locais estava indisponível: esse aceite vem do relato da usuária,
separado das12 consultas da API.

Produção não foi alterada. O CI geral de staging permanece independente da qualificação focal;
esta operação manual foi solicitada expressamente para desobstruir os testes. Todas as builds,
checagens de tipos e suites rodaram remotamente. A máquina local fez apenas Git, leitura/edição,
formatação dos arquivos alterados e orquestração leve das consultas remotas.

Os objetivos semânticos completos seguem em `2026-12-06-objetivos-semanticos.md`:
o inventário ampliado remoto47658461634 contém150 manifestos,1974 objetivos e64 fontes de
geradores indexadas. Esse inventário não representa a implementação ou qualificação do novo motor.
