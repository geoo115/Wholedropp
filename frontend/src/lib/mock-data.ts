// Mock Data has been migrated to the database.
// This file is deprecated and should not be used.
// All data should be fetched from the API.

export const MOCK_VENDORS: any[] = [];
export const MOCK_CATEGORIES: any[] = [];
export const MOCK_PRODUCTS: any[] = [];
export const MOCK_USERS: any[] = [];
export const getUserByEmail = (email: string) => null;
export const MOCK_USER_CREDIT = {};
export const MOCK_CART = { vendor_carts: [] };
export const MOCK_ORDERS: any[] = [];
export const MOCK_REFUNDS: any[] = [];
export const REFUND_REASONS: any[] = [];

export const formatGBP = (amount: number | undefined | null) => {
  if (amount === undefined || amount === null) return "£0.00";
  return amount.toLocaleString('en-GB', {
    style: 'currency',
    currency: 'GBP',
  });
};

export const getProductById = (id: number) => undefined;
export const getVendorById = (id: number) => undefined;
export const getProductsByVendor = (vendorId: number) => [];
export const getProductsByCategory = (category: string) => [];
