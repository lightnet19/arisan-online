/**
 * FormField — reusable form field wrapper with label and inline error.
 * Usage: <FormField label="Email" name="email" error={errors.email} required><input ... /></FormField>
 */
import type { ReactNode } from 'react';

interface FormFieldProps {
  label: string;
  name: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

export default function FormField({ label, name, error, required, children, className = '' }: FormFieldProps) {
  const errorId = `${name}-error`;

  return (
    <div className={className}>
      <label htmlFor={name} className="block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>
      <div className="mt-2">
        {children}
      </div>
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
