# Order Management API

API HTTP para pedidos. O cliente envia o corpo em português (`numeroPedido`, `valorTotal`, `items`) e a API grava em inglês (`orderId`, `value`, `items`). Os endpoints de pedido exigem JWT. A especificação interativa fica em `/api-docs`.

Projeto de desafio técnico (Jitterbit Professional Services).

## Stack

Node.js 18+ e Express 5. O banco é um arquivo SQLite via [sql.js](https://github.com/sql-js/sql.js), sem servidor de banco e sem binário nativo. O JWT sai do `jsonwebtoken`. O OpenAPI é gerado com `swagger-jsdoc` e servido com `swagger-ui-express`.

Na subida, o processo abre (ou cria) o SQLite, garante as tabelas `Order` e `Items` e sobe o HTTP. O controller valida o corpo, `src/utils/mapper.js` converte os campos e o model grava pedido e itens na mesma transação.

## Como rodar

```bash
git clone https://github.com/Art-rh/jitterbit-order-api.git
cd jitterbit-order-api
npm install
npm start
```

Sobe em http://localhost:3000. Swagger em http://localhost:3000/api-docs.

`npm run dev` reinicia o processo ao salvar um arquivo. `npm test` roda a suíte em `test/` (Node test runner, sem dependência extra).

Na primeira execução o arquivo nasce em `data/orders.db`. Esse diretório fica fora do Git.

Sem um `.env`, fora de produção, a API lê `.env.example` e avisa no log. Para trocar porta, segredo ou a conta de demonstração:

```bash
cp .env.example .env
```

Com `NODE_ENV=production` a API não sobe se `JWT_SECRET`, `DEMO_USERNAME` ou `DEMO_PASSWORD` faltarem, e recusa o segredo de exemplo.

## Variáveis de ambiente

| Variável | Em produção | Desenvolvimento | Descrição |
|---|---|---|---|
| `PORT` | opcional | `3000` | Porta HTTP |
| `JWT_SECRET` | obrigatório | valor de `.env.example` | Segredo que assina o JWT. Não reutilize o valor de exemplo |
| `DEMO_USERNAME` | obrigatório | `admin` | Usuário da conta de demonstração |
| `DEMO_PASSWORD` | obrigatório | `admin123` | Senha da conta de demonstração |
| `SQLITE_PATH` | opcional | `data/orders.db` | Caminho do arquivo SQLite |
| `NODE_ENV` | `production` | `development` | `production` desliga a leitura de `.env.example` |

Não há tabela de usuários. O login compara com `DEMO_USERNAME` e `DEMO_PASSWORD`. É uma conta de demonstração, sem hash e sem cadastro.

## Endpoints

Contrato, schemas e o botão de experimentar ficam em http://localhost:3000/api-docs. `GET /` devolve a mesma lista em JSON.

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| `POST` | `/auth/login` | não | Devolve um JWT válido por 24h |
| `POST` | `/order` | Bearer | Cria pedido |
| `GET` | `/order/list` | Bearer | Lista pedidos, mais recente primeiro |
| `GET` | `/order/:orderId` | Bearer | Busca um pedido |
| `PUT` | `/order/:orderId` | Bearer | Atualiza o pedido e substitui os itens |
| `DELETE` | `/order/:orderId` | Bearer | Remove o pedido e os itens |

| Código | Quando |
|---|---|
| `200` | Leitura, atualização, exclusão ou login |
| `201` | Pedido criado |
| `400` | Campo obrigatório ausente, ou `items` vazio |
| `401` | Sem token, ou usuário e senha diferentes do ambiente |
| `403` | Token inválido ou expirado |
| `404` | Pedido não existe |
| `409` | Já existe pedido com esse `numeroPedido` |
| `500` | Erro inesperado |

## Exemplo

Os valores abaixo são a conta de `.env.example`. Se você mudou `DEMO_USERNAME` ou `DEMO_PASSWORD`, use os seus.

```bash
curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

```json
{
  "message": "Login realizado com sucesso!",
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "expiresIn": "24h"
}
```

```bash
curl -X POST http://localhost:3000/order \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <seu_token>" \
  -d '{
    "numeroPedido": "v10089015vdb-01",
    "valorTotal": 10000,
    "dataCriacao": "2023-07-19T12:24:11.5299601+00:00",
    "items": [
      { "idItem": "2434", "quantidadeItem": 1, "valorItem": 1000 }
    ]
  }'
```

```json
{
  "message": "Pedido criado com sucesso!",
  "order": {
    "orderId": "v10089015vdb-01",
    "value": 10000,
    "creationDate": "2023-07-19T12:24:11.529Z",
    "items": [
      { "productId": 2434, "quantity": 1, "price": 1000 }
    ]
  }
}
```

## Mapeamento

| Request (PT-BR) | Gravado (EN) | Tipo |
|---|---|---|
| `numeroPedido` | `orderId` | string |
| `valorTotal` | `value` | number |
| `dataCriacao` | `creationDate` | ISO 8601 em UTC |
| `idItem` | `productId` | integer |
| `quantidadeItem` | `quantity` | integer |
| `valorItem` | `price` | number |

`dataCriacao` passa por `Date` e sai como `2023-07-19T12:24:11.529Z`.

### Tabelas

`Order`: `orderId` TEXT (PK), `value` REAL, `creationDate` TEXT.

`Items`: `id` INTEGER (PK), `orderId` TEXT (FK), `productId` INTEGER, `quantity` INTEGER, `price` REAL.

## Layout

```
index.js                  sobe o banco e o HTTP
src/app.js                Express, Swagger e rotas
src/config/env.js         .env, .env.example e validação
src/config/swagger.js     OpenAPI
src/routes                POST /auth/login e CRUD /order
src/controllers           validação e status HTTP
src/models                SQL
src/database              sql.js e o arquivo SQLite
src/middlewares/auth.js   assina e valida o JWT
src/utils/mapper.js       PT-BR → EN
test/                     suíte da API
```

## Licença

MIT.
