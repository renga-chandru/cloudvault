import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const WEAK_PASSWORDS = ['123456', '12345678', '12345', 'password', 'password123', 'qwerty'];

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login, isAuthenticated, checkAuth } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    checkAuth();
    if (isAuthenticated) navigate('/');
  }, [isAuthenticated, navigate, checkAuth]);

  const passwordChecks = useMemo(() => {
    const hasMinLength = password.length >= 8;
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecial = /[^A-Za-z0-9]/.test(password);
    const isNotWeak = password.length > 0 && !WEAK_PASSWORDS.includes(password.toLowerCase());
    
    // Check sequential/repeated patterns like 111111 or abcdef
    const hasRepeated = /(.)\1{4,}/.test(password);
    const isStrong = hasMinLength && hasUpper && hasLower && hasNumber && hasSpecial && isNotWeak && !hasRepeated;

    return {
      hasMinLength,
      hasUpper,
      hasLower,
      hasNumber,
      hasSpecial,
      isNotWeak: isNotWeak && !hasRepeated,
      isStrong
    };
  }, [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    if (!passwordChecks.isStrong) {
      setError('Please choose a stronger password that meets all requirements.');
      setIsLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      setIsLoading(false);
      return;
    }
    
    try {
      const res = await axios.post('http://localhost:3000/api/auth/register', { name, email, password });
      login(res.data.user, res.data.token);
      navigate('/');
    } catch (err: any) {
      if (err.response?.data?.errors) {
        setError(err.response.data.errors.map((e: any) => e.msg).join(', '));
      } else {
        setError(err.response?.data?.message || 'Failed to register');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const renderCheckItem = (satisfied: boolean, text: string) => (
    <div className={`flex items-center gap-2 text-body-sm transition-colors ${satisfied ? 'text-primary' : 'text-on-surface-variant'}`}>
      <span className="material-symbols-outlined text-[16px]">{satisfied ? 'check' : 'radio_button_unchecked'}</span>
      <span>{text}</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-space-md">
      <div className="w-full max-w-md bg-surface-container-low rounded-2xl p-space-xl shadow-lg border border-surface-container-highest mt-8 mb-8">
        <div className="flex flex-col items-center mb-space-lg">
          <img src="/assets/logo.svg" alt="CloudVault Logo" className="w-16 h-16 mb-4" />
          <h1 className="font-headline-xl text-headline-lg text-on-surface">Create account</h1>
          <p className="font-body-md text-on-surface-variant mt-2">Join CloudVault and secure your data</p>
        </div>

        {error && (
          <div className="bg-error-container/20 border border-error/50 text-error p-3 rounded-lg mb-4 text-body-sm font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-space-md">
          <div className="flex flex-col gap-1.5">
            <label className="font-label-mono text-caption text-on-surface-variant">FULL NAME</label>
            <input 
              type="text" 
              required
              className="w-full bg-surface-container text-on-surface font-body-md px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-container transition-all placeholder:text-surface-variant"
              placeholder="Renga Chandru"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label-mono text-caption text-on-surface-variant">EMAIL ADDRESS</label>
            <input 
              type="email" 
              required
              className="w-full bg-surface-container text-on-surface font-body-md px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-container transition-all placeholder:text-surface-variant"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label-mono text-caption text-on-surface-variant">PASSWORD</label>
            <input 
              type="password"
              required
              className="w-full bg-surface-container text-on-surface font-body-md px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-container transition-all placeholder:text-surface-variant"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {password.length > 0 && (
              <div className="mt-2 p-3 bg-surface-container rounded-xl border border-surface-container-highest animate-in fade-in slide-in-from-top-1">
                <p className="font-label-mono text-caption text-on-surface mb-2">Password requirements</p>
                <div className="flex flex-col gap-1.5">
                  {renderCheckItem(passwordChecks.hasMinLength, 'At least 8 characters')}
                  {renderCheckItem(passwordChecks.hasUpper, 'One uppercase letter')}
                  {renderCheckItem(passwordChecks.hasLower, 'One lowercase letter')}
                  {renderCheckItem(passwordChecks.hasNumber, 'One number')}
                  {renderCheckItem(passwordChecks.hasSpecial, 'One special character')}
                  {renderCheckItem(passwordChecks.isNotWeak, 'Not a common/weak password')}
                </div>
                
                {passwordChecks.isStrong && (
                  <div className="mt-3 flex items-center gap-2 text-primary font-headline-sm text-body-sm animate-in fade-in zoom-in">
                    <span className="material-symbols-outlined text-[18px]">verified</span>
                    <span>Strong password</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label-mono text-caption text-on-surface-variant">CONFIRM PASSWORD</label>
            <input 
              type="password"
              required
              className="w-full bg-surface-container text-on-surface font-body-md px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-container transition-all placeholder:text-surface-variant"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          <button 
            type="submit" 
            disabled={isLoading || (password.length > 0 && !passwordChecks.isStrong)}
            className="w-full bg-primary-container hover:bg-primary text-on-primary-container font-headline-sm font-bold py-3 rounded-xl mt-2 transition-all shadow-[0_0_15px_rgba(0,229,255,0.15)] hover:shadow-[0_0_20px_rgba(0,229,255,0.3)] disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center h-12"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-on-primary-container/30 border-t-on-primary-container rounded-full animate-spin"></div>
            ) : (
              "Sign up"
            )}
          </button>
        </form>

        <div className="mt-space-lg text-center font-body-sm text-on-surface-variant">
          Already have an account? <Link to="/login" className="text-primary hover:text-primary-fixed font-semibold transition-colors">Log in</Link>
        </div>
      </div>
    </div>
  );
}
