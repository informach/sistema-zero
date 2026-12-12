# Consultas de demonstrações — evidência em PostgreSQL

Correções privadas da revisão integral; não constituem deploy ou aceite final.

## Busca por trabalho

No SHA `2aede4a36a710f66167c53417532420e0589c0a9`, a leitura nativa de uma
demonstração percorreu três vezes 20 mil trabalhos alheios. O índice oficial
`access_work_starts_work_profile_idx` busca por `work` e `profile_id`, sem mudar
a identidade ou a regra de licença. A migração foi gerada pelo Drizzle como0329
sobre a base pública Pensa0327 e a cauda privada0328.

No SHA `fdda000ff8c7f6355e56477320bc3d044b5d0a3d`, o job Members150488901060
passou e os planos custom e generic deixaram de usar essas varreduras. Nas dez
amostras sequenciais, p50/p95 passaram de24,29/29,36ms para15,94/23,99ms.
As duas versões executaram cinco leituras SQL, das quais quatro foram perfiladas.
Motor PostgreSQL18.7; dados, inventário e respostas Auth sintéticos declarados.

## Inventário para trava das fontes

O SHA `fd35be30f455bd59ad72addb825d153457091266` reproduziu32 consultas para32
perfis de uma demonstração compartilhada (job Members150491550029, teste falhou
com32 recebidas e uma esperada). A trava da fonte foi única, sem duplicação.
Dez amostras sequenciais: p50=187,72ms e p95=200,78ms.

O SHA `61342e663e7373f8f0467beaa1f364bc68dbb373` passou no workflow48931042166,
todos os14 grupos, incluindo Members150493135024. A leitura foi substituída
pelo lote comum de concessões, com até200 perfis por consulta. O inventário total
continua limitado a mil concessões e as travas conservam sua ordem total.
No mesmo cenário, uma consulta, a mesma trava única, p50=8,55ms e p95=11,47ms.

O leitor também prova que um lote vazio não consulta e não falha, e que1001
concessões de um perfil não são devolvidas como inventário completo. A falha
agora é `ACCESS_EVIDENCE_UNAVAILABLE`, mapeada para HTTP503. Não há concessão
parcial nem conversão de indisponibilidade em uma autorização.

## Limites

As amostras foram obtidas no runner do CI com banco descartável. Não são teste
de carga, p95 de usuário ou medição de staging autenticado. O índice privado
ainda não foi aplicado em staging por esta revisão. As tabelas envolvidas estavam
vazias na prova readonly de staging, preservada no inventário operacional.

Artefatos oficiais: `familia-demo-plans-<SHA>` dos workflows48929771701,
48930567885 e48931042166. Cópias locais readonly e provas da população de staging
preservadas em `tmp/revisao-familia-2026-12-10` do workspace operacional original.
