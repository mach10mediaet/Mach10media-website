export const HOLIDAY_DEADLINE = Date.parse('2027-01-02T04:59:59.999Z');
export const HOLIDAY_DEADLINE_LABEL = 'January 1, 2027, 11:59 p.m. Eastern';
export const HOLIDAY_DISCOUNT = 0.3;
export type HolidaySetting = 'holiday_theme' | 'holiday_offer';

export function isHolidayOfferActive(enabled: boolean, now = Date.now()): boolean {
  return enabled && now <= HOLIDAY_DEADLINE;
}
