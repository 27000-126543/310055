import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, AlertTriangle, Package, Thermometer, Calendar, Edit, Trash2 } from 'lucide-react';
import Layout from '@/components/Layout';
import { api } from '@/utils/api';
import { formatDate, formatTempType, formatWeight } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Inventory, TemperatureType } from '../../shared/types';
import { TEMP_TYPE_LABELS } from '../../shared/types';

const tempZoneOptions: { value: TemperatureType | 'all'; label: string }[] = [
  { value: 'all', label: '全部温区' },
  ...Object.entries(TEMP_TYPE_LABELS).map(([value, label]) => ({
    value: value as TemperatureType,
    label,
  })),
];

export default function WarehouseInventory() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [inventory, setInventory] = useState<Inventory[]>([]);
  const [search, setSearch] = useState('');
  const [tempZone, setTempZone] = useState<TemperatureType | 'all'>('all');
  const [showWarningOnly, setShowWarningOnly] = useState(false);

  useEffect(() => {
    const fetchInventory = async () => {
      setLoading(true);
      try {
        const res = await api.get<Inventory[]>('/api/inventory');
        setInventory(await res.json());
      } catch (error) {
        console.error('Failed to fetch inventory:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchInventory();
  }, []);

  const isLowStock = (item: Inventory) => item.quantity < 1000;
  const isNearExpiry = (item: Inventory) => {
    if (!item.expiryDate) return false;
    const expiry = new Date(item.expiryDate);
    const now = new Date();
    const diffDays = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays < 30;
  };

  const filteredInventory = inventory.filter((item) => {
    const matchesSearch = item.productName.toLowerCase().includes(search.toLowerCase()) ||
      item.productType.toLowerCase().includes(search.toLowerCase());
    const matchesTempZone = tempZone === 'all' || item.temperatureZone === tempZone;
    const matchesWarning = !showWarningOnly || isLowStock(item) || isNearExpiry(item);
    return matchesSearch && matchesTempZone && matchesWarning;
  });

  const lowStockCount = inventory.filter(isLowStock).length;
  const nearExpiryCount = inventory.filter(isNearExpiry).length;

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">库存管理</h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                <Package className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">库存总量</p>
                <p className="text-xl font-bold text-gray-800">{inventory.reduce((sum, i) => sum + i.quantity, 0).toLocaleString()}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-yellow-50 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">低库存预警</p>
                <p className="text-xl font-bold text-yellow-600">{lowStockCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-50 rounded-lg flex items-center justify-center">
                <Calendar className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">即将过期</p>
                <p className="text-xl font-bold text-red-600">{nearExpiryCount}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="搜索商品名称、类型..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select
                value={tempZone}
                onChange={(e) => setTempZone(e.target.value as TemperatureType | 'all')}
                className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:border-cyan-400"
              >
                {tempZoneOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
              <input
                type="checkbox"
                checked={showWarningOnly}
                onChange={(e) => setShowWarningOnly(e.target.checked)}
                className="w-4 h-4 text-cyan-500 rounded focus:ring-cyan-400"
              />
              <span className="text-sm text-gray-600">仅显示预警</span>
            </label>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">商品名称</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">类型</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">库存数量</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">重量</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">库位</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">温区</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">过期日期</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">状态</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 9 }).map((_, j) => (
                        <td key={j} className="px-6 py-4">
                          <div className="h-4 bg-gray-200 rounded animate-pulse w-24" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : filteredInventory.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-6 py-12 text-center text-gray-500">暂无库存数据</td>
                  </tr>
                ) : (
                  filteredInventory.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-medium text-gray-800">{item.productName}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-600">{item.productType}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-800 font-medium">{item.quantity.toLocaleString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-600">{formatWeight(item.weight)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-600">{item.location}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={cn(
                          'px-2 py-1 text-xs font-medium rounded-full',
                          item.temperatureZone === 'frozen' ? 'bg-blue-100 text-blue-800' :
                          item.temperatureZone === 'refrigerated' ? 'bg-cyan-100 text-cyan-800' :
                          'bg-gray-100 text-gray-800'
                        )}>
                          <Thermometer className="w-3 h-3 inline mr-1" />
                          {formatTempType(item.temperatureZone)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                        {item.expiryDate ? formatDate(item.expiryDate) : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {isLowStock(item) && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800 mr-1">
                            <AlertTriangle className="w-3 h-3" />
                            低库存
                          </span>
                        )}
                        {isNearExpiry(item) && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800">
                            <Calendar className="w-3 h-3" />
                            临期
                          </span>
                        )}
                        {!isLowStock(item) && !isNearExpiry(item) && (
                          <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">正常</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <button className="p-1 text-gray-400 hover:text-cyan-600 transition-colors">
                            <Edit className="w-4 h-4" />
                          </button>
                          <button className="p-1 text-gray-400 hover:text-red-600 transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
