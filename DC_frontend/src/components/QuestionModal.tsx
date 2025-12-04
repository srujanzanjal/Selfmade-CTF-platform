import React, { useState, useEffect } from 'react';
import { Circle as HelpCircle, Send, CircleCheck as CheckCircle, Circle as XCircle, Puzzle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { api } from '../api/api';
import { useAuth } from '../contexts/AuthContext';

interface Question {
  id: number;
  title: string;
  difficulty: string;
  description: string;
  cipherText: string;
  points: number;
  solved: boolean;
  meta_fragment?: string;
  hintUsed?: boolean;
}

interface QuestionModalProps {
  question: Question | null;
  isOpen: boolean;
  onClose: () => void;
  onSolve: (details: { questionId: number; title: string; base: number; bonus: number; deduction: number; awarded: number; }) => void;
  onHint?: (questionId: number) => void;
}

export const QuestionModal: React.FC<QuestionModalProps> = ({
  question,
  isOpen,
  onClose,
  onSolve,
  onHint,
}) => {
  const { refreshUser } = useAuth();
  const [answer, setAnswer] = useState('');
  const [hint, setHint] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [hintLoading, setHintLoading] = useState(false);

  useEffect(() => {
    if (isOpen && question) {
      setAnswer('');
      setHint('');
      setShowHint(false);
      setFeedback(null);
    }
  }, [isOpen, question]);

  const playSound = (type: 'success' | 'error') => {
    // Create audio context for sound effects
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    if (type === 'success') {
      // Success sound: ascending notes
      oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime); // C5
      oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime + 0.1); // E5
      oscillator.frequency.setValueAtTime(783.99, audioContext.currentTime + 0.2); // G5
    } else {
      // Error sound: descending buzz
      oscillator.frequency.setValueAtTime(200, audioContext.currentTime);
      oscillator.frequency.setValueAtTime(150, audioContext.currentTime + 0.1);
    }

    oscillator.type = 'square';
    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.3);
  };

  const handleSubmit = async () => {
    if (!question || !answer.trim()) return;

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const response = await api.submitAnswer(question.id.toString(), answer.trim());
      
      if (response.correct) {
        playSound('success');
        setFeedback({ type: 'success', message: response.message });
        const base = question.points;
        const deduction = response.used_hint ? Math.round(base * 0.3) : 0;
        const awarded = response.awarded ?? (base - deduction + (response.first_solver_bonus || 0));
        const bonus = (response.first_solver_bonus || 0);
        
        console.log('Question solved:', {
          questionId: question.id,
          title: question.title,
          base: base - deduction,
          bonus,
          deduction,
          awarded,
          response
        });
        
        onSolve({
          questionId: question.id,
          title: question.title,
          base: base - deduction,
          bonus,
          deduction,
          awarded,
        });
        await refreshUser();
        
        // Auto-close modal after success
        setTimeout(() => {
          onClose();
        }, 2000);
      } else {
        playSound('error');
        setFeedback({ type: 'error', message: response.message });
        
        // Add shake animation
        const modal = document.querySelector('.dialog-content');
        if (modal) {
          modal.classList.add('shake');
          setTimeout(() => modal.classList.remove('shake'), 500);
        }
      }
    } catch (error) {
      playSound('error');
      setFeedback({ 
        type: 'error', 
        message: error instanceof Error ? error.message : 'An error occurred' 
      });
    }

    setIsSubmitting(false);
  };

  const handleGetHint = async () => {
    if (!question) return;

    setHintLoading(true);
    try {
      const response = await api.getHint(question.id.toString());
      setHint(response.hint);
      setShowHint(true);
      if (onHint) onHint(question.id);
    } catch (error) {
      console.error('Failed to get hint:', error);
    }
    setHintLoading(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !isSubmitting) {
      handleSubmit();
    }
  };

  if (!question) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl bg-[#111111] border-[#333333] dialog-content">
        <DialogHeader>
          <DialogTitle className="font-mono text-2xl text-[#00ff88] flex items-center justify-between">
            {question.title}
            <span className="text-sm text-[#00eaff]">{question.hintUsed ? Math.round(question.points * 0.7) : question.points} pts</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Difficulty and Status */}
          <div className="flex items-center justify-between">
            <span className="px-3 py-1 bg-orange-400/10 border border-orange-400/30 text-orange-400 rounded text-sm font-medium">
              {question.difficulty}
            </span>
            {question.solved && (
              <span className="flex items-center space-x-1 text-[#00ff88] text-sm">
                <CheckCircle className="w-4 h-4" />
                <span>SOLVED</span>
              </span>
            )}
          </div>

          {/* Description */}
          <div className="bg-[#0d0d0d] p-4 rounded-lg border border-[#333333]">
            <p className="text-gray-300 leading-relaxed">{question.description}</p>
          </div>

          {/* Cipher Text */}
          <div className="bg-black p-6 rounded-lg border border-[#00ff88]/30 font-mono">
            <h4 className="text-[#00ff88] text-sm font-semibold mb-3 uppercase tracking-wider">
              Encrypted Message:
            </h4>
            <div className="text-[#00eaff] text-lg break-all leading-relaxed scanlines">
              {question.cipherText}
            </div>
          </div>

          {/* Hint Section */}
          <div className="space-y-3">
            {!showHint ? (
              <Button
                onClick={handleGetHint}
                disabled={hintLoading}
                variant="outline"
                className="w-full border-[#00eaff]/50 text-[#00eaff] hover:border-[#00eaff] hover:bg-[#00eaff]/10"
              >
                <HelpCircle className="w-4 h-4 mr-2" />
                {hintLoading ? 'Loading Hint...' : 'Get Hint'}
              </Button>
            ) : (
              <div className="bg-[#00eaff]/10 border border-[#00eaff]/30 p-4 rounded-lg">
                <h4 className="text-[#00eaff] text-sm font-semibold mb-2 flex items-center">
                  <HelpCircle className="w-4 h-4 mr-2" />
                  HINT:
                </h4>
                <p className="text-gray-300 typewriter">{hint}</p>
              </div>
            )}
          </div>

          {/* Answer Input */}
          {!question.solved && (
            <div className="space-y-3">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-300 uppercase tracking-wider">
                  Your Answer:
                </label>
                <Input
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Enter your decoded message..."
                  className="bg-[#0d0d0d] border-[#333333] text-white placeholder-gray-500 focus:border-[#00ff88] font-mono"
                  disabled={isSubmitting}
                />
              </div>

              <Button
                onClick={handleSubmit}
                disabled={isSubmitting || !answer.trim()}
                className={`w-full bg-[#00ff88] text-black hover:bg-[#00ff88]/90 font-semibold ${
                  feedback?.type === 'success' ? 'success-pulse' : ''
                }`}
              >
                <Send className="w-4 h-4 mr-2" />
                {isSubmitting ? 'Submitting...' : 'Submit Answer'}
              </Button>
            </div>
          )}

          {/* Meta Fragment Display */}
          {question.solved && question.meta_fragment && (
            <div className="bg-[#00eaff]/10 border border-[#00eaff]/30 p-4 rounded-lg">
              <h4 className="text-[#00eaff] text-sm font-semibold mb-2 flex items-center">
                <Puzzle className="w-4 h-4 mr-2" />
                META FRAGMENT COLLECTED:
              </h4>
              <div className="text-2xl font-mono font-bold text-[#00eaff] text-center">
                {question.meta_fragment}
              </div>
              <p className="text-gray-300 text-sm mt-2 text-center">
                This fragment is part of the final meta puzzle!
              </p>
            </div>
          )}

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
      </DialogContent>
    </Dialog>
  );
};