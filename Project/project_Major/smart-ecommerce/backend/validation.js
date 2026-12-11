export function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

export function bodyObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail(400, "Expected a JSON object");
  return value;
}

export function string(value, label, max, min = 1) {
  if (typeof value !== "string" || value.trim().length < min || value.trim().length > max || value.includes("\0")) {
    fail(400, `${label} must contain ${min} to ${max} characters`);
  }
  return value.trim();
}

export function emailAddress(value) {
  const email = string(value, "Email", 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, "Enter a valid email address");
  return email;
}

export function integer(value, label, min = 1, max = 2147483647) {
  const number = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  if (!Number.isInteger(number) || number < min || number > max) fail(400, `Invalid ${label}`);
  return number;
}

export function oneOf(value, options, label) {
  if (!options.includes(value)) fail(400, `Invalid ${label}`);
  return value;
}
