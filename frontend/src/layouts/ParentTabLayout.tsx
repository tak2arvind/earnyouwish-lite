import React, { useState } from 'react';
import { CheckCircle, ClipboardList, Gift, Users, Settings } from 'lucide-react';
import AppHeader from '../components/AppHeader';
import AppFooter from '../components/AppFooter';
import ParentApprovalsTab from '../pages/ParentApprovalsTab';
import ParentMissionsTab from '../pages/ParentMissionsTab';
import ParentRewardsTab from '../pages/ParentRewardsTab';
import ParentFamilyTab from '../pages/ParentFamilyTab';
import ParentSettingsTab from '../pages/ParentSettingsTab';

type ParentTab = 'approvals' | 'missions' | 'rewards' | 'family' | 'settings';

const tabs: { id: ParentTab; label: string; Icon: React.ElementType }[] = [
  { id: 'approvals', label: 'Approvals', Icon: CheckCircle },
  { id: 'missions', label: 'Missions', Icon: ClipboardList },
  { id: 'rewards', label: 'Rewards', Icon: Gift },
  { id: 'family', label: 'Family', Icon: Users },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

export default function ParentTabLayout() {
  const [activeTab, setActiveTab] = useState<ParentTab>('approvals');

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader subtitle="Parent Dashboard 👑" />

      {/* Scrollable content area with bottom padding for tab bar */}
      <main className="flex-1 overflow-y-auto pb-24">
        <div className="max-w-4xl mx-auto w-full px-4 py-6">
          {activeTab === 'approvals' && <ParentApprovalsTab />}
          {activeTab === 'missions' && <ParentMissionsTab />}
          {activeTab === 'rewards' && <ParentRewardsTab />}
          {activeTab === 'family' && <ParentFamilyTab />}
          {activeTab === 'settings' && <ParentSettingsTab />}
        </div>
      </main>

      <AppFooter />

      {/* Fixed bottom tab bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border shadow-lg">
        <div className="max-w-4xl mx-auto flex">
          {tabs.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex-1 flex flex-col items-center justify-center gap-1 py-3 transition-colors relative ${
                  isActive
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon
                  className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`}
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
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-10 h-0.5 bg-primary rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
