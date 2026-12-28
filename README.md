# Controle de Equipamentos TI

Sistema interno do **CTIC (Prefeitura Municipal de Bom Jardim)** que registra a entrada, o atendimento e a saída de equipamentos de TI (computadores, impressoras, nobreaks etc.) que passam pelo setor.

O sistema guarda quem trouxe cada equipamento, o histórico de cada atendimento, as peças que faltam, as fotos e quem fez cada ação. Um mesmo equipamento (identificado pelo patrimônio) pode ter vários atendimentos ao longo do tempo.

> **Situação atual:** em desenvolvimento. A Etapa 4 (login) está em andamento. Veja [Andamento](#andamento).

---

## Tecnologias

| Item | Versão usada |
|---|---|
| Node.js | 24.x |
| Next.js (App Router, Turbopack) | 16.3.8 |
| React | 19.2 |
| TypeScript | 5 |
| Tailwind CSS | 4 |
| Prisma (`prisma` e `@prisma/client`) | 6.19.3 |
| Auth.js (`next-auth`) | 5.0.0-beta.32 |
| PostgreSQL (em Docker) | 16 |
| Outros | bcryptjs, zod, sharp |

---

## Requisitos

- **Node.js 24.x.** Confira com `node -v`.
- **Docker Desktop**, para o banco PostgreSQL local.
- **Git.**

---

## Como rodar localmente

### 1. Baixar o projeto

```bash
git clone https://github.com/Vredge/controle-equipamentos.git
cd controle-equipamentos
npm install
```

### 2. Criar o arquivo `.env`

O `.env` **não vai para o Git**, de propósito, porque guarda segredos. Crie o arquivo na raiz do projeto com as variáveis abaixo. Peça os valores ao responsável ou gere os seus.

| Variável | Para que serve |
|---|---|
| `DATABASE_URL` | Endereço do banco. Local: `postgresql://equipamentos:<senha>@localhost:5432/equipamentos_db`, com a mesma senha do `docker-compose.yml` |
| `AUTH_SECRET` | Chave que assina a sessão de login. Gere com o comando abaixo |
| `AUTH_TRUST_HOST` | `true` |
| `ADMIN_NOME` | Nome do primeiro administrador, criado pelo seed |
| `ADMIN_EMAIL` | E-mail do primeiro administrador (é o login) |
| `ADMIN_PASSWORD` | Senha inicial do primeiro administrador |

Para gerar um `AUTH_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Nunca envie o `.env` pelo Git, por e-mail ou por mensagem.

### 3. Subir o banco

Com o Docker Desktop aberto e mostrando **"Engine running"**:

```bash
docker compose up -d
docker ps        # deve aparecer equipamentos_db_dev com status "Up"
```

### 4. Criar as tabelas, gerar o cliente e o primeiro administrador

Um banco novo nasce vazio. Rode na ordem:

```bash
npx prisma db push      # cria/atualiza as tabelas conforme prisma/schema.prisma
npx prisma generate     # gera o cliente do Prisma (com o "npm run dev" parado)
npm run seed            # cria o admin do .env e a lista inicial de secretarias
```

O seed deve terminar com a mensagem **"Seed concluído"**. Para conferir os dados, rode `npm run db:studio`.

### 5. Rodar o sistema

```bash
npm run dev
```

Abra **http://localhost:3000** e entre com o `ADMIN_EMAIL` e o `ADMIN_PASSWORD` do `.env`.

> Use sempre `localhost`, e não o IP da rede (por exemplo `192.168.x.x:3000`). O cookie da sessão e os redirecionamentos do login dependem disso.

---

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Sobe o sistema em modo de desenvolvimento |
| `npm run build` | Gera a versão de produção (serve também para conferir se tudo compila) |
| `npm run start` | Roda a versão gerada pelo `build` |
| `npm run lint` | Confere o código com o ESLint |
| `npm run seed` | Cria o primeiro admin e as secretarias (`prisma/seed.mjs`) |
| `npm run db:push` | Aplica o `schema.prisma` no banco |
| `npm run db:studio` | Abre o Prisma Studio para ver e editar os dados |

Para conferir os tipos: `npx tsc --noEmit`.

---

## Rotina ao mudar o código

**Depois de mudar o `prisma/schema.prisma`:**
1. Pare o `npm run dev`.
2. Rode `npx prisma db push` e depois `npx prisma generate`.
3. Suba o `npm run dev` de novo.

Sem isso, o banco e o código ficam com versões diferentes do modelo. O erro mais comum é `@prisma/client did not initialize yet`.

**Ao terminar uma etapa:** `npx tsc --noEmit`, depois `npm run lint`, depois `npm run build`, e então o commit.

> O `tsc` **não detecta** classes do Tailwind escritas errado (por exemplo `text-2x1` no lugar de `text-2xl`). Elas simplesmente não têm efeito. Confira visualmente.

---

## Branches

| Branch | Uso |
|---|---|
| `test` | Desenvolvimento e testes. Todo o trabalho é feito aqui |
| `main` | Produção. Recebe só o que já foi testado na `test` |

Para levar a `test` para a produção, depois de `tsc`, `lint` e `build` sem erros:

```bash
git checkout main
git merge --ff-only test
git push
git checkout test
```

Não faça commits direto na `main`. Assim o `--ff-only` sempre funciona, sem conflitos.

---

## Estrutura de pastas

```
prisma/
  schema.prisma          Modelo de dados (a "fonte da verdade" do banco)
  seed.mjs               Cria o primeiro admin e as secretarias
prisma.config.ts         Configuração do Prisma 6 (lê o .env via dotenv)
docker-compose.yml       Banco PostgreSQL local
src/
  auth.config.ts         Regras "leves" de login (usadas pelo proxy)
  auth.ts                Login com e-mail e senha
  proxy.ts               Manda para /login quem não está logado (antigo middleware)
  app/
    layout.tsx           Esqueleto HTML de todas as páginas
    globals.css          Cores e fontes (bloco @theme do Tailwind)
    login/               Tela e actions de login
    api/auth/            Rotas do Auth.js
    (sistema)/           Telas internas (os parênteses não aparecem na URL)
  components/            Peças visuais reaproveitadas (ui.tsx, botao-enviar.tsx)
  lib/                   Banco, sessão, limite de tentativas, textos dos enums
  types/                 Tipos extras do TypeScript (sessão do Auth.js)
```

---

## Login e segurança

- As senhas ficam gravadas só como **hash bcrypt** (`$2b$12$...`). A senha em si nunca é guardada.
- **Limite de tentativas:** 5 falhas seguidas no mesmo e-mail, ou 30 do mesmo IP, bloqueiam por 1 minuto. O contador fica na memória do processo, então reiniciar o servidor zera o contador.
- **Três camadas:**
  1. o `proxy.ts` barra quem não tem sessão;
  2. cada página e cada action chama `exigirUsuario()`, que confere no banco se a conta continua ativa;
  3. as telas de admin usam `exigirAdmin()`.
- A sessão expira em 8 horas.
- O seed **não altera** um admin que já existe. Mudar o `ADMIN_PASSWORD` no `.env` depois de rodar o seed não troca a senha no banco.

---

## Diferenças em relação ao guia original

O projeto segue o PDF *"Controle de Equipamentos TI — Guia passo a passo"*, com estes desvios:

- **Prisma 6.19.3 em vez de 5.22.0.** O 5.22 quebra no Node 23+ com o erro `isError is not a function`.
- **`prisma.config.ts`.** Criado pelo `prisma init` do Prisma 6, ele carrega o `.env` com `import "dotenv/config"`. O guia não prevê esse arquivo.
- **Node 24** em vez do Node 20 citado no guia. Na Etapa 10 (Dockerfile), a imagem `node:20-slim` do guia deve acompanhar a versão usada no desenvolvimento.

---

## Andamento

| Etapa | Assunto | Situação |
|---|---|---|
| 1 | Criar o projeto | Concluída |
| 2 | Banco de dados | Concluída |
| 3 | Identidade visual e componentes | Concluída |
| 4 | Login | Em andamento |
| 5 | Entrada do equipamento | — |
| 6 | Fotos com Sharp | — |
| 7 | Atendimento: movimentações e peças | — |
| 8 | Saída, painel e lista de equipamentos | — |
| 9 | Administração: usuários, secretarias e auditoria | — |
| 10 | Empacotar com Docker | — |
| 11 | Publicar na VPS | — |
| 12 | Backup e manutenção | — |
