import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Package,
  Truck,
  Thermometer,
  CheckCircle,
  FileText,
  AlertTriangle,
  DollarSign,
  BarChart3,
  Settings,
  CheckCheck,
  Download,
  Search,
  Filter
} from 'lucide-react';
import Layout from '@/components/Layout';
import { useAuthStore } from '@/store/auth';
import { api } from '@/utils/api';
import { formatDateTime } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Message, MessageType } from '../../shared/types';

const MESSAGE_TYPE_LABELS: Record<MessageType, string> = {
  order_created: '订单创建',
  order_assigned: '订单分配',
  outbound_completed: '出库完成',
  temperature_alert: '温度告警',
  delivery_arrived: '送达通知',
  signature_completed: '签收完成',
  complaint_submitted: '投诉提交',
  compensation_generated: '赔付通知',
  report_generated: '报表生成',
  system_notification: '系统通知',
};

const MESSAGE_TYPE_ICONS: Record<MessageType, typeof Package> = {
  order_created: Package,
  order_assigned: Truck,
  outbound_completed: Package,
  temperature_alert: Thermometer,
  delivery_arrived: Truck,
  signature_completed: CheckCircle,
  complaint_submitted: FileText,
  compensation_generated: DollarSign,
  report_generated: BarChart3,
  system_notification: Settings,
};

const MESSAGE_TYPE_COLORS: Record<MessageType, string> = {
  order_created: 'bg-blue-100 text-blue-600',
  order_assigned: 'bg-purple-100 text-purple-600',
  outbound_completed: 'bg-cyan-100 text-cyan-600',
  temperature_alert: 'bg-red-100 text-red-600',
  delivery_arrived: 'bg-green-100 text-green-600',
  signature_completed: 'bg-emerald-100 text-emerald-600',
  complaint_submitted: 'bg-orange-100 text-orange-600',
  compensation_generated: 'bg-yellow-100 text-yellow-600',
  report_generated: 'bg-indigo-100 text-indigo-600',
  system_notification: 'bg-gray-100 text-gray-600',
};

const TABS: { key: MessageType | 'all'; label: string; icon: typeof Bell }[] = [
  { key: 'all', label: '全部', icon: Bell },
  { key: 'order_created', label: '订单', icon: Package },
  { key: 'temperature_alert', label: '告警', icon: AlertTriangle },
  { key: 'delivery_arrived', label: '物流', icon: Truck },
  { key: 'system_notification', label: '系统', icon: Settings },
];

