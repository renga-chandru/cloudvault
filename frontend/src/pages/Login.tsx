import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuthStore } from '../store/authStore';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login, isAuthenticated, checkAuth } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    checkAuth();
    if (isAuthenticated) navigate('/');
  }, [isAuthenticated, navigate, checkAuth]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    try {
      const res = await axios.post('http://localhost:3000/api/auth/login', { email, password });
      login(res.data.user, res.data.token);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to login');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-space-md">
      <div className="w-full max-w-md bg-surface-container-low rounded-2xl p-space-xl shadow-lg border border-surface-container-highest">
        <div className="flex flex-col items-center mb-space-lg">
          <img src="/assets/logo.svg" alt="CloudVault Logo" className="w-16 h-16 mb-4" />
          <h1 className="font-headline-xl text-headline-lg text-on-surface">Welcome back</h1>
          <p className="font-body-md text-on-surface-variant mt-2">Log in to your CloudVault workspace</p>
        </div>

        {error && (
          <div className="bg-error-container/20 border border-error/50 text-error p-3 rounded-lg mb-4 text-body-sm font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-space-md">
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
            <div className="flex justify-between items-center">
              <label className="font-label-mono text-caption text-on-surface-variant">PASSWORD</label>
            </div>
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"}
                required
                className="w-full bg-surface-container text-on-surface font-body-md px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-container transition-all placeholder:text-surface-variant"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button 
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface transition-colors"
                onClick={() => setShowPassword(!showPassword)}
              >
                <span className="material-symbols-outlined text-[20px]">{showPassword ? 'visibility_off' : 'visibility'}</span>
              </button>
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-primary-container hover:bg-primary text-on-primary-container font-headline-sm font-bold py-3 rounded-xl mt-2 transition-all shadow-[0_0_15px_rgba(0,229,255,0.15)] hover:shadow-[0_0_20px_rgba(0,229,255,0.3)] disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center h-12"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-on-primary-container/30 border-t-on-primary-container rounded-full animate-spin"></div>
            ) : (
              "Log in"
            )}
          </button>
        </form>

        <div className="mt-space-lg text-center font-body-sm text-on-surface-variant">
          Don't have an account? <Link to="/register" className="text-primary hover:text-primary-fixed font-semibold transition-colors">Sign up</Link>
        </div>
      </div>
    </div>
  );
}
