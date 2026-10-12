/**
 * Calculates time-of-day greeting based on user's local time:
 * - 12:00 AM (0:00) through 11:59 AM (11:59): "Good morning"
 * - 12:00 PM (12:00) through 4:59 PM (16:59): "Good afternoon"
 * - 5:00 PM (17:00) through 11:59 PM (23:59): "Good evening"
 */
export function getTimeGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) {
    return 'Good morning';
  } else if (hour < 17) {
    return 'Good afternoon';
  } else {
    return 'Good evening';
  }
}
