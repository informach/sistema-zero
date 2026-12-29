---
status: resolved
file: docs/aulas-interativas-tecnico/qa/vocabulario-crianca.test.ts
line: 40
severity: medium
author: codex
provider_ref:
---

# Issue 013: Verificador de texto público percorre snapshots privados e estoura o prazo

## Triage

- Decision: `VALID`
- Notes: causa comprovada durante a validação final; correção limitada à raiz e às integrações necessárias.

O CI4cec falhou por timeout de 5 s na verificação de concordância/destinatário dos cursos. A reprodução local confirmou 5594 ms. O scanner atravessava `projectExamples`, incluindo código, Blockly, snapshots e assets: 79.964 strings e 15.417.750 caracteres. O contrato de `block-revision.ts` comprova que esse campo não é entregue à criança. As novas propostas não entram no scanner e não são a causa do problema. Trata-se de defeito herdado do verificador de QA.

## Correção

Adicionar apenas `projectExamples` à fronteira privada já existente. Preservar os 70 manifestos, as expressões regulares, o timeout e todas as regras de texto público. A regressão comprova a exclusão de quatro strings privadas e mantém título, objetivos e publicação dentro da verificação. Não aumentar o prazo nem ignorar texto público para fazer o CI passar.

## Provas

- RED: timeout original e regressão estrutural antes da correção.
- Mesmo conjunto:4.918 strings públicas/380.419 caracteres; nenhum problema público escondido.
- GREEN coordenado pela raiz: **5 testes, zero falhas, 242.839 verificações**; arquivo inteiro em1,92s, caso anteriormente lento em156ms.
- Log bruto atual `D:/sistema-zero-review-fase1-20261129-evidencias/vocabulario-013/green-root-coordenado.log`. As transcrições anteriores no mesmo diretório estão identificadas como tal.

Resolvido quanto ao defeito e às provas focadas. O novo CI confirma o conjunto global.
