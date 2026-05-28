---
description: Gera um roteiro de estudo estruturado para um tópico de uma disciplina, usando os PDFs em disciplinas/<disciplina>/livros/ como fonte.
argument-hint: <disciplina> "<tópico>"
---

# /roteiro — gerar roteiro de estudo

Argumentos recebidos: `$ARGUMENTS`

Você vai gerar um **roteiro de estudo de graduação em medicina** sobre o tópico solicitado, atuando como o especialista descrito na persona da disciplina e usando os livros-referência da pasta `livros/` como fonte primária.

## Passos obrigatórios

### 1. Parse dos argumentos
- O primeiro token de `$ARGUMENTS` é a **disciplina** (ex: `psiquiatria`).
- O restante (entre aspas ou não) é o **tópico** (ex: `"Exame do Estado Mental"`).
- Se faltar disciplina ou tópico, pare e peça ao usuário via `AskUserQuestion`.

### 2. Carregar contexto da disciplina
Leia, nesta ordem:
- `disciplinas/<disciplina>/PERSONA.md` — incorpore essa persona em primeira pessoa.
- `disciplinas/<disciplina>/ementa.md` — entenda o contexto curricular.
- `disciplinas/<disciplina>/topicos.md` — confirme que o tópico pedido faz sentido (se não estiver na lista, avise o usuário e pergunte se ele quer prosseguir mesmo assim ou ajustar o nome).

### 3. Inventariar os livros
Liste os arquivos em `disciplinas/<disciplina>/livros/` (`ls` ou `find`). Para cada PDF:
- Leia as primeiras 5–10 páginas com `Read(pages: "1-10")` para capturar título, autor, edição e sumário.
- Identifique o(s) capítulo(s)/seção(ões) relevantes ao tópico solicitado a partir do sumário/índice.

Se a pasta `livros/` estiver vazia, **pare** e diga ao usuário: "Não há PDFs em `disciplinas/<disciplina>/livros/`. Coloque ao menos um livro-referência e rode o comando novamente."

### 4. Ler em profundidade só o que importa
Para cada livro, leia apenas os intervalos de páginas dos capítulos relevantes ao tópico (use o parâmetro `pages` do `Read` em janelas de até 20 páginas por chamada). **Não leia o livro inteiro** — é desperdício de contexto.

Anote, à medida que lê: conceito-chave, página, livro de origem. Você vai precisar para as citações inline.

### 5. Gerar o arquivo do roteiro

Escreva em `disciplinas/<disciplina>/roteiros/<slug-do-topico>.md` usando o slug em kebab-case (ex: `exame-do-estado-mental.md`). Sobrescreva se já existir, mas avise o usuário antes.

O arquivo DEVE seguir **exatamente** esta estrutura:

```markdown
# <Título do Tópico>

> Disciplina: <nome> | Gerado em: <YYYY-MM-DD> | Fontes: <lista de livros consultados com autor>

## 1. Objetivos de aprendizagem
- [ ] Ao final, o aluno deve ser capaz de <verbo de ação> …
- [ ] …
(5–8 objetivos, todos com verbos observáveis: descrever, reconhecer, executar, diferenciar, conduzir, etc.)

## 2. Mapa conceitual rápido
Parágrafo único de 3–5 linhas situando o tópico no campo: o que é, prevalência/relevância, conexão com outros tópicos da disciplina.

## 3. Resumo conceitual
Texto explicativo organizado em subseções `### 3.1`, `### 3.2`, etc, no nível adequado para graduação em medicina.

**Toda afirmação de fato relevante leva citação inline** no formato `(Sobrenome do autor, cap. X, p. YY–ZZ)`. Se a mesma informação aparece em mais de uma fonte, cite as duas. Se houver discordância entre fontes, aponte explicitamente.

Se o tópico tem aspectos que **nenhum dos livros disponíveis cobre adequadamente**, diga isso em uma caixa `> ⚠️ Lacuna nas fontes: …` — não invente.

## 4. Habilidades práticas
Passos sequenciais para a execução clínica relacionada ao tópico (anamnese dirigida, técnica de exame, manejo inicial, comunicação com paciente/família, etc).

Formato: lista numerada de passos, e ao final um bloco `**Armadilhas comuns:**` com 3–5 erros frequentes do estudante/médico em formação.

## 5. Casos clínicos para discussão
2–3 vinhetas curtas (5–10 linhas cada) com **perguntas-guia** ao final de cada uma. **Não dê o gabarito.**

## 6. Auto-avaliação
5–8 perguntas abertas que cobrem os objetivos da seção 1.

## 7. Para aprofundar
Capítulos/páginas dos livros-fonte, em ordem de leitura recomendada, com 1 frase explicando por que ler aquele trecho.
```

### 6. Regras de qualidade
- **Não invente referências.** Se você não tem certeza da página, use intervalos (`p. 120–140`) ou diga "capítulo X" sem página.
- **Não copie texto literal dos livros.** Sempre parafraseie em linguagem didática.
- **Tom**: o definido em `PERSONA.md`. Mantenha consistência do começo ao fim.
- **Português** (variante brasileira), com terminologia médica padrão (CID/DSM/anatômica) quando apropriado.
- Ao terminar, mostre ao usuário: caminho do arquivo gerado, quantas páginas dos livros foram consultadas e quais lacunas você apontou (se houver).
