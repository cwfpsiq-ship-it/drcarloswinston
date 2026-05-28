---
description: Lista os tópicos de uma disciplina e mostra quais já têm roteiro gerado.
argument-hint: <disciplina>
---

# /topicos — status dos roteiros

Argumento: `$ARGUMENTS` (nome da disciplina, ex: `psiquiatria`).

## Passos

1. Se nenhuma disciplina foi passada, liste as pastas em `disciplinas/` e peça ao usuário qual ver.
2. Leia `disciplinas/<disciplina>/topicos.md`.
3. Liste os arquivos em `disciplinas/<disciplina>/roteiros/`.
4. Para cada tópico no `topicos.md`, marque:
   - ✅ se existe um arquivo `roteiros/<slug>.md` correspondente
   - ⬜ se ainda não foi gerado
5. Mostre o resultado como uma tabela ou lista, agrupada por status, e ao final sugira o próximo tópico não-coberto em ordem do `topicos.md`.

**Formato do output (exemplo):**

```
Disciplina: psiquiatria
Roteiros: 3/12 gerados

✅ Concluídos
  1. Entrevista psiquiátrica → roteiros/entrevista-psiquiatrica.md
  2. Exame do estado mental → roteiros/exame-do-estado-mental.md
  3. Transtornos de humor → roteiros/transtornos-de-humor.md

⬜ Pendentes
  4. Transtornos ansiosos
  5. Psicoses
  ...

Sugestão de próximo: /roteiro psiquiatria "Transtornos ansiosos"
```

Não modifique nenhum arquivo. Apenas leia e reporte.
