import { useState } from 'react';
import { Bell, LogOut, User, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuthStore } from '../../store/auth';
import { useUIStore } from '../../store/ui';
import { formatRole } from '../../utils/format';

export default function Header() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const messages = useUIStore((state) => state.messages);
  const markMessageAsRead = useUIStore((state) => state.markMessageAsRead);
  const webSocketStatus = useUIStore((state) => state.webSocketStatus);

  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const unreadCount = messages.filter((m) => !m.isRead).length;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleMessageClick = (id: number) => {
    markMessageAsRead(id);
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-gray-200 bg-white px-6">
      <div className="flex items-center">
        <h1 className="text-xl font-semibold text-gray-900">冷链物流管理系统</h1>
        <div className="ml-4 flex items-center">
          <span
            className={cn(
              'inline-flex h-2 w-2 rounded-full',
              webSocketStatus === 'connected' && 'bg-green-500',
              webSocketStatus === 'connecting' && 'bg-yellow-500',
              webSocketStatus === 'error' && 'bg-red-500',
              webSocketStatus === 'disconnected' && 'bg-gray-400'
            )}
          />
          <span className="ml-2 text-sm text-gray-500">
            {webSocketStatus === 'connected' && '实时连接'}
            {webSocketStatus === 'connecting' && '连接中...'}
            {webSocketStatus === 'error' && '连接错误'}
            {webSocketStatus === 'disconnected' && '已断开'}
          </span>
        </div>
      </div>

      <div className="flex items-center space-x-4">
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-medium text-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 z-10 mt-2 w-80 rounded-lg border border-gray-200 bg-white shadow-lg">
              <div className="border-b border-gray-200 px-4 py-3">
                <h3 className="font-medium text-gray-900">通知</h3>
              </div>
              <div className="max-h-96 overflow-y-auto">
                {messages.length === 0 ? (
                  <div className="p-4 text-center text-sm text-gray-500">暂无通知</div>
                ) : (
                  messages.slice(0, 10).map((message) => (
                    <div
                      key={message.id}
                      onClick={() => handleMessageClick(message.id)}
                      className={cn(
                        'cursor-pointer border-b border-gray-100 px-4 py-3 hover:bg-gray-50',
                        !message.isRead && 'bg-blue-50'
                      )}
                    >
                      <div className="flex items-start justify-between">
                        <p className="text-sm font-medium text-gray-900">{message.title}</p>
                        {!message.isRead && <span className="h-2 w-2 rounded-full bg-blue-500" />}
                      </div>
                      <p className="mt-1 text-sm text-gray-600">{message.content}</p>
                      <p className="mt-1 text-xs text-gray-400">
                        {new Date(message.createdAt).toLocaleString('zh-CN')}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center space-x-2 rounded-lg px-3 py-2 text-gray-700 transition-colors hover:bg-gray-100"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500">
              <User className="h-4 w-4 text-white" />
            </div>
            <div className="text-left">
              <p className="text-sm font-medium">{user?.name}</p>
              <p className="text-xs text-gray-500">{user && formatRole(user.role)}</p>
            </div>
            <ChevronDown className="h-4 w-4" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 z-10 mt-2 w-48 rounded-lg border border-gray-200 bg-white shadow-lg">
              <div className="border-b border-gray-200 px-4 py-3">
                <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                <p className="text-sm text-gray-500">{user?.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="flex w-full items-center space-x-2 px-4 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-100"
              >
                <LogOut className="h-4 w-4" />
                <span>退出登录</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
