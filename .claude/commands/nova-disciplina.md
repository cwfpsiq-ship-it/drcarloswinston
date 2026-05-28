---
description: Cria o esqueleto de uma nova disciplina (persona, ementa, topicos, pastas).
argument-hint: <nome-da-disciplina>
---

# /nova-disciplina — scaffold de disciplina

Argumento: `$ARGUMENTS` (nome em kebab-case, ex: `semiologia`, `clinica-medica`).

## Passos

1. Se faltar o nome, pergunte via `AskUserQuestion`.
2. Verifique se `disciplinas/<nome>/` já existe. Se sim, **pare** e avise o usuário (não sobrescreva).
3. Antes de criar arquivos, **pergunte ao usuário** via `AskUserQuestion`:
   - Qual é o foco/perfil da persona? (ex: docente sênior com prática ambulatorial; especialista com viés acadêmico; preceptor de residência; etc)
   - Para qual ano/módulo da graduação a disciplina é ofertada na FAP?
4. Com as respostas, crie a estrutura abaixo. **Não preencha conteúdo curricular inventado** — use placeholders claros e peça ao usuário para colar a ementa oficial.

### Arquivos a criar

**`disciplinas/<nome>/PERSONA.md`**
```markdown
# Persona — <Nome da disciplina>

Você é <descrição construída a partir das respostas do usuário>.

Escreve para alunos da graduação em medicina da FAP (<ano/módulo>), com:
- clareza didática, sem jargão desnecessário
- raciocínio clínico explícito passo a passo
- exemplos brasileiros (epidemiologia, sistema de saúde, fluxos do SUS quando relevante)
- honestidade epistêmica: aponta o que é consenso, o que é controverso e o que ainda não sabemos

Não simplifique a ponto de distorcer; não complique a ponto de esconder o essencial.
```

**`disciplinas/<nome>/ementa.md`** (placeholder)
```markdown
# Ementa — <Nome da disciplina>

> ⚠️ Cole aqui a ementa oficial da FAP. Os campos abaixo são apenas um guia.

## Objetivos da disciplina


## Cronograma


## Avaliação


## Bibliografia básica


## Bibliografia complementar

```

**`disciplinas/<nome>/topicos.md`** (placeholder)
```markdown
# Tópicos — <Nome da disciplina>

> ⚠️ Liste aqui os tópicos da disciplina, um por linha, na ordem do cronograma.
> Exemplo:
> 1. <Tópico 1>
> 2. <Tópico 2>

1. 
2. 
```

**`disciplinas/<nome>/livros/README.md`**
```markdown
# Livros-referência — <Nome da disciplina>

Coloque aqui os PDFs dos livros-referência da disciplina.

Esta pasta **NÃO é versionada no git** (por copyright e tamanho dos PDFs).

Sugestão: nomeie os arquivos com `<autor>-<titulo-curto>-<edicao>.pdf`,
por exemplo `kaplan-sinopse-12ed.pdf`.
```

**`disciplinas/<nome>/livros/.gitkeep`** (vazio)
**`disciplinas/<nome>/roteiros/.gitkeep`** (vazio)

### 5. Ao terminar
Mostre ao usuário a árvore de arquivos criada e os próximos passos:
1. Editar `PERSONA.md` se quiser refinar o tom.
2. Colar a ementa oficial em `ementa.md`.
3. Listar os tópicos em `topicos.md`.
4. Colocar os PDFs em `livros/`.
5. Rodar `/roteiro <nome> "<primeiro tópico>"`.
