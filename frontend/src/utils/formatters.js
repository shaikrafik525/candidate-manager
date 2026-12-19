/** "INTERVIEW" -> "Interview" */
export function formatStatus(status) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

export function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString();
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
