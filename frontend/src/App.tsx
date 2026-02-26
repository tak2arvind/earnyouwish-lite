import React from 'react';
import { useInternetIdentity } from './hooks/useInternetIdentity';
import { useRole } from './hooks/useQueries';
import { Variant_Parent_Unknown_Child } from './backend';
import LoginScreen from './pages/LoginScreen';
import JoinCreateScreen from './pages/JoinCreateScreen';
import ParentTabLayout from './layouts/ParentTabLayout';
import ChildTabLayout from './layouts/ChildTabLayout';
import { Toaster } from '@/components/ui/sonner';

export default function App() {
  const { identity, isInitializing } = useInternetIdentity();
  const isAuthenticated = !!identity;

  const { data: role, isLoading: roleLoading } = useRole();

  if (isInitializing) {
    return <LoadingScreen message="Starting up..." />;
  }

  if (!isAuthenticated) {
    return (
      <>
        <LoginScreen />
        <Toaster richColors position="top-center" />
      </>
    );
  }

  if (roleLoading || role === undefined) {
    return <LoadingScreen message="Loading your profile..." />;
  }

  return (
    <>
      {role === Variant_Parent_Unknown_Child.Parent && <ParentTabLayout />}
      {role === Variant_Parent_Unknown_Child.Child && <ChildTabLayout />}
      {role === Variant_Parent_Unknown_Child.Unknown && <JoinCreateScreen />}
      <Toaster richColors position="top-center" />
    </>
  );
}

function LoadingScreen({ message }: { message: string }) {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
      <img
        src="/assets/generated/star-mascot.dim_256x256.png"
        alt="Star mascot"
        className="w-24 h-24 object-contain"
      />
      <p className="text-xl font-bold text-foreground font-display">{message}</p>
      <div className="flex gap-2">
        <span className="w-3 h-3 rounded-full bg-primary animate-bounce [animation-delay:0ms]" />
        <span className="w-3 h-3 rounded-full bg-primary animate-bounce [animation-delay:150ms]" />
        <span className="w-3 h-3 rounded-full bg-primary animate-bounce [animation-delay:300ms]" />
      </div>
    </div>
  );
}
