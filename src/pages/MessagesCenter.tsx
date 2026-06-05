import { useState, useEffect } from 'react';
import { Bell, CheckCheck, Clock, AlertTriangle, Package, DollarSign, MessageSquare, CheckCircle } from 'lucide-react';
import { api } from '@/utils/api';
import { formatDateTime } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Message } from '../../shared/types';

type Tab = 'all' | 'unread' | 'read';

export default function MessagesCenter() {
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeTab, setActiveTab] = useState<Tab>('all');
  const [markingId, setMarkingId] = useState<number | null>(null);

  const fetchMessages = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ messages: Message[]; unreadCount: number }>('/api/messages');
      const data = await res.json() || { messages: [], unreadCount: 0 };
      setMessages(data.messages || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (error) {
      console.error('Failed to fetch messages:', error);
      alert('加载消息失败，请稍后重试');
      setMessages([]);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, []);

  const handleMarkRead = async (messageId: number) => {
    setMarkingId(messageId);
    try {
      await api.put(`/api/messages/${messageId}/read`);
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Failed to mark read:', error);
      alert('操作失败，请稍后重试');
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    setMarkingAll(true);
    try {
      const unreadMessages = messages.filter((m) => !m.isRead);
      await Promise.all(
        unreadMessages.map((m) => api.put(`/api/messages/${m.id}/read`))
      );
      setMessages((prev) => prev.map((m) => ({ ...m, isRead: true })));
      setUnreadCount(0);
      alert('全部已读');
    } catch (error) {
      console.error('Failed to mark all read:', error);
      alert('操作失败，请稍后重试');
    } finally {
      setMarkingAll(false);
    }
  };

  const filteredMessages = messages.filter((m) => {
    if (activeTab === 'unread') return !m.isRead;
    if (activeTab === 'read') return m.isRead;
    return true;
  });

  const getTypeInfo = (type: string) => {
    if (type.startsWith('order')) {
      return { label: '订单', icon: Package, className: 'text-blue-600 bg-blue-100' };
    }
    if (type.startsWith('temperature') || type === 'alert') {
      return { label: '告警', icon: AlertTriangle, className: 'text-red-600 bg-red-100' };
    }
    if (type.startsWith('finance') || type.startsWith('compensation') || type.startsWith('settlement')) {
      return { label: '财务', icon: DollarSign, className: 'text-green-600 bg-green-100' };
    }
    if (type.startsWith('system') || type.startsWith('report')) {
      return { label: '系统', icon: Bell, className: 'text-gray-600 bg-gray-100' };
    }
    return { label: '消息', icon: MessageSquare, className: 'text-cyan-600 bg-cyan-100' };
  };

  const tabs = [
    { id: 'all' as Tab, label: '全部', count: messages.length },
    { id: 'unread' as Tab, label: '未读', count: unreadCount },
    { id: 'read' as Tab, label: '已读', count: messages.length - unreadCount },
  ];

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">消息中心</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={handleMarkAllRead}
              disabled={markingAll || unreadCount === 0}
              className={cn(
                'px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2',
                markingAll || unreadCount === 0
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'text-cyan-600 hover:bg-cyan-50'
              )}
            >
              <CheckCheck className={cn('w-4 h-4', markingAll && 'animate-spin')} />
              {markingAll ? '处理中...' : '全部已读'}
            </button>
            <button
              onClick={fetchMessages}
              className="px-4 py-2 text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors"
            >
              刷新
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-cyan-100 flex items-center justify-center">
                <Bell className="w-5 h-5 text-cyan-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">全部消息</p>
                <p className="text-xl font-bold text-gray-800">{messages.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
                <Clock className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">未读消息</p>
                <p className="text-xl font-bold text-gray-800">{unreadCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">已读消息</p>
                <p className="text-xl font-bold text-gray-800">{messages.length - unreadCount}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm">
          <div className="flex border-b border-gray-100">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex-1 py-3 font-medium transition-colors relative',
                  activeTab === tab.id ? 'text-cyan-600' : 'text-gray-500 hover:text-gray-700'
                )}
              >
                {tab.label}
                <span
                  className={cn(
                    'ml-2 px-2 py-0.5 text-xs rounded-full',
                    activeTab === tab.id ? 'bg-cyan-100 text-cyan-800' : 'bg-gray-100 text-gray-600'
                  )}
                >
                  {tab.count}
                </span>
                {activeTab === tab.id && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-500" />
                )}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="p-8">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="animate-pulse mb-4">
                  <div className="h-4 bg-gray-200 rounded w-32 mb-2" />
                  <div className="h-3 bg-gray-200 rounded w-48" />
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredMessages.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <Bell className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p>暂无{activeTab === 'unread' ? '未读' : activeTab === 'read' ? '已读' : ''}消息</p>
                </div>
              ) : (
                filteredMessages.map((message) => {
                  const typeInfo = getTypeInfo(message.type);
                  const TypeIcon = typeInfo.icon;
                  return (
                    <div
                      key={message.id}
                      className={cn(
                        'p-4 hover:bg-gray-50 transition-colors',
                        !message.isRead && 'bg-cyan-50/50'
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={cn(
                            'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
                            typeInfo.className
                          )}
                        >
                          <TypeIcon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className={cn('font-medium', !message.isRead ? 'text-gray-800' : 'text-gray-600')}>
                              {!message.isRead && (
                                <span className="inline-block w-2 h-2 bg-cyan-500 rounded-full mr-2" />
                              )}
                              {message.title}
                            </h4>
                            <span className="text-xs text-gray-400 flex-shrink-0">
                              {formatDateTime(message.createdAt)}
                            </span>
                          </div>
                          <p className="text-sm text-gray-500 mt-1">{message.content}</p>
                          {!message.isRead && (
                            <button
                              onClick={() => handleMarkRead(message.id)}
                              disabled={markingId === message.id}
                              className={cn(
                                'mt-2 text-xs text-cyan-600 hover:text-cyan-700 flex items-center gap-1',
                                markingId === message.id && 'text-gray-400'
                              )}
                            >
                              <CheckCircle className="w-3 h-3" />
                              {markingId === message.id ? '处理中...' : '标记已读'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
  );
}