export default function MessagesCenter() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [activeTab, setActiveTab] = useState<MessageType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [markingRead, setMarkingRead] = useState<number | null>(null);

  useEffect(() => {
    const fetchMessages = async () => {
      setLoading(true);
      try {
        const res = await api.get<Message[]>('/api/messages');
        setMessages(await res.json());
      } catch (error) {
        console.error('Failed to fetch messages:', error);
        setMessages([
          {
            id: 1,
            userId: 1,
            type: 'order_created',
            title: '订单创建成功',
            content: '您的订单 ORD20240101001 已创建成功，正在等待确认。',
            relatedType: 'order',
            relatedId: 1001,
            isRead: false,
            createdAt: '2024-01-15T10:30:00Z',
          },
          {
            id: 2,
            userId: 1,
            type: 'temperature_alert',
            title: '温度异常告警',
            content: '订单 ORD20240101001 运输途中温度超标，当前温度 -10°C，阈值 -12°C。',
            relatedType: 'order',
            relatedId: 1001,
            isRead: false,
            createdAt: '2024-01-15T09:15:00Z',
          },
          {
            id: 3,
            userId: 1,
            type: 'order_assigned',
            title: '订单已分配',
            content: '订单 ORD20240101002 已分配给司机李师傅，车牌京A12345。',
            relatedType: 'order',
            relatedId: 1002,
            isRead: true,
            createdAt: '2024-01-15T08:00:00Z',
          },
          {
            id: 4,
            userId: 1,
            type: 'delivery_arrived',
            title: '货物已送达',
            content: '订单 ORD20240101003 货物已送达目的地，等待签收。',
            relatedType: 'order',
            relatedId: 1003,
            isRead: true,
            createdAt: '2024-01-14T18:30:00Z',
          },
          {
            id: 5,
            userId: 1,
            type: 'signature_completed',
            title: '签收完成',
            content: '订单 ORD20240101004 已完成签收，签收人：王五。',
            relatedType: 'order',
            relatedId: 1004,
            isRead: true,
            createdAt: '2024-01-14T16:00:00Z',
          },
          {
            id: 6,
            userId: 1,
            type: 'compensation_generated',
            title: '赔付通知',
            content: '您的投诉已处理，赔付金额 ¥1,200 已发放至您的账户。',
            relatedType: 'complaint',
            relatedId: 3,
            isRead: true,
            createdAt: '2024-01-14T10:00:00Z',
          },
          {
            id: 7,
            userId: 1,
            type: 'report_generated',
            title: '月度报表已生成',
            content: '2024年1月月度财务报表已生成，请及时查看。',
            relatedType: 'report',
            relatedId: 1,
            isRead: true,
            createdAt: '2024-01-13T09:00:00Z',
          },
          {
            id: 8,
            userId: 1,
            type: 'system_notification',
            title: '系统维护通知',
            content: '系统将于2024年1月20日 22:00-24:00 进行维护升级，请提前做好准备。',
            isRead: true,
            createdAt: '2024-01-12T14:00:00Z',
          },
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchMessages();
  }, []);

  const filteredMessages = messages.filter((m) => {
    const matchesTab = activeTab === 'all' || m.type === activeTab;
    const matchesSearch = !searchQuery ||
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.content.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const handleMarkAsRead = async (messageId: number) => {
    setMarkingRead(messageId);
    try {
      await api.put(`/api/messages/${messageId}/read`);
      setMessages(prev => prev.map(m =>
        m.id === messageId ? { ...m, isRead: true } : m
      ));
    } catch (error) {
      console.error('Failed to mark as read:', error);
    } finally {
      setMarkingRead(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.put('/api/messages/read-all');
      setMessages(prev => prev.map(m => ({ ...m, isRead: true })));
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  };

  const handleDownloadVoucher = (message: Message) => {
    if (message.relatedType && message.relatedId) {
      window.open(`/api/${message.relatedType}s/${message.relatedId}/voucher`, '_blank');
    }
  };

  const handleMessageClick = (message: Message) => {
    if (!message.isRead) {
      handleMarkAsRead(message.id);
    }
    if (message.relatedType && message.relatedId) {
      if (message.relatedType === 'order') {
        navigate(`/orders/${message.relatedId}`);
      } else if (message.relatedType === 'complaint') {
        navigate(`/complaints/${message.relatedId}`);
      }
    }
  };

  const unreadCount = messages.filter(m => !m.isRead).length;

  if (loading) {
    return (
      <Layout>
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-48" />
          <div className="h-12 bg-gray-200 rounded-lg" />
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-24 bg-gray-200 rounded-xl" />
          ))}
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">消息中心</h1>
            {unreadCount > 0 && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                {unreadCount} 条未读
              </span>
            )}
          </div>
          <button
            onClick={handleMarkAllAsRead}
            disabled={unreadCount === 0}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 rounded-lg transition-colors',
              unreadCount > 0
                ? 'text-blue-600 hover:bg-blue-50'
                : 'text-gray-400 cursor-not-allowed'
            )}
          >
            <CheckCheck className="w-4 h-4" />
            全部已读
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-4 p-4 border-b border-gray-100">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="搜索消息..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex border-b border-gray-100 overflow-x-auto">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const tabUnread = tab.key === 'all'
                ? unreadCount
                : messages.filter(m => m.type === tab.key && !m.isRead).length;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-3 border-b-2 transition-colors whitespace-nowrap',
                    activeTab === tab.key
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                  {tabUnread > 0 && (
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-medium bg-red-500 text-white">
                      {tabUnread}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="divide-y divide-gray-100">
            {filteredMessages.length === 0 ? (
              <div className="py-12 text-center">
                <Bell className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">暂无消息</p>
              </div>
            ) : (
              filteredMessages.map((message) => {
                const Icon = MESSAGE_TYPE_ICONS[message.type];
                return (
                  <div
                    key={message.id}
                    className={cn(
                      'p-4 cursor-pointer transition-colors',
                      !message.isRead ? 'bg-blue-50/50' : 'hover:bg-gray-50'
                    )}
                    onClick={() => handleMessageClick(message)}
                  >
                    <div className="flex items-start gap-4">
                      <div className={cn(
                        'p-2 rounded-lg shrink-0',
                        MESSAGE_TYPE_COLORS[message.type]
                      )}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-center gap-2">
                            {!message.isRead && (
                              <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                            )}
                            <h3 className="font-medium text-gray-900">{message.title}</h3>
                          </div>
                          <span className="text-sm text-gray-400 shrink-0">
                            {formatDateTime(message.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-gray-600 line-clamp-2">{message.content}</p>
                        <div className="mt-3 flex items-center gap-3">
                          <span className="text-xs text-gray-400">
                            {MESSAGE_TYPE_LABELS[message.type]}
                          </span>
                          {message.relatedType && message.relatedId && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDownloadVoucher(message);
                              }}
                              className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700"
                            >
                              <Download className="w-3 h-3" />
                              下载凭证
                            </button>
                          )}
                          {!message.isRead && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMarkAsRead(message.id);
                              }}
                              disabled={markingRead === message.id}
                              className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700"
                            >
                              <CheckCircle className="w-3 h-3" />
                              {markingRead === message.id ? '标记中...' : '标记已读'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
