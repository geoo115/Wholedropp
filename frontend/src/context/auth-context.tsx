"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api, User, AuthTokens } from "@/lib/api";
import { API_URL } from "@/lib/constants";
import { useRouter } from "next/navigation";

interface AuthContextType {
    user: User | null;
    loading: boolean;
    isAuthReady: boolean;
    loginWithEmail: (email: string, password: string) => Promise<{ success: boolean; error?: string; user?: User }>;
    registerWithEmail: (data: {
        email: string;
        password: string;
        business_name: string;
        owner_name?: string;
        phone: string;
        address?: string;
        role?: 'buyer' | 'seller';
        ref_vendor_id?: number;
    }) => Promise<{ success: boolean; error?: string; user?: User }>;
    logout: () => void;
    refreshUser: () => Promise<void>;
    isAdmin: boolean;
    isSeller: boolean;
    isBuyer: boolean;
}

const AuthContext = createContext<AuthContextType>({
    user: null,
    loading: true,
    isAuthReady: false,
    loginWithEmail: async () => ({ success: false }),
    registerWithEmail: async () => ({ success: false }),
    logout: () => { },
    refreshUser: async () => { },
    isAdmin: false,
    isSeller: false,
    isBuyer: false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [isAuthReady, setIsAuthReady] = useState(false);
    const router = useRouter();

    useEffect(() => {
        // Check for existing session
        const initAuth = async () => {
            try {
                // With cookie auth, we don't check localStorage for tokens. 
                // We just try to fetch the profile.
                console.log("initAuth: checking session via /me");
                const storedUser = localStorage.getItem("user");
                if (storedUser) {
                    // Optimistically set user from local storage while we verify
                    try {
                        setUser(JSON.parse(storedUser));
                    } catch (parseError) {
                        console.warn("Failed to parse stored user", parseError);
                        localStorage.removeItem("user");
                    }
                }

                // Validate session by fetching profile
                let response = await api.user.getProfile();

                // If generic user profile fails, check if we have stale localStorage
                if (!response.success && storedUser) {
                    console.log("initAuth: user profile failed, trying seller profile as fallback");
                    const vendorResp = await api.seller.getProfile();
                    if (vendorResp.success && vendorResp.data) {
                        response = {
                            success: true,
                            data: {
                                id: 0,
                                email: '',
                                role: 'seller',
                                business_name: vendorResp.data.name || '',
                                vendor_id: vendorResp.data.id,
                                phone: '',
                                created_at: '',
                                verification_status: 'approved',
                            } as any
                        };
                    } else {
                        // Both profile requests failed - likely no valid cookies
                        console.log("initAuth: No valid auth cookies found, clearing stale session");
                        handleLogout();
                        return;
                    }
                } else if (!response.success) {
                    // Not logged in or invalid session
                    handleLogout();
                    return;
                }

                // If we succeeded
                if (response.success && response.data) {
                    // Augment vendor_id if missing for sellers
                    if ((response.data as any).role && ((response.data as any).role === 'seller' || (response.data as any).role === 'vendor') && !(response.data as any).vendor_id) {
                        try {
                            const vendorResp = await api.seller.getProfile();
                            if (vendorResp.success && vendorResp.data) {
                                (response.data as any).vendor_id = vendorResp.data.id;
                            }
                        } catch (err) {
                            console.warn('Could not fetch vendor profile to augment user data', err);
                        }
                    }

                    setUser(response.data);
                    localStorage.setItem("user", JSON.stringify(response.data));
                }
            } catch (e) {
                console.error("Failed to initialize auth", e);
                handleLogout();
            } finally {
                setLoading(false);
                setIsAuthReady(true);
            }
        };

        initAuth();
    }, []);

    const loginWithEmail = async (email: string, password: string) => {
        try {
            const response = await api.loginWithEmail(email, password);

            if (response.success && response.data) {
                const { user, tokens } = response.data;

                // Store tokens
                api.setTokens(tokens);

                // Store user
                localStorage.setItem("user", JSON.stringify(user));
                setUser(user);

                return { success: true, user };
            } else {
                return { success: false, error: response.error || "Login failed" };
            }
        } catch (error) {
            return { success: false, error: error instanceof Error ? error.message : "Network error" };
        }
    };

    const registerWithEmail = async (data: {
        email: string;
        password: string;
        business_name: string;
        owner_name?: string;
        phone: string;
        address?: string;
        role?: 'buyer' | 'seller';
        ref_vendor_id?: number;
    }) => {
        try {
            const response = await api.registerWithEmail(data);

            if (response.success && response.data) {
                const { user, tokens } = response.data;

                // Store tokens
                api.setTokens(tokens);

                // Store user
                localStorage.setItem("user", JSON.stringify(user));
                setUser(user);

                return { success: true, user };
            } else {
                return { success: false, error: response.error || "Registration failed" };
            }
        } catch (error) {
            return { success: false, error: error instanceof Error ? error.message : "Network error" };
        }
    };

    const handleLogout = () => {
        console.log("handleLogout: clearing user data");
        setUser(null);
        localStorage.removeItem("user");
        sessionStorage.clear();
    };

    const logout = async () => {
        try {
            // Call backend logout endpoint
            await fetch(`${API_URL}/auth/logout`, {
                method: 'POST',
                credentials: 'include',
            });
        } catch (error) {
            console.error("Logout API error:", error);
        } finally {
            // Always clear local state regardless of API success
            handleLogout();
            // Hard redirect to clear all state (use basePath)
            window.location.href = "/auth/login";
        }
    };

    const refreshUser = async () => {
        try {
            // Prefer generic user profile to maintain role and vendor_id
            let response = await api.user.getProfile();

            // If we got a user profile, try to ensure vendor_id is present for sellers
            if (response.success && response.data) {
                // If role indicates seller but vendor_id is missing, check seller profile
                if ((response.data as any).role && ((response.data as any).role === 'seller' || (response.data as any).role === 'vendor') && !(response.data as any).vendor_id) {
                    try {
                        const vendorResp = await api.seller.getProfile();
                        if (vendorResp.success && vendorResp.data && vendorResp.data.id) {
                            (response.data as any).vendor_id = vendorResp.data.id;
                            console.debug('refreshUser: attached vendor_id to user from seller profile', vendorResp.data.id);
                        }
                    } catch (err) {
                        console.warn('refreshUser: could not fetch seller profile to attach vendor_id', err);
                    }
                }
            } else {
                // Fallback to seller profile if user profile not available
                const vendorResp = await api.seller.getProfile();
                if (vendorResp.success && vendorResp.data) {
                    response = {
                        success: true,
                        data: {
                            id: 0,
                            email: '',
                            role: 'seller',
                            business_name: vendorResp.data.name || '',
                            vendor_id: vendorResp.data.id,
                            phone: '',
                            created_at: '',
                            verification_status: 'approved',
                        } as any
                    };
                }
            }

            if (response.success && response.data) {
                setUser(response.data);
                localStorage.setItem("user", JSON.stringify(response.data));
            }
        } catch (error) {
            console.error("Failed to refresh user", error);
        }
    };

    const isAdmin = Boolean(user?.is_admin === true);
    const isSeller = user?.role === 'seller' || (user?.role as string) === 'vendor';
    const isBuyer = user?.role === 'buyer' || (user?.role as string) === 'shop_owner';

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                isAuthReady,
                loginWithEmail,
                registerWithEmail,
                logout,
                refreshUser,
                isAdmin,
                isSeller,
                isBuyer,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);

// Helper hook to wait for auth to be ready
export function useAuthReady() {
    const { isAuthReady, user } = useAuth();
    return { isAuthReady, isAuthenticated: !!user };
}
