import React, { useState, useEffect, useCallback } from 'react';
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
  const [copiedLink, setCopiedLink] = useState(false);
  const [updatingShareId, setUpdatingShareId] = useState<string | null>(null);

  const fetchShares = useCallback(async () => {
    try {
      const res = await axios.get(`http://localhost:3000/api/shares/resource/${resourceType}/${resourceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShares(res.data);
    } catch (err: any) {
      if (err.response?.status === 404) {
        setError('You do not have permission to manage shares for this item.');
      } else {
        setError('Unable to retrieve current collaborators.');
      }
    }
  }, [resourceType, resourceId, token]);

  const handleClose = useCallback(() => {
    setEmail('');
    setError('');
    setPermission('viewer');
    setCopiedLink(false);
    onClose();
  }, [onClose]);

  useEffect(() => {
    let ignore = false;
    if (isOpen) {
      axios.get(`http://localhost:3000/api/shares/resource/${resourceType}/${resourceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      }).then(res => {
        if (!ignore) setShares(res.data);
      }).catch(err => {
        if (!ignore) {
          if (err.response?.status === 404) {
            setError('You do not have permission to manage shares for this item.');
          } else {
            setError('Unable to retrieve current collaborators.');
          }
        }
      });
    }
    return () => { ignore = true; };
  }, [isOpen, resourceType, resourceId, token]);

  // Keyboard navigation: Escape key closes modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  const handleShare = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const targetEmail = email.trim();
    if (!targetEmail) return;

    setLoading(true);
    setError('');
    try {
      await axios.post('http://localhost:3000/api/shares', {
        resourceType,
        resourceId,
        email: targetEmail,
        permission
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEmail('');
      await fetchShares();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to share resource');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePermission = async (shareId: string, newPermission: string) => {
    setUpdatingShareId(shareId);
    try {
      await axios.patch(`http://localhost:3000/api/shares/${shareId}`, {
        permission: newPermission
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchShares();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update collaborator permission');
    } finally {
      setUpdatingShareId(null);
    }
  };

  const handleRemoveAccess = async (shareId: string) => {
    try {
      await axios.delete(`http://localhost:3000/api/shares/${shareId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchShares();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to revoke access');
    }
  };

  const handleCopyLink = () => {
    const shareUrl = `${window.location.origin}/share/${resourceType}/${resourceId}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }).catch(() => {
      setError('Could not copy link to clipboard.');
    });
  };

  const getInitials = (name?: string, emailStr?: string) => {
    if (name && name.trim()) {
      const parts = name.trim().split(' ');
      if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      return name.slice(0, 2).toUpperCase();
    }
    if (emailStr) return emailStr.slice(0, 2).toUpperCase();
    return 'U';
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div 
        className="bg-surface-container-low rounded-2xl p-6 w-full max-w-lg shadow-2xl border border-surface-container-highest animate-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary-container/20 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">group_add</span>
            </div>
            <div className="min-w-0">
              <h3 id="share-modal-title" className="font-headline-md text-on-surface font-semibold truncate">
                Share "{resourceName}"
              </h3>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="font-label-mono text-[11px] text-primary uppercase bg-primary/10 border border-primary/20 px-2 py-0.5 rounded">
                  {resourceType}
                </span>
                <span className="font-body-sm text-caption text-on-surface-variant">
                  Manage access and collaborators
                </span>
              </div>
            </div>
          </div>
          <button 
            onClick={handleClose} 
            className="w-8 h-8 rounded-lg hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface flex items-center justify-center transition-colors shrink-0"
            aria-label="Close dialog"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Error notification banner */}
        {error && (
          <div className="flex items-center gap-2.5 bg-error/15 border border-error/30 text-error px-4 py-3 rounded-xl mb-5 text-body-sm animate-in fade-in duration-200">
            <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
            <span className="flex-1">{error}</span>
            <button onClick={() => setError('')} className="p-1 hover:bg-error/10 rounded">
              <span className="material-symbols-outlined text-[14px]">close</span>
            </button>
          </div>
        )}

        {/* Share Link Strip */}
        <div className="mb-5 bg-surface-container/60 border border-surface-container-highest p-3 rounded-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="material-symbols-outlined text-[18px] text-primary shrink-0">link</span>
            <span className="font-mono text-xs text-on-surface-variant truncate">
              {window.location.origin}/share/{resourceType}/{resourceId}
            </span>
          </div>
          <button 
            type="button"
            onClick={handleCopyLink}
            className={`px-3 py-1.5 rounded-lg text-body-sm font-medium flex items-center gap-1.5 transition-all shrink-0 ${
              copiedLink 
                ? 'bg-primary text-on-primary shadow-[0_0_10px_rgba(0,229,255,0.4)]' 
                : 'bg-surface-container-highest text-on-surface hover:bg-primary-container hover:text-on-primary-container'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {copiedLink ? 'check' : 'content_copy'}
            </span>
            <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
          </button>
        </div>

        {/* Add collaborator form */}
        <form onSubmit={handleShare} className="flex gap-2 mb-6">
          <input 
            type="email" 
            className="flex-1 bg-surface-container text-on-surface px-3.5 py-2.5 rounded-xl border border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all font-body-sm placeholder:text-on-surface-variant/60" 
            placeholder="Add collaborator by email..." 
            value={email} 
            onChange={e => setEmail(e.target.value)} 
          />
          <select 
            className="bg-surface-container text-on-surface px-3 py-2.5 rounded-xl border border-outline-variant focus:border-primary outline-none text-body-sm cursor-pointer"
            value={permission}
            onChange={e => setPermission(e.target.value)}
            aria-label="Role to grant"
          >
            <option value="viewer">Viewer</option>
            <option value="editor">Editor</option>
          </select>
          <button 
            type="submit"
            disabled={loading || !email.trim()}
            className="px-4 py-2.5 bg-primary text-on-primary hover:brightness-110 rounded-xl font-semibold text-body-sm transition-all shadow-[0_0_10px_rgba(0,229,255,0.25)] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 shrink-0"
          >
            {loading ? (
              <>
                <span className="material-symbols-outlined text-[16px] animate-spin">sync</span>
                <span>Adding...</span>
              </>
            ) : (
              <span>Share</span>
            )}
          </button>
        </form>

        {/* People with Access */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-headline-sm text-body-sm text-on-surface font-semibold">
              People with access
            </h4>
            <span className="font-label-mono text-caption text-on-surface-variant">
              {shares.length} {shares.length === 1 ? 'collaborator' : 'collaborators'}
            </span>
          </div>

          {shares.length === 0 ? (
            <div className="p-4 rounded-xl bg-surface-container/30 border border-dashed border-surface-container-highest text-center">
              <p className="text-on-surface-variant text-body-sm italic">
                Only you have access to this {resourceType}. Invite people above to collaborate.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2 max-h-56 overflow-y-auto pr-1">
              {shares.map(share => {
                const isUpdating = updatingShareId === share._id;
                return (
                  <div 
                    key={share._id} 
                    className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container/50 hover:bg-surface-container border border-surface-container-highest/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-8 h-8 rounded-lg bg-surface-container-high text-primary flex items-center justify-center font-bold text-xs shrink-0 border border-primary/20">
                        {getInitials(share.sharedWith?.name, share.sharedWith?.email)}
                      </div>
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="text-on-surface font-headline-sm text-body-sm truncate font-medium">
                          {share.sharedWith?.name || 'Collaborator'}
                        </span>
                        <span className="text-on-surface-variant text-caption truncate font-mono text-[11px]">
                          {share.sharedWith?.email}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 ml-2">
                      <select 
                        className="bg-surface-container-high text-on-surface text-caption px-2.5 py-1.5 rounded-lg border border-surface-container-highest outline-none cursor-pointer hover:border-primary/40 transition-colors"
                        value={share.permission}
                        disabled={isUpdating}
                        onChange={e => handleUpdatePermission(share._id, e.target.value)}
                        aria-label={`Permission for ${share.sharedWith?.email}`}
                      >
                        <option value="viewer">Viewer</option>
                        <option value="editor">Editor</option>
                      </select>
                      <button 
                        onClick={() => handleRemoveAccess(share._id)}
                        className="w-8 h-8 rounded-lg hover:bg-error/15 text-on-surface-variant hover:text-error flex items-center justify-center transition-colors"
                        title="Remove collaborator access"
                        aria-label={`Remove access for ${share.sharedWith?.email}`}
                      >
                        <span className="material-symbols-outlined text-[18px]">close</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Permission Information Strip */}
        <div className="p-3 bg-surface-container/40 rounded-xl border border-surface-container-highest text-on-surface-variant text-caption leading-relaxed flex items-center gap-2.5">
          <span className="material-symbols-outlined text-[18px] text-primary shrink-0">shield</span>
          <span>
            <strong>Editors</strong> can rename, delete, and modify items. <strong>Viewers</strong> are restricted to viewing and downloading.
          </span>
        </div>

        {/* Modal Actions */}
        <div className="flex justify-end mt-6 pt-4 border-t border-surface-container-highest">
          <button 
            onClick={handleClose} 
            className="px-5 py-2.5 bg-surface-container-high hover:bg-surface-container-highest text-on-surface rounded-xl font-semibold text-body-sm transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

