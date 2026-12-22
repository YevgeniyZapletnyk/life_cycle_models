export function normalizeSearch(value: string) {
  return value.normalize('NFKC').trim().toLocaleLowerCase('uk-UA').replace(/[’‘ʼ`]/g, "'");
}
