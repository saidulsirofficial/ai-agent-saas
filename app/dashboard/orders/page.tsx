'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Order = {
  id: string;
  customer_name: string;
  phone: string;
  address: string;
  items: { name: string; qty: number; price: number }[];
  total_amount: number;
  status: string;
  courier_tracking_code: string | null;
  created_at: string;
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchOrders() {
    setLoading(true);
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setOrders(data as Order[]);
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchOrders();
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">অর্ডার লিস্ট</h1>
        <button
          onClick={fetchOrders}
          className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
        >
          রিফ্রেশ করুন
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        {loading ? (
          <p className="p-6 text-gray-500">লোড হচ্ছে...</p>
        ) : orders.length === 0 ? (
          <p className="p-6 text-gray-500">এখনো কোনো অর্ডার আসেনি।</p>
        ) : (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600">
                <th className="p-4 font-semibold">কাস্টমার</th>
                <th className="p-4 font-semibold">ফোন</th>
                <th className="p-4 font-semibold">ঠিকানা</th>
                <th className="p-4 font-semibold">মোট বিল</th>
                <th className="p-4 font-semibold">স্ট্যাটাস</th>
                <th className="p-4 font-semibold">তারিখ</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="p-4 font-medium text-gray-900">{order.customer_name}</td>
                  <td className="p-4 text-gray-700">{order.phone}</td>
                  <td className="p-4 text-gray-600 max-w-xs truncate">{order.address}</td>
                  <td className="p-4 font-semibold text-gray-900">{order.total_amount} ৳</td>
                  <td className="p-4">
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                      {order.status}
                    </span>
                  </td>
                  <td className="p-4 text-gray-500">
                    {new Date(order.created_at).toLocaleDateString('bn-BD')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}