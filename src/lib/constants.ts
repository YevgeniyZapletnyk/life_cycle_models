export const goals = { LOSE: 'Схуднення', MAINTAIN: 'Підтримка ваги', GAIN: 'Набір маси' } as const;
export const activities = {
  SEDENTARY: 'Сидячий спосіб життя',
  LIGHT: 'Легка · 1–3 тренування',
  MODERATE: 'Помірна · 3–5 тренувань',
  HIGH: 'Висока · 6–7 тренувань',
  ATHLETE: 'Дуже висока · фізична робота',
} as const;
export const meals = {
  BREAKFAST: 'Сніданок',
  LUNCH: 'Обід',
  DINNER: 'Вечеря',
  SNACK: 'Перекуси',
} as const;
export const categories = [
  'Овочі',
  'Фрукти',
  'Крупи',
  'М’ясо та риба',
  'Молочні продукти',
  'Бобові',
  'Горіхи та олії',
  'Страви',
  'Інше',
] as const;
export const tags = ['Молоко', 'Глютен', 'Яйця', 'Риба', 'Горіхи', 'Соя', 'М’ясо'] as const;
export const macroLabels = {
  calories: 'Калорії',
  protein: 'Білки',
  fat: 'Жири',
  carbs: 'Вуглеводи',
} as const;
export const macroColors = {
  calories: '#719b56',
  protein: '#9d8ac4',
  fat: '#e3b15d',
  carbs: '#77a7b9',
};
