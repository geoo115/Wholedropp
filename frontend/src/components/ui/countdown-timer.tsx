"use client";

import { useEffect, useState } from "react";

interface CountdownTimerProps {
  targetDate?: Date; // Optional: if not set, we can simulate a 24h loop
}

export function CountdownTimer({ targetDate }: CountdownTimerProps) {
  // Default to end of current day if no target
  const [timeLeft, setTimeLeft] = useState({
    hours: "00",
    minutes: "00",
    seconds: "00",
  });

  useEffect(() => {
    // Set target to next midnight if not provided
    const target = targetDate || new Date();
    if (!targetDate) {
      target.setHours(24, 0, 0, 0);
    }

    const calculateTimeLeft = () => {
      const now = new Date();
      const difference = target.getTime() - now.getTime();

      if (difference > 0) {
        setTimeLeft({
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24).toString().padStart(2, "0"),
          minutes: Math.floor((difference / 1000 / 60) % 60).toString().padStart(2, "0"),
          seconds: Math.floor((difference / 1000) % 60).toString().padStart(2, "0"),
        });
      } else {
        // Reset or stop
        setTimeLeft({ hours: "00", minutes: "00", seconds: "00" });
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(timer);
  }, [targetDate]);

  return (
    <div className="flex gap-4 items-center">
      {[
        { label: "Hours", value: timeLeft.hours },
        { label: "Minutes", value: timeLeft.minutes },
        { label: "Seconds", value: timeLeft.seconds },
      ].map((time, i) => (
        <div key={i} className="flex flex-col items-center">
          <div className="w-20 h-20 bg-white/20 backdrop-blur border border-white/30 rounded-2xl flex items-center justify-center text-3xl font-bold md:text-4xl shadow-lg">
            {time.value}
          </div>
          <span className="text-xs uppercase font-bold tracking-wider mt-2 opacity-80">
            {time.label}
          </span>
        </div>
      ))}
    </div>
  );
}