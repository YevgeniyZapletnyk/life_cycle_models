import type { StatisticsData } from '@/lib/types';
// UTF-8 BOM and semicolons make the report readable in Ukrainian Excel installations.
export function statisticsCsv(data: StatisticsData): string {
  const rows = [
    ['Дата', 'Калорії, ккал', 'Білки, г', 'Жири, г', 'Вуглеводи, г', 'Вага, кг', 'Є записи'],
  ];
  for (const day of data.daily) {
    const weight = data.weights.find((w) => w.date.slice(0, 10) === day.date);
    rows.push([
      day.date,
      ...(['calories', 'protein', 'fat', 'carbs'] as const).map((k) =>
        day.hasEntries ? day[k].toFixed(1).replace('.', ',') : '',
      ),
      weight ? String(weight.weight).replace('.', ',') : '',
      day.hasEntries ? 'Так' : 'Ні',
    ]);
  }
  return (
    '\uFEFF' +
    rows.map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(';')).join('\r\n')
  );
}
