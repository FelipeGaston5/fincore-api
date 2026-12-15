# FinCore — front-end

React 19 + TypeScript + Vite, Tailwind CSS 4, TanStack Query, Axios, React Router, Recharts, React Hook Form + Zod.

## Rodando

```bash
cd front-end
npm install
cp .env.example .env
npm run dev            # http://localhost:5173 — /api é repassado para http://localhost:8080
```

Sem o back-end no ar, rode com dados simulados:

```bash
VITE_USE_MOCK=true npm run dev     # senha de qualquer e-mail: fincore123
```

Build de produção: `npm run build` (gera `dist/`). Checagem de tipos: `npm run typecheck`.

## Contrato esperado da API

Todas as rotas ficam em `src/api/endpoints.ts` e os DTOs em `src/api/types.ts`. **Se o back-end usar nomes diferentes, ajuste só esses dois arquivos.**

| Ação | Rota |
| --- | --- |
| Login | `POST /api/auth/login` `{ email, password }` → `{ token, user? }` |
| Cadastro | `POST /api/auth/register` `{ name, email, password }` → `{ token? }` |
| Usuário atual | `GET /api/users/me` (opcional; sem ele, nome/e-mail vêm do JWT) |
| Contas | `GET/POST /api/accounts`, `PUT/DELETE /api/accounts/{id}` |
| Categorias | `GET/POST /api/categories`, `PUT/DELETE /api/categories/{id}` |
| Transações | `GET /api/transactions?startDate=&endDate=&size=&sort=`, `POST`, `PUT/DELETE /{id}` |
| Transferências | `GET/POST /api/transfers` |
| Orçamentos | `GET/POST /api/budgets`, `PUT/DELETE /api/budgets/{id}` |
| Recorrências | `GET/POST /api/recurring-transactions`, `PUT/DELETE /{id}` |

- Listas podem vir como `List<T>` ou `Page<T>` do Spring — as duas formas são aceitas.
- Datas em `yyyy-MM-dd` (`LocalDate`); enums `INCOME|EXPENSE`, `CHECKING|SAVINGS|WALLET|INVESTMENT|CREDIT_CARD`, `DAILY|WEEKLY|MONTHLY|YEARLY`.
- O token vai em `Authorization: Bearer <jwt>`. Uma resposta 401 encerra a sessão e volta ao login; o logout também acontece quando o `exp` do JWT vence.
- Erros: a mensagem exibida vem de `message`, `detail` (ProblemDetail) ou `errors` (validação).

## CORS

Em dev e no Docker o navegador fala só com a própria origem (`/api` via proxy), então **não é preciso CORS no Spring**. Se for servir o front em outro domínio, defina `VITE_API_URL=https://api.exemplo.com/api` e libere essa origem no `SecurityConfig`.

## Docker

```yaml
# trecho para o docker-compose.yml da raiz
  web:
    build: ./front-end
    ports: ["3000:80"]
    depends_on: [api]     # nome do serviço do Spring Boot; ajuste em nginx.conf se for outro
```

## Estrutura

```
src/
  api/          cliente Axios, endpoints, tipos e back-end simulado
  auth/         AuthProvider (JWT), guards de rota
  components/   ui/ (botões, campos, diálogos), layout/, forms/
  hooks/        queries e mutations do TanStack Query
  lib/          formatação BRL/datas, utilitários
  pages/        login, cadastro, painel, movimentações, contas, categorias, orçamentos, recorrências
```

## Design system

Tokens em `src/index.css` (`@theme`): fundo `canvas #F2F3F7`, marca `plum #3E2463`, entradas `income #13805A`, saídas `expense #C23A4E`, destaque `gold #E2A93B`. Tipografia: Bricolage Grotesque (títulos e valores) e Instrument Sans (texto), com algarismos tabulares nos valores. As cores do gráfico de entradas/saídas foram validadas para daltonismo.
