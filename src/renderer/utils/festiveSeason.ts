// From St Nicholas Day (Dec 19) through Old New Year and Malanka (Jan 14), local time
export function isFestiveSeason(date: Date): boolean {
  const month = date.getMonth();
  const day = date.getDate();
  return (month === 11 && day >= 19) || (month === 0 && day <= 14);
}
