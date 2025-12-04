import React, { useState, useEffect } from 'react';
import { User, Trophy, Target, Clock, Badge, CreditCard as Edit3, Save, X } from 'lucide-react';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../api/api';

interface ProfileData {
  username: string;
  score: number;
  solves: number;
  rank: number | null;
  joinDate: string;
  solvedQuestions: number[];
  badges: string[];
}

export const Profile: React.FC = () => {
  const { refreshUser } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({ username: '', email: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await api.getCurrentUser();
        const profileData: ProfileData = {
          username: data.username,
          score: data.score,
          solves: data.solves || 0,
          rank: null, // will be filled from leaderboard below
          joinDate: data.created_at || new Date().toISOString(),
          solvedQuestions: data.solvedQuestions || [],
          badges: [], // TODO: Implement badges system
        };
        setProfile(profileData);
        setEditData({ username: data.username, email: data.email || '' });

        // Derive rank from leaderboard
        try {
          const leaderboard = await api.getLeaderboard();
          const entry = leaderboard.find((e: any) => e.username === data.username);
          setProfile(prev => prev ? { ...prev, rank: entry ? entry.rank : null } : prev);
        } catch (e) {
          // ignore leaderboard errors here
        }
      } catch (error) {
        console.error('Failed to fetch profile:', error);
      }
      setLoading(false);
    };

    fetchProfile();
  }, []);

  const handleSave = async () => {
    // In a real app, you would call an API to update the profile
    console.log('Saving profile:', editData);
    setIsEditing(false);
    await refreshUser();
  };

  const handleCancel = () => {
    if (profile) {
      setEditData({ username: profile.username, email: '' });
    }
    setIsEditing(false);
  };

  const getBadgeColor = (badge: string) => {
    const colors = {
      'Fast Solver': 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30',
      'Crypto Expert': 'text-[#00ff88] bg-[#00ff88]/10 border-[#00ff88]/30',
      'Night Owl': 'text-purple-400 bg-purple-400/10 border-purple-400/30',
    };
    return colors[badge as keyof typeof colors] || 'text-gray-400 bg-gray-400/10 border-gray-400/30';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0d0d0d] flex items-center justify-center">
        <div className="text-[#00ff88] font-mono text-xl">Loading profile...</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#0d0d0d] flex items-center justify-center">
        <div className="text-red-400 font-mono text-xl">Failed to load profile</div>
      </div>
    );
  }

  const getPerformanceLevel = () => {
    const score = profile.score;
    if (score >= 2000) return { level: 'Elite', color: 'text-purple-400', bg: 'bg-purple-400/10' };
    if (score >= 1500) return { level: 'Expert', color: 'text-[#00ff88]', bg: 'bg-[#00ff88]/10' };
    if (score >= 1000) return { level: 'Advanced', color: 'text-[#00eaff]', bg: 'bg-[#00eaff]/10' };
    if (score >= 500) return { level: 'Intermediate', color: 'text-yellow-400', bg: 'bg-yellow-400/10' };
    return { level: 'Beginner', color: 'text-gray-400', bg: 'bg-gray-400/10' };
  };

  const performance = getPerformanceLevel();

  return (
    <div className="min-h-screen bg-[#0d0d0d] py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-mono text-3xl font-bold text-white mb-2">
            User <span className="text-[#00ff88]">Profile</span>
          </h1>
          <p className="text-gray-400">Manage your account and view your achievements</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Profile Card */}
          <div className="lg:col-span-2">
            <Card className="bg-[#111111] border-[#333333] p-8 scanlines">
              {/* Profile Header */}
              <div className="flex items-start justify-between mb-8">
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 bg-[#00ff88]/20 rounded-full flex items-center justify-center border-2 border-[#00ff88] glow-green">
                    <User className="w-8 h-8 text-[#00ff88]" />
                  </div>
                  <div>
                    {isEditing ? (
                      <Input
                        value={editData.username}
                        onChange={(e) => setEditData({ ...editData, username: e.target.value })}
                        className="bg-[#0d0d0d] border-[#333333] text-white font-mono text-2xl font-bold mb-2"
                      />
                    ) : (
                      <h2 className="font-mono text-2xl font-bold text-white mb-2">
                        {profile.username}
                      </h2>
                    )}
                    <div className={`inline-flex items-center space-x-1 px-2 py-1 rounded text-sm font-medium border ${performance.bg} ${performance.color}`}>
                      <Badge className="w-4 h-4" />
                      <span>{performance.level}</span>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={isEditing ? handleSave : () => setIsEditing(true)}
                  variant="outline"
                  size="sm"
                  className="border-[#333333] text-gray-300 hover:border-[#00ff88] hover:text-[#00ff88]"
                >
                  {isEditing ? (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Save
                    </>
                  ) : (
                    <>
                      <Edit3 className="w-4 h-4 mr-2" />
                      Edit
                    </>
                  )}
                </Button>

                {isEditing && (
                  <Button
                    onClick={handleCancel}
                    variant="outline"
                    size="sm"
                    className="ml-2 border-red-500/30 text-red-400 hover:border-red-500 hover:text-red-400"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>

              {/* Profile Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
                <div className="text-center">
                  <Trophy className="w-8 h-8 text-[#00ff88] mx-auto mb-2" />
                  <div className="font-mono text-2xl font-bold text-[#00ff88] mb-1">
                    {profile.score.toLocaleString()}
                  </div>
                  <div className="text-gray-400 text-sm uppercase tracking-wider">
                    Score
                  </div>
                </div>

                <div className="text-center">
                  <Target className="w-8 h-8 text-[#00eaff] mx-auto mb-2" />
                  <div className="font-mono text-2xl font-bold text-[#00eaff] mb-1">
                    {profile.solves}
                  </div>
                  <div className="text-gray-400 text-sm uppercase tracking-wider">
                    Solves
                  </div>
                </div>

                <div className="text-center">
                  <Badge className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
                  <div className="font-mono text-2xl font-bold text-yellow-400 mb-1">
                    {profile.rank ? `#${profile.rank}` : '--'}
                  </div>
                  <div className="text-gray-400 text-sm uppercase tracking-wider">
                    Rank
                  </div>
                </div>

                <div className="text-center">
                  <Clock className="w-8 h-8 text-purple-400 mx-auto mb-2" />
                  <div className="font-mono text-2xl font-bold text-purple-400 mb-1">
                    {new Date(profile.joinDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                  </div>
                  <div className="text-gray-400 text-sm uppercase tracking-wider">
                    Joined
                  </div>
                </div>
              </div>

              {/* Email Field (when editing) */}
              {isEditing && (
                <div className="mb-8">
                  <label className="text-sm font-medium text-gray-300 uppercase tracking-wider mb-2 block">
                    Email
                  </label>
                  <Input
                    type="email"
                    value={editData.email}
                    onChange={(e) => setEditData({ ...editData, email: e.target.value })}
                    className="bg-[#0d0d0d] border-[#333333] text-white"
                    placeholder="your@email.com"
                  />
                </div>
              )}

              {/* Badges */}
              <div>
                <h3 className="font-mono text-lg font-semibold text-white mb-4">
                  Achievements
                </h3>
                <div className="flex flex-wrap gap-2">
                  {profile.badges.map((badge, index) => (
                    <div
                      key={index}
                      className={`px-3 py-1 rounded text-sm font-medium border ${getBadgeColor(badge)}`}
                    >
                      {badge}
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Recent Activity */}
            <Card className="bg-[#111111] border-[#333333] p-6">
              <h3 className="font-mono text-lg font-semibold text-white mb-4">
                Recent <span className="text-[#00eaff]">Activity</span>
              </h3>
              <div className="space-y-3">
                {profile.solvedQuestions.slice(0, 5).map((questionId) => (
                  <div key={questionId} className="flex items-center space-x-3 text-sm">
                    <div className="w-2 h-2 bg-[#00ff88] rounded-full" />
                    <span className="text-gray-300">
                      Solved Challenge #{questionId}
                    </span>
                  </div>
                ))}
                {profile.solvedQuestions.length === 0 && (
                  <div className="text-gray-500 text-sm">
                    No activity yet
                  </div>
                )}
              </div>
            </Card>

            {/* Performance Chart Placeholder */}
            <Card className="bg-[#111111] border-[#333333] p-6">
              <h3 className="font-mono text-lg font-semibold text-white mb-4">
                Performance
              </h3>
              <div className="text-center py-8">
                <div className="text-gray-500">
                  Performance chart coming soon...
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};