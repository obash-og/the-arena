import { useState } from 'react';
import Button from '../shared/Button';
import toast from '../../utils/toast';

/**
 * LeagueCodeDisplay Component
 * 
 * Displays the league code prominently with copy-to-clipboard functionality.
 * Also provides a shareable invitation link.
 * 
 * Requirements: 2.1, 2.2, 2.3, 2.4
 */
const LeagueCodeDisplay = ({ code }) => {
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const inviteLink = `${window.location.origin}/mini-leagues/join?code=${code}`;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success('League code copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
      toast.error('Failed to copy code');
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setLinkCopied(true);
      toast.success('Invitation link copied to clipboard!');
      setTimeout(() => setLinkCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy link:', err);
      toast.error('Failed to copy link');
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <h2 
        id="invite-members-heading"
        className="text-lg font-semibold text-gray-900 dark:text-white mb-4"
      >
        Invite Members
      </h2>

      {/* Code Display */}
      <div 
        className="bg-gradient-to-br from-primary-50 to-primary-100 dark:from-primary-900/30 dark:to-primary-800/30 rounded-lg p-6 mb-4 text-center border border-primary-200 dark:border-primary-700"
        role="region"
        aria-labelledby="league-code-label"
      >
        <p 
          id="league-code-label"
          className="text-sm text-gray-700 dark:text-gray-300 mb-2 font-medium"
        >
          League Code
        </p>
        <p 
          className="text-3xl sm:text-4xl font-bold text-primary-600 dark:text-primary-400 tracking-wider mb-4 font-mono"
          aria-label={`League code: ${code.split('').join(' ')}`}
        >
          {code}
        </p>
        <Button
          onClick={handleCopyCode}
          variant={copied ? 'secondary' : 'primary'}
          size="md"
          className="w-full sm:w-auto min-h-[44px]"
          aria-label={copied ? 'League code copied to clipboard' : 'Copy league code to clipboard'}
          aria-live="polite"
        >
          <svg
            className="w-5 h-5 mr-2 inline-block"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            {copied ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            )}
          </svg>
          {copied ? 'Copied!' : 'Copy Code'}
        </Button>
      </div>

      {/* Invitation Link */}
      <div 
        className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800"
        role="region"
        aria-labelledby="invite-link-label"
      >
        <p 
          id="invite-link-label"
          className="text-sm font-medium text-blue-900 dark:text-blue-300 mb-2"
        >
          Shareable Link
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            readOnly
            value={inviteLink}
            className="flex-1 px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white font-mono min-h-[44px]"
            aria-label={`Invitation link: ${inviteLink}`}
          />
          <Button
            onClick={handleCopyLink}
            variant={linkCopied ? 'secondary' : 'primary'}
            size="sm"
            className="w-full sm:w-auto min-h-[44px]"
            aria-label={linkCopied ? 'Invitation link copied to clipboard' : 'Copy invitation link to clipboard'}
            aria-live="polite"
          >
            <svg
              className="w-4 h-4 mr-2 inline-block"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              {linkCopied ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              )}
            </svg>
            {linkCopied ? 'Copied!' : 'Copy Link'}
          </Button>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 dark:text-gray-400 text-center">
        Share this code or link with friends to invite them to your mini-league
      </p>
    </div>
  );
};

export default LeagueCodeDisplay;
