-- Só rode se você JÁ tinha rodado o schema.sql antes desta versão.
drop policy if exists teams_admin_delete on teams;
create policy teams_admin_delete on teams for delete to authenticated using (is_admin());
