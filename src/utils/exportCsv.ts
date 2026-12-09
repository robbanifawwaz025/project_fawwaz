import { getLocalDateString } from '../data/seedData';
import { Order, ProductionSchedule } from '../types/bakery';
import { formatOrderItemsDetail, getOrderItems } from './orderItems';

function escapeCsvCell(raw: string | number | undefined): string {
  const str = String(raw ?? '');
  // Prevent spreadsheet formula injection while preserving plain text
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportOrdersToCsv(
  orders: Order[],
  schedules: ProductionSchedule[]
): void {
  if (orders.length === 0) return;

  const scheduleMap = new Map<string, ProductionSchedule>();
  for (const s of schedules) {
    scheduleMap.set(s.orderId, s);
  }

  const headers = [
    'No',
    'Nama Pelanggan',
    'Sumber Pesanan',
    'Jenis Kue',
    'Jumlah (pcs)',
    'Tanggal Serah/Antar',
    'Jam Serah/Antar',
    'Status',
    'Jadwal Produksi',
    'Catatan',
  ];

  const rows = orders.map((order, index) => {
    const sch = scheduleMap.get(order.id);
    const scheduleText = sch
      ? `${sch.date} ${sch.startTime}-${sch.endTime}`
      : 'Belum dijadwalkan';
    const orderItems = getOrderItems(order);
    const cakeText =
      orderItems.length > 1
        ? formatOrderItemsDetail(orderItems)
        : orderItems[0]?.cakeName ?? order.cakeName;

    return [
      index + 1,
      order.customerName,
      order.source,
      cakeText,
      order.quantity,
      order.deliveryDate,
      order.deliveryTime,
      order.status,
      scheduleText,
      order.contactOrNote ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `rekap-pesanan-dapur-bu-ratna-${getLocalDateString(0)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
