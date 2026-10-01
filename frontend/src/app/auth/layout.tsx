export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // This layout is deliberately minimal to let the page control the full screen experience
    // (e.g. split screen login/register)
    <div className="antialiased text-slate-900 dark:text-white bg-white dark:bg-slate-950">
      {children}
    </div>
  );
}
