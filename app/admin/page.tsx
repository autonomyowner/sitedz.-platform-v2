'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useQuery, useConvexAuth } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { authClient } from '@/lib/auth-client'
import Button from '@/components/ui/Button'

export default function AdminLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSigningIn, setIsSigningIn] = useState(false)

  const { isLoading: authLoading, isAuthenticated } = useConvexAuth()
  const isAdmin = useQuery(api.admin.isAdmin, authLoading ? 'skip' : {})

  // Already signed in as an admin → straight to the dashboard
  useEffect(() => {
    if (isAdmin === true) {
      router.push('/admin/dashboard')
    }
  }, [isAdmin, router])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsSigningIn(true)
    const { error: signInError } = await authClient.signIn.email({ email, password })
    if (signInError) {
      setError(signInError.message || 'Invalid email or password')
      setIsSigningIn(false)
      return
    }
    // Session established — the isAdmin query re-runs and the effect above
    // redirects. If the account isn't an admin, the notice below shows instead.
    setIsSigningIn(false)
  }

  const handleGoogleSignIn = async () => {
    setError('')
    await authClient.signIn.social({
      provider: 'google',
      callbackURL: '/admin',
    })
  }

  const handleSignOut = async () => {
    await authClient.signOut()
  }

  const signedInAsNonAdmin = isAuthenticated && isAdmin === false

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 px-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Image
            src="/logo.png"
            alt="SiteDZ"
            width={80}
            height={80}
            className="h-20 w-auto mx-auto mb-4"
          />
          <h1 className="text-3xl font-bold text-slate-900" style={{ fontFamily: 'var(--font-outfit)' }}>
            Admin Panel
          </h1>
          <p className="text-slate-500 mt-2">SiteDZ Management Dashboard</p>
        </div>

        <div className="rounded-2xl p-8 bg-white border border-slate-200 shadow-sm">
          {signedInAsNonAdmin ? (
            <div className="space-y-6 text-center">
              <p className="text-slate-700">
                This account doesn&apos;t have admin access.
              </p>
              <Button variant="primary" className="w-full" onClick={handleSignOut}>
                Sign out and use another account
              </Button>
            </div>
          ) : (
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="w-full">
                <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-2" style={{ fontFamily: 'var(--font-outfit), sans-serif' }}>
                  Admin Email
                </label>
                <input
                  id="email"
                  type="email"
                  placeholder="Enter admin email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 transition-all duration-200 hover:border-slate-300 focus:border-[#0054A6] focus:ring-0 focus:outline-none"
                />
              </div>

              <div className="w-full">
                <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-2" style={{ fontFamily: 'var(--font-outfit), sans-serif' }}>
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 transition-all duration-200 hover:border-slate-300 focus:border-[#0054A6] focus:ring-0 focus:outline-none"
                />
              </div>

              {error && (
                <p className="text-red-600 text-sm font-medium">{error}</p>
              )}

              <Button type="submit" variant="primary" className="w-full" disabled={isSigningIn}>
                {isSigningIn ? 'Signing in...' : 'Access Admin Panel'}
              </Button>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 bg-white text-slate-700 font-medium hover:border-slate-300 transition-all duration-200"
              >
                Sign in with Google
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  )
}
