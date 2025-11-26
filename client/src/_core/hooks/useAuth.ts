import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { TRPCClientError } from "@trpc/client";
import { useCallback, useEffect, useMemo } from "react";

type UseAuthOptions = {
  redirectOnUnauthenticated?: boolean;
  redirectPath?: string;
};

export function useAuth(options?: UseAuthOptions) {
  const { redirectOnUnauthenticated = false, redirectPath = getLoginUrl() } =
    options ?? {};
  const utils = trpc.useUtils();

  const meQuery = trpc.auth.me.useQuery(undefined, {
    retry: 2, // Retry twice in case of network issues
    refetchOnWindowFocus: false,
    staleTime: 0, // Always consider data stale to refetch after login
    refetchOnMount: true, // Always refetch on mount to ensure fresh data
  });

  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: () => {
      utils.auth.me.setData(undefined, null);
    },
  });

  const logout = useCallback(async () => {
    // Redirect immediately to prevent any page from rendering
    if (typeof window !== "undefined") {
      window.location.replace(getLoginUrl());
      return; // Exit immediately to prevent any further execution
    }
    
    try {
      await logoutMutation.mutateAsync();
    } catch (error: unknown) {
      if (
        error instanceof TRPCClientError &&
        error.data?.code === "UNAUTHORIZED"
      ) {
        return;
      }
      throw error;
    } finally {
      // Clear auth data
      utils.auth.me.setData(undefined, null);
      // Invalidate cache in background
      utils.auth.me.invalidate();
    }
  }, [logoutMutation, utils]);

  const state = useMemo(() => {
    localStorage.setItem(
      "manus-runtime-user-info",
      JSON.stringify(meQuery.data)
    );
    return {
      user: meQuery.data ?? null,
      loading: meQuery.isLoading || logoutMutation.isPending,
      error: meQuery.error ?? logoutMutation.error ?? null,
      isAuthenticated: Boolean(meQuery.data),
    };
  }, [
    meQuery.data,
    meQuery.error,
    meQuery.isLoading,
    logoutMutation.error,
    logoutMutation.isPending,
  ]);

  useEffect(() => {
    if (!redirectOnUnauthenticated) return;
    if (meQuery.isLoading || logoutMutation.isPending) return;
    if (state.user) {
      console.log("[useAuth] User authenticated, no redirect needed");
      return;
    }
    if (typeof window === "undefined") return;
    if (window.location.pathname === redirectPath) return;

    // Add a delay to avoid redirecting too quickly after login
    // This gives time for the cookie to be set and the auth query to succeed
    console.log("[useAuth] User not authenticated, will redirect to login after delay");
    const timeoutId = setTimeout(() => {
      // Double-check that user is still not authenticated before redirecting
      if (!state.user && !meQuery.isLoading) {
        console.log("[useAuth] Redirecting to login:", redirectPath);
        window.location.href = redirectPath;
      } else if (state.user) {
        console.log("[useAuth] User authenticated during delay, canceling redirect");
      }
    }, 1000); // Increased delay to 1 second

    return () => clearTimeout(timeoutId);
  }, [
    redirectOnUnauthenticated,
    redirectPath,
    logoutMutation.isPending,
    meQuery.isLoading,
    state.user,
  ]);

  return {
    ...state,
    refresh: () => meQuery.refetch(),
    logout,
  };
}
