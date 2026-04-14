// Доступные музыкальные жанры
export const AVAILABLE_GENRES = [
  'Поп',
  'Рок',
  'Хип-хоп',
  'Электроника',
  'Джаз',
  'Классика',
  'R&B',
  'Метал',
  'Инди',
  'Фолк',
  'Соул',
  'Регги',
  'Панк',
  'Блюз',
  'Кантри',
  'Латино',
] as const;

export type MusicGenre = (typeof AVAILABLE_GENRES)[number];
