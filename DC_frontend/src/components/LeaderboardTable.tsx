import React, { useState, useEffect } from 'react';
import { Trophy, Medal, Award, Crown, Maximize2, Minimize2 } from 'lucide-react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { api } from '../api/api';

interface LeaderboardEntry {
  rank: number;
  username: string;
  score: number;
  solves: number;
  time: string;
}

interface LeaderboardTableProps {
  className?: string;
  autoRefresh?: boolean;
  showFullscreen?: boolean;
}

export const LeaderboardTable: React.FC<LeaderboardTableProps> = ({ 
  className = '', 
  autoRefresh = true,
  showFullscreen = false 
}) => {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const data = await api.getLeaderboard();
        setLeaderboard(data);
      } catch (error) {
        console.error('Failed to fetch leaderboard:', error);
      }
      setLoading(false);
    };

    fetchLeaderboard();

    // Auto-refresh every 10 seconds
    let interval: NodeJS.Timeout;
    if (autoRefresh) {
      interval = setInterval(fetchLeaderboard, 10000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh]);

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Crown className="w-6 h-6 text-yellow-400" />;
      case 2: return <Medal className="w-6 h-6 text-gray-300" />;
      case 3: return <Award className="w-6 h-6 text-orange-400" />;
      default: return <Trophy className="w-5 h-5 text-gray-500" />;
    }
  };

  const getRankStyle = (rank: number) => {
    switch (rank) {
      case 1: return 'border-glow-green bg-[#00ff88]/5 text-[#00ff88]';
      case 2: return 'border-glow-blue bg-[#00eaff]/5 text-[#00eaff]';
      case 3: return 'bg-orange-500/5 border-orange-500/30 text-orange-400';
      default: return 'border-[#333333] hover:border-[#555555]';
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  if (loading) {
    return (
      <Card className={`bg-[#111111] border-[#333333] ${className}`}>
        <div className="p-8 text-center">
          <div className="animate-pulse text-[#00ff88]">Loading leaderboard...</div>
        </div>
      </Card>
    );
  }

  const containerClass = isFullscreen 
    ? 'fixed inset-0 bg-[#0d0d0d] z-50 overflow-auto cyber-grid'
    : '';

  const tableClass = isFullscreen
    ? 'max-w-6xl mx-auto my-8'
    : className;

  return (
    <div className={containerClass}>
      <Card className={`bg-[#111111] border-[#333333] ${tableClass}`}>
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className={`font-mono font-bold text-[#00ff88] flex items-center space-x-2 ${
              isFullscreen ? 'text-4xl' : 'text-2xl'
            }`}>
              <Trophy className={isFullscreen ? 'w-10 h-10' : 'w-6 h-6'} />
              <span>LEADERBOARD</span>
            </h2>
            {showFullscreen && (
              <Button
                onClick={toggleFullscreen}
                variant="outline"
                size="sm"
                className="border-[#333333] text-gray-300 hover:border-[#00ff88] hover:text-[#00ff88]"
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="w-4 h-4 mr-2" />
                    Exit Fullscreen
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-4 h-4 mr-2" />
                    Fullscreen
                  </>
                )}
              </Button>
            )}
          </div>

          {/* Table */}
          <div className="space-y-3">
            {leaderboard.map((entry, index) => (
              <div
                key={entry.username}
                className={`flex items-center justify-between p-4 rounded-lg border transition-all duration-300 ${
                  getRankStyle(entry.rank)
                } ${isFullscreen ? 'p-6' : 'p-4'}`}
                style={{
                  animationDelay: `${index * 100}ms`,
                  animation: 'fadeInUp 0.5s ease-out forwards'
                }}
              >
                <div className="flex items-center space-x-4">
                  {/* Rank */}
                  <div className="flex items-center space-x-2">
                    {getRankIcon(entry.rank)}
                    <span className={`font-mono font-bold ${
                      isFullscreen ? 'text-2xl' : 'text-lg'
                    }`}>
                      #{entry.rank}
                    </span>
                  </div>

                  {/* Username */}
                  <div className={`font-mono font-semibold ${
                    entry.rank <= 3 ? '' : 'text-white'
                  } ${isFullscreen ? 'text-xl' : 'text-lg'}`}>
                    {entry.username}
                  </div>
                </div>

                <div className={`flex items-center space-x-8 ${
                  isFullscreen ? 'text-lg' : 'text-sm'
                }`}>
                  {/* Score */}
                  <div className="text-center">
                    <div className="text-gray-400 uppercase tracking-wide text-xs">Score</div>
                    <div className="font-mono font-bold text-[#00ff88]">
                      {entry.score.toLocaleString()}
                    </div>
                  </div>

                  {/* Solves */}
                  <div className="text-center">
                    <div className="text-gray-400 uppercase tracking-wide text-xs">Solves</div>
                    <div className="font-mono font-bold text-[#00eaff]">
                      {entry.solves}
                    </div>
                  </div>

                  {/* Time */}
                  <div className="text-center">
                    <div className="text-gray-400 uppercase tracking-wide text-xs">Time</div>
                    <div className="font-mono font-bold text-gray-300">
                      {entry.time}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Auto-refresh indicator */}
          {autoRefresh && (
            <div className="mt-4 text-center">
              <span className="text-xs text-gray-500">
                Auto-refreshing every 10 seconds
              </span>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

// Add CSS for fade in animation
const style = document.createElement('style');
style.textContent = `
  @keyframes fadeInUp {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;
document.head.appendChild(style);