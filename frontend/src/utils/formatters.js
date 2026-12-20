/** "INTERVIEW" -> "Interview" */
export function formatStatus(status) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

/** Short form for tables, e.g. "Dec 20". The full date is shown as a tooltip by the caller. */
export function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatDateTime(isoString) {
  return new Date(isoString).toLocaleString();
}

export function formatNumber(value) {
  return Number(value).toLocaleString();
}

/** "java, react ,," -> ["java", "react"] */
export function parseCommaList(text) {
  return text
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

/** 1 -> "1 yr", 3 -> "3 yrs" */
export function formatExperience(years) {
  return `${years} ${years === 1 ? 'yr' : 'yrs'}`;
}

/** "Ada", "Lovelace" -> "AL" */
export function getInitials(firstName, lastName) {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

/** Same name always gives the same colour, so a person keeps their avatar colour. */
export function getAvatarHue(name) {
  let hash = 0;
  for (const character of name) hash = (hash * 31 + character.charCodeAt(0)) % 360;
  return hash;
}
