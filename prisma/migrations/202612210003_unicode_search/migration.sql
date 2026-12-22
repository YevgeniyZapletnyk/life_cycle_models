-- C locale on Windows cannot case-fold Cyrillic with ILIKE.
-- The application persists a Unicode-normalized search key on every product write.
ALTER TABLE "Food" ADD COLUMN "searchName" VARCHAR(240) NOT NULL DEFAULT '';
UPDATE "Food" SET "searchName" = lower(translate("name",
  'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯЁЪЫЭ’‘ʼ',
  'абвгґдеєжзиіїйклмнопрстуфхцчшщьюяёъыэ'''''''));
ALTER TABLE "Food" ALTER COLUMN "searchName" DROP DEFAULT;
