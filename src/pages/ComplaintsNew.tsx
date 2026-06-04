import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Package, FileText, Upload, Send, Loader2, Image as ImageIcon, AlertTriangle } from 'lucide-react';
import Layout from '@/components/Layout';
import { useAuthStore } from '@/store/auth';
import { api } from '@/utils/api';
import { formatDateTime, formatMoney } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Order } from '../../shared/types';

export default function ComplaintsNew() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [description, setDescription] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [step, setStep] = useState(1);

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      try {
        const res = await api.get<Order[]>('/api/orders');
        const data = await res.json();
        setOrders(data.filter(o => o.status === 'completed' || o.status === 'signed'));
      } catch (error) {
        console.error('Failed to fetch orders:', error);
        setOrders([
          {
            id: 1001,
            orderNo: 'ORD20240101001',
            customerId: 1,
            customerName: '张三',
            productType: '食品',
            productName: '进口牛肉',
            weight: 500,
            volume: 2.5,
            quantity: 100,
            origin: '上海',
            destination: '北京',
            temperatureRequirement: { type: 'frozen', minTemp: -18, maxTemp: -12 },
            transportType: 'refrigerated_truck',
            freight: 2500,
            status: 'completed',
            driverId: 1,
            driverName: '李司机',
            vehicleId: 1,
            vehiclePlate: '京A12345',
            estimatedArrival: '2024-01-10T18:00:00Z',
            actualArrival: '2024-01-10T17:30:00Z',
            createdAt: '2024-01-08T10:00:00Z',
            updatedAt: '2024-01-10T17:30:00Z',
          },
          {
            id: 1002,
            orderNo: 'ORD20240101002',
            customerId: 1,
            customerName: '张三',
            productType: '医药',
            productName: '疫苗试剂',
            weight: 50,
            volume: 0.5,
            quantity: 50,
            origin: '广州',
            destination: '深圳',
            temperatureRequirement: { type: 'refrigerated', minTemp: 2, maxTemp: 8 },
            transportType: 'refrigerated_truck',
            freight: 800,
            status: 'signed',
            driverId: 2,
            driverName: '王司机',
            vehicleId: 2,
            vehiclePlate: '粤B67890',
            estimatedArrival: '2024-01-12T12:00:00Z',
            actualArrival: '2024-01-12T11:00:00Z',
            createdAt: '2024-01-11T09:00:00Z',
            updatedAt: '2024-01-12T11:00:00Z',
          },
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setScreenshotFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setScreenshotPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    if (!selectedOrderId || !description.trim()) return;
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('orderId', selectedOrderId.toString());
      formData.append('description', description);
      if (screenshotFile) {
        formData.append('screenshot', screenshotFile);
      }
      await api.post('/api/complaints', formData);
      navigate('/complaints');
    } catch (error) {
      console.error('Failed to submit complaint:', error);
      alert('提交失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedOrder = orders.find(o => o.id === selectedOrderId);

  const canProceed = step === 1 ? selectedOrderId !== null : description.trim().length >= 10;

  if (loading) {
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
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/complaints')}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">提交投诉</h1>
      </div>

      <div className="flex items-center justify-center mb-8">
        {[1, 2].map((s) => (
          <div key={s} className="flex items-center">
            <div className={cn(
              'w-10 h-10 rounded-full flex items-center justify-center font-medium transition-colors',
              step >= s ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
            )}>
              {s}
            </div>
            <span className={cn(
              'ml-2 font-medium',
              step >= s ? 'text-gray-900' : 'text-gray-400'
            )}>
              {s === 1 ? '选择订单' : '填写详情'}
            </span>
            {s < 2 && <div className={cn('w-16 h-0.5 mx-4', step > s ? 'bg-blue-600' : 'bg-gray-200')} />}
          </div>
        ))}
      </div>

      {step === 1 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">选择投诉订单</h2>
          <p className="text-gray-500 mb-4">请选择您要投诉的已完成订单</p>
          
          <div className="space-y-3">
            {orders.length === 0 ? (
              <div className="text-center py-12">
                <Package className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">暂无已完成的订单</p>
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  onClick={() => setSelectedOrderId(order.id)}
                  className={cn(
                    'p-4 border-2 rounded-xl cursor-pointer transition-all',
                    selectedOrderId === order.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-gray-100 rounded-lg">
                        <Package className="w-5 h-5 text-gray-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{order.orderNo}</p>
                        <p className="text-sm text-gray-500">{order.productName} · {order.weight}kg</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-gray-900">{formatMoney(order.freight)}</p>
                      <p className="text-sm text-gray-500">{formatDateTime(order.actualArrival || order.createdAt)}</p>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-gray-100 grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">起点</span>
                      <p className="font-medium text-gray-700">{order.origin}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">终点</span>
                      <p className="font-medium text-gray-700">{order.destination}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">温控要求</span>
                      <p className="font-medium text-gray-700">
                        {order.temperatureRequirement.minTemp}°C ~ {order.temperatureRequirement.maxTemp}°C
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-6 flex justify-end">
            <button
              onClick={() => setStep(2)}
              disabled={!canProceed}
              className={cn(
                'px-6 py-2 rounded-lg font-medium transition-colors',
                canProceed
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              )}
            >
              下一步
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6">
          {selectedOrder && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-sm font-medium text-gray-500 mb-3">已选择订单</h3>
              <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                <FileText className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="font-medium text-gray-900">{selectedOrder.orderNo}</p>
                  <p className="text-sm text-gray-500">{selectedOrder.productName}</p>
                </div>
                <button
                  onClick={() => setStep(1)}
                  className="ml-auto text-sm text-blue-600 hover:text-blue-700"
                >
                  重新选择
                </button>
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">投诉详情</h2>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  投诉描述 <span className="text-red-500">*</span>
                </label>
                <div className="flex items-start gap-2 mb-2">
                  <AlertTriangle className="w-4 h-4 text-orange-500 mt-0.5" />
                  <span className="text-sm text-gray-500">请详细描述您遇到的问题，不少于10个字</span>
                </div>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="例如：运输途中温度超标，导致部分货物变质..."
                  rows={5}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
                <p className="mt-1 text-sm text-gray-400">{description.length}/500</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  上传温度截图
                </label>
                <p className="text-sm text-gray-500 mb-3">如有温度异常截图，请上传（可选）</p>
                
                {screenshotPreview ? (
                  <div className="relative inline-block">
                    <img
                      src={screenshotPreview}
                      alt="温度截图预览"
                      className="max-w-xs rounded-lg border border-gray-200"
                    />
                    <button
                      onClick={() => {
                        setScreenshotFile(null);
                        setScreenshotPreview(null);
                      }}
                      className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors">
                    <Upload className="w-8 h-8 text-gray-400 mb-2" />
                    <span className="text-sm text-gray-500">点击或拖拽上传图片</span>
                    <span className="text-xs text-gray-400 mt-1">支持 JPG、PNG 格式</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setStep(1)}
                className="px-6 py-2 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                上一步
              </button>
              <button
                onClick={handleSubmit}
                disabled={!canProceed || submitting}
                className={cn(
                  'inline-flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-colors',
                  canProceed && !submitting
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                )}
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    提交中...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    提交投诉
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </Layout>
  );
}
