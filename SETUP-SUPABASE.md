# Ativar contas, times e painel de ADM (Supabase)

1. Crie uma conta grátis em https://supabase.com e um **New project** (região São Paulo).
2. Menu **SQL Editor → New query**, cole todo o arquivo `supabase/schema.sql` e clique em **Run**.
3. **Authentication → Sign In / Providers → Email**: desligue **Confirm email** (mais simples; se deixar ligado, cada pessoa precisa clicar no link do e-mail, e em **Authentication → URL Configuration** o *Site URL* deve ser o endereço do seu site).
4. **Project Settings → API**: copie o **Project URL** e a chave **anon / publishable**. Cole em `assets/js/config.js` (no GitHub: abra o arquivo → lápis → edite → Commit). **Nunca use a chave `service_role`.**
5. Abra o site → **Entrar → Criar conta** com o seu e-mail.
6. No **SQL Editor**, rode (troque o e-mail):
   `update profiles set is_admin = true where id = (select id from auth.users where email = 'SEU@EMAIL.COM');`
7. Recarregue o site: em **Minha conta** aparece o **Painel ADM**. Para outros ADMs: eles criam conta e você repete o passo 6 com o e-mail deles.
