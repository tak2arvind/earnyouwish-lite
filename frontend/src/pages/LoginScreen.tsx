import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import LoginButton from '../components/LoginButton';
import AppFooter from '../components/AppFooter';

export default function LoginScreen() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm text-center space-y-8">
          {/* Logo & Title */}
          <div className="space-y-4">
            <img
              src="/assets/generated/star-mascot.dim_256x256.png"
              alt="Star mascot"
              className="w-32 h-32 object-contain mx-auto"
            />
            <div>
              <h1 className="text-4xl font-display text-foreground">EarnYouWish Lite</h1>
              <p className="mt-2 text-lg text-muted-foreground font-sans">
                Complete tasks, earn stars, get rewards! ⭐
              </p>
            </div>
          </div>

          {/* Login Card */}
          <Card className="shadow-card border-border">
            <CardContent className="pt-6 pb-6 space-y-4">
              <p className="text-base text-foreground font-semibold">
                Sign in to get started
              </p>
              <LoginButton
                size="lg"
                className="w-full rounded-2xl text-base font-bold py-6"
              />
              <p className="text-xs text-muted-foreground">
                Uses Internet Identity — secure and private
              </p>
            </CardContent>
          </Card>

          {/* Feature highlights */}
          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              { emoji: '📋', label: 'Complete Tasks' },
              { emoji: '⭐', label: 'Earn Stars' },
              { emoji: '🎁', label: 'Claim Rewards' },
            ].map(({ emoji, label }) => (
              <div key={label} className="bg-card rounded-2xl p-3 shadow-xs border border-border">
                <div className="text-2xl mb-1">{emoji}</div>
                <div className="text-xs font-semibold text-foreground">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </main>
      <AppFooter />
    </div>
  );
}
