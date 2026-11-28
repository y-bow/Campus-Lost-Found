export const CATEGORIES = [
  'electronics', 'books', 'id-cards', 'keys',
  'clothing', 'bottles', 'accessories', 'other'
];

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const campusEmailPattern = /^[^\s@]+@(?:[a-z0-9-]+\.)*saiuniversity\.edu\.in$/i;
const campusEmailMessage = 'Use your Sai University email ending in saiuniversity.edu.in';
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

export function validateLogin(values) {
  const errors = {};
  const email = values.email.trim();

  if (!emailPattern.test(email)) errors.email = 'Enter a valid email address';
  else if (!campusEmailPattern.test(email)) errors.email = campusEmailMessage;
  if (!values.password) errors.password = 'Enter your password';
  return errors;
}

export function validateName(value) {
  const name = value.trim();
  if (name.length < 2 || name.length > 60) return 'Name must be 2 to 60 characters';
  return null;
}

export function validateRegister(values) {
  const errors = validateLogin(values);
  const nameError = validateName(values.name);

  if (nameError) errors.name = nameError;
  if (values.password.length < 8 || values.password.length > 128) {
    errors.password = 'Password must be 8 to 128 characters';
  }
  return errors;
}

export function validateItem(values) {
  const errors = {};

  const title = values.title.trim();
  if (title.length < 3 || title.length > 120) errors.title = 'Title must be 3 to 120 characters';

  if (!CATEGORIES.includes(values.category)) errors.category = 'Choose a category';

  const description = values.description.trim();
  if (description.length < 10 || description.length > 2000) {
    errors.description = 'Description must be 10 to 2000 characters';
  }

  const location = values.location.trim();
  if (location.length < 2 || location.length > 120) {
    errors.location = 'Location must be 2 to 120 characters';
  }

  if (!datePattern.test(values.date) || Number.isNaN(Date.parse(values.date))) {
    errors.date = 'Choose a valid date';
  }

  if (!['lost', 'found'].includes(values.type)) errors.type = 'Choose lost or found';

  return errors;
}

export function validateClaim(message) {
  const errors = {};
  const text = message.trim();
  if (text.length < 10 || text.length > 1000) {
    errors.message = 'Write 10 to 1000 characters describing why this is yours';
  }
  return errors;
}

export function validateImage(file) {
  if (!file || !file.name || file.size === 0) return null;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return 'Only JPG, PNG and WEBP images are allowed';
  }
  if (file.size > 5 * 1024 * 1024) {
    return 'Image must be smaller than 5 MB';
  }
  return null;
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}
