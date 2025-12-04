import React from 'react';
import { LeaderboardTable } from '../components/LeaderboardTable';

export const Leaderboard: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#0d0d0d] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <LeaderboardTable 
          className="w-full" 
          autoRefresh={true} 
          showFullscreen={true} 
        />
      </div>
    </div>
  );
};