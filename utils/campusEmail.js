// Campus accounts must use a Sai University email address.
// Allows name@saiuniversity.edu.in and any subdomain, e.g. name@scds.saiuniversity.edu.in.
export const CAMPUS_EMAIL_PATTERN = /^[^\s@]+@(?:[a-z0-9-]+\.)*saiuniversity\.edu\.in$/i;

export const CAMPUS_EMAIL_MESSAGE = 'Use your Sai University email ending in saiuniversity.edu.in';

export function isCampusEmail(value) {
  return typeof value === 'string' && CAMPUS_EMAIL_PATTERN.test(value.trim());
}
