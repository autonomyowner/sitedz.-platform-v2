'use client'

import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import AdminDashboardLayout from '@/components/admin/AdminDashboardLayout'
import { useAdminAuth } from '@/hooks/useAdminAuth'

export default function AdminProductsPage() {
  const { isAdmin } = useAdminAuth()

  const products = useQuery(api.admin.getAllProducts, isAdmin ? {} : 'skip')
  const sellers = useQuery(api.admin.getAllSellers, isAdmin ? {} : 'skip')
  const deleteProduct = useMutation(api.admin.adminDeleteProduct)

  const handleDelete = async (productId: Id<'products'>, name: string) => {
    if (!isAdmin) return
    if (confirm(`Delete product "${name}"?`)) {
      try {
        await deleteProduct({ productId })
      } catch (error) {
        console.error('Failed to delete product:', error)
      }
    }
  }

  const getSellerName = (sellerId: Id<'sellers'>) => {
    return sellers?.find((s) => s._id === sellerId)?.name || 'Unknown'
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>
    )
  }

  return (
    <AdminDashboardLayout title="All Products" subtitle={`${products?.length || 0} total products`}>
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        {products?.length === 0 ? (
          <div className="p-12 text-center text-slate-400">No products found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Product</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Seller</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">SKU</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Price</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Stock</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products?.map((product) => (
                  <tr key={product._id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <span className="font-medium text-slate-900">{product.name}</span>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{getSellerName(product.sellerId)}</td>
                    <td className="px-6 py-4 text-slate-600">{product.sku}</td>
                    <td className="px-6 py-4 text-slate-900 font-medium">{product.price.toLocaleString()} DZD</td>
                    <td className="px-6 py-4">
                      <span className={`font-bold ${product.stock === 0 ? 'text-red-600' : product.stock <= 10 ? 'text-[#F7941D]' : 'text-slate-900'}`}>
                        {product.stock}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                        product.status === 'active' ? 'bg-green-100 text-green-700' :
                        product.status === 'low_stock' ? 'bg-yellow-100 text-yellow-700' :
                        product.status === 'out_of_stock' ? 'bg-red-100 text-red-700' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {product.status.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleDelete(product._id, product.name)}
                        className="px-3 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 text-sm font-medium"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminDashboardLayout>
  )
}
