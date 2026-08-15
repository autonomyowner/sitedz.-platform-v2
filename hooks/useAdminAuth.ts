'use client'

import { useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useConvexAuth } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { authClient } from '@/lib/auth-client'

/**
 * Shared admin auth gate. Admin access is the current better-auth session
 * whose email is in the ADMIN_EMAILS Convex env var (checked server-side by
 * api.admin.isAdmin). Redirects to the /admin login when not an admin.
 */
export function useAdminAuth() {
  const router = useRouter()
  const { isLoading: authLoading } = useConvexAuth()
  const isAdminResult = useQuery(api.admin.isAdmin, authLoading ? 'skip' : {})

  const isLoading = authLoading || isAdminResult === undefined
  const isAdmin = isAdminResult === true

  useEffect(() => {
    if (!isLoading && !isAdmin) {
      router.push('/admin')
    }
  }, [isLoading, isAdmin, router])

  const logout = useCallback(async () => {
    await authClient.signOut()
    router.push('/admin')
  }, [router])

  return { isAdmin, isLoading, logout }
}
