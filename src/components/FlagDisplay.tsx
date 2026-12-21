interface FlagDisplayProps {
  code: string;
  alt?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function FlagDisplay({
  code,
  alt = 'علم الدولة',
  size = 'lg',
  className = '',
}: FlagDisplayProps) {
  const safeCode = code.toLowerCase();

  if (size === 'sm') {
    return (
      <span
        role="img"
        aria-label={alt}
        className={`fi fi-${safeCode} inline-block rounded-[4px] border border-atlas-ink/10 shadow-xs shrink-0 ${className}`}
        style={{ width: '2.25rem', height: '1.69rem' }}
      />
    );
  }

  if (size === 'md') {
    return (
      <span
        role="img"
        aria-label={alt}
        className={`fi fi-${safeCode} inline-block rounded-lg border border-atlas-ink/10 shadow-sm shrink-0 ${className}`}
        style={{ width: '4.5rem', height: '3.375rem' }}
      />
    );
  }

  return (
    <div
      className={`relative w-full max-w-[340px] sm:max-w-[400px] aspect-[4/3] mx-auto rounded-2xl overflow-hidden bg-slate-100 border border-atlas-border shadow-md flex items-center justify-center ${className}`}
    >
      <span
        role="img"
        aria-label={alt}
        className={`fi fi-${safeCode} block w-full h-full bg-cover bg-center`}
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  );
}
