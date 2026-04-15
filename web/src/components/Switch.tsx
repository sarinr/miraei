type SwitchProps = {
  checked: boolean;
  onChange: (next: boolean) => void;
  'aria-label'?: string;
  disabled?: boolean;
};

export default function Switch({
  checked,
  onChange,
  'aria-label': ariaLabel,
  disabled = false,
}: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={[
        'relative h-8 w-14 shrink-0 rounded-full p-1 transition-colors duration-200 ease-out',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-gray-800',
        checked ? 'bg-brand-500' : 'bg-gray-300 dark:bg-gray-600',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
      ].join(' ')}
    >
      <span
        className={[
          'block h-6 w-6 rounded-full bg-white shadow-md ring-0',
          'transition-transform duration-200 ease-out motion-reduce:transition-none',
          checked ? 'translate-x-6' : 'translate-x-0',
        ].join(' ')}
        aria-hidden
      />
    </button>
  );
}
