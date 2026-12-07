// Callendar–Van Dusen, IEC 60751 (A, B, C constants for industrial platinum RTDs, α = 0.00385).
const { InputError } = require('../utils/validate');
const A = 3.9083e-3, B = -5.775e-7, C = -4.183e-12;
const T_MIN = -200, T_MAX = 850;

function rtdResistance(t, R0 = 100) {
  const base = 1 + A * t + B * t * t;
  return R0 * (t < 0 ? base + C * (t - 100) * Math.pow(t, 3) : base);
}
function rtdTemperature(r, R0 = 100) {
  const lo = rtdResistance(T_MIN, R0), hi = rtdResistance(T_MAX, R0);
  if (r < lo || r > hi) throw new InputError(`Resistance must be between ${lo.toFixed(3)} Ω and ${hi.toFixed(3)} Ω (−200 to 850 °C).`);
  if (r >= R0) return (-A + Math.sqrt(A * A - 4 * B * (1 - r / R0))) / (2 * B);
  let t = (r / R0 - 1) / A; // Newton on the full polynomial for t < 0
  for (let i = 0; i < 60; i++) {
    const f = rtdResistance(t, R0) - r;
    const d = (rtdResistance(t + 1e-4, R0) - rtdResistance(t - 1e-4, R0)) / 2e-4;
    const step = f / d; t -= step;
    if (Math.abs(step) < 1e-10) break;
  }
  return t;
}
module.exports = { rtdResistance, rtdTemperature, T_MIN, T_MAX };
