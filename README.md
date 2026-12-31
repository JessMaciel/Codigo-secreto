# Sala de Jogos Multiplayer (Código Secreto & Alameda Colonial)

Hub web multiplayer em tempo real pensado **mobile-first**, construído com **React + Vite + TypeScript + Tailwind CSS + Supabase Realtime** (com **Modo Demo Local** automático quando sem servidor), suporte individual a **Português, English e Français** e deploy gratuito na **Vercel** via GitHub.

## Jogos disponíveis

1. **Código Secreto**
   - **2 Equipes** (5×5 = 25 palavras), **3 Equipes** (6×6 = 36 palavras, padrão ou simétrico) e **Modo Dupla Cooperativo** (2 jogadores, 2 mapas secretos, 15 palavras em 9 ou 11 turnos).
   - 1 Espião Mestre por equipe, apostas escondidas fora da vez (zero spoiler), ranking por partida e acumulado na sala, timer sincronizado e cartas multilíngues (PT/EN/FR).

2. **Alameda Colonial** (2 a 6 jogadores)
   - Mapa hexagonal pessoal de **19 hexágonos** (`3-4-5-4-3`) com Praça Inicial central e 5 bairros com bônus de conclusão.
   - **6 tipos de construção originais** (Fazenda, Engenho, Oficina, Sobrado com combo, Porto/Estrada e Capela/Câmara), Mercado Central com 6 baias, 2 dados pessoais com fichas de ajuste (`±1` dando a volta `6 ↔ 1`) e moedas coloniais.
   - Duração **Rápida** (3 Épocas × 3 rodadas) ou **Clássica** (4 Épocas × 3 rodadas), timer opcional (`Desligado`, `60s`, `90s`), espiada rápida no mapa dos adversários e ranking final com detalhamento.

---

## Como rodar localmente

```bash
npm install
npm run dev
```

Para rodar os testes unitários e o build de produção:

```bash
npm test
npm run build
```

---

## Como configurar o Supabase (Modo Online)

1. Crie um projeto gratuito em [supabase.com](https://supabase.com).
2. Abra o **SQL Editor** do seu projeto e execute o arquivo completo [`supabase/schema.sql`](supabase/schema.sql) (ou aplique as migrations em `supabase/migrations/`).
3. Em **Settings → API**, copie a **Project URL** e a **Publishable / Anon Key**.
4. Crie um arquivo `.env.local` baseado em `.env.example`:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-publica-aqui
```

---

## Como publicar grátis na Vercel pelo GitHub

1. Faça push deste repositório para o seu GitHub.
2. Acesse [vercel.com](https://vercel.com), clique em **Add New → Project** e importe o repositório.
3. Em **Environment Variables**, cadastre:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Clique em **Deploy** — links compartilháveis `?sala=CODIGO` roteiam automaticamente para **Código Secreto** ou **Alameda Colonial**!
