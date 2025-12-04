import React from 'react';
import { Lock, CircleCheck as CheckCircle, Clock, Star } from 'lucide-react';
import { Card } from './ui/card';

interface Question {
  id: number;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Expert';
  points: number;
  solved: boolean;
  description?: string;
  hintUsed?: boolean;
}

interface QuestionCardProps {
  question: Question;
  onClick: () => void;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({ question, onClick }) => {
  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Easy': return 'text-green-400 bg-green-400/10 border-green-400/30';
      case 'Medium': return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30';
      case 'Hard': return 'text-orange-400 bg-orange-400/10 border-orange-400/30';
      case 'Expert': return 'text-red-400 bg-red-400/10 border-red-400/30';
      default: return 'text-gray-400 bg-gray-400/10 border-gray-400/30';
    }
  };

  const getDifficultyIcon = () => {
    const count = question.difficulty === 'Easy' ? 1 : 
                  question.difficulty === 'Medium' ? 2 : 
                  question.difficulty === 'Hard' ? 3 : 4;
    
    return Array.from({ length: count }, (_, i) => (
      <Star key={i} className="w-3 h-3 fill-current" />
    ));
  };

  return (
    <Card 
      className={`bg-[#111111] border-[#333333] hover:border-[#00ff88]/50 transition-all duration-300 cursor-pointer transform hover:scale-105 ${
        question.solved ? 'border-glow-green' : ''
      }`}
      onClick={onClick}
    >
      <div className="p-6 relative">
        {/* Status Indicator */}
        <div className="absolute top-3 right-3">
          {question.solved ? (
            <CheckCircle className="w-5 h-5 text-[#00ff88]" />
          ) : (
            <Lock className="w-5 h-5 text-gray-500" />
          )}
        </div>

        {/* Title */}
        <h3 className={`font-mono text-lg font-semibold mb-2 pr-8 ${
          question.solved ? 'text-[#00ff88]' : 'text-white'
        }`}>
          {question.title}
        </h3>

        {/* Difficulty Badge */}
        <div className="flex items-center space-x-2 mb-3">
          <span className={`px-2 py-1 rounded text-xs font-medium border ${getDifficultyColor(question.difficulty)}`}>
            {question.difficulty}
          </span>
          <div className="flex items-center space-x-1">
            {getDifficultyIcon()}
          </div>
        </div>

        {/* Points */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-[#00eaff]">
            <Clock className="w-4 h-4" />
            <span className="font-mono text-sm">
              {question.hintUsed ? Math.round(question.points * 0.7) : question.points} pts
            </span>
          </div>

          {/* Status Text */}
          <span className={`text-xs font-medium ${
            question.solved ? 'text-[#00ff88]' : 'text-gray-500'
          }`}>
            {question.solved ? 'SOLVED' : 'UNSOLVED'}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 w-full bg-gray-800 rounded-full h-1">
          <div 
            className={`h-1 rounded-full transition-all duration-500 ${
              question.solved ? 'w-full bg-[#00ff88]' : 'w-0 bg-gray-600'
            }`}
          />
        </div>
      </div>
    </Card>
  );
};