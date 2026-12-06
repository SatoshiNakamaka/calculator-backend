export function validateEmail(rawEmail: string): string | null {
  const email = rawEmail.trim();
  if (!email) {
    return 'Email address is required.';
  }
  if (email.includes(' ')) {
    return 'Email address cannot contain spaces.';
  }

  const parts = email.split('@');
  if (parts.length !== 2) {
    return 'Enter a valid email address.';
  }

  const [localPart, domainPart] = parts;
  if (
    !localPart ||
    !domainPart ||
    !domainPart.includes('.') ||
    domainPart.startsWith('.') ||
    domainPart.endsWith('.')
  ) {
    return 'Enter a valid email address.';
  }

  return null;
}

export function validatePassword(password: string): string[] {
  const errors: string[] = [];
  let hasUppercase = false;
  let hasLowercase = false;
  let hasSymbol = false;

  for (const ch of password) {
    if (ch >= 'A' && ch <= 'Z') {
      hasUppercase = true;
    } else if (ch >= 'a' && ch <= 'z') {
      hasLowercase = true;
    } else if (ch >= '0' && ch <= '9') {
      // Digits are permitted but do not count as symbols
    } else if (ch !== ' ' && ch !== '\t' && ch !== '\n') {
      hasSymbol = true;
    }
  }

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long.');
  }
  if (!hasUppercase) {
    errors.push('Password must include at least 1 uppercase letter.');
  }
  if (!hasLowercase) {
    errors.push('Password must include at least 1 lowercase letter.');
  }
  if (!hasSymbol) {
    errors.push('Password must include at least 1 symbol.');
  }

  return errors;
}
