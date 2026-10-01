"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";


// Server-side API URL - use internal Docker network URL or localhost for development
const API_URL = process.env.API_URL || "http://localhost:8080";

// Helper to get auth token from cookies
async function getAuthToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get("auth_token")?.value;
}

// Helper to make authenticated requests
async function fetchAPI<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ success: boolean; data?: T; error?: string }> {
  const token = await getAuthToken();

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
      cache: "no-store",
    });

    const data = await response.json();
    return data;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Network error",
    };
  }
}

// Auth Actions
export async function requestOTP(formData: FormData) {
  const phone = formData.get("phone") as string;

  if (!phone) {
    return { success: false, error: "Phone number required" };
  }

  const result = await fetchAPI<{ message: string; code?: string }>(
    "/api/v1/auth/request-otp",
    {
      method: "POST",
      body: JSON.stringify({ phone }),
    }
  );

  return result;
}

export async function verifyOTP(formData: FormData) {
  const phone = formData.get("phone") as string;
  const code = formData.get("code") as string;

  if (!phone || !code) {
    return { success: false, error: "Phone and code required" };
  }

  const result = await fetchAPI<{
    token: string;
    user: { id: number; business_name: string };
    is_new_user: boolean;
  }>("/api/v1/auth/verify-otp", {
    method: "POST",
    body: JSON.stringify({ phone, code }),
  });

  if (result.success && result.data?.token) {
    // Set auth cookie
    const cookieStore = await cookies();
    cookieStore.set("auth_token", result.data.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    // Redirect based on user status
    if (result.data.is_new_user) {
      redirect("/auth/register/complete");
    } else {
      redirect("/shop");
    }
  }

  return result;
}

export async function completeRegistration(formData: FormData) {
  const business_name = formData.get("business_name") as string;
  const owner_name = formData.get("owner_name") as string;
  const email = formData.get("email") as string;
  const address = formData.get("address") as string;

  if (!business_name) {
    return { success: false, error: "Business name required" };
  }

  const result = await fetchAPI("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify({ business_name, owner_name, email, address }),
  });

  if (result.success) {
    redirect("/shop");
  }

  return result;
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete("auth_token");
  redirect("/");
}

// Order Actions
export async function createOrder(formData: FormData) {
  const itemsJson = formData.get("items") as string;
  const delivery_address = formData.get("delivery_address") as string;
  const delivery_notes = formData.get("delivery_notes") as string;
  const payment_method = (formData.get("payment_method") as string) || "credit_line";

  let items;
  try {
    items = JSON.parse(itemsJson);
  } catch {
    return { success: false, error: "Invalid items data" };
  }

  if (!items || items.length === 0) {
    return { success: false, error: "At least one item required" };
  }

  const result = await fetchAPI("/api/v1/orders", {
    method: "POST",
    body: JSON.stringify({
      items,
      delivery_address,
      delivery_notes,
      payment_method,
    }),
  });

  if (result.success) {
    redirect("/shop/orders");
  }

  return result;
}

export async function cancelOrder(orderId: number) {
  const result = await fetchAPI(`/api/v1/orders/${orderId}`, {
    method: "DELETE",
  });

  return result;
}

// Data fetching actions (for use in Server Components)
export async function getProducts(category?: string) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  params.set("page_size", "50");

  const res: any = await fetchAPI(`/api/v1/products?${params}`);
  return res;
}

export async function getProduct(id: number) {
  const res: any = await fetchAPI(`/api/v1/products/${id}`);
  return res;
}

export async function getCategories() {
  const res = await fetchAPI<{ id: number; name: string; description?: string }[]>("/api/v1/categories");
  return res;
}

interface Cycle {
  id: number;
  name: string;
  status: string;
  opens_at: string;
  closes_at: string;
  delivery_date?: string;
  total_orders?: number;
  total_revenue?: number;
}

interface ProductProgress {
  product_id: number;
  product_name: string;
  min_qty: number;
  current_qty: number;
  progress_pct: number;
  deal_unlocked: boolean;
}

interface CycleProgress {
  cycle_id: number;
  cycle_name: string;
  closes_at: string;
  total_orders: number;
  total_value: number;
  product_status: ProductProgress[];
}

export async function getCurrentCycle() {
  const res = await fetchAPI<Cycle>("/api/v1/cycles/current");
  if (!res.success) {
    // Cycles are deprecated in the new marketplace model
    return { success: false, error: "Cycles feature deprecated" };
  }
  return res;
}

export async function getCycleProgress(cycleId: number) {
  const res = await fetchAPI<CycleProgress>(`/api/v1/cycles/${cycleId}/progress`);
  if (!res.success) {
    // Cycles are deprecated in the new marketplace model
    return { success: false, error: "Cycles feature deprecated" };
  }
  return res;
}

export async function getMyOrders() {
  return fetchAPI("/api/v1/orders");
}

export async function getOrder(id: number) {
  return fetchAPI(`/api/v1/orders/${id}`);
}

export async function getProfile() {
  return fetchAPI("/api/v1/me");
}
