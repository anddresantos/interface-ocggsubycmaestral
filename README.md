# INTERFACE — hub da IA central

Interface web do seu **hub de IA multi-agente**: uma IA central que orquestra IAs auxiliares. O app é a camada de conversa e configuração — as IAs auxiliares em si são desenvolvimento seu, rodam **hoje no seu próprio computador** (rede local / `localhost`) e, no futuro, em servidores diferentes. Por isso os endereços das IAs ficam cadastrados em um painel editável, com URL livre (local ou externa).

O app não tem backend: o navegador fala direto com cada IA local por HTTP, no formato **OpenAI-compatible** (`/v1/models` e `/v1/chat/completions`). O contrato completo está documentado no [CONTRACT.md](./CONTRACT.md), incluindo um servidor de exemplo em Python — **este README não duplica esse conteúdo**.

## 1. Pré-requisitos

1. **Node.js 20+** (o Vite usado pelo projeto exige Node 20.19+ ou 22.12+) — verifique com `node -v`.
2. **npm 10+** — vem junto com o Node; verifique com `npm -v`.

## 2. Obter o código

O projeto conecta ao GitHub pela plataforma Skip:

1. No app, use a **integração do GitHub no cabeçalho** (conecte sua conta). Ao conectar, o repositório do projeto é criado no seu GitHub.
2. Depois, clone normalmente:

   ```bash
   git clone <url-do-seu-repositório>
   cd <nome-do-repositório>
   ```

## 3. Instalar e rodar

```bash
npm install
npm run dev
```

Abra **http://localhost:5173** no navegador (se a porta 5173 estiver ocupada, o Vite usa a próxima livre — a URL certa aparece no terminal).

## 4. Por que rodar local importa

O app hospedado roda em **https**. Navegadores modernos podem **bloquear** chamadas de uma página https para `http://localhost` (regra de *Private Network Access* / conteúdo misto). Resultado: no app hospedado, suas IAs locais podem aparecer offline mesmo estando ligadas. Rodando o app localmente (`http://localhost:5173`), a chamada sai de uma origem local para outra local e não há bloqueio — **para chamar as IAs locais de verdade, prefira o app rodando na sua máquina.**

## 5. Conectar suas IAs

Cada IA (ou grupo de IAs atrás de um mesmo servidor) é uma **entrada** no painel de conexão:

1. Suba o servidor de cada IA seguindo o contrato do [CONTRACT.md](./CONTRACT.md) (há um exemplo mínimo em Python com CORS liberado lá — use-o como base).
2. No app, abra o painel: **ponto de status no topo do hub → "Configurar conexão"**.
3. Cadastre uma entrada por IA:
   - **Nome** — para você identificar ("IA de textos");
   - **URL base** — ex. `http://localhost:8000` (os caminhos `/v1/...` são anexados a ela);
   - **Especialista vinculado** — qual especialista do hub essa IA atende (`textos`, `codigo`, `dados`, `pesquisador`). Entrada sem vínculo não recebe chamadas do chat — só serve de teste de conexão.
4. Clique em **Testar conexão** (a entrada faz `GET {baseUrl}/v1/models` e mostra online/offline).
5. Envie uma mensagem no hub: o especialista correspondente chama a IA vinculada. Falhou? O hub cai na resposta simulada com badge âmbar — nada quebra.
6. Entradas podem ser **editadas e removidas** no próprio painel, a qualquer momento.

**CORS é obrigatório:** a chamada vem do navegador, então o servidor de cada IA precisa responder com `Access-Control-Allow-Origin` liberado (no exemplo do CONTRACT.md isso já vem configurado no FastAPI).

### IA central (opcional — ex. Maetral)

No mesmo painel há uma seção separada **"IA central"**: nome (padrão "Maetral") + URL base, com o mesmo **Testar conexão** individual. Ela não responde no chat — é chamada ANTES, para **refinar** o seu pedido (e, no Modo automático, escolher o especialista). Formato esperado da resposta e prompt enviado estão no [CONTRACT.md](./CONTRACT.md), seção "IA central".

- **Cadastrada e online** → o cartão de refino mostra o badge verde **"refinado pela Maetral"** (o nome que você der).
- **Sem cadastro, offline ou fora do formato** → refino pela heurística simulada, com badge âmbar **"refinamento simulado"** — o fluxo não quebra.
- Sem IA central, tudo funciona exatamente como antes.

## 6. Quando as IAs migrarem de servidor

Hoje tudo roda na sua máquina; amanhã, em servidores diferentes. Nada muda no app: **edite a URL base de cada entrada no painel** e pronto. Nessa migração, prefira **https** nas novas URLs — mantém o app hospedado funcionando sem bloqueio do navegador.

## 7. Solução de problemas

- **"IA offline" mesmo com a IA ligada** — verifique, nesta ordem:
  1. **CORS** do servidor da IA não liberado (erro mais comum; veja o exemplo do CONTRACT.md);
  2. **Porta errada** na URL base (a porta do servidor é a mesma da URL cadastrada?);
  3. **Fora do contrato** — o servidor precisa responder a `GET /v1/models` e a `POST /v1/chat/completions` no formato do CONTRACT.md.
- **Aviso do navegador ao chamar `localhost` a partir do app hospedado** — é a regra de *Private Network Access* descrita na seção 4: página https não pode chamar `http://localhost`. Solução: rode o app local (`npm run dev`) ou migre a IA para um endereço https.
