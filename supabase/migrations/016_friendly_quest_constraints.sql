-- Align quest length constraints cleanly with project constraints and prevent whitespace-only rows
alter table public.quests drop constraint if exists chk_quests_lengths;
alter table public.quests add constraint chk_quests_lengths
  check (
    char_length(btrim(title)) >= 2 and char_length(title) <= 140
    and char_length(btrim(description)) >= 2 and char_length(description) <= 500
    and char_length(btrim(full_brief)) >= 2 and char_length(full_brief) <= 3000
  );
