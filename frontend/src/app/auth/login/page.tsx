"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Lock, Eye, EyeOff, ArrowRight, Check, Star } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth-context";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginWithEmail } = useAuth();
  const redirectTo = searchParams.get("redirect") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setErrorMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setLoading(true);

    try {
      const result = await loginWithEmail(email, password);
      if (result.success && result.user) {
        const role = result.user.role;
        if (role === "admin") {
          router.push("/admin");
        } else if (role === "seller" || role === "vendor") {
          router.push("/seller/dashboard");
        } else if (role === "driver") {
          router.push("/driver/dashboard");
        } else {
          router.push(redirectTo === "/" ? "/dashboard" : redirectTo);
        }
      } else {
        setErrorMessage(result.error || "Invalid email or password");
      }
    } catch (err) {
      setErrorMessage("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900 lg:bg-slate-50 lg:dark:bg-slate-950 flex">
      {/* Left Side - Form */}
      <div className="flex-1 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-20 xl:px-24 bg-white dark:bg-slate-900 animate-slide-in-left shadow-2xl z-10">
        <div className="mx-auto w-full max-w-sm lg:w-96">
          <Link href="/" className="inline-block mb-10 group transition-transform hover:scale-105">
            <Logo />
          </Link>

          <div className="mb-8">
            <h1 className="text-3xl font-bold font-display text-slate-900 dark:text-white tracking-tight">Welcome back</h1>
            <p className="mt-2 text-slate-500 dark:text-slate-400">
              Sign in to manage your orders, invoices, and <span className="font-semibold text-primary-600 dark:text-primary-400">deliveries</span>.
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-danger-50 dark:bg-danger-900/20 border border-danger-100 dark:border-danger-900 text-danger-700 dark:text-danger-400 text-sm flex items-start gap-3 animate-fade-in-up">
              <div className="w-1.5 h-1.5 rounded-full bg-danger-500 mt-2 flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="Email address"
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-5 w-5" />}
              required
              autoFocus
              className="h-12" // Premium input height
            />

            <div className="space-y-1">
              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  leftIcon={<Lock className="h-5 w-5" />}
                  required
                  className="h-12 pr-10" // Premium input height + pad for eye
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-[38px] text-slate-400 hover:text-slate-600 transition-colors p-1"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-3 cursor-pointer group select-none">
                <input type="checkbox" className="checkbox-premium" />
                <span className="text-sm text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-200 transition-colors font-medium">Remember me</span>
              </label>
              <Link href="/auth/forgot-password" className="text-sm font-semibold text-primary-600 hover:text-primary-700 transition-colors">
                Forgot password?
              </Link>
            </div>

            <Button type="submit" loading={loading} className="w-full font-bold h-12 text-base shadow-lg shadow-primary-900/20 btn-premium" shine>
              Sign in
              <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Button>
          </form>

          <div className="my-8 flex items-center">
            <div className="flex-1 border-t border-slate-100 dark:border-slate-800"></div>
            <span className="px-4 text-xs font-semibold text-slate-400 uppercase tracking-widest">or continue with</span>
            <div className="flex-1 border-t border-slate-100 dark:border-slate-800"></div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button className="btn-social group">
              <svg className="h-5 w-5 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.04-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Google
            </button>
            <button className="btn-social group">
              <svg className="h-5 w-5 fill-current group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                <path d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.17 6.839 9.49.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.342-3.369-1.342-.454-1.155-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0112 6.836c.85.004 1.705.114 2.504.336 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.167 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
              </svg>
              GitHub
            </button>
          </div>

          <p className="mt-8 text-center text-sm text-slate-500">
            Don't have an account?{" "}
            <Link href="/auth/register" className="font-bold text-primary-600 hover:text-primary-700 hover:underline transition-colors">
              Join for free
            </Link>
          </p>
        </div>
      </div>

      {/* Right Side - Visuals */}
      <div className="hidden lg:flex lg:flex-1 relative bg-slate-50 dark:bg-slate-950 overflow-hidden flex-col justify-center px-16 xl:px-24 border-l border-slate-200 dark:border-slate-800">
        {/* Animated Background */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute top-[-20%] right-[-10%] w-[800px] h-[800px] bg-primary-100/50 rounded-full blur-[120px] animate-blob" />
          <div className="absolute bottom-[-20%] left-[-10%] w-[600px] h-[600px] bg-cyan-100/50 rounded-full blur-[120px] animate-blob animation-delay-2000" />
          <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-[0.03]"></div>
        </div>

        <div className="relative z-10 max-w-xl">
          <div className="animate-fade-in-up">
            <h2 className="text-4xl xl:text-5xl font-bold font-display leading-tight mb-8 text-slate-900 dark:text-white">
              Unlock the future of <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-cyan-500">
                B2B Commerce
              </span>
            </h2>
            <div className="space-y-6 mb-12">
              {[
                "Access 10,000+ products from verified suppliers",
                "Free next-day delivery on orders over £100",
                "Save 15-30% compared to retail prices",
                "Automated procurement & VAT invoicing",
              ].map((text, i) => (
                <div key={i} className="flex items-center gap-4 group">
                  <div className="w-6 h-6 rounded-full bg-emerald-50 flex items-center justify-center shrink-0 border border-emerald-100">
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  </div>
                  <span className="text-lg font-medium text-slate-600 group-hover:text-slate-900 transition-colors">
                    {text}
                  </span>
                </div>
              ))}
            </div>

            <div className="p-8 rounded-3xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-white/50 dark:border-slate-800/50 shadow-level-3 relative z-10">
              <div className="flex items-center gap-4 mb-6">
                <div className="flex -space-x-3">
                  {/* Better Avatars */}
                  <img src="https://i.pravatar.cc/150?u=a042581f4e29026024d" className="w-10 h-10 rounded-full border-2 border-white shadow-sm" alt="User" />
                  <img src="https://i.pravatar.cc/150?u=a042581f4e29026704d" className="w-10 h-10 rounded-full border-2 border-white shadow-sm" alt="User" />
                  <img src="https://i.pravatar.cc/150?u=a04258114e29026302d" className="w-10 h-10 rounded-full border-2 border-white shadow-sm" alt="User" />
                  <div className="w-10 h-10 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center text-xs font-bold text-slate-500 shadow-sm z-10">
                    +2k
                  </div>
                </div>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white text-sm">Trusted by 2,000+ businesses</p>
                  <div className="flex text-amber-400 text-xs">
                    {[1, 2, 3, 4, 5].map(i => <Star key={i} className="h-3 w-3 fill-current" />)}
                  </div>
                </div>
              </div>
              <p className="text-slate-600 italic text-base leading-relaxed">
                "Wholedropp transformed our supply chain. The free delivery and automatic accounting has saved us hours every week."
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <LoginContent />
    </Suspense>
  );
}
