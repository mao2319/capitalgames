-- Más botones en el control remoto del inicio: gatillos L y R, y los botones de las palancas (L3 y R3).
-- Los cinco originales (START, A, B, X, Y) no cambian.
alter table public.pad_buttons drop constraint pad_buttons_button_check;
alter table public.pad_buttons
  add constraint pad_buttons_button_check
  check (button in ('START', 'A', 'B', 'X', 'Y', 'L', 'R', 'L3', 'R3'));

insert into public.pad_buttons (button, product_id)
values ('L', null), ('R', null), ('L3', null), ('R3', null)
on conflict (button) do nothing;
