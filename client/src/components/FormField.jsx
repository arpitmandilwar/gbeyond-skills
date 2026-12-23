export default function FormField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  hint,
  type = "text",
  options,
  placeholder,
  autoComplete,
  inputMode,
  maxLength,
  endAdornment,
  required = true,
  className = "",
}) {
  const describedBy =
    [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

  const controlClass = `input-field min-h-11 ${endAdornment ? "pr-12" : ""} ${
    error ? "border-red-500 focus:border-red-500 focus:ring-red-500/30" : ""
  }`;

  const sharedProps = {
    id,
    name: id,
    value,
    onChange: (event) => onChange(event.target.value),
    onBlur,
    "aria-invalid": error ? "true" : "false",
    "aria-describedby": describedBy,
    "aria-required": required ? "true" : "false",
    className: controlClass,
  };

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="relative">
        {options ? (
          <select {...sharedProps}>
            <option value="">{placeholder}</option>
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        ) : (
          <input
            {...sharedProps}
            type={type}
            placeholder={placeholder}
            autoComplete={autoComplete}
            inputMode={inputMode}
            maxLength={maxLength}
          />
        )}
        {endAdornment}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}