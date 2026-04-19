export const OBLAST_GROUPS = [
  '1.1',
  '1.2',
  '2.1',
  '2.2',
  '3.1',
  '3.2',
  '4.1',
  '4.2',
  '5.1',
  '5.2',
  '6.1',
  '6.2',
] as const;

export const CITY_GROUPS = Array.from({ length: 6 }, (_, i) => String(i + 1));
