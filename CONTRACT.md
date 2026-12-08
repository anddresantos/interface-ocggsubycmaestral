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
- Modo automático: o especialista decidido pela IA central (campo `agentId`
  da resposta de refino, se válido) ou, sem ela, pela heurística de
  palavras-chave em `src/lib/agents.ts`.

O app procura no registro a entrada com `agentId` igual a esse especialista:

- **Encontrou** → a chamada real vai para o `baseUrl` dessa entrada.
- **Não encontrou** (ou a entrada não tem vínculo) → NÃO há chamada: o hub
  usa direto a simulação com o badge âmbar. Cadastrar uma IA sem vínculo a
  um especialista só faz sentido como teste de conexão.
- **Achou e falhou** (offline/timeout/CORS/fora do contrato) → fallback
  para a simulação, badge âmbar "IA local offline — resposta simulada".
- Se duas entradas apontam para o mesmo especialista, vale a primeira da
  lista (o painel avisa sobre o conflito).

## IA central (refino do pedido — ex.: Maetral)

Além das auxiliares, o painel de conexão tem uma entrada separada para a **IA
central** — a sua Maetral. Ela NÃO responde no chat: quem responde continuam
sendo as auxiliares. A central é chamada ANTES, para **refinar o pedido** e,
no Modo automático, escolher o especialista.

### Persistência

`localStorage`, chave `hub:central-ai`, JSON com dois campos:

```json
{ "name": "Maetral", "baseUrl": "http://localhost:9000" }
```

| Campo     | Papel                                                            |
| --------- | ---------------------------------------------------------------- |
| `name`    | Nome dado por você (padrão "Maetral"), usado no badge do cartão. |
| `baseUrl` | URL base da central (mesmo formato das auxiliares).              |

Remover a entrada (ou não cadastrar nenhuma) faz o app voltar 100% à
heurística simulada de refino — nada mais muda.

### Chamada de refino

Mesmo endpoint OpenAI-compatible das auxiliares, com timeout de 8s:

```
POST {baseUrl}/v1/chat/completions
Content-Type: application/json
```

```json
{
  "model": "hub-central",
  "messages": [
    {
      "role": "system",
      "content": "Você é a IA central de um hub multi-agente. … Responda SOMENTE com um JSON … {\"refined\": \"…\", \"agentId\": \"…\"} …"
    },
    { "role": "user", "content": "<pedido do usuário>" }
  ],
  "temperature": 0.3
}
```

### Prompt de sistema enviado pelo app (exemplo real)

```
Você é a IA central de um hub multi-agente. Antes de despachar o pedido do usuário para uma IA auxiliar especialista, refine-o: reescreva o pedido em linguagem técnica e precisa, mantendo TODA a intenção original, em português.

Responda SOMENTE com um JSON (sem texto antes ou depois) neste formato:
{"refined": "<pedido refinado>", "agentId": "<id do especialista mais adequado ou null>"}

Especialistas disponíveis para "agentId": "textos" (Especialista em Textos — …); "codigo" (…); "dados" (…); "pesquisador" (…).
No campo "refined", preserve o pedido completo do usuário; deixe-o mais claro e específico, sem responder ao pedido. Se não tiver certeza do especialista, use null.
```

(a lista de especialistas vem viva de `src/lib/agents.ts`.)

### Formato da resposta da central

```json
{
  "choices": [
    {
      "message": {
        "role": "assistant",
        "content": "{\"refined\": \"Redigir um texto de divulgação para a loja virtual…\", \"agentId\": \"textos\"}"
      }
    }
  ]
}
```

`content` deve conter um JSON com:

| Campo     | Obrigatório | Papel                                                                                                                   |
| --------- | ----------- | ----------------------------------------------------------------------------------------------------------------------- |
| `refined` | sim         | Pedido do usuário reescrito em linguagem técnica (texto a exibir no cartão de refino).                                  |
| `agentId` | não         | Id de um especialista (`textos`, `codigo`, `dados`, `pesquisador`) para o Modo automático; `null` se não tiver certeza. |

Parsing tolerante: o app aceita o JSON puro, dentro de bloco `json … ` ou
embutido em texto; `refinedText`/`texto` são aceitos como nomes alternativos
do campo de texto, e `agent` como alternativo de `agentId`. Se vier texto
livre sem JSON nenhum, o texto inteiro é usado como pedido refinado (escolha
de especialista cai na heurística). Se nada for aproveitável (fora do
contrato, erro HTTP, timeout, CORS), o refino cai na heurística simulada —
sem quebrar o fluxo. O cartão de refino mostra um badge com a origem:
**"refinado pela Maetral"** (verde) ou **"refinamento simulado"** (âmbar).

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

4. (Opcional) Cadastre também a IA central: seção "IA central" no painel de
   conexão, URL base (ex.: `http://localhost:9000`) e **Testar conexão** dela.
   Com ela online, o cartão de refino mostra **"refinado pela Maetral"** (o
   nome que você der); com ela offline, **"refinamento simulado"**.
