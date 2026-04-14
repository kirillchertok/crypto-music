import { forwardRef } from 'react';

import styles from './Input.module.scss';

export type InputVariant = 'default' | 'error';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  variant?: InputVariant;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, variant = 'default', className = '', id, ...props }, ref) => {
    const inputId = id || label;
    const hasError = variant === 'error' || !!error;

    return (
      <div className={`${styles.inputGroup} ${hasError ? styles.inputGroupError : ''} ${className}`}>
        {label && (
          <label htmlFor={inputId} className={styles.label}>
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`${styles.input} ${hasError ? styles.inputError : ''}`}
          {...props}
        />
        {error && <span className={styles.errorMessage}>{error}</span>}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
