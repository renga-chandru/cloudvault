import React from 'react';
import { useAuthStore } from '../store/authStore';

export default function Settings() {
  const { user } = useAuthStore();

  return (
    <div className="min-h-full transition-colors duration-300">
      <div className="flex items-center justify-between gap-space-md p-2 mb-6">
        <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight animate-in slide-in-from-left-4 duration-500">Settings</h1>
      </div>

      <div className="mx-2 mt-4 max-w-4xl flex flex-col gap-6 animate-in fade-in duration-300">
        <div className="bg-surface-container-low rounded-2xl p-space-xl shadow-lg border border-surface-container-highest">
          <h2 className="font-headline-md text-on-surface mb-6">Account Profile</h2>
          
          <div className="flex items-center gap-6 mb-8">
            <div className="w-24 h-24 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-headline-xl text-3xl">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="flex flex-col">
              <span className="text-on-surface font-headline-md">{user?.name}</span>
              <span className="text-on-surface-variant">{user?.email}</span>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-on-surface-variant text-sm mb-1">Full Name</label>
              <input type="text" className="w-full max-w-md bg-surface-container text-on-surface p-3 rounded-xl border border-outline-variant focus:border-primary outline-none transition-colors" value={user?.name || ''} readOnly />
            </div>
            <div>
              <label className="block text-on-surface-variant text-sm mb-1">Email Address</label>
              <input type="email" className="w-full max-w-md bg-surface-container text-on-surface p-3 rounded-xl border border-outline-variant focus:border-primary outline-none transition-colors" value={user?.email || ''} readOnly />
            </div>
          </div>
        </div>

        <div className="bg-surface-container-low rounded-2xl p-space-xl shadow-lg border border-surface-container-highest">
          <h2 className="font-headline-md text-on-surface mb-6">Application Settings</h2>
          
          <div className="flex items-center justify-between py-4 border-b border-surface-container-highest">
            <div className="flex flex-col">
              <span className="text-on-surface font-medium">Dark Mode</span>
              <span className="text-on-surface-variant text-sm">Use the dark cosmic theme</span>
            </div>
            <div className="w-12 h-6 bg-primary rounded-full relative cursor-pointer">
              <div className="absolute right-1 top-1 w-4 h-4 bg-on-primary rounded-full"></div>
            </div>
          </div>

          <div className="flex items-center justify-between py-4 border-b border-surface-container-highest">
            <div className="flex flex-col">
              <span className="text-on-surface font-medium">Email Notifications</span>
              <span className="text-on-surface-variant text-sm">Receive alerts for shared files</span>
            </div>
            <div className="w-12 h-6 bg-surface-container-highest rounded-full relative cursor-pointer">
              <div className="absolute left-1 top-1 w-4 h-4 bg-on-surface-variant rounded-full"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
