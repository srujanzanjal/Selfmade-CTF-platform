import React, { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { Shield, Eye, EyeOff, Lock, User, CircleAlert as AlertCircle, Check } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { useAuth } from '../contexts/AuthContext';

export const Register: React.FC = () => {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { register, user } = useAuth();
  const navigate = useNavigate();

  // Redirect if already logged in
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const validateForm = () => {
    if (!formData.username || !formData.password || !formData.confirmPassword) {
      setError('All fields are required');
      return false;
    }

    if (formData.username.length < 3) {
      setError('Username must be at least 3 characters long');
      return false;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      return false;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);
    setError('');

    try {
      await register(formData.username, formData.password, formData.confirmPassword);
      navigate('/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed';
      if (msg.toLowerCase().includes('exists') || msg.toLowerCase().includes('already')) {
        setError('Username already exists!');
      } else {
        setError(msg);
      }
    }

    setLoading(false);
  };

  const getPasswordStrength = (password: string) => {
    let strength = 0;
    if (password.length >= 6) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    return strength;
  };

  const passwordStrength = getPasswordStrength(formData.password);
  const passwordStrengthLabel = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'][passwordStrength];
  const passwordStrengthColor = ['red', 'orange', 'yellow', 'blue', 'green'][passwordStrength];

  return (
    <div className="min-h-screen bg-[#0d0d0d] flex items-center justify-center py-8 relative">
      {/* Background Effects */}
      <div className="absolute inset-0 cyber-grid opacity-10" />
      
      {/* Register Card */}
      <Card className="w-full max-w-md bg-[#111111] border-[#333333] p-8 mx-4 scanlines">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <Shield className="w-12 h-12 text-[#00ff88] glow-green" />
          </div>
          <h1 className="font-mono text-2xl font-bold text-white mb-2">
            CREATE <span className="text-[#00ff88]">ACCOUNT</span>
          </h1>
          <p className="text-gray-400 text-sm">
            Join the hunt for cryptographic supremacy
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-3 bg-red-500/10 border border-red-500/30 rounded-lg flex items-center space-x-2 text-red-400">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Username Field */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300 uppercase tracking-wider">
              Username
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
              <Input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                className="bg-[#0d0d0d] border-[#333333] text-white pl-10 focus:border-[#00ff88] font-mono"
                placeholder="Choose username"
                required
                disabled={loading}
              />
              {formData.username.length >= 3 && (
                <Check className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#00ff88]" />
              )}
            </div>
          </div>

          

          {/* Password Field */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300 uppercase tracking-wider">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
              <Input
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="bg-[#0d0d0d] border-[#333333] text-white pl-10 pr-10 focus:border-[#00ff88] font-mono"
                placeholder="Create password"
                required
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-[#00ff88] transition-colors"
                disabled={loading}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            
            {/* Password Strength Indicator */}
            {formData.password && (
              <div className="space-y-1">
                <div className="flex space-x-1">
                  {[1, 2, 3, 4].map((level) => (
                    <div
                      key={level}
                      className={`h-1 flex-1 rounded ${
                        passwordStrength >= level
                          ? `bg-${passwordStrengthColor}-400`
                          : 'bg-gray-700'
                      }`}
                    />
                  ))}
                </div>
                <span className={`text-xs text-${passwordStrengthColor}-400`}>
                  {passwordStrengthLabel}
                </span>
              </div>
            )}
          </div>

          {/* Confirm Password Field */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300 uppercase tracking-wider">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
              <Input
                type={showConfirmPassword ? 'text' : 'password'}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                className="bg-[#0d0d0d] border-[#333333] text-white pl-10 pr-10 focus:border-[#00ff88] font-mono"
                placeholder="Confirm password"
                required
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-[#00ff88] transition-colors"
                disabled={loading}
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              {formData.confirmPassword && formData.password === formData.confirmPassword && (
                <Check className="absolute right-10 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#00ff88]" />
              )}
            </div>
          </div>

          {/* Register Button */}
          <Button
            type="submit"
            className="w-full bg-[#00ff88] text-black hover:bg-[#00ff88]/90 font-bold py-3"
            disabled={loading || !formData.username || !formData.password || !formData.confirmPassword}
          >
            {loading ? (
              <span className="flex items-center space-x-2">
                <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                <span>CREATING ACCOUNT...</span>
              </span>
            ) : (
              'JOIN THE HUNT'
            )}
          </Button>
        </form>

        {/* Terms */}
        <div className="mt-6 text-center">
          <p className="text-xs text-gray-500">
            By registering, you agree to compete fairly and follow the rules of engagement.
          </p>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-gray-400 text-sm">
            Already have an account?{' '}
            <Link to="/login" className="text-[#00eaff] hover:underline font-semibold">
              Login Here
            </Link>
          </p>
          <div className="mt-4">
            <Link to="/" className="text-gray-500 hover:text-gray-300 text-sm">
              ← Back to Home
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
};