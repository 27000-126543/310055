import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, User, Lock, Loader2, Snowflake } from 'lucide-react';
import { useAuthStore } from '@/store/auth';
import { cn } from '@/lib/utils';
import type { UserRole } from '../../shared/types';
import { ROLE_LABELS } from '../../shared/types';

const testAccounts: Array<{ username: string; name: string; role: UserRole }> = [
  { username: 'customer1', name: '李生鲜', role: 'customer' },
  { username: 'customer2', name: '王医药', role: 'customer' },
  { username: 'dispatcher1', name: '张调度', role: 'dispatcher' },
  { username: 'warehouse1', name: '赵仓管', role: 'warehouse' },
  { username: 'driver1', name: '刘司机', role: 'driver' },
  { username: 'driver2', name: '陈司机', role: 'driver' },
  { username: 'finance1', name: '孙财务', role: 'finance' },
];

export default function Login() {
  const navigate = useNavigate();
  const { login, loading, user } = useAuthStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole | 'all'>('all');
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({});

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const filteredAccounts = selectedRole === 'all'
    ? testAccounts
    : testAccounts.filter(a => a.role === selectedRole);

  const validate = () => {
    const newErrors: { username?: string; password?: string } = {};
    if (!username.trim()) {
      newErrors.username = '请输入用户名';
    }
    if (!password.trim()) {
      newErrors.password = '请输入密码';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      await login({ username, password });
      navigate('/dashboard');
    } catch (error) {
      setErrors({ username: '用户名或密码错误' });
    }
  };

  const selectAccount = (account: typeof testAccounts[0]) => {
    setUsername(account.username);
    setPassword('123456');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 via-cyan-500 to-teal-400 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/10" />
      <div className="absolute top-20 left-20 w-72 h-72 bg-white/10 rounded-full blur-3xl" />
      <div className="absolute bottom-20 right-20 w-96 h-96 bg-cyan-300/20 rounded-full blur-3xl" />

      <div className="relative w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl shadow-lg mb-4">
            <Snowflake className="w-8 h-8 text-cyan-500" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">冷链运输管理系统</h1>
          <p className="text-white/80">全程温控 智能追溯</p>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6 text-center">账号登录</h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">用户名</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="请输入用户名"
                  className={cn(
                    'w-full pl-10 pr-4 py-3 border rounded-lg focus:outline-none focus:ring-2 transition-colors',
                    errors.username
                      ? 'border-red-300 focus:ring-red-200'
                      : 'border-gray-200 focus:ring-cyan-200 focus:border-cyan-400'
                  )}
                />
              </div>
              {errors.username && (
                <p className="mt-1 text-sm text-red-500">{errors.username}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">密码</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="请输入密码"
                  className={cn(
                    'w-full pl-10 pr-12 py-3 border rounded-lg focus:outline-none focus:ring-2 transition-colors',
                    errors.password
                      ? 'border-red-300 focus:ring-red-200'
                      : 'border-gray-200 focus:ring-cyan-200 focus:border-cyan-400'
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-sm text-red-500">{errors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-medium rounded-lg hover:from-cyan-600 hover:to-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  登录中...
                </>
              ) : (
                '登 录'
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm text-gray-500">快速选择角色：</span>
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() => setSelectedRole('all')}
                  className={cn(
                    'px-2 py-0.5 text-xs rounded-full transition-colors',
                    selectedRole === 'all'
                      ? 'bg-cyan-500 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  )}
                >
                  全部
                </button>
                {(['customer', 'dispatcher', 'warehouse', 'driver', 'finance'] as UserRole[]).map((role) => (
                  <button
                    key={role}
                    onClick={() => setSelectedRole(role)}
                    className={cn(
                      'px-2 py-0.5 text-xs rounded-full transition-colors',
                      selectedRole === role
                        ? 'bg-cyan-500 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    )}
                  >
                    {ROLE_LABELS[role]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {filteredAccounts.map((account) => (
                <button
                  key={account.username}
                  onClick={() => selectAccount(account)}
                  className={cn(
                    'p-2 text-left text-sm rounded-lg border transition-all',
                    username === account.username
                      ? 'border-cyan-400 bg-cyan-50'
                      : 'border-gray-200 hover:border-cyan-200 hover:bg-gray-50'
                  )}
                >
                  <div className="font-medium text-gray-800">{account.name}</div>
                  <div className="text-xs text-gray-500">{ROLE_LABELS[account.role]}</div>
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs text-gray-400 text-center">默认密码：123456</p>
          </div>
        </div>
      </div>
    </div>
  );
}
