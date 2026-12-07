// NIST ITS-90 thermocouple reference functions E(t90) in mV, t90 in °C.
// Piecewise polynomials: E = Σ c_i t^i (+ exponential term for type K above 0 °C).
// Inverse (mV → °C) is solved numerically on the monotonic part of each function.
const { InputError } = require('../utils/validate');

const TYPES = {
  J: { name: 'Type J (Fe–CuNi)', min: -210, max: 1200, invMin: -210, seg: [
    { to: 760, c: [0, 5.0381187815e-2, 3.047583693e-5, -8.56810657e-8, 1.3228195295e-10, -1.7052958337e-13, 2.0948090697e-16, -1.2538395336e-19, 1.5631725697e-23] },
    { to: 1200, c: [2.9645625681e2, -1.4976127786, 3.1787103924e-3, -3.184768670e-6, 1.5720819004e-9, -3.069136905e-13] } ] },
  K: { name: 'Type K (NiCr–NiAl)', min: -270, max: 1372, invMin: -270, seg: [
    { to: 0, c: [0, 3.9450128025e-2, 2.3622373598e-5, -3.2858906784e-7, -4.9904828777e-9, -6.7509059173e-11, -5.7410327428e-13, -3.1088872894e-15, -1.0451609365e-17, -1.9889266878e-20, -1.6322697486e-23] },
    { to: 1372, c: [-1.7600413686e-2, 3.8921204975e-2, 1.8558770032e-5, -9.9457592874e-8, 3.1840945719e-10, -5.6072844889e-13, 5.6075059059e-16, -3.2020720003e-19, 9.7151147152e-23, -1.2104721275e-26], exp: [0.1185976, -1.183432e-4, 126.9686] } ] },
  T: { name: 'Type T (Cu–CuNi)', min: -270, max: 400, invMin: -270, seg: [
    { to: 0, c: [0, 3.8748106364e-2, 4.4194434347e-5, 1.1844323105e-7, 2.0032973554e-8, 9.0138019559e-10, 2.2651156593e-11, 3.6071154205e-13, 3.8493939883e-15, 2.8213521925e-17, 1.4251594779e-19, 4.8768662286e-22, 1.0795539270e-24, 1.3945027062e-27, 7.9795153927e-31] },
    { to: 400, c: [0, 3.8748106364e-2, 3.3292227880e-5, 2.0618243404e-7, -2.1882256846e-9, 1.0996880928e-11, -3.0815758772e-14, 4.5479135290e-17, -2.7512901673e-20] } ] },
  R: { name: 'Type R (Pt13Rh–Pt)', min: -50, max: 1768.1, invMin: -50, seg: [
    { to: 1064.18, c: [0, 5.28961729765e-3, 1.39166589782e-5, -2.38855693017e-8, 3.56916001063e-11, -4.62347666298e-14, 5.00777441034e-17, -3.73105886191e-20, 1.57716482367e-23, -2.81038625251e-27] },
    { to: 1664.5, c: [2.95157925316, -2.52061251332e-3, 1.59564501865e-5, -7.64085947576e-9, 2.05305291024e-12, -2.93359668173e-16] },
    { to: 1768.1, c: [1.52232118209e2, -2.68819888545e-1, 1.71280280471e-4, -3.45895706453e-8, -9.34633971046e-15] } ] },
  S: { name: 'Type S (Pt10Rh–Pt)', min: -50, max: 1768.1, invMin: -50, seg: [
    { to: 1064.18, c: [0, 5.40313308631e-3, 1.25934289740e-5, -2.32477968689e-8, 3.22028823036e-11, -3.31465196389e-14, 2.55744251786e-17, -1.25068871393e-20, 2.71443176145e-24] },
    { to: 1664.5, c: [1.32900444085, 3.34509311344e-3, 6.54805192818e-6, -1.64856259209e-9, 1.29989605174e-14] },
    { to: 1768.1, c: [1.46628232636e2, -2.58430516752e-1, 1.63693574641e-4, -3.30439046987e-8, -9.43223690612e-15] } ] },
  B: { name: 'Type B (Pt30Rh–Pt6Rh)', min: 0, max: 1820, invMin: 250, seg: [
    { to: 630.615, c: [0, -2.4650818346e-4, 5.9040421171e-6, -1.3257931636e-9, 1.5668291901e-12, -1.694452924e-15, 6.2990347094e-19] },
    { to: 1820, c: [-3.8938168621, 2.857174747e-2, -8.4885104785e-5, 1.5785280164e-7, -1.6835344864e-10, 1.1109794013e-13, -4.4515431033e-17, 9.8975640821e-21, -9.379133029e-25] } ] },
};
const TYPE_OPTIONS = Object.keys(TYPES).map((k) => [k, TYPES[k].name.split(' (')[0]]);

function emf(type, t) {
  const d = TYPES[type];
  if (!d) throw new InputError('Unknown thermocouple type.');
  if (!(t >= d.min && t <= d.max)) throw new InputError(`${d.name}: temperature must be between ${d.min} and ${d.max} °C.`);
  const s = d.seg.find((x) => t <= x.to);
  let e = 0;
  for (let i = s.c.length - 1; i >= 0; i--) e = e * t + s.c[i]; // Horner
  if (s.exp) e += s.exp[0] * Math.exp(s.exp[1] * (t - s.exp[2]) * (t - s.exp[2]));
  return e;
}

function temperature(type, mv) {
  const d = TYPES[type];
  const lo = emf(type, d.invMin), hi = emf(type, d.max);
  if (!(mv >= lo - 1e-9 && mv <= hi + 1e-9)) {
    throw new InputError(`${d.name}: emf must be between ${lo.toFixed(3)} and ${hi.toFixed(3)} mV (${d.invMin} to ${d.max} °C).`);
  }
  let a = d.invMin, b = d.max;
  for (let i = 0; i < 100; i++) { const m = (a + b) / 2; if (emf(type, m) < mv) a = m; else b = m; }
  return (a + b) / 2;
}
const range = (type) => ({ min: TYPES[type].min, max: TYPES[type].max, invMin: TYPES[type].invMin });
module.exports = { TYPES, TYPE_OPTIONS, emf, temperature, range };
