'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useStore } from '@/context/store-context'
import { Product, CartItem } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Wallet,
  Banknote,
  CheckCircle2,
  User,
  ShoppingBag,
} from 'lucide-react'
import { cn, PRODUCT_CATEGORIES } from '@/lib/utils'
import { groupProductVariants, type ProductListing } from '@/lib/product-variants'
import { ProductVariantModal } from '@/components/product-variant-modal'
import { toast } from 'sonner'

const categories = [{ id: 'all', label: 'All' }, ...PRODUCT_CATEGORIES]

export default function POSPage() {
  const { products, addOrder } = useStore()
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const [cart, setCart] = useState<CartItem[]>([])
  const [customerName, setCustomerName] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'gcash'>('cash')
  const [isProcessing, setIsProcessing] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({})
  const [optionsFor, setOptionsFor] = useState<ProductListing | null>(null)

  // Sizes like "Loaf Bread (Small)" / "(Large)" share one card with an option
  // picker, the same as on the storefront.
  const filteredProducts = groupProductVariants(
    products.filter(product => {
      if (product.hidden) return false
      const matchesSearch = product.name.toLowerCase().includes(search.toLowerCase())
      const matchesCategory = activeCategory === 'all' || product.category === activeCategory
      return matchesSearch && matchesCategory
    })
  ).filter(listing => listing.product.stock > 0)

  const handleImageError = (productId: string) => {
    setImageErrors(prev => ({ ...prev, [productId]: true }))
  }

  const addToCart = (product: Product, quantity = 1) => {
    const existing = cart.find(item => item.product.id === product.id)
    if (existing) {
      if (existing.quantity + quantity > product.stock) {
        toast.error('Not enough stock')
        return false
      }
      setCart(cart.map(item =>
        item.product.id === product.id
          ? { ...item, quantity: item.quantity + quantity }
          : item
      ))
    } else {
      setCart([...cart, { product, quantity }])
    }
    return true
  }

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart(cart.filter(item => item.product.id !== productId))
    } else {
      const product = cart.find(item => item.product.id === productId)?.product
      if (product && quantity > product.stock) {
        toast.error('Not enough stock')
        return
      }
      setCart(cart.map(item =>
        item.product.id === productId ? { ...item, quantity } : item
      ))
    }
  }

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.product.id !== productId))
  }

  const clearCart = () => {
    setCart([])
    setCustomerName('')
  }

  const totalPrice = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  )

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty')
      return
    }

    setIsProcessing(true)

    const { order, error } = await addOrder({
      items: cart,
      total: totalPrice,
      customerName: customerName || 'Walk-in Customer',
      customerEmail: '',
      customerPhone: '',
      address: 'In-Store Purchase',
      deliveryType: 'pickup',
      status: 'completed',
      paymentMethod,
    })

    setIsProcessing(false)

    if (!order) {
      toast.error(error || 'Failed to complete sale. Please try again.')
      return
    }

    setShowSuccess(true)
    toast.success('Order completed!')
    setTimeout(() => {
      setShowSuccess(false)
      clearCart()
    }, 2000)
  }

  if (showSuccess) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center animate-fade-in">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="h-10 w-10 text-green-600" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-foreground mb-2">
            Payment Successful!
          </h2>
          <p className="text-muted-foreground">Order has been processed.</p>
        </div>
      </div>
    )
  }

  // Side by side with their own scroll areas on large screens; stacked, with
  // the order below the products, on phones and tablets.
  return (
    <div className="flex flex-col lg:flex-row gap-6 pb-20 lg:pb-0 lg:h-[calc(100vh-8rem)]">
      {/* Products Section */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="mb-4 sm:mb-6">
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-foreground mb-1">POS System</h1>
          <p className="text-muted-foreground">Quick sale terminal for in-store purchases</p>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap gap-3 sm:gap-4 mb-4 sm:mb-6">
          <div className="relative flex-1 min-w-full sm:min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search products..."
              className="pl-10 bg-card border-border"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {categories.map(category => (
              <Button
                key={category.id}
                variant={activeCategory === category.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => setActiveCategory(category.id)}
                className={cn(
                  'whitespace-nowrap',
                  activeCategory === category.id
                    ? 'bg-primary text-primary-foreground'
                    : 'border-border'
                )}
              >
                {category.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Products Grid */}
        <div className="flex-1 lg:overflow-y-auto lg:pr-2">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {filteredProducts.map(listing => {
              const { product, variants } = listing
              const hasOptions = variants.length > 1
              return (
              <button
                key={listing.key}
                onClick={() => (hasOptions ? setOptionsFor(listing) : addToCart(product))}
                className="bg-card border border-border rounded-xl p-3 sm:p-4 text-left hover:border-primary/50 hover:shadow-lg transition-all group"
              >
                <div className="aspect-square rounded-lg overflow-hidden bg-secondary mb-3 relative">
                  {imageErrors[product.id] ? (
                    <div className="w-full h-full flex items-center justify-center">
                      <ShoppingBag className="h-8 w-8 text-muted-foreground" />
                    </div>
                  ) : (
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      sizes="(min-width: 1024px) 15vw, (min-width: 640px) 25vw, 50vw"
                      className="object-cover group-hover:scale-105 transition-transform"
                      onError={() => handleImageError(product.id)}
                    />
                  )}
                  <span
                    className={cn(
                      'absolute top-2 right-2 px-2 py-1 text-xs font-medium rounded-full',
                      product.stock <= 5 ? 'bg-orange-500 text-white' : 'bg-card/90 text-foreground'
                    )}
                  >
                    {product.stock} in stock
                  </span>
                </div>
                <h3 className="font-medium text-foreground truncate">{product.name}</h3>
                <p className="text-primary font-bold">
                  {hasOptions ? 'From ' : ''}₱{product.price.toFixed(2)}
                </p>
              </button>
              )
            })}
          </div>

          {optionsFor && (
            <ProductVariantModal
              open
              onOpenChange={open => !open && setOptionsFor(null)}
              name={optionsFor.product.name}
              image={optionsFor.product.image}
              variants={optionsFor.variants}
              onAdd={addToCart}
            />
          )}

          {filteredProducts.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No products found</p>
            </div>
          )}
        </div>
      </div>

      {/* Cart Section */}
      <Card id="pos-order" className="w-full lg:w-96 flex flex-col border-border flex-shrink-0 scroll-mt-20">
        <CardHeader className="pb-4">
          <CardTitle className="text-foreground">Current Order</CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col overflow-hidden">
          {/* Customer Name */}
          <div className="mb-4">
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                placeholder="Customer name (optional)"
                className="pl-10 bg-secondary border-border"
              />
            </div>
          </div>

          {/* Cart Items */}
          <div className="flex-1 lg:overflow-y-auto space-y-3 mb-4">
            {cart.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No items in cart
              </p>
            ) : (
              cart.map(item => (
                <div
                  key={item.product.id}
                  className="flex items-center gap-3 p-3 bg-secondary rounded-lg"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">
                      {item.product.name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      ₱{item.product.price.toFixed(2)} each
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button aria-label={`Remove one ${item.product.name}`}
                      onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                      className="p-2 lg:p-1 hover:bg-card rounded transition-colors"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center font-medium">{item.quantity}</span>
                    <button aria-label={`Add one ${item.product.name}`}
                      onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                      className="p-2 lg:p-1 hover:bg-card rounded transition-colors"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                    <button aria-label={`Remove ${item.product.name} from the sale`}
                      onClick={() => removeFromCart(item.product.id)}
                      className="p-2 lg:p-1 hover:bg-destructive/10 text-destructive rounded transition-colors ml-1 lg:ml-2"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Payment Method */}
          <div className="grid grid-cols-2 gap-2 mb-4">
            <button
              onClick={() => setPaymentMethod('cash')}
              className={cn(
                'flex items-center justify-center gap-2 p-3 rounded-lg border-2 transition-all',
                paymentMethod === 'cash'
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/30'
              )}
            >
              <Banknote className="h-5 w-5" />
              <span className="font-medium">Cash</span>
            </button>
            <button
              onClick={() => setPaymentMethod('gcash')}
              className={cn(
                'flex items-center justify-center gap-2 p-3 rounded-lg border-2 transition-all',
                paymentMethod === 'gcash'
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/30'
              )}
            >
              <Wallet className="h-5 w-5" />
              <span className="font-medium">GCash</span>
            </button>
          </div>

          {/* Total & Actions */}
          <div className="border-t border-border pt-4">
            <div className="flex justify-between mb-4">
              <span className="text-lg font-medium text-foreground">Total</span>
              <span className="font-serif text-2xl font-bold text-primary">
                ₱{totalPrice.toFixed(2)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                onClick={clearCart}
                disabled={cart.length === 0}
                className="border-border"
              >
                Clear
              </Button>
              <Button
                onClick={handleCheckout}
                disabled={cart.length === 0 || isProcessing}
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                {isProcessing ? 'Processing...' : 'Complete Sale'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Below lg the order is under the products, so keep a shortcut to it on screen. */}
      {cart.length > 0 && (
        <button
          onClick={() => document.getElementById('pos-order')?.scrollIntoView({ behavior: 'smooth' })}
          className="lg:hidden fixed bottom-4 inset-x-4 z-30 flex items-center justify-between gap-3 rounded-xl bg-primary px-4 py-3 text-primary-foreground shadow-xl"
        >
          <span className="font-medium">
            View order · {cart.reduce((sum, item) => sum + item.quantity, 0)} items
          </span>
          <span className="font-bold">₱{totalPrice.toFixed(2)}</span>
        </button>
      )}
    </div>
  )
}
