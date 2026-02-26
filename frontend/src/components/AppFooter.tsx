import React from 'react';

export default function AppFooter() {
  const year = new Date().getFullYear();
  const appId = encodeURIComponent(
    typeof window !== 'undefined' ? window.location.hostname : 'earnyouwish-lite'
  );

  return (
    <footer className="mt-auto py-6 text-center text-sm text-muted-foreground border-t border-border bg-card">
      <p>
        © {year} EarnYouWish Lite &mdash; Built with{' '}
        <span className="text-tangerine-400">♥</span> using{' '}
        <a
          href={`https://caffeine.ai/?utm_source=Caffeine-footer&utm_medium=referral&utm_content=${appId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-primary hover:underline"
        >
          caffeine.ai
        </a>
      </p>
    </footer>
  );
}
