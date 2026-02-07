import { useState } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import Button from '../components/shared/Button';
import Input from '../components/shared/Input';
import Modal from '../components/shared/Modal';
import Dropdown from '../components/shared/Dropdown';
import Avatar from '../components/shared/Avatar';
import Badge from '../components/shared/Badge';
import Loader from '../components/shared/Loader';

function ComponentDemoPage() {
  const { theme, toggleTheme, isDark } = useTheme();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-text-light dark:text-text-dark">
            Component Demo
          </h1>
          <Button onClick={toggleTheme} variant="outline">
            {isDark ? '☀️ Light Mode' : '🌙 Dark Mode'}
          </Button>
        </div>

        {/* Theme Info */}
        <div className="mb-8 p-4 bg-white dark:bg-background-dark-secondary rounded-lg">
          <h2 className="text-xl font-semibold mb-2 text-text-light dark:text-text-dark">
            Current Theme: {theme}
          </h2>
          <p className="text-text-light-secondary dark:text-text-dark-secondary">
            Toggle the theme to see all components adapt automatically.
          </p>
        </div>

        {/* Buttons */}
        <section className="mb-8 p-6 bg-white dark:bg-background-dark-secondary rounded-lg">
          <h2 className="text-2xl font-semibold mb-4 text-text-light dark:text-text-dark">
            Buttons
          </h2>
          <div className="space-y-4">
            <div className="flex gap-3 flex-wrap">
              <Button variant="primary">Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="danger">Danger</Button>
              <Button variant="ghost">Ghost</Button>
            </div>
            <div className="flex gap-3 flex-wrap items-center">
              <Button size="sm">Small</Button>
              <Button size="md">Medium</Button>
              <Button size="lg">Large</Button>
            </div>
            <div className="flex gap-3">
              <Button disabled>Disabled</Button>
            </div>
          </div>
        </section>

        {/* Inputs */}
        <section className="mb-8 p-6 bg-white dark:bg-background-dark-secondary rounded-lg">
          <h2 className="text-2xl font-semibold mb-4 text-text-light dark:text-text-dark">
            Inputs
          </h2>
          <div className="space-y-4 max-w-md">
            <Input
              label="Username"
              name="username"
              placeholder="Enter username"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
            />
            <Input
              label="Email"
              name="email"
              type="email"
              placeholder="Enter email"
              required
            />
            <Input
              label="Password"
              name="password"
              type="password"
              error="Password must be at least 8 characters"
            />
          </div>
        </section>

        {/* Modal */}
        <section className="mb-8 p-6 bg-white dark:bg-background-dark-secondary rounded-lg">
          <h2 className="text-2xl font-semibold mb-4 text-text-light dark:text-text-dark">
            Modal
          </h2>
          <Button onClick={() => setIsModalOpen(true)}>Open Modal</Button>
          <Modal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            title="Example Modal"
          >
            <p className="mb-4">This is a modal with dark mode support.</p>
            <Button onClick={() => setIsModalOpen(false)}>Close</Button>
          </Modal>
        </section>

        {/* Dropdown */}
        <section className="mb-8 p-6 bg-white dark:bg-background-dark-secondary rounded-lg">
          <h2 className="text-2xl font-semibold mb-4 text-text-light dark:text-text-dark">
            Dropdown
          </h2>
          <Dropdown
            trigger={<Button>Open Menu</Button>}
            items={[
              { label: 'Profile', onClick: () => alert('Profile') },
              { label: 'Settings', onClick: () => alert('Settings') },
              { divider: true },
              { label: 'Logout', onClick: () => alert('Logout') },
            ]}
          />
        </section>

        {/* Avatars */}
        <section className="mb-8 p-6 bg-white dark:bg-background-dark-secondary rounded-lg">
          <h2 className="text-2xl font-semibold mb-4 text-text-light dark:text-text-dark">
            Avatars
          </h2>
          <div className="flex gap-4 items-center flex-wrap">
            <Avatar size="xs" fallback="John Doe" />
            <Avatar size="sm" fallback="Jane Smith" />
            <Avatar size="md" fallback="Bob Wilson" />
            <Avatar size="lg" fallback="Alice Brown" />
            <Avatar size="xl" fallback="Charlie Davis" />
            <Avatar size="2xl" fallback="Diana Prince" />
          </div>
        </section>

        {/* Badges */}
        <section className="mb-8 p-6 bg-white dark:bg-background-dark-secondary rounded-lg">
          <h2 className="text-2xl font-semibold mb-4 text-text-light dark:text-text-dark">
            Badges
          </h2>
          <div className="space-y-4">
            <div className="flex gap-4 flex-wrap">
              <Badge tier="bronze" name="Bronze Expert" />
              <Badge tier="silver" name="Silver Expert" />
              <Badge tier="gold" name="Gold Master" />
              <Badge tier="platinum" name="Platinum Oracle" />
            </div>
            <div className="flex gap-4 items-center flex-wrap">
              <Badge tier="bronze" size="sm" />
              <Badge tier="silver" size="md" />
              <Badge tier="gold" size="lg" />
              <Badge tier="platinum" size="xl" />
            </div>
          </div>
        </section>

        {/* Loaders */}
        <section className="mb-8 p-6 bg-white dark:bg-background-dark-secondary rounded-lg">
          <h2 className="text-2xl font-semibold mb-4 text-text-light dark:text-text-dark">
            Loaders
          </h2>
          <div className="flex gap-8 items-center flex-wrap">
            <Loader size="sm" />
            <Loader size="md" />
            <Loader size="lg" />
            <Loader size="xl" />
            <Loader size="md" text="Loading..." />
          </div>
        </section>
      </div>
    </div>
  );
}

export default ComponentDemoPage;
