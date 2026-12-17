'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Plus, Trash2 } from 'lucide-react';

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  stock_status: string;
  created_at: string;
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [stockStatus, setStockStatus] = useState('in_stock');

  async function fetchProducts() {
    setLoading(true);
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setProducts(data as Product[]);
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchProducts();
  }, []);

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !price) return;

    setSaving(true);
    const { error } = await supabase.from('products').insert({
      name: name.trim(),
      price: Number(price),
      description: description.trim() || null,
      image_url: imageUrl.trim() || null,
      stock_status: stockStatus,
    });

    if (error) {
      alert('প্রোডাক্ট যোগ করতে সমস্যা হয়েছে: ' + error.message);
    } else {
      setName('');
      setPrice('');
      setDescription('');
      setImageUrl('');
      setStockStatus('in_stock');
      fetchProducts();
    }
    setSaving(false);
  }

  async function handleDeleteProduct(id: string) {
    const confirmDelete = confirm('আপনি কি নিশ্চিতভাবে এই প্রোডাক্টটি ডিলিট করতে চান?');
    if (!confirmDelete) return;

    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) {
      alert('ডিলিট করতে সমস্যা হয়েছে: ' + error.message);
    } else {
      fetchProducts();
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">প্রোডাক্ট ম্যানেজমেন্ট</h1>

      {/* নতুন প্রোডাক্ট যোগ করার ফর্ম */}
      <form
        onSubmit={handleAddProduct}
        className="bg-white p-6 rounded-xl border border-gray-200 mb-8 space-y-4"
      >
        <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          <Plus className="w-5 h-5 text-blue-600" />
          নতুন প্রোডাক্ট যোগ করুন
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              প্রোডাক্টের নাম *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="যেমন: ইংরেজি বেসিক টু অ্যাডভান্স কোর্স"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              দাম (টাকা) *
            </label>
            <input
              type="number"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="যেমন: 500"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              ছবির লিংক (ঐচ্ছিক)
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              স্টক স্ট্যাটাস
            </label>
            <select
              value={stockStatus}
              onChange={(e) => setStockStatus(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="in_stock">স্টকে আছে (In Stock)</option>
              <option value="out_of_stock">স্টক শেষ (Out of Stock)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            বিবরণ
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="প্রোডাক্টের বিস্তারিত তথ্য লিখুন..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? 'সেভ হচ্ছে...' : 'প্রোডাক্ট সেভ করুন'}
        </button>
      </form>

      {/* প্রোডাক্ট তালিকা */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        {loading ? (
          <p className="p-6 text-gray-500">লোড হচ্ছে...</p>
        ) : products.length === 0 ? (
          <p className="p-6 text-gray-500">এখনো কোনো প্রোডাক্ট যোগ করা হয়নি।</p>
        ) : (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600">
                <th className="p-4 font-semibold">নাম</th>
                <th className="p-4 font-semibold">দাম</th>
                <th className="p-4 font-semibold">স্টক</th>
                <th className="p-4 font-semibold">বিবরণ</th>
                <th className="p-4 font-semibold text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="p-4 font-medium text-gray-900">{product.name}</td>
                  <td className="p-4 font-semibold text-gray-900">{product.price} ৳</td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        product.stock_status === 'in_stock'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {product.stock_status === 'in_stock' ? 'স্টকে আছে' : 'স্টক শেষ'}
                    </span>
                  </td>
                  <td className="p-4 text-gray-600 max-w-xs truncate">
                    {product.description || '-'}
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => handleDeleteProduct(product.id)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                      title="ডিলিট করুন"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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