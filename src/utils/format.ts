import { ORDER_STATUS_LABELS, ROLE_LABELS, TEMP_TYPE_LABELS, TRANSPORT_TYPE_LABELS } from '../../shared/types';
import type { OrderStatus, UserRole, TemperatureType, TransportType } from '../../shared/types';

export function formatDateTime(date: string | Date): string {
  const d = new Date(date);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(date: string | Date): string {
  const d = new Date(date);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

export function formatTime(date: string | Date): string {
  const d = new Date(date);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTemperature(temp: number, unit: 'C' | 'F' = 'C'): string {
  return `${temp.toFixed(1)}°${unit}`;
}

export function formatMoney(amount: number, currency: string = '¥'): string {
  return `${currency}${amount.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatWeight(weight: number, unit: string = 't'): string {
  return `${weight.toFixed(2)}${unit}`;
}

export function formatVolume(volume: number, unit: string = 'm³'): string {
  return `${volume.toFixed(2)}${unit}`;
}

export function formatOrderStatus(status: OrderStatus): string {
  return ORDER_STATUS_LABELS[status] || status;
}

export function formatRole(role: UserRole): string {
  return ROLE_LABELS[role] || role;
}

export function formatTempType(type: TemperatureType): string {
  return TEMP_TYPE_LABELS[type] || type;
}

export function formatTransportType(type: TransportType | null): string {
  if (!type) return '-';
  return TRANSPORT_TYPE_LABELS[type] || type;
}

export function getStatusColor(status: OrderStatus): string {
  const colors: Record<OrderStatus, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    confirmed: 'bg-blue-100 text-blue-800',
    picking: 'bg-purple-100 text-purple-800',
    precooling: 'bg-cyan-100 text-cyan-800',
    outbound: 'bg-indigo-100 text-indigo-800',
    assigned: 'bg-teal-100 text-teal-800',
    in_transit: 'bg-orange-100 text-orange-800',
    arrived: 'bg-green-100 text-green-800',
    signed: 'bg-emerald-100 text-emerald-800',
    completed: 'bg-green-100 text-green-800',
    cancelled: 'bg-gray-100 text-gray-800',
    exception: 'bg-red-100 text-red-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
}
