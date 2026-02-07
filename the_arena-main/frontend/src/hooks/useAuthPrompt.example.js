/**
 * Example usage of useAuthPrompt hook
 * 
 * This hook manages authentication prompts and pending actions for unauthenticated users.
 * When a user tries to perform an action that requires authentication, the hook stores
 * the action and shows an auth prompt. After successful login/registration, the stored
 * action is automatically executed.
 */

import { useAuth } from '../contexts/AuthContext';
import useAuthPrompt from './useAuthPrompt';

// Example 1: Using in a PostCard component
function PostCard({ post }) {
  const { isAuthenticated } = useAuth();
  const { showAuthPrompt } = useAuthPrompt();

  const handleLike = () => {
    if (!isAuthenticated) {
      // Show auth prompt and store the like action
      showAuthPrompt('like', { postId: post.id });
      return;
    }
    
    // User is authenticated, proceed with like
    likePost(post.id);
  };

  return (
    <div>
      <h3>{post.title}</h3>
      <button onClick={handleLike}>Like</button>
    </div>
  );
}

// Example 2: Using in a CommunityCard component
function CommunityCard({ community }) {
  const { isAuthenticated } = useAuth();
  const { showAuthPrompt } = useAuthPrompt();

  const handleJoin = () => {
    if (!isAuthenticated) {
      // Show auth prompt and store the join action
      showAuthPrompt('joinCommunity', { communitySlug: community.slug });
      return;
    }
    
    // User is authenticated, proceed with join
    joinCommunity(community.slug);
  };

  return (
    <div>
      <h3>{community.name}</h3>
      <button onClick={handleJoin}>
        {isAuthenticated ? 'Join' : 'Sign in to Join'}
      </button>
    </div>
  );
}

// Example 3: Executing pending action after login
function LoginPage() {
  const { login } = useAuth();
  const { executePendingAction, hasPendingAction } = useAuthPrompt();
  const navigate = useNavigate();

  const handleLogin = async (credentials) => {
    const result = await login(credentials);
    
    if (result.success) {
      // Check if there's a pending action to execute
      if (hasPendingAction()) {
        const actionResult = await executePendingAction();
        
        if (actionResult.success) {
          // Action executed successfully, navigate to home
          navigate('/');
        }
      } else {
        // No pending action, just navigate to home
        navigate('/');
      }
    }
  };

  return (
    <form onSubmit={handleLogin}>
      {/* Login form fields */}
    </form>
  );
}

// Example 4: Using with AuthPromptModal component
function App() {
  const { isOpen, clearPendingAction } = useAuthPrompt();

  return (
    <div>
      {/* Your app content */}
      
      {/* Auth prompt modal */}
      <AuthPromptModal 
        isOpen={isOpen}
        onClose={clearPendingAction}
      />
    </div>
  );
}

// Example 5: Supported action types
const actionTypes = {
  // Post interactions
  like: { postId: 123 },
  upvote: { postId: 123 },
  downvote: { postId: 123 },
  save: { postId: 123 },
  comment: { postId: 123 }, // Navigates to post with comment section open
  
  // Community interactions
  joinCommunity: { communitySlug: 'sports' },
  
  // Content creation
  createPost: {}, // Opens create post modal/page
};

// Example 6: Manual control of modal state
function CustomComponent() {
  const { isOpen, setIsOpen, showAuthPrompt } = useAuthPrompt();

  const handleCustomAction = () => {
    showAuthPrompt('like', { postId: 456 });
    
    // Manually close after 5 seconds (not recommended, just for demo)
    setTimeout(() => {
      setIsOpen(false);
    }, 5000);
  };

  return <button onClick={handleCustomAction}>Custom Action</button>;
}
