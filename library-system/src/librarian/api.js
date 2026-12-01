// Address of the Express server.
// Every librarian request starts with this.
export const API_URL = 'http://localhost:3001/api/librarian';

// Today's date as "YYYY-MM-DD" (used for overdue checks)
export function todayString() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}
