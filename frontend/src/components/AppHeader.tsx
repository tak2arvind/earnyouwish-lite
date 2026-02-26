import React from 'react';
import LoginButton from './LoginButton';
import { useInternetIdentity } from '../hooks/useInternetIdentity';

interface AppHeaderProps {
  title?: string;
  subtitle?: string;
}

export default function AppHeader({ title = 'EarnYouWish Lite', subtitle }: AppHeaderProps) {
  const { identity } = useInternetIdentity();

  return (
    <header className="bg-card border-b border-border shadow-xs sticky top-0 z-10">
      <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            src="/assets/generated/star-mascot.dim_256x256.png"
            alt="Star mascot"
            className="w-10 h-10 object-contain"
          />
          <div>
            <h1 className="text-xl font-display text-foreground leading-tight">{title}</h1>
            {subtitle && (
              <p className="text-xs text-muted-foreground font-sans">{subtitle}</p>
            )}
          </div>
        </div>
        {identity && (
          <LoginButton variant="outline" size="sm" />
        )}
      </div>
    </header>
  );
}
