import React, { useState, useEffect } from 'react';
import { Puzzle, Lock, Unlock, Send, CircleCheck as CheckCircle, Circle as XCircle } from 'lucide-react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { api } from '../api/api';
import { useAuth } from '../contexts/AuthContext';

interface MetaFragment {
  position: number;
  fragment: string;
  question_id: number;
}

interface MetaStatus {
  required_count: number;
  collected_count: number;
  fragments: MetaFragment[];
  unlocked: boolean;
  awarded?: boolean;
}

export const MetaPuzzle: React.FC<{ refreshKey?: number }> = ({ refreshKey }) => {
  const { refreshUser } = useAuth();
  const [metaStatus, setMetaStatus] = useState<MetaStatus | null>(null);
  const [totalChallenges, setTotalChallenges] = useState<number | null>(null);
  const [submission, setSubmission] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [awardedLocal, setAwardedLocal] = useState(false);

  useEffect(() => {
    fetchMetaStatus();
    // Also fetch total number of challenges to drive required fragment display
    (async () => {
      try {
        const qs = await api.getQuestions();
        setTotalChallenges(Array.isArray(qs) ? qs.length : null);
      } catch (e) {
        setTotalChallenges(null);
      }
    })();
  }, [refreshKey]);

  const fetchMetaStatus = async () => {
    try {
      const data = await api.getMetaStatus();
      setMetaStatus(data);
      setAwardedLocal(Boolean(data && (data as any).awarded));
    } catch (error) {
      console.error('Failed to fetch meta status:', error);
    }
    setLoading(false);
  };

  const handleSubmit = async () => {
    if (!submission.trim()) return;

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const response = await api.submitMetaAnswer(submission.trim());
      
      if (response.correct) {
        setFeedback({ type: 'success', message: `Correct! You earned ${response.awarded} points!` });
        await refreshUser();
        // Optimistically disable input immediately
        setAwardedLocal(true);
        await fetchMetaStatus();
        setSubmission('');
      } else {
        setFeedback({ type: 'error', message: 'Incorrect answer. Try again!' });
      }
    } catch (error) {
      setFeedback({ 
        type: 'error', 
        message: error instanceof Error ? error.message : 'An error occurred' 
      });
    }

    setIsSubmitting(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !isSubmitting) {
      handleSubmit();
    }
  };

  if (loading) {
    return (
      <Card className="bg-[#111111] border-[#333333] p-6">
        <div className="text-center">
          <div className="text-[#00ff88] font-mono">Loading meta puzzle...</div>
        </div>
      </Card>
    );
  }

  if (!metaStatus) {
    return (
      <Card className="bg-[#111111] border-[#333333] p-6">
        <div className="text-center text-gray-400">
          Meta puzzle not available
        </div>
      </Card>
    );
  }

  const effectiveRequired = totalChallenges ?? metaStatus.required_count;
  const progressPercentage = (metaStatus.collected_count / effectiveRequired) * 100;

  return (
    <Card className="bg-[#111111] border-[#333333] p-6">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-3">
          <Puzzle className="w-8 h-8 text-[#00ff88]" />
          <div>
            <h2 className="font-mono text-2xl font-bold text-white">
              Meta <span className="text-[#00ff88]">Puzzle</span>
            </h2>
            <p className="text-gray-400 text-sm">
              Collect fragments from solved challenges to unlock the final puzzle
            </p>
          </div>
        </div>

        {/* Progress */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-gray-300 font-medium">
              Fragment Collection Progress
            </span>
            <span className="text-[#00eaff] font-mono">
              {metaStatus.collected_count}/{effectiveRequired}
            </span>
          </div>
          
          <div className="w-full bg-gray-800 rounded-full h-3">
            <div 
              className="h-3 bg-gradient-to-r from-[#00ff88] to-[#00eaff] rounded-full transition-all duration-1000"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>

        {/* Fragments Display */}
        <div className="space-y-3">
          <h3 className="font-mono text-lg font-semibold text-white">
            Collected <span className="text-[#00eaff]">Fragments</span>
          </h3>
          
          {metaStatus.fragments.length > 0 ? (
            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: effectiveRequired }, (_, i) => {
                const fragment = metaStatus.fragments.find(f => f.position === i + 1);
                return (
                  <div
                    key={i}
                    className={`aspect-square rounded-lg border-2 flex items-center justify-center font-mono text-lg font-bold transition-all duration-300 ${
                      fragment
                        ? 'border-[#00ff88] bg-[#00ff88]/10 text-[#00ff88]'
                        : 'border-gray-600 bg-gray-800 text-gray-500'
                    }`}
                  >
                    {fragment ? fragment.fragment : '?'}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Lock className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>Solve challenges to collect fragments</p>
            </div>
          )}
        </div>

        {/* Submission Form */}
        {metaStatus.unlocked ? (
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-[#00ff88]">
              <Unlock className="w-5 h-5" />
              <span className="font-mono font-semibold">Meta Puzzle Unlocked!</span>
            </div>
            
            <div className="space-y-3">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-300 uppercase tracking-wider">
                  Final Answer:
                </label>
                <Input
                  value={submission}
                  onChange={(e) => setSubmission(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Enter the final meta puzzle answer..."
                  className="bg-[#0d0d0d] border-[#333333] text-white placeholder-gray-500 focus:border-[#00ff88] font-mono"
                  disabled={isSubmitting || awardedLocal}
                />
              </div>

              <Button
                onClick={handleSubmit}
                disabled={awardedLocal || isSubmitting || !submission.trim()}
                className="w-full bg-[#00ff88] text-black hover:bg-[#00ff88]/90 font-semibold"
              >
                <Send className="w-4 h-4 mr-2" />
                {awardedLocal ? 'Already Awarded' : (isSubmitting ? 'Submitting...' : 'Submit Meta Answer')}
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-4 text-gray-500">
            <Lock className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>Complete more challenges to unlock the meta puzzle</p>
            <p className="text-sm">
              Need {effectiveRequired - metaStatus.collected_count} more fragments
            </p>
          </div>
        )}

        {/* Flag validation removed */}

        {/* Feedback */}
        {feedback && (
          <div className={`p-4 rounded-lg border flex items-center space-x-2 ${
            feedback.type === 'success'
              ? 'bg-[#00ff88]/10 border-[#00ff88]/30 text-[#00ff88]'
              : 'bg-red-500/10 border-red-500/30 text-red-400'
          }`}>
            {feedback.type === 'success' ? (
              <CheckCircle className="w-5 h-5" />
            ) : (
              <XCircle className="w-5 h-5" />
            )}
            <span className="font-medium">{feedback.message}</span>
          </div>
        )}
      </div>
    </Card>
  );
};
