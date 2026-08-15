import { useQuery, useConvexAuth as useConvexAuthState } from "convex/react";
import { api } from "@/convex/_generated/api";
import { authClient } from "@/lib/auth-client";

export function useCurrentSeller() {
  // Use Convex's OWN auth state, not better-auth's session.
  //
  // better-auth's session becomes ready BEFORE ConvexBetterAuthProvider has handed
  // the token to the Convex client. During that window getCurrentSellerProfile runs
  // unauthenticated and returns `null` (see getAuthenticatedSeller in convex/auth.ts),
  // which is indistinguishable from "this user has no seller record" — and bounced
  // real, logged-in sellers to /onboarding on reload.
  const { isAuthenticated, isLoading: authLoading } = useConvexAuthState();
  const { data: session } = authClient.useSession();

  // Only run the query once Convex is authenticated; while unauthenticated it would
  // return null and falsely look like a missing seller.
  const seller = useQuery(
    api.sellers.getCurrentSellerProfile,
    isAuthenticated ? {} : "skip"
  );

  return {
    seller,
    session,
    // Loading while Convex auth resolves, or while the seller query is in flight.
    isLoading: authLoading || (isAuthenticated && seller === undefined),
    isAuthenticated,
  };
}

export function useConvexAuth() {
  return useConvexAuthState();
}
