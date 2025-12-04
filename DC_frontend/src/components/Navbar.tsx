import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Shield, User, Trophy, Hop as Home, LogOut, Settings } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Button } from './ui/button';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path: string) => location.pathname === path;

  const navItems = [
    { path: '/dashboard', icon: Home, label: 'Dashboard' },
    { path: '/leaderboard', icon: Trophy, label: 'Leaderboard' },
    { path: '/profile', icon: User, label: 'Profile' },
  ];

  if (user?.role === 'admin') {
    navItems.push({ path: '/admin', icon: Settings, label: 'Admin' });
  }

  return (
    <nav className="bg-[#111111] border-b border-[#333333] sticky top-0 z-50 scanlines">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <Shield className="w-8 h-8 text-[#00ff88]" />
            <span className="font-mono text-xl font-bold text-white">
              CIPHER<span className="text-[#00ff88]">HUNT</span>
            </span>
          </Link>

          {/* Navigation Items */}
          {user && (
            <div className="hidden md:flex items-center space-x-8">
              {navItems.map(({ path, icon: Icon, label }) => (
                <Link
                  key={path}
                  to={path}
                  className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                    isActive(path)
                      ? 'text-[#00ff88] border-glow-green bg-[#00ff88]/10'
                      : 'text-gray-300 hover:text-[#00eaff] hover:bg-gray-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </Link>
              ))}
            </div>
          )}

          {/* User Info & Actions */}
          <div className="flex items-center space-x-4">
            {user ? (
              <>
                <div className="hidden sm:flex items-center space-x-4 text-sm">
                  <div className="text-gray-300">
                    <span className="font-mono">Score: </span>
                    <span className="text-[#00ff88] font-bold">{user.score}</span>
                  </div>
                  <div className="text-gray-300">
                    <span className="font-mono">@{user.username}</span>
                  </div>
                </div>
                <Button
                  onClick={handleLogout}
                  variant="outline"
                  size="sm"
                  className="border-[#333333] text-gray-300 hover:border-[#00ff88] hover:text-[#00ff88]"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </Button>
              </>
            ) : (
              <div className="flex items-center space-x-2">
                <Link to="/login">
                  <Button variant="outline" size="sm" className="border-[#333333] text-gray-300 hover:border-[#00eaff] hover:text-[#00eaff]">
                    Login
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm" className="bg-[#00ff88] text-black hover:bg-[#00ff88]/90">
                    Register
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          {user && (
            <div className="md:hidden">
              <select
                value={location.pathname}
                onChange={(e) => navigate(e.target.value)}
                className="bg-[#111111] border border-[#333333] text-white rounded px-2 py-1 text-sm"
              >
                {navItems.map(({ path, label }) => (
                  <option key={path} value={path}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};