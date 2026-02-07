import { Link } from 'react-router-dom';

const AuthLayout = ({ children, title, subtitle }) => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-blue-50 to-gray-100 dark:from-gray-950 dark:via-blue-950 dark:to-gray-900 py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Animated Football Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Floating footballs */}
        <div className="absolute top-20 left-10 animate-float-slow opacity-10 dark:opacity-5">
          <svg className="w-16 h-16 text-blue-600" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/>
          </svg>
        </div>
        <div className="absolute top-40 right-20 animate-float-medium opacity-10 dark:opacity-5">
          <svg className="w-20 h-20 text-green-600" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="12" cy="12" r="10"/>
          </svg>
        </div>
        <div className="absolute bottom-32 left-1/4 animate-float-fast opacity-10 dark:opacity-5">
          <svg className="w-12 h-12 text-blue-500" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/>
          </svg>
        </div>
        
        {/* Stadium lights effect */}
        <div className="absolute top-0 left-1/4 w-1 h-32 bg-gradient-to-b from-blue-400/20 to-transparent animate-pulse"></div>
        <div className="absolute top-0 right-1/4 w-1 h-32 bg-gradient-to-b from-blue-400/20 to-transparent animate-pulse delay-75"></div>
      </div>

      {/* Main Auth Container */}
      <div className="max-w-md w-full space-y-8 relative z-10">
        {/* Card with shadow and rounded corners */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 sm:p-10 border border-gray-200 dark:border-gray-700 backdrop-blur-sm">
          {/* Logo and Title Section */}
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center justify-center gap-3 mb-6 group">
              {/* Arena Icon */}
              <svg 
                className="w-12 h-12 text-blue-600 dark:text-blue-400 transform group-hover:scale-110 transition-transform duration-300" 
                viewBox="0 0 48 48" 
                fill="none"
              >
                <path 
                  d="M4 16 L4 32 L8 34 L8 14 L4 16 Z M44 16 L44 32 L40 34 L40 14 L44 16 Z" 
                  fill="currentColor"
                  opacity="0.3"
                />
                <rect 
                  x="8" 
                  y="12" 
                  width="32" 
                  height="24" 
                  rx="2" 
                  stroke="currentColor" 
                  strokeWidth="2.5"
                  fill="none"
                />
                <line x1="24" y1="12" x2="24" y2="36" stroke="currentColor" strokeWidth="1.5" opacity="0.6" />
                <circle cx="24" cy="24" r="4" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.6" />
                <path d="M14 18 Q14 24 14 30" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.6" />
                <path d="M34 18 Q34 24 34 30" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.6" />
                <circle cx="12" cy="10" r="2" fill="currentColor" opacity="0.4" />
                <circle cx="36" cy="10" r="2" fill="currentColor" opacity="0.4" />
              </svg>
              
              {/* The Arena Hive Text */}
              <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 dark:from-blue-400 dark:to-blue-600 bg-clip-text text-transparent">
                The Arena Hive
              </h1>
            </Link>
            
            {title && (
              <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mb-2">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {subtitle}
              </p>
            )}
          </div>

          {/* Form Content */}
          {children}
        </div>

        {/* Footer Text */}
        <p className="text-center text-xs text-gray-500 dark:text-gray-400">
          Join thousands of football fans making predictions
        </p>
      </div>

      {/* CSS for animations */}
      <style>{`
        @keyframes float-slow {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(5deg); }
        }
        @keyframes float-medium {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-30px) rotate(-5deg); }
        }
        @keyframes float-fast {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-15px) rotate(3deg); }
        }
        .animate-float-slow {
          animation: float-slow 6s ease-in-out infinite;
        }
        .animate-float-medium {
          animation: float-medium 5s ease-in-out infinite;
        }
        .animate-float-fast {
          animation: float-fast 4s ease-in-out infinite;
        }
        .delay-75 {
          animation-delay: 0.75s;
        }
      `}</style>
    </div>
  );
};

export default AuthLayout;
