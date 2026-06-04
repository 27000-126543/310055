import { useState } from 'react';
import {
  User,
  Mail,
  Phone,
  Shield,
  Bell,
  Lock,
  Eye,
  EyeOff,
  Save,
  CheckCircle,
  AlertCircle,
  Package,
  Truck,
  Thermometer,
  FileText
} from 'lucide-react';
import Layout from '@/components/Layout';
import { useAuthStore } from '@/store/auth';
import { api } from '@/utils/api';
import { cn } from '@/lib/utils';
import type { MessageType } from '../../shared/types';
import { ROLE_LABELS } from '../../shared/types';

const NOTIFICATION_TYPES: { key: MessageType; label: string; icon: typeof Package }[] = [
  { key: 'order_created', label: '订单创建通知', icon: Package },
  { key: 'order_assigned', label: '订单分配通知', icon: Truck },
  { key: 'temperature_alert', label: '温度告警通知', icon: Thermometer },
  { key: 'delivery_arrived', label: '送达通知', icon: Truck },
  { key: 'complaint_submitted', label: '投诉提交通知', icon: FileText },
  { key: 'compensation_generated', label: '赔付通知', icon: FileText },
  { key: 'system_notification', label: '系统通知', icon: Bell },
];

export default function Profile() {
  const { user, logout } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'info' | 'password' | 'notifications'>('info');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [notifications, setNotifications] = useState<Record<MessageType, boolean>>({
    order_created: true,
    order_assigned: true,
    outbound_completed: true,
    temperature_alert: true,
    delivery_arrived: true,
    signature_completed: true,
    complaint_submitted: true,
    compensation_generated: true,
    report_generated: true,
    system_notification: true,
  });

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setErrorMessage('两次输入的新密码不一致');
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setErrorMessage('新密码长度不能少于6位');
      return;
    }

    setSaving(true);
    try {
      await api.put('/api/user/password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setSuccessMessage('密码修改成功');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      console.error('Failed to update password:', error);
      setErrorMessage('密码修改失败，请检查当前密码是否正确');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleNotification = async (type: MessageType) => {
    const newValue = !notifications[type];
    setNotifications(prev => ({ ...prev, [type]: newValue }));
    try {
      await api.put('/api/user/notifications', {
        type,
        enabled: newValue,
      });
    } catch (error) {
      console.error('Failed to update notification:', error);
      setNotifications(prev => ({ ...prev, [type]: !newValue }));
    }
  };

  const tabs = [
    { key: 'info', label: '个人信息', icon: User },
    { key: 'password', label: '修改密码', icon: Lock },
    { key: 'notifications', label: '通知设置', icon: Bell },
  ] as const;

  if (!user) {
    return (
      <Layout>
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-48" />
          <div className="h-64 bg-gray-200 rounded-xl" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">个人中心</h1>

        <div className="bg-gradient-to-r from-blue-600 to-cyan-500 rounded-xl p-6 text-white">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center">
              <User className="w-10 h-10" />
            </div>
            <div>
              <h2 className="text-2xl font-bold">{user.name}</h2>
              <p className="text-white/80 mt-1">@{user.username}</p>
              <div className="flex items-center gap-2 mt-2">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/20">
                  <Shield className="w-3 h-3 mr-1" />
                  {ROLE_LABELS[user.role]}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="flex border-b border-gray-100">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  onClick={() => {
                    setActiveTab(tab.key);
                    setSuccessMessage('');
                    setErrorMessage('');
                  }}
                  className={cn(
                    'flex items-center gap-2 px-6 py-4 font-medium transition-colors border-b-2',
                    activeTab === tab.key
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-6">
            {successMessage && (
              <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2 text-green-700">
                <CheckCircle className="w-5 h-5" />
                {successMessage}
              </div>
            )}

            {errorMessage && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
                <AlertCircle className="w-5 h-5" />
                {errorMessage}
              </div>
            )}

            {activeTab === 'info' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">姓名</label>
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                        <User className="w-5 h-5 text-gray-400" />
                        <span className="text-gray-900">{user.name}</span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">用户名</label>
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                        <User className="w-5 h-5 text-gray-400" />
                        <span className="text-gray-900">{user.username}</span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">角色</label>
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                        <Shield className="w-5 h-5 text-gray-400" />
                        <span className="text-gray-900">{ROLE_LABELS[user.role]}</span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">邮箱</label>
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                        <Mail className="w-5 h-5 text-gray-400" />
                        <span className="text-gray-900">{user.email}</span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">手机号</label>
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                        <Phone className="w-5 h-5 text-gray-400" />
                        <span className="text-gray-900">{user.phone}</span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">注册时间</label>
                      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                        <FileText className="w-5 h-5 text-gray-400" />
                        <span className="text-gray-900">{new Date(user.createdAt).toLocaleDateString('zh-CN')}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100">
                  <button
                    onClick={() => {
                      logout();
                      window.location.href = '/login';
                    }}
                    className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    退出登录
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'password' && (
              <form onSubmit={handleUpdatePassword} className="max-w-md space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">当前密码</label>
                  <div className="relative">
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={passwordForm.currentPassword}
                      onChange={(e) => setPasswordForm(prev => ({ ...prev, currentPassword: e.target.value }))}
                      required
                      className="w-full px-4 py-2 pr-10 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="请输入当前密码"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">新密码</label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm(prev => ({ ...prev, newPassword: e.target.value }))}
                      required
                      className="w-full px-4 py-2 pr-10 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="请输入新密码（至少6位）"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">确认新密码</label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                      required
                      className="w-full px-4 py-2 pr-10 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="请再次输入新密码"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    {saving ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        修改中...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        保存修改
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {activeTab === 'notifications' && (
              <div className="space-y-3">
                <p className="text-sm text-gray-500 mb-4">设置您希望接收的通知类型</p>
                {NOTIFICATION_TYPES.map((item) => {
                  const Icon = item.icon;
                  const enabled = notifications[item.key];
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          'p-2 rounded-lg',
                          enabled ? 'bg-blue-100 text-blue-600' : 'bg-gray-200 text-gray-400'
                        )}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className={cn(
                          'font-medium',
                          enabled ? 'text-gray-900' : 'text-gray-400'
                        )}>
                          {item.label}
                        </span>
                      </div>
                      <button
                        onClick={() => handleToggleNotification(item.key)}
                        className={cn(
                          'relative w-12 h-6 rounded-full transition-colors',
                          enabled ? 'bg-blue-600' : 'bg-gray-300'
                        )}
                      >
                        <span className={cn(
                          'absolute top-1 w-4 h-4 bg-white rounded-full transition-transform shadow',
                          enabled ? 'left-7' : 'left-1'
                        )} />
                      </button>
                    </div>
                  );
                })}

                <div className="pt-4">
                  <button
                    onClick={() => {
                      const allEnabled = Object.values(notifications).every(v => v);
                      const newValue = !allEnabled;
                      const updated = Object.keys(notifications).reduce((acc, key) => {
                        acc[key as MessageType] = newValue;
                        return acc;
                      }, {} as Record<MessageType, boolean>);
                      setNotifications(updated);
                    }}
                    className="text-sm text-blue-600 hover:text-blue-700"
                  >
                    {Object.values(notifications).every(v => v) ? '全部关闭' : '全部开启'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
