const SuspenseLoader = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
      <div className="flex flex-col items-center gap-6">
        {/* Modern Spinner */}
        <div className="relative w-20 h-20">
          {/* Outer ring */}
          <div className="absolute inset-0 border-4 border-gray-200 dark:border-gray-700 rounded-full" />

          {/* Spinning gradient ring - slower */}
          <div
            className="absolute inset-0 border-4 border-transparent border-t-primary-600 dark:border-t-primary-400 rounded-full animate-spin"
            style={{ animationDuration: "2s" }}
          />

          {/* Football emoji in center */}
          <div className="absolute inset-0 flex items-center justify-center text-4xl">
            ⚽
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuspenseLoader;
