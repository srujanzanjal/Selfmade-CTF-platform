import React, { useState, useEffect } from 'react';
import { Clock, CircleAlert as AlertCircle } from 'lucide-react';

interface TimerProps {
  endTime: Date;
  className?: string;
}

export const Timer: React.FC<TimerProps> = ({ endTime, className = '' }) => {
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const updateTimer = () => {
      const now = new Date().getTime();
      const distance = endTime.getTime() - now;

      if (distance < 0) {
        setIsExpired(true);
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      const hours = Math.floor(distance / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      setTimeLeft({ hours, minutes, seconds });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [endTime]);

  const formatTime = (value: number) => value.toString().padStart(2, '0');

  const getTimerColor = () => {
    const totalMinutes = timeLeft.hours * 60 + timeLeft.minutes;
    if (isExpired) return 'text-red-400';
    if (totalMinutes < 30) return 'text-orange-400';
    if (totalMinutes < 60) return 'text-yellow-400';
    return 'text-[#00ff88]';
  };

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      {isExpired ? (
        <AlertCircle className="w-5 h-5 text-red-400" />
      ) : (
        <Clock className="w-5 h-5 text-[#00eaff]" />
      )}
      <div className={`font-mono text-lg font-bold ${getTimerColor()}`}>
        {isExpired ? (
          'EXPIRED'
        ) : (
          `${formatTime(timeLeft.hours)}:${formatTime(timeLeft.minutes)}:${formatTime(timeLeft.seconds)}`
        )}
      </div>
      {!isExpired && (
        <span className="text-xs text-gray-400 uppercase tracking-wider">
          Remaining
        </span>
      )}
    </div>
  );
};