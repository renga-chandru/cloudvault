import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuthStore } from '../store/authStore';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  resourceId: string;
  resourceType: 'file' | 'folder';
  resourceName: string;
}

export default function ShareModal({ isOpen, onClose, resourceId, resourceType, resourceName }: ShareModalProps) {
  const { token } = useAuthStore();
  const [shares, setShares] = useState<any[]>([]);
  const [email, setEmail] = useState('');
  const [permission, setPermission] = useState('viewer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetchShares();
      setEmail('');
      setError('');
      setPermission('viewer');
    }
  }, [isOpen, resourceId]);

  const fetchShares = async () => {
    try {
      const res = await axios.get(`http://localhost:3000/api/shares/resource/${resourceType}/${resourceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShares(res.data);
    } catch (err: any) {
      if (err.response?.status === 404) {
         setError('You do not have permission to manage shares for this resource.');
      } else {
         setError('Failed to fetch shares.');
      }
    }
  };

  const handleShare = async () => {
    if (!email.trim()) return;
    setLoading(true);
    setError('');
    try {
      await axios.post('http://localhost:3000/api/shares', {
        resourceType,
        resourceId,
        email,
        permission
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEmail('');
      fetchShares();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to share');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePermission = async (shareId: string, newPermission: string) => {
    try {
      await axios.patch(`http://localhost:3000/api/shares/${shareId}`, {
        permission: newPermission
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchShares();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update permission');
    }
  };

  const handleRemoveAccess = async (shareId: string) => {
    try {
      await axios.delete(`http://localhost:3000/api/shares/${shareId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchShares();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to remove access');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm transition-opacity">
      <div className="bg-surface-container-low rounded-2xl p-6 w-full max-w-lg shadow-lg border border-surface-container-highest transform transition-all">
        <h3 className="font-headline-md text-on-surface mb-2">Share "{resourceName}"</h3>
        
        {error && <div className="bg-error-container text-on-error-container p-3 rounded-lg mb-4 text-sm">{error}</div>}

        <div className="flex gap-2 mb-6">
          <input 
            type="email" 
            className="flex-1 bg-surface-container text-on-surface p-3 rounded-xl border border-outline-variant focus:border-primary outline-none" 
            placeholder="Add people by email..." 
            value={email} 
            onChange={e => setEmail(e.target.value)} 
          />
          <select 
            className="bg-surface-container text-on-surface p-3 rounded-xl border border-outline-variant outline-none"
            value={permission}
            onChange={e => setPermission(e.target.value)}
          >
            <option value="viewer">Viewer</option>
            <option value="editor">Editor</option>
          </select>
          <button 
            onClick={handleShare} 
            disabled={loading}
            className="px-4 py-2 bg-primary-container text-on-primary-container hover:bg-primary rounded-xl font-semibold disabled:opacity-50"
          >
            {loading ? 'Adding...' : 'Share'}
          </button>
        </div>

        <div className="mb-4">
          <h4 className="font-body-md text-on-surface-variant mb-2">People with access</h4>
          {shares.length === 0 ? (
            <p className="text-on-surface-variant text-sm italic">Not shared with anyone yet.</p>
          ) : (
            <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-2">
              {shares.map(share => (
                <div key={share._id} className="flex items-center justify-between p-2 rounded-lg hover:bg-surface-container transition-colors">
                  <div className="flex flex-col">
                    <span className="text-on-surface font-body-sm">{share.sharedWith.name}</span>
                    <span className="text-on-surface-variant text-caption">{share.sharedWith.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <select 
                      className="bg-transparent text-on-surface-variant text-sm outline-none cursor-pointer"
                      value={share.permission}
                      onChange={e => handleUpdatePermission(share._id, e.target.value)}
                    >
                      <option value="viewer">Viewer</option>
                      <option value="editor">Editor</option>
                    </select>
                    <button 
                      onClick={() => handleRemoveAccess(share._id)}
                      className="p-1 rounded hover:bg-surface-container-high text-on-surface-variant hover:text-error"
                      title="Remove access"
                    >
                      <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-surface-container-highest">
          <button onClick={onClose} className="px-4 py-2 bg-primary-container text-on-primary-container hover:bg-primary rounded-xl font-semibold">Done</button>
        </div>
      </div>
    </div>
  );
}
