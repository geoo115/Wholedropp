export interface DriverLocation {
    user_id: number;
    latitude: number;
    longitude: number;
    updated_at: string; // ISO string
    user?: {
        first_name: string;
        last_name: string;
        email: string;
        phone: string;
    }
}
