# Copilot instructions

## Project summary

This is a TypeScript REST API for the Syntax Wear e-commerce project. It uses Fastify 5, Zod, Prisma 7 with PostgreSQL, and `@fastify/jwt`.

The implementation currently covers:

- User registration and login through `/auth`.
- Product listing, retrieval, creation, update, and soft deletion through `/products`.
- Swagger/OpenAPI generation and the Scalar UI at `/api-docs`.
- PostgreSQL access through the shared Prisma client.

The PRD in `docs/PRD-backend.md` describes the broader planned scope (categories, orders, shipping, subscriptions, uploads). Do not assume those features exist just because they are in the PRD.

## Setup and commands

Use npm and the existing `package-lock.json`.

```powershell
npm install
Copy-Item .env.example .env
npm run prisma:generate
npm run dev
```

Required environment variables:

- `DATABASE_URL`: PostgreSQL connection string used by both Prisma and `prisma.config.ts`.
- `JWT_SECRET`: signing secret for `@fastify/jwt`.
- `PORT`: server port; defaults to `3000`.

Database commands:

```powershell
npm run prisma:migrate
npm run prisma:generate
npm run prisma:seed
npm run prisma:studio
```

Build and execution:

```powershell
npm run build
npm run dev
npm start
```

`npm run build` runs `tsc` and writes `dist/` with `src/app.ts` as the entry module. The current `npm start` script points to `dist/server.js`, which is not the output produced by `src/app.ts`; use `node dist/app.js` when testing a built local server until that script is corrected.

There is currently no test suite or test runner. The `test` script is a placeholder that exits with an error, and `tests/` is empty. No lint script or lint configuration is present. Therefore a single-test command cannot be given until Vitest or another test framework is added.

## Architecture

The request flow is intentionally layered:

1. `src/app.ts` creates the Fastify instance, installs plugins and JWT/CORS/Helmet/Swagger/Scalar, registers route modules, and installs the global error handler.
2. Route modules in `src/routes/` declare prefixes, Fastify JSON schemas, hooks, and bind HTTP methods to controllers.
3. Controllers in `src/controllers/` parse and validate request data, call services, and shape HTTP responses.
4. Services in `src/services/` contain Prisma and domain operations.
5. Zod schemas in `src/utils/validators.ts` validate request data inside controllers.
6. `src/utils/prisma.ts` owns the shared Prisma/PostgreSQL client instance.

Route prefixes are registered in `src/app.ts`:

- `/auth/*` from `src/routes/auth.routes.ts`
- `/products/*` from `src/routes/products.routes.ts`

The product route module has an `onRequest` JWT hook on every product endpoint. The auth routes are public.

Prisma models are in `prisma/schema.prisma`. Seed data is in `prisma/seed.ts`, and migrations are in `prisma/migrations/`.

## Repository conventions

- Follow the existing route -> controller -> Zod validator -> service -> Prisma flow. Keep Prisma calls out of controllers and route definitions.
- Preserve strict TypeScript settings and explicit Fastify `FastifyRequest`/`FastifyReply` types for handlers.
- Use Zod schemas for input validation. Some route schemas also duplicate JSON/OpenAPI schemas for Fastify and Swagger; update both when changing a public endpoint contract.
- Authenticate protected routes with `authenticate` from `src/middlewares/auth.middleware.ts`. This middleware uses `request.jwtVerify()` and returns `401` for invalid or expired tokens.
- Use `src/middlewares/error.middleware.ts` for cross-cutting error responses. Zod and Fastify validation errors have dedicated `400` responses; unexpected errors use the existing `500` response shape.
- Prisma models use integer IDs and unique slugs for products. Product slugs are generated in controllers with `slugify` using lowercase, strict mode, and the Portuguese locale.
- Product deletion is soft deletion: `deleteProduct` sets `active=false` rather than removing the row.
- Product list queries support pagination and filtering in `src/services/products.service.ts`; preserve the returned shape of `{ data, total, page, limit, totalPages }`.
- Authentication stores bcrypt password hashes in `passwordHash`. Registration currently assigns `role: "USER"`; the Prisma `Role` enum is `USER` or `ADMIN`.
- JWT payloads contain `userId`. If adding role authorization, enforce it in middleware rather than duplicating checks in services.
- Prisma decimals, JSON fields, and arrays must be kept aligned across `prisma/schema.prisma`, `src/types/index.ts`, Zod schemas, and Fastify response schemas.
- API text and validation messages in this codebase are mainly Portuguese. Match that style unless adding an explicitly separate external contract.
