// Input validation helpers. Calculators throw InputError for user-fixable problems.
class InputError extends Error {
  constructor(message) { super(message); this.name = 'InputError'; }
}

const NUM_RE = /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/;

/** Parse a numeric field from the values map. Options: optional, gt, gte, lt, lte, int. */
function num(values, key, label, o = {}) {
  const raw = values[key];
  const s = raw === undefined || raw === null ? '' : String(raw).trim().replace(',', '.');
  if (s === '') {
    if (o.optional) return null;
    throw new InputError(`${label} is required.`);
  }
  if (!NUM_RE.test(s)) throw new InputError(`${label} must be a valid number.`);
  const x = Number(s);
  if (!Number.isFinite(x)) throw new InputError(`${label} is out of range.`);
  if (o.int && !Number.isInteger(x)) throw new InputError(`${label} must be a whole number.`);
  if (o.gt !== undefined && !(x > o.gt)) throw new InputError(`${label} must be greater than ${o.gt}.`);
  if (o.gte !== undefined && !(x >= o.gte)) throw new InputError(`${label} must be ${o.gte} or more.`);
  if (o.lt !== undefined && !(x < o.lt)) throw new InputError(`${label} must be less than ${o.lt}.`);
  if (o.lte !== undefined && !(x <= o.lte)) throw new InputError(`${label} must be ${o.lte} or less.`);
  return x;
}

/** Result row helper. */
const R = (label, value, unit = '', primary = false) => ({ label, value, unit, primary });

module.exports = { InputError, num, R };
