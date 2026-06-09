/**
 * PasswordStrength — real-time strength indicator.
 * Cocok dengan isStrongPassword() di backend.
 * Categories: length >= 8, uppercase, lowercase, digit, special char.
 */
import { useMemo } from 'react';

interface PasswordStrengthProps {
  password: string;
}

type StrengthLevel = {
  label: string;
  color: string;
  width: string;
};

function getStrength(password: string): { score: number; level: StrengthLevel } {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[!@#$%^&*()_+\-=\[\]{}|;':",./<>?~`\\]/.test(password)) score++;

  const levels: StrengthLevel[] = [
    { label: 'Terlalu pendek', color: 'bg-red-500', width: 'w-0' },
    { label: 'Lemah', color: 'bg-red-400', width: 'w-1/5' },
    { label: 'Sedang', color: 'bg-amber-400', width: 'w-2/5' },
    { label: 'Baik', color: 'bg-yellow-400', width: 'w-3/5' },
    { label: 'Kuat', color: 'bg-emerald-400', width: 'w-4/5' },
    { label: 'Sangat kuat', color: 'bg-emerald-600', width: 'w-full' },
  ];

  return { score, level: levels[score] };
}

export default function PasswordStrength({ password }: PasswordStrengthProps) {
  const { score, level } = useMemo(() => getStrength(password), [password]);

  if (!password) return null;

  return (
    <div className="mt-2">
      <div className="flex gap-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
              i < score ? level.color : 'bg-slate-200'
            }`}
          />
        ))}
      </div>
      <p className={`mt-1 text-xs font-medium ${
        score <= 2 ? 'text-red-600' : score === 3 ? 'text-amber-600' : 'text-emerald-600'
      }`}>
        {level.label}
      </p>
    </div>
  );
}
