# Contrato: o app ↔ suas IAs locais

Este app não tem backend. As IAs auxiliares rodam **no seu próprio computador**
e o navegador fala com elas direto por HTTP em `localhost` — é por isso que a
conexão é local: um backend na nuvem não alcançaria a sua máquina.

O formato escolhido é o **padrão OpenAI-compatible de chat completions**, o
mesmo que servidores de modelo locais já falam (Ollama, LM Studio, llama.cpp,
vLLM). Suas IAs em desenvolvimento podem adotá-lo sem adaptar nada aqui.

## Endpoint esperado

```
POST {baseUrl}/v1/chat/completions
Content-Type: application/json
```

- `{baseUrl}` é a URL de UMA das IAs locais que você cadastra no painel de
  conexão do app. O registro completo fica salvo em `localStorage`, na chave
  `hub:local-ai-endpoints`, como um array JSON:

  ```json
  [
    {
      "id": "uuid",
      "name": "IA de textos",
      "baseUrl": "http://localhost:8000",
      "agentId": "textos"
    },
    {
      "id": "uuid",
      "name": "IA de código",
      "baseUrl": "http://localhost:8001",
      "agentId": "codigo"
    }
  ]
  ```

  | Campo     | Papel                                                                                                                                                                              |
  | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `id`      | Identificador estável da entrada (UUID gerado pelo app).                                                                                                                           |
  | `name`    | Nome dado por você, só para exibição no painel ("IA de textos").                                                                                                                   |
  | `baseUrl` | URL base — os caminhos `/v1/...` são anexados a ela (sem `/` final).                                                                                                               |
  | `agentId` | Especialista atendido por este endereço; deve ser um id de `src/lib/agents.ts` (`textos`, `codigo`, `dados`, `pesquisador`) ou `null` (entrada sem vínculo — não recebe chamadas). |

  Migração: a chave antiga de endereço único (`hub:local-ai-url`) é importada
  automaticamente como primeira entrada (nome "IA local (importada)", sem
  vínculo a especialista) na primeira leitura do registro — a configuração
  atual não se perde. Não há chaves de API, só nomes e URLs.

## Corpo da requisição

```json
{
  "model": "hub-central",
  "messages": [
    {
      "role": "system",
      "content": "Você é a IA central de um hub multi-agente. A resposta abaixo deve vir do especialista \"Especialista em Código\" (Programação e depuração). Responda em português."
    },
    {
      "role": "user",
      "content": "Corrigir o erro reportado no módulo de pagamentos"
    }
  ],
  "temperature": 0.7
}
```

Papel de cada campo:

| Campo                    | Papel                                                                                                                                                                                   |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `model`                  | Nome simbólico do modelo da sua IA central local. O app envia `hub-central`; sua IA pode ignorar ou usar para rotear.                                                                   |
| `messages[0]` (`system`) | Instrução da IA central: qual especialista está atendendo (nome + tagline do registro em `src/lib/agents.ts`). Sua IA central usa isso para rotear internamente para as auxiliares.     |
| `messages[1]` (`user`)   | O pedido efetivo: a mensagem refinada pela central (se você aceitou o cartão de refino) **ou** o texto original do usuário. É exatamente o conteúdo final decidido no cartão de refino. |
| `temperature`            | Fixo em `0.7`; sua IA pode ignorar.                                                                                                                                                     |

## Corpo da resposta esperada

```json
{
  "choices": [
    {
      "message": {
        "role": "assistant",
        "content": "Texto da resposta em português."
      }
    }
  ]
}
```

O app lê apenas `choices[0].message.content` (texto, renderizado como texto
simples — sem HTML/Markdown executável). Qualquer coisa fora dessa forma
(erro HTTP, JSON inválido, `content` vazio) é tratada como falha.

## Roteamento por especialista

A mensagem enviada no hub vai para o endereço do ESPECIALISTA que atende:

- Modo manual: o especialista escolhido no seletor.
- Modo automático: o especialista decidido pela heurística da central
  (palavras-chave em `src/lib/agents.ts`).

O app procura no registro a entrada com `agentId` igual a esse especialista:

- **Encontrou** → a chamada real vai para o `baseUrl` dessa entrada.
- **Não encontrou** (ou a entrada não tem vínculo) → NÃO há chamada: o hub
  usa direto a simulação com o badge âmbar. Cadastrar uma IA sem vínculo a
  um especialista só faz sentido como teste de conexão.
- **Achou e falhou** (offline/timeout/CORS/fora do contrato) → fallback
  para a simulação, badge âmbar "IA local offline — resposta simulada".
- Se duas entradas apontam para o mesmo especialista, vale a primeira da
  lista (o painel avisa sobre o conflito).

## Fallback automático

Se a chamada falhar — ninguém rodando em `{baseUrl}`, timeout de ~5s, erro de
rede/CORS ou resposta fora do contrato — o hub cai automaticamente na
simulação que já existia e o balão de resposta mostra o aviso
"IA local offline — resposta simulada". Nada quebra sem a IA local.

## Como testar localmente

1. Suba um servidor que responda ao contrato acima. Exemplo mínimo em Python:

   ```python
   # server.py — python server.py   (requer: pip install fastapi uvicorn)
   from fastapi import FastAPI
   from fastapi.middleware.cors import CORSMiddleware

   app = FastAPI()
   app.add_middleware(CORSMiddleware, allow_origins=["*"],
                      allow_methods=["*"], allow_headers=["*"])

   @app.get("/v1/models")
   def models():
       return {"data": [{"id": "hub-central"}]}

   @app.post("/v1/chat/completions")
   def completions(body: dict):
       user_text = body["messages"][-1]["content"]
       return {"choices": [{"message": {"role": "assistant",
               "content": f"Resposta real da IA local para: {user_text}"}}]}
   ```

   (CORS liberado é necessário porque a chamada vem do navegador.)

2. No app: abra o painel de conexão (ponto de status no topo do hub →
   "Configurar conexão"), digite a URL base (ex.: `http://localhost:8000`),
   clique em **Testar conexão** — o app faz `GET {baseUrl}/v1/models` e mostra
   **online/offline**.

3. Envie uma mensagem no hub. Com o servidor de pé, a resposta real aparece no
   balão marcada **"resposta da IA local"**; com ele parado, o balão marca
   **"IA local offline — resposta simulada"**.
