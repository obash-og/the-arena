const Loader = ({
  size = "md",
  color = "primary",
  fullScreen = false,
  text,
  className = "",
}) => {
  const sizes = {
    sm: "w-4 h-4 border-2",
    md: "w-8 h-8 border-2",
    lg: "w-12 h-12 border-3",
    xl: "w-16 h-16 border-4",
  };

  const colors = {
    primary: "border-primary-600 border-t-transparent dark:border-primary-400",
    white: "border-white border-t-transparent",
    gray: "border-gray-600 border-t-transparent dark:border-gray-400",
  };

  const spinner = (
    <div className={`inline-flex flex-col items-center gap-2 ${className}`}>
      <div
        className={`${sizes[size]} ${colors[color]} rounded-full animate-spin`}
        role="status"
        aria-label="Loading"
      />
      {text && (
        <p className="text-sm text-text-light-secondary dark:text-text-dark-secondary">
          {text}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm z-50">
        {spinner}
      </div>
    );
  }

  return spinner;
};

export default Loader;
