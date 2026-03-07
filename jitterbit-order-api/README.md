# 📦 Order Management API

API RESTful para gerenciamento de pedidos, desenvolvida em **Node.js** com **Express**.  
Inclui CRUD completo, autenticação JWT, transformação automática de dados e documentação interativa via Swagger.

> Desafio técnico — Jitterbit Professional Services

---

## Pré-requisitos

- [Node.js](https://nodejs.org/) v18 ou superior
- npm (vem junto com o Node)

---

## Tecnologias

| Tecnologia | Descrição |
|---|---|
| **Node.js + Express** | Servidor HTTP e rotas |
| **SQLite (sql.js)** | Banco relacional embutido — não precisa instalar nada |
| **jsonwebtoken** | Autenticação JWT |
| **swagger-jsdoc + swagger-ui-express** | Documentação interativa da API |

---

## Como rodar

```bash
# Clone o repositório
git clone https://github.com/Art-rh/jitterbit-order-api.git
cd jitterbit-order-api

# Instale as dependências
npm install

# Inicie o servidor
npm start
```

O servidor sobe em **http://localhost:3000** e a documentação Swagger fica em **http://localhost:3000/api-docs**.

---

## Variáveis de ambiente

| Variável | Padrão | Descrição |
|----------|--------|-----------|
| `PORT` | `3000` | Porta do servidor |
| `JWT_SECRET` | `jitterbit-api-secret-key-2024` | Chave secreta para assinar os tokens JWT |

Existe um arquivo `.env.example` na raiz do projeto como referência.

---

## Autenticação (JWT)

Todos os endpoints de pedidos são protegidos. Para usar a API, primeiro gere um token no endpoint de login:

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin123"}'
```

Resposta:
```json
{
  "message": "Login realizado com sucesso!",
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "expiresIn": "24h"
}
```

Depois, inclua o token em todas as requisições:
```
Authorization: Bearer <seu_token>
```

---

## Endpoints

| Método | Rota | Descrição |
|--------|------|-----------|
| `POST` | `/auth/login` | Gera um token JWT |
| `POST` | `/order` | Cria um novo pedido |
| `GET` | `/order/:orderId` | Busca um pedido pelo número |
| `GET` | `/order/list` | Lista todos os pedidos |
| `PUT` | `/order/:orderId` | Atualiza um pedido existente |
| `DELETE` | `/order/:orderId` | Remove um pedido |

---

## Exemplos de uso

### Criar pedido

```bash
curl -X POST http://localhost:3000/order \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <seu_token>" \
  -d '{
    "numeroPedido": "v10089015vdb-01",
    "valorTotal": 10000,
    "dataCriacao": "2023-07-19T12:24:11.5299601+00:00",
    "items": [
      {
        "idItem": "2434",
        "quantidadeItem": 1,
        "valorItem": 1000
      }
    ]
  }'
```

Resposta `201 Created`:
```json
{
  "message": "Pedido criado com sucesso!",
  "order": {
    "orderId": "v10089015vdb-01",
    "value": 10000,
    "creationDate": "2023-07-19T12:24:11.529Z",
    "items": [
      {
        "productId": 2434,
        "quantity": 1,
        "price": 1000
      }
    ]
  }
}
```

### Buscar pedido

```bash
curl http://localhost:3000/order/v10089015vdb-01 \
  -H "Authorization: Bearer <seu_token>"
```

### Listar todos

```bash
curl http://localhost:3000/order/list \
  -H "Authorization: Bearer <seu_token>"
```

### Atualizar pedido

```bash
curl -X PUT http://localhost:3000/order/v10089015vdb-01 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <seu_token>" \
  -d '{
    "valorTotal": 20000,
    "dataCriacao": "2023-07-20T10:00:00+00:00",
    "items": [
      {
        "idItem": "2434",
        "quantidadeItem": 2,
        "valorItem": 10000
      }
    ]
  }'
```

### Deletar pedido

```bash
curl -X DELETE http://localhost:3000/order/v10089015vdb-01 \
  -H "Authorization: Bearer <seu_token>"
```

---

## Transformação de dados (Mapping)

A API recebe os campos em PT-BR no request e converte automaticamente para EN antes de persistir:

| Entrada (PT-BR) | Banco (EN) | Tipo |
|------------------|------------|------|
| `numeroPedido` | `orderId` | string |
| `valorTotal` | `value` | number |
| `dataCriacao` | `creationDate` | ISO 8601 |
| `idItem` | `productId` | integer |
| `quantidadeItem` | `quantity` | integer |
| `valorItem` | `price` | number |

A data é normalizada para UTC no formato ISO 8601 (`2023-07-19T12:24:11.529Z`).

---

## Banco de dados

Utiliza **SQLite** via [sql.js](https://github.com/sql-js/sql.js) — roda 100% em JavaScript, sem binários nativos nem instalação de banco externo. O arquivo é criado automaticamente em `data/orders.db` na primeira execução.

### Tabela: Order

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| `orderId` | TEXT (PK) | Número do pedido |
| `value` | REAL | Valor total |
| `creationDate` | TEXT | Data de criação em ISO 8601 |

### Tabela: Items

| Coluna | Tipo | Descrição |
|--------|------|-----------|
| `id` | INTEGER (PK) | Auto incremento |
| `orderId` | TEXT (FK → Order) | Referência ao pedido |
| `productId` | INTEGER | ID do produto |
| `quantity` | INTEGER | Quantidade |
| `price` | REAL | Preço unitário |

---

## Estrutura do projeto

```
├── index.js                       # Inicializa o banco e sobe o servidor
├── package.json
├── .env.example                   # Variáveis de ambiente
├── .gitignore
├── README.md
└── src/
    ├── app.js                     # Setup do Express, middlewares e rotas
    ├── config/
    │   └── swagger.js             # Configuração do Swagger/OpenAPI
    ├── controllers/
    │   └── orderController.js     # Lógica dos endpoints
    ├── database/
    │   └── database.js            # Conexão SQLite e criação das tabelas
    ├── middlewares/
    │   └── auth.js                # Validação e geração de tokens JWT
    ├── models/
    │   └── orderModel.js          # Queries no banco (CRUD)
    ├── routes/
    │   ├── authRoutes.js          # POST /auth/login
    │   └── orderRoutes.js         # CRUD /order (com anotações Swagger)
    └── utils/
        └── mapper.js              # Conversão dos campos PT-BR → EN
```

---

## Códigos HTTP

| Código | Significado | Quando |
|--------|-------------|--------|
| `200` | OK | Operação realizada com sucesso |
| `201` | Created | Pedido criado |
| `400` | Bad Request | Campos obrigatórios ausentes ou formato inválido |
| `401` | Unauthorized | Token não enviado no header |
| `403` | Forbidden | Token inválido ou expirado |
| `404` | Not Found | Pedido não existe |
| `409` | Conflict | Já existe pedido com esse ID |
| `500` | Internal Server Error | Erro inesperado |
