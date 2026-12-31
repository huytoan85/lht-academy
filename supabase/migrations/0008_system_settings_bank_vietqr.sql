-- ============================================================================
-- LHT ACADEMY - Add Bank Account & VietQR Settings to system_settings
-- Migration: 0008_system_settings_bank_vietqr.sql
-- ============================================================================

alter table public.system_settings
  add column if not exists bank_bin text not null default '',
  add column if not exists bank_name text not null default '',
  add column if not exists bank_account_number text not null default '',
  add column if not exists bank_account_name text not null default '',
  add column if not exists bank_branch text not null default '';

update public.system_settings
set
  academy_name = case when academy_name = 'TOÀN LÊ ACADEMY' then 'LHT ACADEMY' else academy_name end,
  contact_email = case when contact_email = 'lienhe@toanleacademy.vn' then 'lienhe@lhtacademy.vn' else contact_email end,
  support_email = case when support_email = 'hotro@toanleacademy.vn' then 'lienhe@lhtacademy.vn' else support_email end,
  contact_phone = case when contact_phone = '' then '0933750577' else contact_phone end
where id = 1;
