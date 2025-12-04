import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Trophy, Clock, Target, Zap } from 'lucide-react';
import { Card } from '../components/ui/card';
import { QuestionCard } from '../components/QuestionCard';
import { QuestionModal } from '../components/QuestionModal';
import { MetaPuzzle } from '../components/MetaPuzzle';
// Removed Timer as competition countdown is not used
import { api } from '../api/api';
import { useAuth } from '../contexts/AuthContext';

interface Question {
  id: number;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Expert';
  description: string;
  cipherText: string;
  points: number;
  solved: boolean;
  meta_fragment?: string;
  hintUsed?: boolean;
}

type ActivityItem = {
  questionId: number;
  title: string;
  base: number;
  bonus: number;
  deduction: number;
  awarded: number;
  ts: number;
};

export const Dashboard: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);
  const [loading, setLoading] = useState(true);
  const [metaRefreshKey, setMetaRefreshKey] = useState(0);
  const [activity, setActivity] = useState<ActivityItem[]>(() => {
    // Load activity from localStorage on component mount
    try {
      const saved = localStorage.getItem('ctf_activity');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [rank, setRank] = useState<number | null>(null);
  const [competitionActive, setCompetitionActive] = useState(true);

  // Removed competition end time state (unused)

  const fetchQuestions = useCallback(async () => {
    try {
      const data = await api.getQuestions();
      const ORDER: Record<Question['difficulty'], number> = {
        Easy: 0,
        Medium: 1,
        Hard: 2,
        Expert: 3,
      };
      const sorted = [...data].sort((a: Question, b: Question) => {
        const da = ORDER[a.difficulty] ?? 99;
        const db = ORDER[b.difficulty] ?? 99;
        if (da !== db) return da - db;
        return a.id - b.id;
      });
      setQuestions(sorted);
    } catch (error) {
      console.error('Failed to fetch questions:', error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  // Ensure we have the latest user info (including rank) on mount
  useEffect(() => {
    // Call once on mount only
    (async () => {
      try { await refreshUser(); } catch {}
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Clear activity when user changes (logout/login)
  useEffect(() => {
    if (!user) {
      setActivity([]);
      try {
        localStorage.removeItem('ctf_activity');
      } catch (error) {
        console.warn('Failed to clear activity from localStorage:', error);
      }
    }
  }, [user]);

  // Check competition status
  useEffect(() => {
    const checkCompetitionStatus = async () => {
      try {
        const status = await api.getCompetitionStatus();
        setCompetitionActive(status.is_active);
      } catch (error) {
        console.error('Failed to fetch competition status:', error);
      }
    };
    checkCompetitionStatus();
  }, []);

  // Derive rank from leaderboard to avoid depending on /me
  useEffect(() => {
    const fetchRank = async () => {
      if (!user) return;
      try {
        const leaderboard = await api.getLeaderboard();
        const entry = leaderboard.find((e: any) => e.username === user.username);
        setRank(entry ? entry.rank : null);
      } catch (e) {
        setRank(null);
      }
    };
    fetchRank();
  }, [user?.username]);

  const handleQuestionSolved = (d: { questionId: number; title: string; base: number; bonus: number; deduction: number; awarded: number; }) => {
    console.log('Dashboard: Question solved callback received:', d);
    setQuestions(prev => prev.map(q => q.id === d.questionId ? { ...q, solved: true } : q));
    setMetaRefreshKey(k => k + 1);
    const newActivity = [{ ...d, ts: Date.now() }, ...activity].slice(0, 5);
    console.log('Dashboard: New activity array:', newActivity);
    setActivity(newActivity);
    // Persist to localStorage
    try {
      localStorage.setItem('ctf_activity', JSON.stringify(newActivity));
      console.log('Dashboard: Activity saved to localStorage');
    } catch (error) {
      console.warn('Failed to save activity to localStorage:', error);
    }
  };
  
  const handleHintUsed = (questionId: number) => {
    setQuestions(prev => prev.map(q => q.id === questionId ? { ...q, hintUsed: true } : q));
  };

  const getStats = () => {
    const totalQuestions = questions.length;
    const solvedQuestions = questions.filter(q => q.solved).length;
    const totalPoints = questions.filter(q => q.solved).reduce((sum, q) => sum + (q.hintUsed ? Math.round(q.points * 0.7) : q.points), 0);
    const completionRate = totalQuestions > 0 ? (solvedQuestions / totalQuestions) * 100 : 0;

    return { totalQuestions, solvedQuestions, totalPoints, completionRate };
  };

  const stats = getStats();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0d0d0d] flex items-center justify-center">
        <div className="text-[#00ff88] font-mono text-xl">Loading challenges...</div>
      </div>
    );
  }

  if (!competitionActive) {
    return (
      <div className="min-h-screen bg-[#0d0d0d] flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-400 font-mono text-2xl mb-4">⏸️ Competition is INACTIVE</div>
          <div className="text-gray-400 font-mono text-lg">
            The competition is currently inactive. Please wait for it to resume.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d0d0d] pb-8">
      {/* Header Section */}
      <div className="bg-[#111111] border-b border-[#333333] scanlines">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between space-y-4 lg:space-y-0">
            {/* Welcome Message */}
            <div>
              <h1 className="font-mono text-2xl md:text-3xl font-bold text-white mb-2">
                Welcome back, <span className="text-[#00ff88]">{user?.username}</span>
              </h1>
              <p className="text-gray-400">
                Ready to crack some codes? The hunt continues...
              </p>
            </div>

            {/* Timer removed */}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-[#111111] border-[#333333] p-6">
            <div className="flex items-center space-x-3">
              <Trophy className="w-8 h-8 text-[#00ff88]" />
              <div>
                <div className="font-mono text-2xl font-bold text-[#00ff88]">
                  {user?.score ?? 0}
                </div>
                <div className="text-gray-400 text-sm uppercase tracking-wider">
                  Total Score
                </div>
              </div>
            </div>
          </Card>

          <Card className="bg-[#111111] border-[#333333] p-6">
            <div className="flex items-center space-x-3">
              <Target className="w-8 h-8 text-[#00eaff]" />
              <div>
                <div className="font-mono text-2xl font-bold text-[#00eaff]">
                  {stats.solvedQuestions}/{stats.totalQuestions}
                </div>
                <div className="text-gray-400 text-sm uppercase tracking-wider">
                  Solved
                </div>
              </div>
            </div>
          </Card>

          <Card className="bg-[#111111] border-[#333333] p-6">
            <div className="flex items-center space-x-3">
              <Zap className="w-8 h-8 text-orange-400" />
              <div>
                <div className="font-mono text-2xl font-bold text-orange-400">
                  {Math.round(stats.completionRate)}%
                </div>
                <div className="text-gray-400 text-sm uppercase tracking-wider">
                  Progress
                </div>
              </div>
            </div>
          </Card>

          <Card className="bg-[#111111] border-[#333333] p-6">
            <div className="flex items-center space-x-3">
              <Clock className="w-8 h-8 text-purple-400" />
              <div>
                <div className="font-mono text-2xl font-bold text-purple-400">
                  #{rank ?? '--'}
                </div>
                <div className="text-gray-400 text-sm uppercase tracking-wider">
                  Rank
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Progress Bar */}
        <Card className="bg-[#111111] border-[#333333] p-6 mb-8">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-mono text-lg font-semibold text-white">
              Challenge Progress
            </h3>
            <span className="text-[#00ff88] font-mono text-sm">
              {stats.solvedQuestions} of {stats.totalQuestions} completed
            </span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-3">
            <div 
              className="h-3 bg-gradient-to-r from-[#00ff88] to-[#00eaff] rounded-full transition-all duration-1000 glow-green"
              style={{ width: `${stats.completionRate}%` }}
            />
          </div>
        </Card>

        {/* Questions Grid */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-mono text-2xl font-bold text-white">
              Active <span className="text-[#00ff88]">Challenges</span>
            </h2>
            <div className="text-gray-400 text-sm">
              Click any challenge to begin
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {questions.map((question) => (
              <QuestionCard
                key={question.id}
                question={question}
                onClick={() => setSelectedQuestion(question)}
              />
            ))}
          </div>
        </div>

        {/* Meta Puzzle */}
        <div className="mb-8">
          <MetaPuzzle refreshKey={metaRefreshKey} />
        </div>

        {/* Recent Activity */}
        <Card className="bg-[#111111] border-[#333333] p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-mono text-lg font-semibold text-white">
              Recent <span className="text-[#00eaff]">Activity</span>
            </h3>
            {activity.length > 0 && (
              <button
                onClick={() => {
                  setActivity([]);
                  try {
                    localStorage.removeItem('ctf_activity');
                  } catch (error) {
                    console.warn('Failed to clear activity:', error);
                  }
                }}
                className="text-xs text-gray-400 hover:text-gray-300 transition-colors"
              >
                Clear
              </button>
            )}
          </div>
          <div className="space-y-3">
            {activity.map((a) => (
              <div key={`${a.questionId}-${a.ts}`} className="space-y-1">
                <div className="flex items-center space-x-3 text-sm">
                  <div className="w-2 h-2 bg-[#00ff88] rounded-full animate-pulse" />
                  <span className="text-gray-300">
                    Solved <span className="text-[#00ff88] font-mono">{a.title}</span>
                  </span>
                  <span className="text-gray-500">•</span>
                  <span className="text-[#00eaff] font-mono">+{a.awarded} pts</span>
                  <span className="text-gray-500 text-xs ml-auto">
                    {new Date(a.ts).toLocaleTimeString()}
                  </span>
                </div>
                <div className="pl-6 text-xs font-mono text-gray-400 flex items-center space-x-4">
                  <span className="text-gray-500">Breakdown:</span>
                  <span className="text-[#00ff88]">+{a.base}</span>
                  {a.bonus > 0 && <span className="text-[#00ff88]">+{a.bonus} bonus</span>}
                  {a.deduction > 0 && <span className="text-red-400">-{a.deduction} hint</span>}
                </div>
              </div>
            ))}
            {activity.length === 0 && (
              <div className="text-gray-500 text-sm text-center py-4">
                No challenges solved yet. Get started!
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Question Modal */}
      <QuestionModal
        question={selectedQuestion}
        isOpen={!!selectedQuestion}
        onClose={() => setSelectedQuestion(null)}
        onSolve={handleQuestionSolved}
        onHint={handleHintUsed}
      />
    </div>
  );
};