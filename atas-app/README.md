# 🎙️ Atas de Reunião

App web para **gravar reuniões, transcrever com identificação de falantes e gerar atas automaticamente** — com os nomes dos participantes que você informar.

## Como funciona

1. **Nova reunião** — informe título, data e os nomes dos participantes
2. **Áudio** — grave direto pelo microfone do navegador (com pausar/retomar) **ou** envie um arquivo já gravado (mp3, m4a, wav, ogg, webm, flac)
3. **Transcrever** — a API transcreve e separa as vozes automaticamente (diarização)
4. **Quem é quem?** — ouça uma amostra de cada voz detectada e associe ao participante
5. **Gerar ata** — a IA redige a ata com pauta, discussões, decisões e encaminhamentos
6. **Editar e exportar** — ajuste o texto e baixe em `.md` ou `.docx`

## Instalação

Requisitos: Node.js 18+.

```bash
cd atas-app
npm install
cp .env.example .env   # e preencha as chaves (veja abaixo)
npm run dev            # abre em http://localhost:3000
```

Para uso contínuo: `npm run build && npm start`.

> **Acesso pelo celular:** rode o app no computador e acesse pelo IP da rede local
> (ex.: `http://192.168.0.10:3000`). Atenção: o microfone do navegador só funciona
> em `localhost` ou HTTPS — para gravar pelo celular, use um túnel HTTPS
> (ex.: `npx ngrok http 3000`) ou hospede com HTTPS.

## Chaves de API (custo total: ~R$ 1,50 por reunião de 1h)

| Serviço | Para quê | Onde criar a chave | Custo aproximado |
|---|---|---|---|
| **ElevenLabs Scribe** | Transcrição + separação de vozes | [elevenlabs.io](https://elevenlabs.io) → perfil → API Keys | US$ 0,004/min (~R$ 1,30/h) |
| **DeepSeek** | Redação da ata | [platform.deepseek.com](https://platform.deepseek.com) | ~US$ 0,02 por ata |
| Deepgram *(opcional)* | Alternativa de transcrição | [console.deepgram.com](https://console.deepgram.com) | US$ 0,0043/min + diarização |

Coloque as chaves no arquivo `.env`. Para usar a Deepgram no lugar da ElevenLabs,
defina `STT_PROVIDER=deepgram`.

## Onde ficam os dados

Tudo é salvo localmente na pasta `atas-app/data/` (fora do git):

- `data/app.db` — banco SQLite com reuniões, transcrições e atas
- `data/audio/` — arquivos de áudio das reuniões

O áudio **é enviado apenas** para a API de transcrição escolhida, e a transcrição
(com os nomes dos participantes) para a DeepSeek na hora de gerar a ata.
Considere isso antes de gravar reuniões com conteúdo sensível.

## Arquitetura

- **Next.js 14 (App Router)** — frontend + API no mesmo projeto
- **better-sqlite3** — banco local, zero configuração
- `src/lib/stt/` — adapters de transcrição (ElevenLabs, Deepgram) normalizados
  para o mesmo formato de segmentos; fácil adicionar outro provedor
- `src/lib/llm/deepseek.ts` — prompt e chamada para gerar a ata
- `src/lib/export-docx.ts` — conversão da ata Markdown para DOCX
