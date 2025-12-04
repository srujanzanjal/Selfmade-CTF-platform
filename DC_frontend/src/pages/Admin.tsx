import React, { useState, useEffect } from 'react';
import { Plus, CreditCard as Edit, Trash2, Play, Pause, Users, Eye } from 'lucide-react';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { api } from '../api/api';
import { useAuth } from '../contexts/AuthContext';

interface Question {
  id: number;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  description: string;
  cipherText: string;
  answer: string;
  points: number;
  solved: boolean;
  meta_fragment?: string | null;
  meta_position?: number | null;
  hint?: string | null;
}

interface NewQuestion {
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  description: string;
  cipherText: string;
  answer: string;
  points: number;
  meta_fragment?: string;
  meta_position?: number | '';
  hint?: string;
}

export const Admin: React.FC = () => {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [newQuestion, setNewQuestion] = useState<NewQuestion>({
    title: '',
    difficulty: 'Easy',
    description: '',
    cipherText: '',
    answer: '',
    points: 100,
    meta_fragment: '',
    meta_position: '',
    hint: '',
  });
  const [competitionStatus, setCompetitionStatus] = useState('running');
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalSubmissions: 0,
    correctSubmissions: 0,
  });

  useEffect(() => {
    if (user?.role !== 'admin') {
      return;
    }

    const fetchQuestions = async () => {
      try {
        // Load admin questions with full fields (answer, hint, meta_position)
        const data = await api.getAdminQuestions();
        setQuestions(data);
      } catch (error) {
        console.error('Failed to fetch questions:', error);
      }
    };

    const fetchStats = async () => {
      try {
        const statsRes = await api.getAdminStats();
        setStats(statsRes);
      } catch {}
    };

    const fetchEvent = async () => {
      try {
        const res = await api.getEventStatus();
        setCompetitionStatus(res.is_active ? 'running' : 'paused');
      } catch {}
    };

    fetchQuestions();
    fetchStats();
    fetchEvent();
  }, [user]);

  const handleCreateQuestion = async () => {
    try {
      const payload = {
        title: newQuestion.title,
        description: newQuestion.description,
        cipher_text: newQuestion.cipherText,
        answer: newQuestion.answer,
        difficulty: newQuestion.difficulty.toLowerCase(),
        points: newQuestion.points,
        meta_fragment: (newQuestion.meta_fragment || '') || null,
        meta_position: newQuestion.meta_position === '' ? null : Number(newQuestion.meta_position),
        hint: (newQuestion.hint || '') || null,
      } as any;
      const response = await api.createQuestion(payload);
      setQuestions([...questions, response]);
      setIsModalOpen(false);
      resetForm();
    } catch (error) {
      console.error('Failed to create question:', error);
    }
  };

  const handleUpdateQuestion = async () => {
    if (!editingQuestion) return;

    try {
      const payload = {
        title: newQuestion.title,
        description: newQuestion.description,
        cipher_text: newQuestion.cipherText,
        answer: newQuestion.answer,
        difficulty: newQuestion.difficulty.toLowerCase(),
        points: newQuestion.points,
        meta_fragment: (newQuestion.meta_fragment || '') || null,
        meta_position: newQuestion.meta_position === '' ? null : Number(newQuestion.meta_position),
        hint: (newQuestion.hint || '') || null,
      } as any;
      const response = await api.updateQuestion(editingQuestion.id.toString(), payload);
      setQuestions(questions.map(q => q.id === editingQuestion.id ? response : q));
      setIsModalOpen(false);
      setEditingQuestion(null);
      resetForm();
    } catch (error) {
      console.error('Failed to update question:', error);
    }
  };

  const handleDeleteQuestion = async (id: number) => {
    if (!confirm('Are you sure you want to delete this question?')) return;

    try {
      await api.deleteQuestion(id.toString());
      setQuestions(questions.filter(q => q.id !== id));
    } catch (error) {
      console.error('Failed to delete question:', error);
    }
  };

  const resetForm = () => {
    setNewQuestion({
      title: '',
      difficulty: 'Easy',
      description: '',
      cipherText: '',
      answer: '',
      points: 100,
    });
  };

  const openCreateModal = () => {
    resetForm();
    setEditingQuestion(null);
    setIsModalOpen(true);
  };

  const openEditModal = (question: Question) => {
    setNewQuestion({
      title: question.title,
      difficulty: question.difficulty,
      description: question.description,
      cipherText: question.cipherText,
      answer: question.answer || '',
      points: question.points,
      meta_fragment: question.meta_fragment || '',
      meta_position: question.meta_position ?? '',
      hint: question.hint || '',
    });
    setEditingQuestion(question);
    setIsModalOpen(true);
  };

  const toggleCompetition = async () => {
    try {
      if (competitionStatus === 'running') {
        const res = await api.stopEvent();
        setCompetitionStatus(res.is_active ? 'running' : 'paused');
      } else {
        const res = await api.startEvent();
        setCompetitionStatus(res.is_active ? 'running' : 'paused');
      }
    } catch (e) {
      console.error('Failed to toggle competition', e);
    }
  };

  useEffect(() => {
    if (user?.role !== 'admin') return;
    const loadActivity = async () => {
      try {
        const res = await api.getAdminActivity(20);
        const container = document.getElementById('admin-activity-list');
        if (!container) return;
        container.innerHTML = '';
        if (res.items && res.items.length) {
          res.items.forEach((item: any) => {
            const div = document.createElement('div');
            div.className = 'flex items-center space-x-3 text-sm';
            const dot = document.createElement('div');
            dot.className = `w-2 h-2 rounded-full ${item.is_correct ? 'bg-emerald-400' : 'bg-orange-400'}`;
            const span = document.createElement('span');
            span.className = 'text-gray-300';
            span.textContent = `${item.user} ${item.is_correct ? 'solved' : 'attempted'} "${item.question}"`;
            const time = document.createElement('span');
            time.className = 'text-gray-500 ml-auto';
            time.textContent = item.timestamp ? new Date(item.timestamp).toLocaleTimeString() : '';
            div.appendChild(dot);
            div.appendChild(span);
            div.appendChild(time);
            container.appendChild(div);
          });
        } else {
          const empty = document.createElement('div');
          empty.className = 'text-gray-500 text-sm text-center py-6';
          empty.textContent = 'No recent activity';
          container.appendChild(empty);
        }
      } catch (e) {}
    };
    loadActivity();
    const id = setInterval(loadActivity, 10000);
    return () => clearInterval(id);
  }, [user]);

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#0d0d0d] flex items-center justify-center">
        <Card className="bg-[#111111] border-red-500/30 p-8">
          <div className="text-center">
            <div className="text-red-400 text-xl font-mono mb-4">ACCESS DENIED</div>
            <div className="text-gray-400">Admin privileges required</div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d0d0d] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-mono text-3xl font-bold text-white mb-2">
              Admin <span className="text-[#00ff88]">Panel</span>
            </h1>
            <p className="text-gray-400">Manage the competition and monitor activity</p>
          </div>

          <div className="flex items-center space-x-4">
            <div className={`px-3 py-1 rounded text-sm font-medium ${
              competitionStatus === 'running' 
                ? 'bg-[#00ff88]/10 text-[#00ff88] border border-[#00ff88]/30' 
                : 'bg-orange-400/10 text-orange-400 border border-orange-400/30'
            }`}>
              {competitionStatus === 'running' ? 'LIVE' : 'PAUSED'}
            </div>

            <Button
              onClick={toggleCompetition}
              variant="outline"
              className="border-[#333333] text-gray-300 hover:border-[#00ff88] hover:text-[#00ff88]"
            >
              {competitionStatus === 'running' ? (
                <>
                  <Pause className="w-4 h-4 mr-2" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Start
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-[#111111] border-[#333333] p-6">
            <div className="flex items-center space-x-3">
              <Users className="w-8 h-8 text-[#00ff88]" />
              <div>
                <div className="font-mono text-2xl font-bold text-[#00ff88]">
                  {stats.totalUsers}
                </div>
                <div className="text-gray-400 text-sm uppercase tracking-wider">
                  Total Users
                </div>
              </div>
            </div>
          </Card>

          <Card className="bg-[#111111] border-[#333333] p-6">
            <div className="flex items-center space-x-3">
              <Eye className="w-8 h-8 text-[#00eaff]" />
              <div>
                <div className="font-mono text-2xl font-bold text-[#00eaff]">
                  {stats.activeUsers}
                </div>
                <div className="text-gray-400 text-sm uppercase tracking-wider">
                  Active Now
                </div>
              </div>
            </div>
          </Card>

          <Card className="bg-[#111111] border-[#333333] p-6">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-orange-400/20 rounded-full flex items-center justify-center">
                <span className="text-orange-400 font-bold">S</span>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-orange-400">
                  {stats.totalSubmissions}
                </div>
                <div className="text-gray-400 text-sm uppercase tracking-wider">
                  Submissions
                </div>
              </div>
            </div>
          </Card>

          <Card className="bg-[#111111] border-[#333333] p-6">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-purple-400/20 rounded-full flex items-center justify-center">
                <span className="text-purple-400 font-bold">✓</span>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold text-purple-400">
                  {stats.correctSubmissions}
                </div>
                <div className="text-gray-400 text-sm uppercase tracking-wider">
                  Correct
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Questions Management */}
        <Card className="bg-[#111111] border-[#333333] p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-mono text-xl font-bold text-white">
              Challenge <span className="text-[#00ff88]">Management</span>
            </h2>
            <Button
              onClick={openCreateModal}
              className="bg-[#00ff88] text-black hover:bg-[#00ff88]/90"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Challenge
            </Button>
          </div>

          <div className="space-y-4">
            {questions.map((question) => (
              <div
                key={question.id}
                className="bg-[#0d0d0d] border border-[#333333] rounded-lg p-4 flex items-center justify-between"
              >
                <div className="flex-1">
                  <div className="flex items-center space-x-4 mb-2">
                    <h3 className="font-mono text-lg font-semibold text-white">
                      {question.title}
                    </h3>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      question.difficulty === 'Easy' ? 'bg-green-400/10 text-green-400 border border-green-400/30' :
                      question.difficulty === 'Medium' ? 'bg-yellow-400/10 text-yellow-400 border border-yellow-400/30' :
                      question.difficulty === 'Hard' ? 'bg-orange-400/10 text-orange-400 border border-orange-400/30' :
                      'bg-red-400/10 text-red-400 border border-red-400/30'
                    }`}>
                      {question.difficulty}
                    </span>
                    <span className="text-[#00eaff] font-mono text-sm">
                      {question.points} pts
                    </span>
                  </div>
                  <p className="text-gray-400 text-sm line-clamp-2">
                    {question.description}
                  </p>
                </div>

                <div className="flex items-center space-x-2 ml-4">
                  <Button
                    onClick={() => openEditModal(question)}
                    variant="outline"
                    size="sm"
                    className="border-[#333333] text-gray-300 hover:border-[#00eaff] hover:text-[#00eaff]"
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    onClick={() => handleDeleteQuestion(question.id)}
                    variant="outline"
                    size="sm"
                    className="border-red-500/30 text-red-400 hover:border-red-500 hover:text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Users Management */}
        <Card className="bg-[#111111] border-[#333333] p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-mono text-xl font-bold text-white">
              Users <span className="text-[#00ff88]">Management</span>
            </h2>
            <Button
              onClick={async () => {
                try {
                  const users = await api.getAdminUsers();
                  const container = document.getElementById('admin-users-list');
                  if (!container) return;
                  container.innerHTML = '';
                  (users || []).forEach((u: any) => {
                    const row = document.createElement('div');
                    row.className = 'flex items-center justify-between p-3 border border-[#333333] rounded mb-2';
                    const left = document.createElement('div');
                    left.className = 'font-mono text-sm text-white';
                    left.textContent = `${u.username} ${u.is_admin ? '(admin)' : ''}`;
                    const right = document.createElement('div');
                    const btn = document.createElement('button');
                    btn.className = u.is_blocked
                      ? 'px-3 py-1 text-sm border border-[#333333] text-gray-300 hover:border-[#00ff88] hover:text-[#00ff88] rounded'
                      : 'px-3 py-1 text-sm border border-red-500/30 text-red-400 hover:border-red-500 hover:text-red-400 rounded';
                    btn.textContent = u.is_blocked ? 'Unblock' : 'Block';
                    btn.onclick = async () => {
                      try {
                        if (u.is_blocked) {
                          await api.unblockUser(u.id);
                        } else {
                          await api.blockUser(u.id);
                        }
                        // refresh row list
                        const refreshed = await api.getAdminUsers();
                        const container2 = document.getElementById('admin-users-list');
                        if (!container2) return;
                        container2.innerHTML = '';
                        (refreshed || []).forEach((uu: any) => {
                          const r2 = document.createElement('div');
                          r2.className = 'flex items-center justify-between p-3 border border-[#333333] rounded mb-2';
                          const l2 = document.createElement('div');
                          l2.className = 'font-mono text-sm text-white';
                          l2.textContent = `${uu.username} ${uu.is_admin ? '(admin)' : ''}`;
                          const s2 = document.createElement('span');
                          s2.className = uu.is_blocked ? 'text-red-400 ml-3' : 'text-[#00ff88] ml-3';
                          s2.textContent = uu.is_blocked ? 'BLOCKED' : 'ACTIVE';
                          l2.appendChild(s2);
                          const rr = document.createElement('div');
                          const b2 = document.createElement('button');
                          b2.className = uu.is_blocked
                            ? 'px-3 py-1 text-sm border border-[#333333] text-gray-300 hover:border-[#00ff88] hover:text-[#00ff88] rounded'
                            : 'px-3 py-1 text-sm border border-red-500/30 text-red-400 hover:border-red-500 hover:text-red-400 rounded';
                          b2.textContent = uu.is_blocked ? 'Unblock' : 'Block';
                          b2.onclick = async () => {
                            try {
                              if (uu.is_blocked) { await api.unblockUser(uu.id); } else { await api.blockUser(uu.id); }
                              (document.getElementById('refresh-users-btn') as HTMLButtonElement)?.click();
                            } catch {}
                          };
                          rr.appendChild(b2);
                          r2.appendChild(l2);
                          r2.appendChild(rr);
                          container2.appendChild(r2);
                        });
                      } catch {}
                    };
                    const status = document.createElement('span');
                    status.className = u.is_blocked ? 'text-red-400 ml-3' : 'text-[#00ff88] ml-3';
                    status.textContent = u.is_blocked ? 'BLOCKED' : 'ACTIVE';
                    left.appendChild(status);
                    right.appendChild(btn);
                    row.appendChild(left);
                    row.appendChild(right);
                    container.appendChild(row);
                  });
                } catch (e) {}
              }}
              id="refresh-users-btn"
              variant="outline"
              className="border-[#333333] text-gray-300 hover:border-[#00ff88] hover:text-[#00ff88]"
            >
              Refresh Users
            </Button>
          </div>
          <div id="admin-users-list"></div>
        </Card>

        {/* Recent Activity */}
        <Card className="bg-[#111111] border-[#333333] p-6">
          <h2 className="font-mono text-xl font-bold text-white mb-6">
            Recent <span className="text-[#00eaff]">Activity</span>
          </h2>
          <div className="space-y-3" id="admin-activity-list"></div>
        </Card>
      </div>

      {/* Question Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl bg-[#111111] border-[#333333] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-mono text-xl text-[#00ff88]">
              {editingQuestion ? 'Edit Challenge' : 'Create New Challenge'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-300 uppercase tracking-wider">
                  Title
                </label>
                <Input
                  value={newQuestion.title}
                  onChange={(e) => setNewQuestion({ ...newQuestion, title: e.target.value })}
                  className="bg-[#0d0d0d] border-[#333333] text-white"
                  placeholder="Challenge title"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-300 uppercase tracking-wider">
                  Difficulty
                </label>
                <Select
                  value={newQuestion.difficulty}
                  onValueChange={(value: 'Easy' | 'Medium' | 'Hard') =>
                    setNewQuestion({ ...newQuestion, difficulty: value })
                  }
                >
                  <SelectTrigger className="bg-[#0d0d0d] border-[#333333] text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#111111] border-[#333333]">
                    <SelectItem value="Easy">Easy</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="Hard">Hard</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300 uppercase tracking-wider">
                Description
              </label>
              <Textarea
                value={newQuestion.description}
                onChange={(e) => setNewQuestion({ ...newQuestion, description: e.target.value })}
                className="bg-[#0d0d0d] border-[#333333] text-white min-h-[100px]"
                placeholder="Describe the challenge and provide instructions"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300 uppercase tracking-wider">
                Cipher Text
              </label>
              <Textarea
                value={newQuestion.cipherText}
                onChange={(e) => setNewQuestion({ ...newQuestion, cipherText: e.target.value })}
                className="bg-[#0d0d0d] border-[#333333] text-white font-mono"
                placeholder="The encrypted message participants need to decode"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-300 uppercase tracking-wider">
                  Answer
                </label>
                <Input
                  value={newQuestion.answer}
                  onChange={(e) => setNewQuestion({ ...newQuestion, answer: e.target.value })}
                  className="bg-[#0d0d0d] border-[#333333] text-white font-mono"
                  placeholder="Correct answer"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-300 uppercase tracking-wider">
                  Points
                </label>
                <Input
                  type="number"
                  value={newQuestion.points}
                  onChange={(e) => setNewQuestion({ ...newQuestion, points: parseInt(e.target.value) || 0 })}
                  className="bg-[#0d0d0d] border-[#333333] text-white"
                  placeholder="100"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300 uppercase tracking-wider">
                Hint
              </label>
              <Textarea
                value={newQuestion.hint}
                onChange={(e) => setNewQuestion({ ...newQuestion, hint: e.target.value })}
                className="bg-[#0d0d0d] border-[#333333] text-white font-mono"
                placeholder="Optional hint text for this challenge"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-300 uppercase tracking-wider">
                  Meta Fragment (string)
                </label>
                <Input
                  value={newQuestion.meta_fragment}
                  onChange={(e) => setNewQuestion({ ...newQuestion, meta_fragment: e.target.value })}
                  className="bg-[#0d0d0d] border-[#333333] text-white font-mono"
                  placeholder="e.g., fragment"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-300 uppercase tracking-wider">
                  Meta Position
                </label>
                <Input
                  type="number"
                  value={newQuestion.meta_position as number | ''}
                  onChange={(e) => setNewQuestion({ ...newQuestion, meta_position: e.target.value === '' ? '' : parseInt(e.target.value) || '' })}
                  className="bg-[#0d0d0d] border-[#333333] text-white"
                  placeholder="e.g., 1"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <Button
                onClick={() => setIsModalOpen(false)}
                variant="outline"
                className="border-[#333333] text-gray-300"
              >
                Cancel
              </Button>
              <Button
                onClick={editingQuestion ? handleUpdateQuestion : handleCreateQuestion}
                className="bg-[#00ff88] text-black hover:bg-[#00ff88]/90"
              >
                {editingQuestion ? 'Update' : 'Create'} Challenge
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};