# Gerador de Roteiros de Estudo — Medicina FAP

Ferramenta para gerar roteiros de estudo a partir de livros-referência (PDFs), usando o Claude Code como assistente especialista.

Cada disciplina tem sua própria persona, ementa, lista de tópicos e biblioteca de livros. O Claude lê os PDFs, identifica os capítulos relevantes ao tópico solicitado e gera um roteiro estruturado em Markdown.

## Uso rápido

1. **Coloque os PDFs dos livros** em `disciplinas/<disciplina>/livros/` (essa pasta não é versionada no git).
2. **Confira a lista de tópicos** em `disciplinas/<disciplina>/topicos.md` e ajuste se quiser.
3. **Gere um roteiro** dentro do Claude Code:
   ```
   /roteiro psiquiatria "Exame do Estado Mental"
   ```
   O arquivo aparece em `disciplinas/psiquiatria/roteiros/exame-do-estado-mental.md`.

## Slash commands

| Comando | O que faz |
|---|---|
| `/roteiro <disciplina> "<tópico>"` | Gera um roteiro completo do tópico usando os PDFs da pasta `livros/`. |
| `/topicos <disciplina>` | Mostra a lista de tópicos e marca quais já têm roteiro gerado. |
| `/nova-disciplina <nome>` | Cria o esqueleto de uma nova disciplina (persona, ementa, topicos, pastas). |

## Estrutura do roteiro gerado

Cada roteiro contém:

1. **Objetivos de aprendizagem** (checklist)
2. **Mapa conceitual rápido**
3. **Resumo conceitual** com citações inline `(Livro, cap. X, p. YY–ZZ)`
4. **Habilidades práticas** (passo a passo clínico)
5. **Casos clínicos** para discussão
6. **Auto-avaliação**
7. **Para aprofundar** (leituras recomendadas)

## Estrutura de pastas

```
disciplinas/
└── <disciplina>/
    ├── PERSONA.md     # tom e voz do especialista
    ├── ementa.md      # ementa oficial + cronograma FAP
    ├── topicos.md     # lista numerada de tópicos
    ├── livros/        # PDFs (gitignored)
    └── roteiros/      # outputs gerados (versionados)
```

## Boas práticas

- **Livros são gitignored** por copyright e tamanho. Ficam só na sua máquina.
- **Roteiros gerados ficam versionados** para você revisar histórico, editar à mão e compartilhar com alunos.
- **Edite o `PERSONA.md`** para calibrar o tom (mais formal, mais coloquial, foco em residência, foco em prática ambulatorial, etc).
- **Mantenha o `topicos.md` alinhado com a ementa oficial** da disciplina na FAP.
