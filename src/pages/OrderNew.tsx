import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Package, Thermometer, Truck, CheckCircle, ChevronRight, ChevronLeft, Star, DollarSign, Clock } from 'lucide-react';
import Layout from '@/components/Layout';
import { api } from '@/utils/api';
import { formatMoney, formatTempType, formatTransportType } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { TemperatureType, TransportRecommend, TransportType } from '../../shared/types';
import { TEMP_TYPE_LABELS, TRANSPORT_TYPE_LABELS } from '../../shared/types';

const steps = [
  { id: 1, name: '货物信息', icon: Package },
  { id: 2, name: '温控要求', icon: Thermometer },
  { id: 3, name: '方案选择', icon: Truck },
  { id: 4, name: '订单确认', icon: CheckCircle },
];

const tempPresets: Array<{ type: TemperatureType; name: string; min: number; max: number; desc: string }> = [
  { type: 'frozen', name: '冷冻', min: -25, max: -18, desc: '适用肉类、海鲜等' },
  { type: 'refrigerated', name: '冷藏', min: 0, max: 8, desc: '适用水果、蔬菜、医药等' },
  { type: 'normal', name: '常温', min: 15, max: 25, desc: '适用普通货物' },
];

export default function OrderNew() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [recommending, setRecommending] = useState(false);
  const [formData, setFormData] = useState({
    productName: '',
    productType: '',
    weight: '',
    volume: '',
    quantity: '',
    origin: '',
    destination: '',
    tempType: 'refrigerated' as TemperatureType,
    minTemp: 2,
    maxTemp: 8,
    transportType: null as TransportType | null,
  });
  const [recommendations, setRecommendations] = useState<TransportRecommend[]>([]);

  const calculateFreight = () => {
    const weight = parseFloat(formData.weight) || 0;
    const volume = parseFloat(formData.volume) || 0;
    const baseRate = formData.tempType === 'frozen' ? 8 : formData.tempType === 'refrigerated' ? 6 : 4;
    return Math.max(weight, volume * 200) * baseRate;
  };

  const generateRecommendations = async () => {
    setRecommending(true);
    try {
      const res = await api.post<TransportRecommend[]>('/api/orders/recommend', {
        weight: parseFloat(formData.weight),
        volume: parseFloat(formData.volume),
        origin: formData.origin,
        destination: formData.destination,
        temperatureRequirement: {
          type: formData.tempType,
          minTemp: formData.minTemp,
          maxTemp: formData.maxTemp,
        },
      });
      const data = await res.json();
      setRecommendations(data || []);
      if (data && data.length > 0) {
        setFormData(prev => ({ ...prev, transportType: data[0].transportType }));
      }
      setCurrentStep(3);
    } catch (error) {
      console.error('Failed to get recommendations:', error);
      alert('获取运输方案失败，请稍后重试');
    } finally {
      setRecommending(false);
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const freight = calculateFreight();
      const response = await api.post<{ id: number }>('/api/orders', {
        productName: formData.productName,
        productType: formData.productType,
        weight: parseFloat(formData.weight),
        volume: parseFloat(formData.volume),
        quantity: parseInt(formData.quantity),
        origin: formData.origin,
        destination: formData.destination,
        transportType: formData.transportType,
        freight,
        temperatureRequirement: {
          type: formData.tempType,
          minTemp: formData.minTemp,
          maxTemp: formData.maxTemp,
        },
      });
      const order = await response.json();
      alert('订单创建成功！');
      navigate(`/orders/${order.id}`);
    } catch (error) {
      console.error('Failed to create order:', error);
      alert('订单创建失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const updateForm = (field: string, value: unknown) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const selectTempPreset = (preset: typeof tempPresets[0]) => {
    updateForm('tempType', preset.type);
    updateForm('minTemp', preset.min);
    updateForm('maxTemp', preset.max);
  };

  const validateStep1 = () => {
    return formData.productName && formData.productType && 
           formData.weight && formData.volume && formData.quantity &&
           formData.origin && formData.destination;
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/orders')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">创建订单</h1>
            <p className="text-gray-500">请填写订单信息</p>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    'w-10 h-10 rounded-full flex items-center justify-center transition-colors',
                    currentStep >= step.id
                      ? 'bg-cyan-500 text-white'
                      : 'bg-gray-100 text-gray-400'
                  )}>
                    <step.icon className="w-5 h-5" />
                  </div>
                  <span className={cn(
                    'font-medium',
                    currentStep >= step.id ? 'text-gray-800' : 'text-gray-400'
                  )}>
                    {step.name}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div className={cn(
                    'w-20 h-1 mx-4',
                    currentStep > step.id ? 'bg-cyan-500' : 'bg-gray-100'
                  )} />
                )}
              </div>
            ))}
          </div>

          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">货物名称</label>
                  <input
                    type="text"
                    value={formData.productName}
                    onChange={(e) => updateForm('productName', e.target.value)}
                    placeholder="请输入货物名称"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">货物类型</label>
                  <input
                    type="text"
                    value={formData.productType}
                    onChange={(e) => updateForm('productType', e.target.value)}
                    placeholder="如：肉类、水果、医药等"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">重量 (kg)</label>
                  <input
                    type="number"
                    value={formData.weight}
                    onChange={(e) => updateForm('weight', e.target.value)}
                    placeholder="请输入重量"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">体积 (m³)</label>
                  <input
                    type="number"
                    value={formData.volume}
                    onChange={(e) => updateForm('volume', e.target.value)}
                    placeholder="请输入体积"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">数量 (件)</label>
                  <input
                    type="number"
                    value={formData.quantity}
                    onChange={(e) => updateForm('quantity', e.target.value)}
                    placeholder="请输入数量"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
                  />
                </div>
                <div />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">始发地</label>
                  <input
                    type="text"
                    value={formData.origin}
                    onChange={(e) => updateForm('origin', e.target.value)}
                    placeholder="请输入始发城市"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">目的地</label>
                  <input
                    type="text"
                    value={formData.destination}
                    onChange={(e) => updateForm('destination', e.target.value)}
                    placeholder="请输入目的城市"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
                  />
                </div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">温度类型</label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {tempPresets.map((preset) => (
                    <button
                      key={preset.type}
                      onClick={() => selectTempPreset(preset)}
                      className={cn(
                        'p-4 rounded-xl border-2 text-left transition-all',
                        formData.tempType === preset.type
                          ? 'border-cyan-500 bg-cyan-50'
                          : 'border-gray-200 hover:border-cyan-200'
                      )}
                    >
                      <p className="font-medium text-gray-800">{preset.name}</p>
                      <p className="text-sm text-gray-500 mt-1">
                        {preset.min}°C ~ {preset.max}°C
                      </p>
                      <p className="text-xs text-gray-400 mt-1">{preset.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-gray-50 rounded-xl p-6">
                <label className="block text-sm font-medium text-gray-700 mb-4">
                  温度范围: {formData.minTemp}°C ~ {formData.maxTemp}°C
                </label>
                <div className="space-y-6">
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm text-gray-500">最低温度</span>
                      <span className="text-sm font-medium text-gray-800">{formData.minTemp}°C</span>
                    </div>
                    <input
                      type="range"
                      min="-30"
                      max="30"
                      value={formData.minTemp}
                      onChange={(e) => updateForm('minTemp', parseInt(e.target.value))}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm text-gray-500">最高温度</span>
                      <span className="text-sm font-medium text-gray-800">{formData.maxTemp}°C</span>
                    </div>
                    <input
                      type="range"
                      min="-30"
                      max="30"
                      value={formData.maxTemp}
                      onChange={(e) => updateForm('maxTemp', parseInt(e.target.value))}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-semibold text-gray-800">智能推荐方案</h3>
                <p className="text-sm text-gray-500">预估运费：{formatMoney(calculateFreight())}</p>
              </div>
              {recommending ? (
                <div className="text-center py-12">
                  <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                  <p className="text-gray-500">正在为您生成最优运输方案...</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {recommendations.map((rec) => (
                    <div
                      key={rec.transportType}
                      onClick={() => updateForm('transportType', rec.transportType)}
                      className={cn(
                        'p-6 rounded-xl border-2 cursor-pointer transition-all',
                        formData.transportType === rec.transportType
                          ? 'border-cyan-500 bg-cyan-50'
                          : 'border-gray-200 hover:border-cyan-200'
                      )}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <p className="font-medium text-gray-800 text-lg">{rec.transportName}</p>
                          <p className="text-sm text-gray-500 mt-1">{rec.description}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                          <span className="font-medium text-gray-800">{rec.recommendationScore}</span>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-gray-500 flex items-center gap-2">
                            <DollarSign className="w-4 h-4" /> 预估费用
                          </span>
                          <span className="font-medium text-gray-800">{formatMoney(rec.estimatedCost)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500 flex items-center gap-2">
                            <Clock className="w-4 h-4" /> 预计时效
                          </span>
                          <span className="font-medium text-gray-800">{rec.estimatedDuration}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">容量匹配</span>
                          <span className="font-medium text-gray-800">{rec.capacityMatch}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">温控可用</span>
                          <span className={cn(
                            'font-medium',
                            rec.tempControlAvailable ? 'text-green-600' : 'text-red-600'
                          )}>
                            {rec.tempControlAvailable ? '是' : '否'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-6">
              <div className="bg-gray-50 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">订单信息确认</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">货物名称</p>
                    <p className="font-medium text-gray-800">{formData.productName || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">货物类型</p>
                    <p className="font-medium text-gray-800">{formData.productType || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">重量/体积</p>
                    <p className="font-medium text-gray-800">{formData.weight}kg / {formData.volume}m³</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">数量</p>
                    <p className="font-medium text-gray-800">{formData.quantity}件</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">运输路线</p>
                    <p className="font-medium text-gray-800">{formData.origin} → {formData.destination}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">温控要求</p>
                    <p className="font-medium text-gray-800">
                      {formatTempType(formData.tempType)} ({formData.minTemp}°C ~ {formData.maxTemp}°C)
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">运输方式</p>
                    <p className="font-medium text-gray-800">{formatTransportType(formData.transportType)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">预估运费</p>
                    <p className="font-bold text-cyan-600 text-lg">{formatMoney(calculateFreight())}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-between mt-8 pt-6 border-t border-gray-100">
            <button
              onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
              disabled={currentStep === 1}
              className={cn(
                'flex items-center gap-2 px-6 py-2 rounded-lg transition-colors',
                currentStep === 1
                  ? 'text-gray-300 cursor-not-allowed'
                  : 'text-gray-600 hover:bg-gray-100'
              )}
            >
              <ChevronLeft className="w-4 h-4" />
              上一步
            </button>
            {currentStep < 4 ? (
              <button
                onClick={() => {
                  if (currentStep === 1 && !validateStep1()) {
                    alert('请填写完整的货物信息');
                    return;
                  }
                  if (currentStep === 2) {
                    generateRecommendations();
                  } else {
                    setCurrentStep(currentStep + 1);
                  }
                }}
                disabled={recommending}
                className="flex items-center gap-2 px-6 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors disabled:opacity-50"
              >
                {recommending ? '生成方案中...' : '下一步'}
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading || !formData.transportType}
                className="flex items-center gap-2 px-6 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors disabled:opacity-50"
              >
                {loading ? '提交中...' : '确认下单'}
              </button>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
