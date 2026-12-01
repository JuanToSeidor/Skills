'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Button } from 'caralstable';
import { getWorkspaceSlug, fetchWorkspaceBySlug, Workspace } from '@/lib/tenant';
import { WorkspaceTheme } from '@/components/WorkspaceTheme';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const router = useRouter();
  const { login } = useAuth();

  useEffect(() => {
    const loadWorkspace = async () => {
      // /w/<slug> (or the workspace subdomain) shows that workspace's branding.
      const slug = getWorkspaceSlug();
      if (slug) {
        const ws = await fetchWorkspaceBySlug(slug);
        if (ws) {
          setWorkspace(ws);
        }
      }
    };
    loadWorkspace();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    try {
      await login(email, password);
      router.push('/campus');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Login failed. Please try again.';
      setErrorMessage(message);
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (

    <div className='flex h-screen w-screen'>
      {/* Colors of the workspace being signed into, before signing in. */}
      <WorkspaceTheme colors={workspace} />
      <div
        className='bg-cover bg-center w-1/2 h-full'
        style={{
          backgroundImage: workspace?.banner?.url 
            ? `url(${workspace.banner.url})` 
            : `url(/img/login-illustration.png)`
        }}
      >

      </div>
      <div className='w-1/2 flex-1 flex flex-col gap-4 items-center justify-center p-8'>
        <div className="w-full max-w-md space-y-12">
          {/* Logo */}

          {workspace?.logo?.url ? (
            <img src={workspace.logo.url} className='mb-6 max-h-16 object-contain' alt={workspace.nombre} />
          ) : (
            <img src="/img/Logo.png" className='mb-6' alt="Logo Skills" />
          )}

          <div className="space-y-3 mb-6">
            <h1 className="text-5xl font-extrabold text-[#242528] tracking-tight">
              {workspace ? `Log in to ${workspace.nombre}` : 'Log in'}
            </h1>
            <p className="text-[#64748b] font-medium text-lg">
              To login you need an account <span className="text-info-main cursor-pointer hover:underline font-semibold transition-colors">Create one now</span>
            </p>
          </div>

          {errorMessage && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-8 pt-4">
            <div className="space-y-2.5">
              <label className="text-sm font-bold text-[#242528] ml-1">User or email</label>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="User or email"
                className="w-full px-5 py-4 bg-white border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-[#0191FF] transition-all text-[#242528] placeholder:text-[#94A3B8]"
                required
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2.5">
              <label className="text-sm font-bold text-[#242528] ml-1">Password</label>
              <div className="relative group">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full px-5 py-4 bg-white border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-[#0191FF] transition-all text-[#242528] placeholder:text-[#94A3B8]"
                  required
                  disabled={isLoading}
                />

              </div>
            </div>

            <div className="flex justify-end mt-4">
              <span className="text-sm font-semibold text-info-main cursor-pointer hover:text-blue-700 transition-colors">forget your account</span>
            </div>

            <div className="flex justify-end mt-4">
              <Button
                type="submit"
                variant="info"
                className="px-12 py-4 h-auto text-lg font-bold shadow-[0_10px_20px_-5px_rgba(1,145,255,0.4)]"
                isLoading={isLoading}
              >
                Log in
              </Button>
            </div>
          </form>

          <div className="mt-4 flex flex-col items-center gap-8">
            <p className="text-sm text-[#94A3B8] font-medium">
              If you continue on the site you accept <span className="text-info-main cursor-pointer hover:underline font-bold transition-all">Privacy Policy</span>
            </p>


            {workspace?.logo?.url ? (
              <img src={workspace.logo.url} className='max-h-8 object-contain' alt={workspace.nombre} />
            ) : (
              <img src="/img/logologin.png" alt="Seidor Analytics" />
            )}

          </div>
        </div>
      </div>

    </div>



  );
}
