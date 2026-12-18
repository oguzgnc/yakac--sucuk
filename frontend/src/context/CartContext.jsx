import { useCallback, useEffect, useMemo, useState } from 'react'
import { CartContext } from './cartContext.js'
import companyInfo from '../config/companyInfo.js'

const CART_STORAGE_KEY = 'seydi-yakaci-cart'

function isValidCartItem(item) {
  return (
    item &&
    Number.isSafeInteger(item.variantId) &&
    item.variantId > 0 &&
    Number.isSafeInteger(item.productId) &&
    item.productId > 0 &&
    typeof item.productName === 'string' &&
    typeof item.weightLabel === 'string' &&
    Number.isFinite(item.unitPrice) &&
    item.unitPrice >= 0 &&
    Number.isSafeInteger(item.quantity) &&
    item.quantity > 0 &&
    Number.isSafeInteger(item.stock) &&
    item.stock >= 0
  )
}

function readStoredCart() {
  const storedCart = window.localStorage.getItem(CART_STORAGE_KEY)
  if (!storedCart) {
    return []
  }

  try {
    const parsedCart = JSON.parse(storedCart)
    if (!Array.isArray(parsedCart)) {
      throw new Error('Sepet verisi geçersiz biçimde kaydedilmiş.')
    }
    return parsedCart.filter(isValidCartItem)
  } catch (error) {
    console.error('Kaydedilmiş sepet okunamadı:', error)
    window.localStorage.removeItem(CART_STORAGE_KEY)
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStoredCart)

  useEffect(() => {
    if (items.length === 0) {
      window.localStorage.removeItem(CART_STORAGE_KEY)
      return
    }

    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items))
  }, [items])

  useEffect(() => {
    function syncStoredCart(event) {
      if (event.key === CART_STORAGE_KEY || event.key === null) {
        setItems(readStoredCart())
      }
    }

    window.addEventListener('storage', syncStoredCart)
    return () => window.removeEventListener('storage', syncStoredCart)
  }, [])

  const addToCart = useCallback((product, variant) => {
    const variantId = Number(variant.id)
    const stock = Number(variant.stock)
    const unitPrice = Number(variant.price)

    if (
      !Number.isSafeInteger(variantId) ||
      variantId <= 0 ||
      !Number.isSafeInteger(Number(product.id)) ||
      !Number.isFinite(unitPrice) ||
      unitPrice < 0 ||
      !Number.isSafeInteger(stock) ||
      stock <= 0
    ) {
      throw new Error('Sepete eklenemeyen ürün bilgisi alındı.')
    }

    setItems((currentItems) => {
      const currentItem = currentItems.find((item) => item.variantId === variantId)
      if (currentItem) {
        return currentItems.map((item) =>
          item.variantId === variantId
            ? { ...item, quantity: Math.min(item.quantity + 1, stock) }
            : item,
        )
      }

      return [
        ...currentItems,
        {
          variantId,
          productId: Number(product.id),
          productName: product.name,
          category: product.category || '',
          imageUrl: product.image_url || '',
          weightLabel: variant.weight_label,
          unitPrice,
          quantity: 1,
          stock,
        },
      ]
    })
  }, [])

  const removeFromCart = useCallback((variantId) => {
    setItems((currentItems) => currentItems.filter((item) => item.variantId !== Number(variantId)))
  }, [])

  const updateQuantity = useCallback((variantId, delta) => {
    if (!Number.isSafeInteger(delta) || delta === 0) {
      return
    }

    setItems((currentItems) =>
      currentItems.map((item) =>
        item.variantId === Number(variantId)
          ? { ...item, quantity: Math.max(1, Math.min(item.quantity + delta, item.stock)) }
          : item,
      ),
    )
  }, [])

  const clearCart = useCallback(() => {
    window.localStorage.removeItem(CART_STORAGE_KEY)
    setItems([])
  }, [])

  const totalItems = items.reduce((total, item) => total + item.quantity, 0)
  const totalAmount =
    items.reduce((total, item) => total + Math.round(item.unitPrice * 100) * item.quantity, 0) / 100
  const shippingFee = totalAmount >= companyInfo.freeShippingThreshold || totalAmount === 0
    ? 0
    : companyInfo.shippingFee
  const grandTotal = totalAmount + shippingFee

  const value = useMemo(
    () => ({
      items,
      totalItems,
      totalAmount,
      shippingFee,
      grandTotal,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
    }),
    [items, totalItems, totalAmount, shippingFee, grandTotal, addToCart, removeFromCart, updateQuantity, clearCart],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

