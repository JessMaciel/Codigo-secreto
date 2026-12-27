# Código Secreto — Multiplayer Mobile-First

Jogo web multiplayer em tempo real inspirado em **Codenames (Código Secreto)**, desenhado primeiro para celular (**mobile-first**), sem exigir login ou cadastro, com suporte a **2 equipes (5×5)** e **3 equipes (6×6)** e proteção real do mapa secreto no banco de dados.

---

## Principais Recursos

- **Salas instantâneas sem cadastro:** código curto de 4 caracteres (ex.: `K7M4`) e link compartilhável (`?sala=K7M4`) com botão de compartilhamento nativo no celular.
- **Modo 2 Equipes (Clássico — 5×5 = 25 palavras):** Equipe Vermelha e Azul, ordem inicial aleatória (9 / 8 + 7 neutras + 1 assassino).
- **Modo 3 Equipes (6×6 = 36 palavras):** Equipe Vermelha, Azul e Verde, ordem inicial aleatória (10 / 9 / 9 + 7 neutras + 1 assassino), com toggles opcionais para:
  - **Modo Simétrico:** 9 / 9 / 9 + 8 neutras + 1 assassino.
  - **Morte Súbita no Assassino:** encerra a partida na hora em vez de apenas eliminar a equipe que clicou no assassino.
- **Proteção real do mapa secreto (Supabase PostgreSQL + RLS):**
  - O mapa secreto (`key_map`) é gerado **no servidor** e salvo em uma tabela separada (`room_secrets`) sem permissão de leitura direta (`SELECT`) para clientes.
  - Operativos nunca recebem o mapa secreto no front-end durante a partida.
  - Apenas Espiões Mestres autenticados pelo seu `playerId` na sala conseguem consultar o mapa via função RPC segura (`get_spymaster_key`).
- **Interface Mobile-First e Acessível:**
  - Grade 5×5 e 6×6 cabe inteira em modo retrato no celular sem rolagem lateral.
  - Ajuste automático do tamanho da fonte para palavras longas.
  - Confirmação rápida em 2 toques (ou botão "Confirmar") para evitar cliques acidentais.
  - Ícones exclusivos para cada equipe/papel (Chama, Escudo, Folha, Traço, Caveira) para acessibilidade de daltônicos.
  - Botão **Lupa / Compacto** para ampliar cartas no 6×6.
- **Banco com 380+ palavras únicas em Português do Brasil** (`src/data/words.ts`).
- **Modo Demo Local automático:** se você rodar sem `.env`, o jogo funciona automaticamente em modo local sincronizando várias abas do mesmo navegador via `BroadcastChannel` para testar rapidamente!

---

## Estrutura do Projeto

```text
├── .env.example
├── vercel.json
├── supabase/
│   └── schema.sql            # Tabelas, RLS, Realtime e funções RPC seguras
└── src/
    ├── components/
    │   ├── BoardCard.tsx         # Carta responsiva com acessibilidade e 2 toques
    │   ├── ClueHistoryModal.tsx  # Histórico de dicas + legenda de acessibilidade
    │   ├── GameBoardScreen.tsx   # Tela principal do tabuleiro (Operativo e Espião)
    │   ├── HomeScreen.tsx        # Tela inicial (Criar / Entrar na sala)
    │   ├── LobbyScreen.tsx       # Lobby (escolha de equipe/papel, embaralhar, link)
    │   ├── NewRoundModal.tsx     # Modal de nova partida (trocar modo / embaralhar)
    │   └── RoleIcon.tsx          # Ícones acessíveis por papel/cor
    ├── data/
    │   └── words.ts              # 380+ palavras únicas em PT-BR
    ├── game/
    │   ├── engine.ts             # Regras puras do jogo (2 e 3 equipes)
    │   ├── engine.test.ts        # Testes unitários das regras e do banco de palavras
    │   └── theme.ts              # Paleta acessível e símbolos
    ├── services/
    │   ├── localRoomStore.ts     # Fallback local (multi-aba) para testes sem servidor
    │   ├── roomService.ts        # Camada unificada de ações e tempo real
    │   └── supabaseClient.ts     # Cliente Supabase via variáveis de ambiente
    ├── types/
    │   └── game.ts               # Tipagens TypeScript
    └── utils/
        └── playerIdentity.ts     # ID do jogador, apelido salvo e link ?sala=
```

---

## Como Rodar Localmente

1. Instale as dependências:
   ```bash
   npm install
   ```
2. (Opcional para testar só no seu navegador) Rode direto sem configurar banco:
   ```bash
   npm run dev
   ```
   Abra `http://localhost:5173` em duas ou mais abas para testar Espião Mestre e Operativo simultaneamente!
3. Para rodar testes e validar o build de produção:
   ```bash
   npm test
   npm run build
   ```

---

## Passo a Passo: Configurar Supabase + Deploy Gratuito na Vercel via GitHub

### Etapa 1 — Criar o banco em tempo real gratuito no Supabase

1. Acesse [supabase.com](https://supabase.com), crie uma conta gratuita e clique em **New Project**.
2. Escolha um nome (ex.: `codigo-secreto`), defina uma senha para o banco, escolha a região mais próxima (ex.: **South America - São Paulo**) e clique em **Create new project**.
3. No menu lateral do projeto, abra **SQL Editor** → **New query**.
4. Copie **todo o conteúdo** do arquivo [`supabase/schema.sql`](./supabase/schema.sql), cole no editor e clique em **Run**.
   - Deve aparecer `Success. No rows returned`.
   - Esse script cria as tabelas `rooms` e `room_secrets`, ativa o **Supabase Realtime** em `rooms`, bloqueia leitura direta de `room_secrets` com RLS e instala as funções RPC seguras.
5. Agora vá em **Project Settings** (ícone de engrenagem no menu lateral) → **API** (ou **Data API / API Keys**) e copie dois valores:
   - **Project URL** (`https://xxxxx.supabase.co`)
   - **anon / public key** (chave pública)
6. Se quiser testar conectado ao Supabase no seu computador, copie `.env.example` para `.env` e preencha os dois valores:
   ```env
   VITE_SUPABASE_URL=https://seu-projeto.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-chave-anon-publica
   ```

### Etapa 2 — Subir o projeto para o seu GitHub

No diretório do projeto:

```bash
git init
git add .
git commit -m "feat: jogo web multiplayer Código Secreto"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/codigo-secreto.git
git push -u origin main
```

> **Importante:** o arquivo `.env` está no `.gitignore` e nunca será enviado ao GitHub.

### Etapa 3 — Publicar gratuitamente na Vercel

1. Acesse [vercel.com](https://vercel.com) e entre com sua conta do **GitHub**.
2. Clique em **Add New…** → **Project** e importe o repositório `codigo-secreto`.
3. A Vercel detecta automaticamente **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
4. Antes de clicar em Deploy, abra **Environment Variables** e adicione exatamente as 2 chaves do Supabase:
   - `VITE_SUPABASE_URL` = URL do seu projeto Supabase
   - `VITE_SUPABASE_ANON_KEY` = chave `anon` pública do Supabase
5. Clique em **Deploy**.

Pronto! Em menos de 1 minuto você terá um link `https://seu-projeto.vercel.app` pronto para jogar pelo celular com seus amigos em tempo real.
