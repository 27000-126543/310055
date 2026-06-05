import { useState, useEffect } from 'react';
import { User, Phone, Mail, Building2, Shield, Calendar, Lock, Edit2, Save, X, RefreshCw } from 'lucide-react';
import { api } from '@/utils/api';
import { cn } from '@/lib/utils';
import type { User as UserType } from '../../shared/types';

export default function Profile() {
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [user, setUser] = useState<UserType | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    email: '',
  });
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await api.get<UserType>('/api/auth/profile');
      const data = await res.json();
      setUser(data);
      setEditForm({
        name: data?.name || '',
        phone: data?.phone || '',
        email: data?.email || '',
      });
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      alert('加载个人信息失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSaveProfile = async () => {
    if (!editForm.name.trim()) {
      alert('姓名不能为空');
      return;
    }
    if (!editForm.phone.trim()) {
      alert('手机号不能为空');
      return;
    }
    setUpdating(true);
    try {
      await api.put('/api/auth/profile', {
        name: editForm.name,
        phone: editForm.phone,
        email: editForm.email,
      });
      setUser((prev) =>
        prev ? { ...prev, name: editForm.name, phone: editForm.phone, email: editForm.email } : null
      );
      setIsEditing(false);
      alert('个人信息更新成功');
    } catch (error) {
      console.error('Failed to update profile:', error);
      alert('更新失败，请稍后重试');
    } finally {
      setUpdating(false);
    }
  };

  const handleChangePassword = () => {
    if (!passwordForm.oldPassword) {
      alert('请输入原密码');
      return;
    }
    if (!passwordForm.newPassword) {
      alert('请输入新密码');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      alert('新密码长度不能少于6位');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      alert('两次输入的新密码不一致');
      return;
    }
    alert('修改密码功能开发中...');
    setShowPasswordModal(false);
    setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin':
        return '系统管理员';
      case 'warehouse':
        return '仓库管理员';
      case 'dispatcher':
        return '调度员';
      case 'driver':
        return '司机';
      case 'finance':
        return '财务人员';
      case 'customer':
        return '客户';
      default:
        return role;
    }
  };

  const profileItems = user
    ? [
        { icon: User, label: '姓名', value: user.name },
        { icon: Phone, label: '手机号', value: user.phone },
        { icon: Mail, label: '邮箱', value: user.email || '-' },
        { icon: Shield, label: '角色', value: getRoleLabel(user.role) },
        { icon: Building2, label: '所属部门', value: user.department || '-' },
        {
          icon: Calendar,
          label: '创建时间',
          value: user.createdAt ? new Date(user.createdAt).toLocaleString('zh-CN') : '-',
        },
      ]
    : [];

  return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">个人中心</h1>
          <button
            onClick={fetchProfile}
            className="px-4 py-2 text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors flex items-center gap-2"
          >
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
            刷新
          </button>
        </div>

        {loading ? (
          <div className="bg-white rounded-xl shadow-sm p-8">
            <div className="animate-pulse space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 bg-gray-200 rounded-full" />
                <div className="space-y-2">
                  <div className="h-5 bg-gray-200 rounded w-32" />
                  <div className="h-4 bg-gray-200 rounded w-24" />
                </div>
              </div>
              <div className="space-y-3 pt-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-12 bg-gray-100 rounded-lg" />
                ))}
              </div>
            </div>
          </div>
        ) : user ? (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-cyan-500 to-blue-600 p-6 text-white">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center text-4xl font-bold">
                  {user.name.charAt(0)}
                </div>
                <div className="flex-1">
                  <h2 className="text-2xl font-bold">{user.name}</h2>
                  <p className="text-cyan-100">{getRoleLabel(user.role)}</p>
                  {user.department && (
                    <p className="text-cyan-100 text-sm mt-1">{user.department}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-cyan-100 text-sm">员工编号</p>
                  <p className="font-mono font-bold">EMP-{String(user.id).padStart(4, '0')}</p>
                </div>
              </div>
            </div>

            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800">个人信息</h3>
                {!isEditing ? (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="px-4 py-2 text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors flex items-center gap-2"
                  >
                    <Edit2 className="w-4 h-4" />
                    编辑
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setIsEditing(false);
                        setEditForm({ name: user.name, phone: user.phone, email: user.email || '' });
                      }}
                      className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors flex items-center gap-2"
                    >
                      <X className="w-4 h-4" />
                      取消
                    </button>
                    <button
                      onClick={handleSaveProfile}
                      disabled={updating}
                      className={cn(
                        'px-4 py-2 rounded-lg transition-colors flex items-center gap-2',
                        updating
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          : 'bg-cyan-500 text-white hover:bg-cyan-600'
                      )}
                    >
                      <Save className={cn('w-4 h-4', updating && 'animate-spin')} />
                      {updating ? '保存中...' : '保存'}
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                {profileItems.map((item, index) => {
                  const ItemIcon = item.icon;
                  const isEditable = (item.label === '姓名' || item.label === '手机号' || item.label === '邮箱') && isEditing;
                  return (
                    <div
                      key={index}
                      className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-lg bg-cyan-100 flex items-center justify-center mr-4">
                        <ItemIcon className="w-5 h-5 text-cyan-600" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-gray-500">{item.label}</p>
                        {isEditable ? (
                          <input
                            type="text"
                            value={item.label === '姓名' ? editForm.name : item.label === '手机号' ? editForm.phone : editForm.email}
                            onChange={(e) =>
                              setEditForm((prev) => ({
                                ...prev,
                                [item.label === '姓名' ? 'name' : item.label === '手机号' ? 'phone' : 'email']: e.target.value,
                              }))
                            }
                            className="w-full mt-0.5 px-3 py-1.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
                          />
                        ) : (
                          <p className="font-medium text-gray-800">{item.value}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 pt-6 border-t border-gray-100">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">安全设置</h3>
                <button
                  onClick={() => setShowPasswordModal(true)}
                  className="w-full flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center mr-4">
                    <Lock className="w-5 h-5 text-orange-600" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-medium text-gray-800">修改密码</p>
                    <p className="text-sm text-gray-500">定期修改密码以确保账户安全</p>
                  </div>
                  <Edit2 className="w-5 h-5 text-gray-400" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-500">
            <User className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p>加载个人信息失败，请刷新重试</p>
          </div>
        )}

        {showPasswordModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl w-full max-w-md mx-4 overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800">修改密码</h3>
                <button
                  onClick={() => {
                    setShowPasswordModal(false);
                    setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
                  }}
                  className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">原密码</label>
                  <input
                    type="password"
                    value={passwordForm.oldPassword}
                    onChange={(e) => setPasswordForm((prev) => ({ ...prev, oldPassword: e.target.value }))}
                    placeholder="请输入原密码"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">新密码</label>
                  <input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))}
                    placeholder="请输入新密码（至少6位）"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">确认新密码</label>
                  <input
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                    placeholder="请再次输入新密码"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => {
                      setShowPasswordModal(false);
                      setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
                    }}
                    className="flex-1 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleChangePassword}
                    className="flex-1 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors flex items-center justify-center gap-2"
                  >
                    <Lock className="w-4 h-4" />
                    确认修改
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
  );
}
