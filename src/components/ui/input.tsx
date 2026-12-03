import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-11 w-full py-2 file:border-0 file:bg-transparent file:text-sm file:font-medium rounded-xl border border-hairline/80 bg-paper/50 px-4 text-sm text-ink transition placeholder:text-ink-soft/55 focus-visible:border-brand/40 focus-visible:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blush disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = 'Input';

export { Input };

