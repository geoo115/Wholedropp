import { getProfile } from "@/lib/actions";
import { User, Building, Phone, Mail, MapPin, Shield } from "lucide-react";

export const dynamic = 'force-dynamic';

interface UserProfile {
  id: number;
  business_name: string;
  owner_name?: string;
  email?: string;
  phone: string;
  address?: string;
  verification_status: string;
}

export default async function ProfilePage() {
  const profileRes = await getProfile();
  const profile = profileRes.data as UserProfile | undefined;

  const getVerificationBadge = (status: string) => {
    switch (status) {
      case "verified":
        return <span className="badge-success">Verified</span>;
      case "pending":
        return <span className="badge-warning">Pending Verification</span>;
      case "rejected":
        return <span className="badge-danger">Rejected</span>;
      default:
        return <span className="badge-primary">{status}</span>;
    }
  };

  return (
    <div className="p-6 pb-24 lg:pb-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <User className="h-6 w-6 text-primary-600" />
          <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
        </div>

        {profile ? (
          <div className="space-y-6">
            {/* Business Info */}
            <div className="card">
              <div className="p-4 border-b flex items-center justify-between">
                <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                  <Building className="h-5 w-5" />
                  Business Information
                </h2>
                {getVerificationBadge(profile.verification_status)}
              </div>
              <div className="p-4 space-y-4">
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                    Business Name
                  </label>
                  <p className="text-gray-900 font-medium mt-1">
                    {profile.business_name || "Not set"}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                    Owner Name
                  </label>
                  <p className="text-gray-900 mt-1">
                    {profile.owner_name || "Not set"}
                  </p>
                </div>
              </div>
            </div>

            {/* Contact Info */}
            <div className="card">
              <div className="p-4 border-b">
                <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                  <Phone className="h-5 w-5" />
                  Contact Information
                </h2>
              </div>
              <div className="p-4 space-y-4">
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 text-gray-400" />
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                      Phone
                    </label>
                    <p className="text-gray-900">{profile.phone}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-gray-400" />
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                      Email
                    </label>
                    <p className="text-gray-900">{profile.email || "Not set"}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-gray-400 mt-1" />
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                      Address
                    </label>
                    <p className="text-gray-900">{profile.address || "Not set"}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Verification Status */}
            {profile.verification_status === "pending" && (
              <div className="card bg-warning-50 border-warning-500 p-4">
                <div className="flex items-start gap-3">
                  <Shield className="h-5 w-5 text-warning-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-warning-600">Verification Pending</p>
                    <p className="text-sm text-warning-600/80 mt-1">
                      We're reviewing your account. You can still place orders, but some features may be limited until verification is complete.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="card p-12 text-center">
            <p className="text-gray-500">Unable to load profile</p>
          </div>
        )}
      </div>
    </div>
  );
}
