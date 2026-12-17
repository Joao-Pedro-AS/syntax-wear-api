# Planejamento: CRUD de categorias e vínculo com produtos

Este documento define o escopo para implementar categorias na API Syntax Wear. É um plano de trabalho; não representa implementação concluída.

## Requisitos acordados

- Criar CRUD de categorias seguindo as camadas e convenções do CRUD de produtos.
- `Product.categoryId` será obrigatório e terá relação com `Category`.
- Todas as rotas de categorias exigirão autenticação via token, inclusive consultas.
- A exclusão de categoria será lógica: marcar a categoria como inativa e desativar também os produtos vinculados.
- A listagem de produtos aceitará filtro por `categoryId`.
- O seed poderá ser atualizado para criar categorias e associá-las aos produtos existentes. Alternativamente, os produtos atuais poderão ser recriados. A estratégia deve garantir que todos os produtos tenham categoria antes de impor a relação obrigatória.

## Etapas

### 1. Schema Prisma, migration e banco

- Criar o modelo `Category`, com identificador, nome, slug único, descrição opcional e campo `active` para exclusão lógica.
- Adicionar a relação obrigatória entre `Product` e `Category`, incluindo `categoryId`.
- Criar a migration e aplicá-la ao banco configurado.
- Tratar os registros de produto existentes, atribuindo categorias por seed ou recriando-os antes de exigir a chave estrangeira.
- Atualizar o seed para criar categorias e usar seus IDs nos produtos, se essa for a estratégia adotada.

### 2. Services

- Criar operações de serviço para listar, buscar, criar, atualizar e excluir categorias logicamente.
- Validar unicidade de slug em criação e atualização.
- Ao excluir logicamente uma categoria, marcar como inativos a categoria e todos os produtos associados, de forma consistente.
- Adicionar `categoryId` ao tipo `ProductFilters` e ao `productFilterSchema`.
- Em `getProducts`, incluir o filtro de categoria no `where` do Prisma quando `categoryId` for informado.

### 3. Controllers e rotas

- Criar controller e módulo de rotas para as operações de categoria, seguindo os padrões de produtos.
- Validar os dados de entrada com Zod e manter os schemas Fastify/OpenAPI em sincronia com os contratos HTTP.
- Exigir autenticação por token em todas as rotas de categoria, incluindo leitura.
- Registrar as rotas de categoria na aplicação Fastify.

### 4. Integração e verificação

- Confirmar que os produtos existentes ficam associados a categorias e que a relação obrigatória funciona.
- Verificar os fluxos de CRUD, autenticação em todas as rotas, exclusão lógica em cascata e filtro de produtos por `categoryId`.
- Executar `npm run build`.
- O repositório atualmente não possui test runner configurado; a inclusão de testes automatizados exigirá decidir e configurar essa infraestrutura.

## Referências do repositório

- [PRD do backend](./PRD-backend.md)
- [Instruções do Copilot](../.github/copilot-instructions.md)
- [Schema Prisma](../prisma/schema.prisma)
- [Service de produtos](../src/services/products.service.ts)
- [Rotas de produtos](../src/routes/products.routes.ts)
- [Inicialização da aplicação](../src/app.ts)
