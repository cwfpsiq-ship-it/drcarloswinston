# 🎙️ Atas de Reunião

App web para **gravar reuniões, transcrever com identificação de falantes e gerar atas automaticamente** — com os nomes dos participantes que você informar.

Feito para rodar no **Netlify** (gratuito) com **Supabase** (gratuito) guardando o banco de dados e os áudios.

## Como funciona

1. **Nova reunião** — informe título, data e os nomes dos participantes
2. **Áudio** — grave direto pelo microfone do navegador (com pausar/retomar) **ou** envie um arquivo já gravado (mp3, m4a, wav, ogg, webm, flac). O arquivo sobe direto do navegador para o Supabase Storage
3. **Transcrever** — a ElevenLabs transcreve e separa as vozes (diarização); em reuniões longas o resultado chega por webhook e a página atualiza sozinha
4. **Quem é quem?** — ouça uma amostra de cada voz detectada e associe ao participante
5. **Gerar ata** — a DeepSeek redige a ata (pauta, discussões, decisões, encaminhamentos) com o texto aparecendo em tempo real
6. **Editar e exportar** — ajuste o texto e baixe em `.md` ou `.docx`

**Custo por reunião de 1h: ~R$ 1,50** (ElevenLabs ~US$ 0,24 + DeepSeek ~US$ 0,02). Netlify e Supabase ficam no plano gratuito.

## Passo a passo do deploy no Netlify

### 1. Supabase (banco + áudios)

1. Crie uma conta gratuita em [supabase.com](https://supabase.com) e um novo projeto
2. No painel, abra **SQL Editor → New query**, cole o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) e clique em **Run**
3. Em **Project Settings → API**, copie:
   - **Project URL** → será o `SUPABASE_URL`
   - **service_role key** (em "Project API keys") → será o `SUPABASE_SERVICE_ROLE_KEY`

### 2. Chaves das APIs de IA

- **ElevenLabs** (transcrição): crie a chave em [elevenlabs.io](https://elevenlabs.io) → perfil → API Keys
- **DeepSeek** (redação da ata): crie a chave em [platform.deepseek.com](https://platform.deepseek.com)

### 3. Netlify

1. Em [app.netlify.com](https://app.netlify.com): **Add new site → Import an existing project** e conecte este repositório do GitHub. O arquivo `netlify.toml` na raiz já configura tudo (pasta `atas-app`, build do Next.js)
2. Antes do primeiro deploy, em **Site configuration → Environment variables**, adicione:

   | Variável | Valor |
   |---|---|
   | `SUPABASE_URL` | URL do projeto Supabase |
   | `SUPABASE_SERVICE_ROLE_KEY` | chave service_role do Supabase |
   | `ELEVENLABS_API_KEY` | chave da ElevenLabs |
   | `ELEVENLABS_USE_WEBHOOK` | `true` |
   | `DEEPSEEK_API_KEY` | chave da DeepSeek |
   | `APP_PASSWORD` | uma senha para proteger o site |

3. Faça o deploy e anote a URL do site (ex.: `https://seu-site.netlify.app`)

### 4. Webhook da ElevenLabs (transcrição de reuniões longas)

As funções do Netlify têm tempo limite curto, então a transcrição roda em
modo assíncrono: a ElevenLabs avisa o app quando termina.

1. No painel da ElevenLabs, vá em **Settings → Webhooks → Create webhook**
2. URL: `https://SEU-SITE.netlify.app/api/webhooks/elevenlabs`
3. Tipo de autenticação: **HMAC** — copie o **secret** gerado
4. Associe o webhook ao produto **Speech to Text** (transcription completed)
5. No Netlify, adicione a variável `ELEVENLABS_WEBHOOK_SECRET` com esse secret e refaça o deploy

Pronto! Acesse o site (o navegador vai pedir a senha do `APP_PASSWORD` —
usuário pode ficar em branco) e crie a primeira reunião. Como o Netlify serve
tudo em HTTPS, **a gravação pelo microfone funciona inclusive no celular**.

## Rodando localmente (opcional)

Requisitos: Node.js 18+ e o mesmo projeto Supabase.

```bash
cd atas-app
npm install
cp .env.example .env   # preencha as variáveis
npm run dev            # abre em http://localhost:3000
```

Localmente, deixe `ELEVENLABS_USE_WEBHOOK=false` — a transcrição roda em modo
síncrono, já que a ElevenLabs não consegue chamar o webhook de `localhost`.

## Privacidade

- Banco e áudios ficam no **seu** projeto Supabase (bucket privado; o app gera URLs assinadas temporárias)
- O áudio é acessado pela API de transcrição escolhida, e a transcrição (com os nomes) vai para a DeepSeek ao gerar a ata. Considere isso antes de gravar reuniões com conteúdo sensível
- O site publicado é protegido por senha via `APP_PASSWORD` (o webhook da ElevenLabs é validado por assinatura HMAC)

## Arquitetura

- **Next.js 14 (App Router)** — frontend + API no mesmo projeto, rodando como funções serverless no Netlify
- **Supabase** — Postgres (reuniões, transcrições, atas) + Storage (áudios, com upload direto do navegador via URL assinada, contornando o limite de 6 MB das funções)
- `src/lib/stt/` — adapters de transcrição normalizados (ElevenLabs com webhook assíncrono; Deepgram síncrono, adequado só para áudios curtos no Netlify)
- `src/lib/llm/deepseek.ts` — geração da ata em streaming (o texto flui para o navegador enquanto é escrito, evitando o timeout das funções)
- `src/app/api/webhooks/elevenlabs/` — recebe a transcrição pronta, valida HMAC
- `src/middleware.ts` — proteção do site por senha (Basic Auth)
- `src/lib/export-docx.ts` — conversão da ata Markdown para DOCX
