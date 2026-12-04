import { useCountUp } from '../../hooks/useCountUp.js';

/** Renders a number that counts smoothly from 0 to `value`. */
export default function CountUp({ value = 0, format = (v) => v, duration = 900 }) {
  const animated = useCountUp(value, { duration });
  return <>{format(animated)}</>;
}
