const Input = ({
  label,
  type = 'text',
  name,
  value,
  onChange,
  onBlur,
  placeholder,
  error,
  disabled = false,
  required = false,
  className = '',
  ...props
}) => {
  const baseStyles = 'w-full px-4 py-2.5 rounded-lg border transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] text-base';
  
  const stateStyles = error
    ? 'border-error-light focus:border-error-light focus:ring-error-light dark:border-error-dark dark:focus:border-error-dark dark:focus:ring-error-dark'
    : 'border-border-light focus:border-primary-500 focus:ring-primary-500 dark:border-border-dark dark:focus:border-primary-400 dark:focus:ring-primary-400';
  
  const themeStyles = 'bg-white text-text-light dark:bg-background-dark-secondary dark:text-text-dark';
  
  return (
    <div className="w-full">
      {label && (
        <label 
          htmlFor={name} 
          className="block text-sm font-medium mb-1 text-text-light dark:text-text-dark"
        >
          {label}
          {required && <span className="text-error-light dark:text-error-dark ml-1">*</span>}
        </label>
      )}
      <input
        type={type}
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        className={`${baseStyles} ${stateStyles} ${themeStyles} ${className}`}
        {...props}
      />
      {error && (
        <p className="mt-1 text-sm text-error-light dark:text-error-dark">
          {error}
        </p>
      )}
    </div>
  );
};

export default Input;
