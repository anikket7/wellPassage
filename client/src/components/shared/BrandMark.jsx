import { APP_NAME } from '@/lib/constants';

export function BrandMark({ className = '', inverse = false }) {
  return (
    <span
      className={`inline-flex items-baseline font-display font-bold tracking-[-0.025em] select-none ${
        inverse ? 'text-white' : 'text-ink'
      } ${className}`.trim()}
    >
      {APP_NAME}
    </span>
  );
}

export default BrandMark;
