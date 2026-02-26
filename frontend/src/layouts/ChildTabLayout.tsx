import React, { useState } from 'react';
import { ClipboardList, Gift, Star } from 'lucide-react';
import AppHeader from '../components/AppHeader';
import AppFooter from '../components/AppFooter';
import ChildMissionsTab from '../pages/ChildMissionsTab';
import ChildShopTab from '../pages/ChildShopTab';
import ChildWishlistTab from '../pages/ChildWishlistTab';

type ChildTab = 'missions' | 'shop' | 'wishlist';

const tabs: { id: ChildTab; label: string; Icon: React.ElementType }[] = [
  { id: 'missions', label: 'Missions', Icon: ClipboardList },
  { id: 'shop', label: 'Shop', Icon: Gift },
  { id: 'wishlist', label: 'Wishlist', Icon: Star },
];

export default function ChildTabLayout() {
  const [activeTab, setActiveTab] = useState<ChildTab>('missions');

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader subtitle="My Dashboard ⭐" />

      {/* Scrollable content area with bottom padding for tab bar */}
      <main className="flex-1 overflow-y-auto pb-24">
        <div className="max-w-2xl mx-auto w-full px-4 py-6">
          {activeTab === 'missions' && <ChildMissionsTab />}
          {activeTab === 'shop' && <ChildShopTab />}
          {activeTab === 'wishlist' && <ChildWishlistTab />}
        </div>
      </main>

      <AppFooter />

      {/* Fixed bottom tab bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border shadow-lg">
        <div className="max-w-2xl mx-auto flex">
          {tabs.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex-1 flex flex-col items-center justify-center gap-1 py-3 transition-colors ${
                  isActive
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon
                  className={`w-6 h-6 transition-transform ${isActive ? 'scale-110' : ''}`}
                  strokeWidth={isActive ? 2.5 : 1.8}
                />
                <span
                  className={`text-xs font-semibold font-sans ${
                    isActive ? 'text-primary' : 'text-muted-foreground'
                  }`}
                >
                  {label}
                </span>
                {isActive && (
                  <span className="absolute bottom-0 w-10 h-0.5 bg-primary rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
