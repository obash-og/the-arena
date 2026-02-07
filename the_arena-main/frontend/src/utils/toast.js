/**
 * Simple toast notification utility
 * Creates temporary toast notifications without external dependencies
 */

let toastContainer = null;
let toastId = 0;

const createToastContainer = () => {
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'toast-container';
    toastContainer.className = 'fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none';
    document.body.appendChild(toastContainer);
  }
  return toastContainer;
};

const createToast = (message, type = 'success', duration = 3000, options = {}) => {
  const container = createToastContainer();
  const id = toastId++;
  
  const toast = document.createElement('div');
  toast.id = `toast-${id}`;
  toast.className = `
    pointer-events-auto
    min-w-[300px] max-w-md
    px-4 py-3 rounded-lg shadow-lg
    flex flex-col gap-2
    transform transition-all duration-300 ease-out
    translate-x-full opacity-0
    ${type === 'success' ? 'bg-green-500 text-white' : ''}
    ${type === 'error' ? 'bg-red-500 text-white' : ''}
    ${type === 'info' ? 'bg-blue-500 text-white' : ''}
    ${type === 'warning' ? 'bg-yellow-500 text-white' : ''}
  `.trim().replace(/\s+/g, ' ');

  // Top row: icon, message, close button
  const topRow = document.createElement('div');
  topRow.className = 'flex items-center gap-3';

  // Icon
  const icon = document.createElement('div');
  icon.className = 'flex-shrink-0';
  icon.innerHTML = type === 'success' 
    ? '<svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/></svg>'
    : type === 'error'
    ? '<svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"/></svg>'
    : type === 'warning'
    ? '<svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/></svg>'
    : '<svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"/></svg>';

  // Message container
  const messageContainer = document.createElement('div');
  messageContainer.className = 'flex-1';

  // Main message
  const messageEl = document.createElement('div');
  messageEl.className = 'text-sm font-medium';
  messageEl.textContent = message;
  messageContainer.appendChild(messageEl);

  // Additional info text (optional)
  if (options.info) {
    const infoEl = document.createElement('div');
    infoEl.className = 'text-xs opacity-90 mt-1';
    infoEl.textContent = options.info;
    messageContainer.appendChild(infoEl);
  }

  // Close button
  const closeBtn = document.createElement('button');
  closeBtn.className = 'flex-shrink-0 hover:opacity-75 transition-opacity';
  closeBtn.innerHTML = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/></svg>';
  closeBtn.onclick = () => removeToast(toast);

  topRow.appendChild(icon);
  topRow.appendChild(messageContainer);
  topRow.appendChild(closeBtn);
  toast.appendChild(topRow);

  // Action button or link (optional)
  if (options.action) {
    const actionRow = document.createElement('div');
    actionRow.className = 'flex justify-end pl-8';

    if (options.action.type === 'link') {
      const actionLink = document.createElement('a');
      actionLink.href = options.action.href || '#';
      actionLink.className = 'text-sm font-semibold underline hover:opacity-80 transition-opacity';
      actionLink.textContent = options.action.label;
      actionLink.onclick = (e) => {
        if (options.action.onClick) {
          e.preventDefault();
          options.action.onClick();
          removeToast(toast);
        }
      };
      actionRow.appendChild(actionLink);
    } else if (options.action.type === 'button') {
      const actionBtn = document.createElement('button');
      actionBtn.className = 'text-sm font-semibold px-3 py-1 rounded hover:bg-white/20 transition-colors';
      actionBtn.textContent = options.action.label;
      actionBtn.onclick = () => {
        if (options.action.onClick) {
          options.action.onClick();
        }
        removeToast(toast);
      };
      actionRow.appendChild(actionBtn);
    }

    toast.appendChild(actionRow);
  }

  container.appendChild(toast);

  // Animate in
  requestAnimationFrame(() => {
    toast.classList.remove('translate-x-full', 'opacity-0');
  });

  // Auto remove
  if (duration > 0) {
    setTimeout(() => removeToast(toast), duration);
  }

  return toast;
};

const removeToast = (toast) => {
  toast.classList.add('translate-x-full', 'opacity-0');
  setTimeout(() => {
    if (toast.parentNode) {
      toast.parentNode.removeChild(toast);
    }
    // Clean up container if empty
    if (toastContainer && toastContainer.children.length === 0) {
      toastContainer.remove();
      toastContainer = null;
    }
  }, 300);
};

export const toast = {
  success: (message, duration, options) => createToast(message, 'success', duration, options),
  error: (message, duration, options) => createToast(message, 'error', duration, options),
  info: (message, duration, options) => createToast(message, 'info', duration, options),
  warning: (message, duration, options) => createToast(message, 'warning', duration, options),
};

export default toast;
