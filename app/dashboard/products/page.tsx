'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import { useLanguage } from '@/lib/LanguageContext'
import { useCurrentSeller } from '@/hooks/useCurrentSeller'
import { getR2PublicUrl } from '@/lib/r2'
import DashboardLayout from '@/components/dashboard/DashboardLayout'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Card from '@/components/ui/Card'
import ImageUpload from '@/components/ui/ImageUpload'

export default function ProductsPage() {
  const router = useRouter()
  const { t } = useLanguage()
  const { seller, isLoading, isAuthenticated } = useCurrentSeller()
  const products = useQuery(api.products.getProducts)
  const categories = useQuery(api.categories.getCategories)
  const createProduct = useMutation(api.products.createProduct)
  const updateProduct = useMutation(api.products.updateProduct)
  const deleteProduct = useMutation(api.products.deleteProduct)

  const [showAddModal, setShowAddModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Id<'products'> | null>(null)
  const [expandedProduct, setExpandedProduct] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    stock: '',
    price: '',
    minOrderQuantity: '',
    description: '',
    imageKeys: [] as string[],
    sizes: [] as string[],
    colors: [] as string[],
    categoryId: undefined as Id<'categories'> | undefined,
  })
  const [sizeInput, setSizeInput] = useState('')
  const [colorInput, setColorInput] = useState('')
  const [perSizeStock, setPerSizeStock] = useState(false)
  const [sizeStockMap, setSizeStockMap] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      window.location.href = '/login'
    }
  }, [isLoading, isAuthenticated])

  if (isLoading || seller === undefined) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">{t.dashboard.loading}</div>
      </div>
    )
  }

  if (seller === null && isAuthenticated) {
    router.push('/onboarding')
    return null
  }

  const resetForm = () => {
    setFormData({ name: '', sku: '', stock: '', price: '', minOrderQuantity: '', description: '', imageKeys: [], sizes: [], colors: [], categoryId: undefined })
    setSizeInput('')
    setColorInput('')
    setPerSizeStock(false)
    setSizeStockMap({})
    setEditingProduct(null)
    setShowAddModal(false)
  }

  const usePerSizeStock = perSizeStock && formData.sizes.length > 0
  const perSizeTotal = formData.sizes.reduce(
    (sum, size) => sum + (parseInt(sizeStockMap[size] || '0') || 0),
    0
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validate required fields
    if (!formData.name.trim() || !formData.sku.trim() || (!usePerSizeStock && !formData.stock) || !formData.price) {
      alert('Please fill in all required fields')
      return
    }

    let stockNum: number
    let sizeStockEntries: { size: string; stock: number }[] | undefined
    if (usePerSizeStock) {
      sizeStockEntries = formData.sizes.map((size) => ({
        size,
        stock: parseInt(sizeStockMap[size] || '0'),
      }))
      if (sizeStockEntries.some((entry) => isNaN(entry.stock) || entry.stock < 0)) {
        alert('Please enter a valid quantity for each size')
        return
      }
      stockNum = sizeStockEntries.reduce((sum, entry) => sum + entry.stock, 0)
    } else {
      stockNum = parseInt(formData.stock)
    }
    const priceNum = parseFloat(formData.price)

    if (isNaN(stockNum) || isNaN(priceNum)) {
      alert('Please enter valid numbers for stock and price')
      return
    }

    // Wholesale minimum: empty or <= 1 means no minimum
    const minOrderNum = parseInt(formData.minOrderQuantity)
    const minOrderQuantity = !isNaN(minOrderNum) && minOrderNum > 1 ? minOrderNum : undefined

    setIsSubmitting(true)

    try {
      if (editingProduct) {
        await updateProduct({
          productId: editingProduct,
          name: formData.name.trim(),
          sku: formData.sku.trim(),
          stock: stockNum,
          price: priceNum,
          minOrderQuantity: minOrderQuantity ?? null,
          description: formData.description?.trim() || undefined,
          imageKeys: formData.imageKeys.length > 0 ? formData.imageKeys : undefined,
          sizes: formData.sizes.length > 0 ? formData.sizes : undefined,
          sizeStock: usePerSizeStock ? sizeStockEntries : null,
          colors: formData.colors.length > 0 ? formData.colors : undefined,
          categoryId: formData.categoryId,
        })
      } else {
        await createProduct({
          name: formData.name.trim(),
          sku: formData.sku.trim(),
          stock: stockNum,
          price: priceNum,
          minOrderQuantity,
          description: formData.description?.trim() || undefined,
          imageKeys: formData.imageKeys.length > 0 ? formData.imageKeys : undefined,
          sizes: formData.sizes.length > 0 ? formData.sizes : undefined,
          sizeStock: usePerSizeStock ? sizeStockEntries : undefined,
          colors: formData.colors.length > 0 ? formData.colors : undefined,
          categoryId: formData.categoryId,
        })
      }
      resetForm()
    } catch (error: unknown) {
      console.error('Failed to save product:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to save product. Please try again.'
      alert(errorMessage)
    }
    setIsSubmitting(false)
  }

  const handleEdit = (product: NonNullable<typeof products>[0]) => {
    setFormData({
      name: product.name,
      sku: product.sku,
      stock: product.stock.toString(),
      price: product.price.toString(),
      minOrderQuantity: product.minOrderQuantity ? product.minOrderQuantity.toString() : '',
      description: product.description || '',
      imageKeys: product.imageKeys || [],
      sizes: product.sizes || [],
      colors: product.colors || [],
      categoryId: product.categoryId,
    })
    setPerSizeStock(!!product.sizeStock)
    setSizeStockMap(
      Object.fromEntries((product.sizeStock ?? []).map((entry) => [entry.size, entry.stock.toString()]))
    )
    setEditingProduct(product._id)
    setShowAddModal(true)
  }

  const handleDelete = async (productId: Id<'products'>) => {
    if (confirm('Are you sure you want to delete this product?')) {
      try {
        await deleteProduct({ productId })
      } catch (error) {
        console.error('Failed to delete product:', error)
      }
    }
  }

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'active': return 'success'
      case 'low_stock': return 'warning'
      case 'out_of_stock': return 'error'
      default: return 'default'
    }
  }

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      active: t.dashboard.active,
      low_stock: t.dashboard.lowStock,
      out_of_stock: t.dashboard.outOfStock,
    }
    return labels[status] || status
  }

  return (
    <DashboardLayout
      seller={seller}
      title={t.dashboard.products}
      subtitle={t.dashboard.manageProducts}
      headerActions={
        <Button variant="primary" size="sm" onClick={() => setShowAddModal(true)} className="text-xs lg:text-sm">
          {t.dashboard.addProduct}
        </Button>
      }
    >
      <div>
        {products?.length === 0 ? (
          <Card className="p-8 lg:p-12 text-center">
            <p className="text-slate-500 mb-4">{t.dashboard.noProducts}</p>
            <Button variant="primary" onClick={() => setShowAddModal(true)}>
              {t.dashboard.addFirstProduct}
            </Button>
          </Card>
        ) : (
          <>
          {/* Compact expandable rows - Mobile */}
          <div className="sm:hidden space-y-2">
            {products?.map((product) => {
              const isExpanded = expandedProduct === product._id
              return (
                <div key={product._id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  {/* Collapsed summary row — tap to expand */}
                  <button
                    onClick={() => setExpandedProduct(isExpanded ? null : product._id)}
                    className="w-full px-3 py-2.5 text-start"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden shrink-0">
                        {product.imageKeys && product.imageKeys.length > 0 ? (
                          <img
                            src={getR2PublicUrl(product.imageKeys[0])}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-300">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 text-sm truncate" style={{ fontFamily: 'var(--font-outfit)' }}>
                            {product.name}
                          </span>
                          <Badge variant={getStatusVariant(product.status)}>
                            {getStatusLabel(product.status)}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <span className="text-xs text-slate-500 truncate">
                            <span className="font-semibold text-[#0054A6]">
                              {product.price.toLocaleString()} {t.dashboard.dzd}
                            </span>
                            {' · '}{product.stock} {t.dashboard.inStock}
                          </span>
                          <svg
                            className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </button>

                  {/* Expanded details */}
                  {isExpanded && (
                    <div className="px-3 pb-3 pt-2.5 border-t border-slate-100 space-y-2">
                      <p className="text-xs text-slate-500">{t.dashboard.sku}: {product.sku}</p>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm" className="flex-1" onClick={() => handleEdit(product)}>
                          {t.dashboard.edit}
                        </Button>
                        <Button variant="ghost" size="sm" className="flex-1 text-red-600 hover:bg-red-50" onClick={() => handleDelete(product._id)}>
                          {t.dashboard.delete}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Card grid - Tablet & Desktop */}
          <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
              {products?.map((product) => (
                <Card key={product._id} className="overflow-hidden">
                  {/* Product Image */}
                  <div className="aspect-square bg-slate-100 relative">
                    {product.imageKeys && product.imageKeys.length > 0 ? (
                      <img
                        src={getR2PublicUrl(product.imageKeys[0])}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300">
                        <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    )}
                    {product.imageKeys && product.imageKeys.length > 1 && (
                      <span className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
                        +{product.imageKeys.length - 1}
                      </span>
                    )}
                    <div className="absolute top-2 right-2">
                      <Badge variant={getStatusVariant(product.status)}>
                        {getStatusLabel(product.status)}
                      </Badge>
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="mb-3">
                      <h3 className="font-bold text-slate-900 truncate" style={{ fontFamily: 'var(--font-outfit)' }}>
                        {product.name}
                      </h3>
                      <p className="text-sm text-slate-500">{t.dashboard.sku}: {product.sku}</p>
                    </div>

                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="text-xl font-bold text-[#0054A6]" style={{ fontFamily: 'var(--font-outfit)' }}>
                          {product.price.toLocaleString()} <span className="text-xs font-normal text-slate-500">{t.dashboard.dzd}</span>
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-slate-900">{product.stock}</p>
                        <p className="text-xs text-slate-500">{t.dashboard.inStock}</p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" className="flex-1" onClick={() => handleEdit(product)}>
                        {t.dashboard.edit}
                      </Button>
                      <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => handleDelete(product._id)}>
                        {t.dashboard.delete}
                      </Button>
                    </div>
                  </div>
                </Card>
            ))}
          </div>
          </>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-4 lg:p-6">
              <h2 className="text-lg lg:text-xl font-bold text-[#0054A6] mb-4 lg:mb-6" style={{ fontFamily: 'var(--font-outfit)' }}>
                {editingProduct ? t.dashboard.editProduct : t.dashboard.addNewProduct}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Product Images */}
                <div>
                  <label className="block text-sm font-medium text-slate-900 mb-2">
                    {t.dashboard.productImages}
                  </label>
                  <ImageUpload
                    value={formData.imageKeys}
                    onChange={(keys) => setFormData({ ...formData, imageKeys: keys })}
                    maxImages={5}
                    folder="products"
                  />
                </div>

                <Input
                  id="name"
                  label={t.dashboard.productName}
                  placeholder="e.g., Wireless Earbuds"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
                <Input
                  id="sku"
                  label={t.dashboard.sku}
                  placeholder="e.g., WE-001"
                  value={formData.sku}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                  required
                />
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    id="stock"
                    type="number"
                    label={t.dashboard.stockQuantity}
                    placeholder="0"
                    value={usePerSizeStock ? perSizeTotal.toString() : formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    disabled={usePerSizeStock}
                    required={!usePerSizeStock}
                  />
                  <Input
                    id="price"
                    type="number"
                    label={`${t.dashboard.price} (${t.dashboard.dzd})`}
                    placeholder="0"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Input
                    id="minOrderQuantity"
                    type="number"
                    min={2}
                    label={t.dashboard.minOrderQty}
                    placeholder={t.dashboard.minOrderQtyPlaceholder}
                    value={formData.minOrderQuantity}
                    onChange={(e) => setFormData({ ...formData, minOrderQuantity: e.target.value })}
                  />
                  <p className="mt-1 text-xs text-slate-500">{t.dashboard.minOrderQtyHint}</p>
                </div>
                {categories && categories.length > 0 && (() => {
                  const allCats = categories
                  const topLevel = allCats.filter((c) => !c.parentId).sort((a, b) => a.sortOrder - b.sortOrder)
                  const childrenOf = (parentId: string) =>
                    allCats.filter((c) => c.parentId === parentId).sort((a, b) => a.sortOrder - b.sortOrder)

                  // Resolve current parent: if categoryId is a child, climb up
                  const current = formData.categoryId
                    ? allCats.find((c) => c._id === formData.categoryId)
                    : undefined
                  const currentParentId = current ? (current.parentId ?? current._id) : ''
                  const currentChildId = current && current.parentId ? current._id : ''
                  const childrenForParent = currentParentId ? childrenOf(currentParentId) : []

                  return (
                    <div>
                      <label className="block text-sm font-medium text-slate-900 mb-2">
                        {(t.dashboard as Record<string, string>).category || 'Category'} ({t.dashboard.optional})
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <select
                          value={currentParentId}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              categoryId: e.target.value
                                ? (e.target.value as Id<'categories'>)
                                : undefined,
                            })
                          }
                          className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-[#00AEEF] focus:outline-none text-sm lg:text-base bg-white"
                        >
                          <option value="">— None —</option>
                          {topLevel.map((cat) => (
                            <option key={cat._id} value={cat._id}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                        {childrenForParent.length > 0 && (
                          <select
                            value={currentChildId}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                categoryId: e.target.value
                                  ? (e.target.value as Id<'categories'>)
                                  : (currentParentId as Id<'categories'>),
                              })
                            }
                            className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-[#00AEEF] focus:outline-none text-sm lg:text-base bg-white"
                          >
                            <option value="">— All in this category —</option>
                            {childrenForParent.map((cat) => (
                              <option key={cat._id} value={cat._id}>
                                {cat.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>
                  )
                })()}

                <div>
                  <label className="block text-sm font-medium text-slate-900 mb-2">
                    {t.dashboard.description} ({t.dashboard.optional})
                  </label>
                  <textarea
                    className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-[#00AEEF] focus:outline-none resize-none text-sm lg:text-base"
                    rows={3}
                    placeholder="..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>

                {/* Sizes (Optional) */}
                <div>
                  <label className="block text-sm font-medium text-slate-900 mb-2">
                    {t.dashboard.sizes} ({t.dashboard.optional})
                  </label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {formData.sizes.map((size, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 text-slate-700 text-sm rounded-full"
                      >
                        {size}
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              sizes: formData.sizes.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-slate-400 hover:text-red-500 ml-1"
                        >
                          &times;
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      className="flex-1 px-4 py-2 rounded-xl border-2 border-slate-200 focus:border-[#00AEEF] focus:outline-none text-sm"
                      placeholder={t.dashboard.sizesPlaceholder}
                      value={sizeInput}
                      onChange={(e) => setSizeInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          const val = sizeInput.trim()
                          if (val && !formData.sizes.includes(val)) {
                            setFormData({ ...formData, sizes: [...formData.sizes, val] })
                            setSizeInput('')
                          }
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const val = sizeInput.trim()
                        if (val && !formData.sizes.includes(val)) {
                          setFormData({ ...formData, sizes: [...formData.sizes, val] })
                          setSizeInput('')
                        }
                      }}
                    >
                      {t.dashboard.addSize}
                    </Button>
                  </div>

                  {/* Per-size stock quantities (optional) */}
                  {formData.sizes.length > 0 && (
                    <div className="mt-3">
                      <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={perSizeStock}
                          onChange={(e) => setPerSizeStock(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-300"
                        />
                        {t.dashboard.perSizeStock}
                      </label>
                      {perSizeStock && (
                        <div className="mt-2 p-3 bg-slate-50 rounded-xl space-y-2">
                          {formData.sizes.map((size) => (
                            <div key={size} className="flex items-center gap-3">
                              <span className="w-20 text-sm font-medium text-slate-700 truncate">{size}</span>
                              <input
                                type="number"
                                min={0}
                                className="w-28 px-3 py-1.5 rounded-lg border-2 border-slate-200 focus:border-[#00AEEF] focus:outline-none text-sm bg-white"
                                placeholder="0"
                                value={sizeStockMap[size] ?? ''}
                                onChange={(e) =>
                                  setSizeStockMap({ ...sizeStockMap, [size]: e.target.value })
                                }
                              />
                            </div>
                          ))}
                          <p className="text-xs text-slate-500 pt-1">
                            {t.dashboard.perSizeStockTotal}: <span className="font-semibold">{perSizeTotal}</span>
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Colors (Optional) */}
                <div>
                  <label className="block text-sm font-medium text-slate-900 mb-2">
                    {t.dashboard.productColors} ({t.dashboard.optional})
                  </label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {formData.colors.map((color, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 text-slate-700 text-sm rounded-full"
                      >
                        {color}
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              colors: formData.colors.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-slate-400 hover:text-red-500 ml-1"
                        >
                          &times;
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      className="flex-1 px-4 py-2 rounded-xl border-2 border-slate-200 focus:border-[#00AEEF] focus:outline-none text-sm"
                      placeholder={t.dashboard.colorsPlaceholder}
                      value={colorInput}
                      onChange={(e) => setColorInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          const val = colorInput.trim()
                          if (val && !formData.colors.includes(val)) {
                            setFormData({ ...formData, colors: [...formData.colors, val] })
                            setColorInput('')
                          }
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const val = colorInput.trim()
                        if (val && !formData.colors.includes(val)) {
                          setFormData({ ...formData, colors: [...formData.colors, val] })
                          setColorInput('')
                        }
                      }}
                    >
                      {t.dashboard.addColor}
                    </Button>
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button type="button" variant="ghost" className="flex-1" onClick={resetForm}>
                    {t.dashboard.cancel}
                  </Button>
                  <Button type="submit" variant="primary" className="flex-1" disabled={isSubmitting}>
                    {isSubmitting ? t.dashboard.saving : editingProduct ? t.dashboard.update : t.dashboard.save}
                  </Button>
                </div>
              </form>
            </div>
          </Card>
        </div>
      )}
    </DashboardLayout>
  )
}
