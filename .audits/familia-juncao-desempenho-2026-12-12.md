# Listagem de junções: custo e equivalência

O recorte F17 ainda está aberto. Medições abaixo usam PostgreSQL descartável no CI,
dez históricos escolares assumidos, guarda nominal real e o serviço/SQL de produção.
Não medem tráfego de usuários, Cloudflare, Railway ou o navegador.

## Referência

- Árvore 60ca135a7d; QA48975422384, PostgreSQL18, job150635650418.
- 3 aquecimentos e 10 amostras: 53 consultas SQL por listagem em todas as amostras.
- Mediana203,93ms; p95219,09ms. Dez candidatos corretos em todas as leituras.
- Cinco fingerprints repetidos somaram44 das53 consultas; o mais repetido apareceu11 vezes
  por leitura. As consultas individuais de guarda são parte desse custo.
- Log: `PROFILE_MERGE_CANDIDATES_SQL_PROFILE`. O recibo operacional guarda o log bruto
  `merge-candidates-baseline-60ca135a7d-pg18.log`; parâmetros SQL não são registrados.

## Primeiro ajuste: guarda em um snapshot

Impacto4 × confiança5 ÷ esforço3 =6,67. Uma leitura SQL para os perfis da mesma conta,
sessão e permissão, limitada a50 entradas. O método individual usa o mesmo produtor,
com uma entrada; a listagem não recorre a um laço se a capacidade de lote estiver ausente.

O SQL conserva sessão, usuário, idade civil, delegação adulta, custódia, guarda,
ativação da autoridade e todos os prazos. Cada perfil recebe sua própria decisão,
versão e prazo; ausência permanece recusa. A projeção não troca o comprador histórico.

- Ordem: a resposta do lote segue os pedidos; a ordem dos candidatos permanece a do repositório.
- Desempate: nenhuma ordenação de candidatos ou escolha de bilhete/run foi alterada.
- Números aleatórios e cálculos de prêmios: não participam dessa leitura.
- Resultado: a prova SQL repete a projeção integral de referência em cada amostra.
- Regressão local: o teste reproduziu três autorizações individuais antes do ajuste;
  depois confere um lote, nenhuma leitura individual e rejeição de resposta incoerente.
- A prova PostgreSQL adicional compara lote com leituras individuais, inclui perfil ausente,
  exige uma consulta e recusa mistura de ator/permissão ou lote excessivo antes do SQL.

SQL, tipos e nova medição após o ajuste ainda aguardam o CI. O N+1 de metadados,
estado da última junção, verificação adicional da origem e consulta de trabalho ao Members
ainda precisa ser eliminado e medido; este primeiro ajuste não encerra F17.
