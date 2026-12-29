# Termos da bolsa antes da aprovação — revisão051/003

Execução inline pela coordenação. Especificação:
`.compozy/tasks/fase1-familias/reviews-051/issue_003.md`.

Intenção visual: a administração confere cobertura, perfis, duração e renovação
antes de conceder a bolsa. Reusar tipografia e tokens foreground/muted/border
do Admin; superfície muted/40 com borda e rounded-lg já presentes nos diálogos.
Espaçamento em múltiplos de quatro, rótulos pequenos e valores em text-sm.
Resumo sem novos controles ou decoração; leitura vertical em telas estreitas.

- [x] RED SQL: indicar, alterar o programa, consultar e aprovar. A resposta deve
  expor scope/renewal congelados, sem justificativa/motivos privados.
- [x] Core acrescenta scope/renewal obrigatórios ao DTO da equipe. Members projeta
  os campos da concessão. Recibos anteriores sem os campos podem ser enriquecidos
  somente pela mesma concessão imutável, sem regravar recibo/hash nem usar programa
  atual; ausência/corrupção não inventa termos.
- [x] Componente AwardTerms apresenta os benefícios, limites e perfis efetivos,
  duração por período, renovação por análise e referência da biblioteca quando
  existente. Reutilizar em decisão e histórico. Não incluir notas privadas.
- [x] Atualizar fixtures Core/BFF/navegador. Prova visual existente cobre diálogo
  em desktop/tablet/celular e termos originais após alteração do programa. Browser
  pesado e tipos somente no GitHub, sem alegar inspeção visual local.
- [x] SQL/contratos/Admin dirigidos, Biome e revisão. Controle/publicação sem
  fechar P1-09 inteira: integração real, conteúdo, templates e gates continuam.

Provas finais locais: SQL/probe28/180, HTTP/SDK34/153, Core7/34 e Admin7/46,
76 testes/413 asserções sem falhas/skips. Browser ampliado, ainda não executado
localmente por política de eficiência; GitHub e inspeção dos artefatos pendentes.
Revisão corrigiu unwrap/partial no schema readonly e texto de Mural/Clube.
Dois ajustes de fixture CI: prova original na chamada direta (exige23514),
e marcador privado não hexadecimal (RED0/1 com UUID público determinístico).
Antes de cada cenário, limpar só oito tabelas scholarship do banco GUID
exclusivo; fila acumulada disputava lote20, reproduzido no fechamento. Dublês,
logs e relógio isolados por cenário; teste privado também exercita recusa/motivo.
Nenhum lote do produto aumentado, nenhum registro de ambiente real apagado.
