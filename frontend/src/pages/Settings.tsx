import React, { useState } from 'react';
import { useAuthStore } from '../store/authStore';

export default function Settings() {
  const { user } = useAuthStore();
  const [darkMode, setDarkMode] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [autoSync, setAutoSync] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedbackMessage(msg);
    setTimeout(() => setFeedbackMessage(null), 3000);
  };

  const toggleDarkMode = () => {
    setDarkMode(prev => {
      const next = !prev;
      showFeedback(`Theme preference updated: ${next ? 'Dark Cosmic' : 'Default'}`);
      return next;
    });
  };

  const toggleEmailAlerts = () => {
    setEmailAlerts(prev => {
      const next = !prev;
      showFeedback(`Email alerts ${next ? 'enabled' : 'disabled'}`);
      return next;
    });
  };

  const toggleAutoSync = () => {
    setAutoSync(prev => {
      const next = !prev;
      showFeedback(`Auto-sync ${next ? 'enabled' : 'disabled'}`);
      return next;
    });
  };

  return (
    <div className="min-h-full transition-colors duration-300">
      <div className="flex items-center justify-between gap-space-md p-2 mb-6">
        <div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight animate-in slide-in-from-left-4 duration-500">
            Account & Preferences
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant mt-1">
            Manage your CloudVault profile, storage telemetry, and interface options.
          </p>
        </div>

        {feedbackMessage && (
          <div 
            role="status"
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/30 text-primary font-body-sm text-caption animate-dropdown"
          >
            <span className="material-symbols-outlined text-[16px]">check_circle</span>
            <span>{feedbackMessage}</span>
          </div>
        )}
      </div>

      <div className="mx-2 mt-4 max-w-4xl flex flex-col gap-6 animate-in fade-in duration-300">
        {/* Account Profile Card */}
        <div className="bg-surface-container-low rounded-2xl p-6 sm:p-8 shadow-sm border border-border-subtle/50">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-headline-md text-on-surface text-headline-sm font-semibold">Account Profile</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-label-mono text-[11px] font-semibold border border-primary/20">
              PRO Plan
            </span>
          </div>
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 mb-8">
            <div className="w-20 h-20 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-2xl ring-4 ring-primary/20 shrink-0">
              {user?.avatarInitials || 'U'}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-on-surface font-headline-sm text-headline-sm font-semibold">{user?.name || 'CloudVault User'}</span>
              <span className="text-on-surface-variant font-label-mono text-body-sm">{user?.email || 'user@cloudvault.io'}</span>
              <span className="text-primary font-label-mono text-caption mt-1">Storage Allocation: 5.0 GB Max</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="settings-name" className="block text-on-surface-variant font-body-sm text-caption mb-1.5">Full Name</label>
              <input 
                id="settings-name"
                type="text" 
                className="w-full bg-surface-container text-on-surface p-3 rounded-xl border border-border-subtle/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary font-body-md" 
                value={user?.name || ''} 
                readOnly 
              />
            </div>
            <div>
              <label htmlFor="settings-email" className="block text-on-surface-variant font-body-sm text-caption mb-1.5">Email Address</label>
              <input 
                id="settings-email"
                type="email" 
                className="w-full bg-surface-container text-on-surface p-3 rounded-xl border border-border-subtle/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary font-body-md" 
                value={user?.email || ''} 
                readOnly 
              />
            </div>
          </div>
        </div>

        {/* Application Preferences */}
        <div className="bg-surface-container-low rounded-2xl p-6 sm:p-8 shadow-sm border border-border-subtle/50">
          <h2 className="font-headline-md text-on-surface text-headline-sm font-semibold mb-6">Application Preferences</h2>
          
          <div className="space-y-4 divide-y divide-border-subtle/30">
            <div className="flex items-center justify-between pt-1 pb-4">
              <div className="flex flex-col pr-4">
                <span className="text-on-surface font-medium font-body-md">Dark Cosmic Theme</span>
                <span className="text-on-surface-variant font-body-sm text-caption">Maintain deep space dark interface with cyan telemetry accents</span>
              </div>
              <button 
                type="button"
                role="switch"
                aria-checked={darkMode}
                onClick={toggleDarkMode}
                aria-label="Toggle dark cosmic theme"
                className={`w-12 h-6 rounded-full relative cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0 ${
                  darkMode ? 'bg-primary-container' : 'bg-surface-container-highest'
                }`}
              >
                <div 
                  className={`absolute top-1 w-4 h-4 rounded-full transition-transform duration-200 ${
                    darkMode ? 'right-1 bg-on-primary-container translate-x-0' : 'left-1 bg-on-surface-variant'
                  }`} 
                />
              </button>
            </div>

            <div className="flex items-center justify-between py-4">
              <div className="flex flex-col pr-4">
                <span className="text-on-surface font-medium font-body-md">Activity & Sharing Alerts</span>
                <span className="text-on-surface-variant font-body-sm text-caption">Receive in-app alerts when collaborators share or modify files</span>
              </div>
              <button 
                type="button"
                role="switch"
                aria-checked={emailAlerts}
                onClick={toggleEmailAlerts}
                aria-label="Toggle activity and sharing alerts"
                className={`w-12 h-6 rounded-full relative cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0 ${
                  emailAlerts ? 'bg-primary-container' : 'bg-surface-container-highest'
                }`}
              >
                <div 
                  className={`absolute top-1 w-4 h-4 rounded-full transition-transform duration-200 ${
                    emailAlerts ? 'right-1 bg-on-primary-container translate-x-0' : 'left-1 bg-on-surface-variant'
                  }`} 
                />
              </button>
            </div>

            <div className="flex items-center justify-between py-4">
              <div className="flex flex-col pr-4">
                <span className="text-on-surface font-medium font-body-md">Background Upload Sync</span>
                <span className="text-on-surface-variant font-body-sm text-caption">Automatically process file queues in background worker threads</span>
              </div>
              <button 
                type="button"
                role="switch"
                aria-checked={autoSync}
                onClick={toggleAutoSync}
                aria-label="Toggle background upload sync"
                className={`w-12 h-6 rounded-full relative cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0 ${
                  autoSync ? 'bg-primary-container' : 'bg-surface-container-highest'
                }`}
              >
                <div 
                  className={`absolute top-1 w-4 h-4 rounded-full transition-transform duration-200 ${
                    autoSync ? 'right-1 bg-on-primary-container translate-x-0' : 'left-1 bg-on-surface-variant'
                  }`} 
                />
              </button>
            </div>
          </div>
        </div>

        {/* Vault Engine & Security */}
        <div className="bg-surface-container-low rounded-2xl p-6 sm:p-8 shadow-sm border border-border-subtle/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-success/10 text-success flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">verified_user</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-body-md text-on-surface font-semibold">Security & Storage Engine</h3>
              <p className="font-body-sm text-caption text-on-surface-variant">CloudVault Local Encrypted Storage · MongoDB Active</p>
            </div>
          </div>
          <span className="font-label-mono text-caption text-on-surface-variant px-3 py-1 rounded-lg bg-surface-container border border-border-subtle/40">
            System: Optimal
          </span>
        </div>
      </div>
    </div>
  );
}
