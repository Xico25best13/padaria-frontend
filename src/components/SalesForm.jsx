import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Loader2, Plus, Trash2, ShoppingCart, Euro } from 'lucide-react'
import { OfflineManager } from '../lib/offlineManager'

export function SalesForm({ onSaleCreated }) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [products, setProducts] = useState([])
  const [customers, setCustomers] = useState([])
  const [guides, setGuides] = useState([])
  
  const [saleData, setSaleData] = useState({
    customer_id: '',
    payment_type: 'cash',
    guide_id: '',
    items: [{ product_id: '', quantity: 1 }]
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const token = localStorage.getItem('token')
      
      // Try to load from server first
      if (navigator.onLine) {
        const [productsRes, customersRes, guidesRes] = await Promise.all([
          fetch('/api/products', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/customers', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/guides', { headers: { 'Authorization': `Bearer ${token}` } })
        ])

        if (productsRes.ok) {
          const productsData = await productsRes.json()
          setProducts(productsData)
          OfflineManager.storeOfflineData('products', productsData)
        }

        if (customersRes.ok) {
          const customersData = await customersRes.json()
          setCustomers(customersData)
          OfflineManager.storeOfflineData('customers', customersData)
        }

        if (guidesRes.ok) {
          const guidesData = await guidesRes.json()
          const openGuides = guidesData.filter(g => g.status === 'OPEN')
          setGuides(openGuides)
          OfflineManager.storeOfflineData('guides', guidesData)
        }
      } else {
        // Load from offline storage
        const offlineProducts = OfflineManager.getOfflineData('products') || []
        const offlineCustomers = OfflineManager.getOfflineData('customers') || []
        const offlineGuides = OfflineManager.getOfflineData('guides') || []
        
        setProducts(offlineProducts)
        setCustomers(offlineCustomers)
        setGuides(offlineGuides.filter(g => g.status === 'OPEN'))
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error)
      // Fallback to offline data
      const offlineProducts = OfflineManager.getOfflineData('products') || []
      const offlineCustomers = OfflineManager.getOfflineData('customers') || []
      const offlineGuides = OfflineManager.getOfflineData('guides') || []
      
      setProducts(offlineProducts)
      setCustomers(offlineCustomers)
      setGuides(offlineGuides.filter(g => g.status === 'OPEN'))
    }
  }

  const addItem = () => {
    setSaleData(prev => ({
      ...prev,
      items: [...prev.items, { product_id: '', quantity: 1 }]
    }))
  }

  const removeItem = (index) => {
    setSaleData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }))
  }

  const updateItem = (index, field, value) => {
    setSaleData(prev => ({
      ...prev,
      items: prev.items.map((item, i) => 
        i === index ? { ...item, [field]: value } : item
      )
    }))
  }

  const calculateTotal = () => {
    return saleData.items.reduce((total, item) => {
      const product = products.find(p => p.id === parseInt(item.product_id))
      if (product) {
        return total + (product.price * item.quantity)
      }
      return total
    }, 0)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    setSuccess('')

    try {
      // Validate items
      const validItems = saleData.items.filter(item => item.product_id && item.quantity > 0)
      if (validItems.length === 0) {
        throw new Error('Adicione pelo menos um produto à venda')
      }

      // Prepare sale data
      const salePayload = {
        customer_id: saleData.customer_id || null,
        payment_type: saleData.payment_type,
        guide_id: saleData.guide_id || null,
        sale_date: new Date().toISOString().split('T')[0],
        items: validItems.map(item => ({
          product_id: parseInt(item.product_id),
          quantity: parseInt(item.quantity)
        }))
      }

      // Use OfflineManager to create sale (works offline)
      const result = await OfflineManager.createSale(salePayload)

      setSuccess(navigator.onLine ? 'Venda registada com sucesso!' : 'Venda guardada offline. Será sincronizada quando houver conexão.')
      
      // Reset form
      setSaleData({
        customer_id: '',
        payment_type: 'cash',
        guide_id: '',
        items: [{ product_id: '', quantity: 1 }]
      })

      if (onSaleCreated) {
        onSaleCreated()
      }

    } catch (error) {
      setError(error.message || 'Erro ao registar venda')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5" />
          Nova Venda
        </CardTitle>
        <CardDescription>
          Registe uma nova venda. Funciona offline e sincroniza automaticamente.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Customer Selection */}
          <div className="space-y-2">
            <Label htmlFor="customer">Cliente (Opcional)</Label>
            <Select 
              value={saleData.customer_id} 
              onValueChange={(value) => setSaleData(prev => ({ ...prev, customer_id: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione um cliente" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Sem cliente</SelectItem>
                {customers.map(customer => (
                  <SelectItem key={customer.id} value={customer.id.toString()}>
                    {customer.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Payment Type */}
          <div className="space-y-2">
            <Label htmlFor="payment_type">Tipo de Pagamento</Label>
            <Select 
              value={saleData.payment_type} 
              onValueChange={(value) => setSaleData(prev => ({ ...prev, payment_type: value }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Dinheiro</SelectItem>
                <SelectItem value="credit">Fiado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Guide Selection */}
          {guides.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="guide">Guia de Venda (Opcional)</Label>
              <Select 
                value={saleData.guide_id} 
                onValueChange={(value) => setSaleData(prev => ({ ...prev, guide_id: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione uma guia" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Sem guia</SelectItem>
                  {guides.map(guide => (
                    <SelectItem key={guide.id} value={guide.id.toString()}>
                      Guia {guide.guide_date}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Items */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Produtos</Label>
              <Button type="button" variant="outline" size="sm" onClick={addItem}>
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Produto
              </Button>
            </div>

            {saleData.items.map((item, index) => (
              <div key={index} className="flex gap-4 items-end">
                <div className="flex-1">
                  <Label>Produto</Label>
                  <Select 
                    value={item.product_id} 
                    onValueChange={(value) => updateItem(index, 'product_id', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um produto" />
                    </SelectTrigger>
                    <SelectContent>
                      {products.map(product => (
                        <SelectItem key={product.id} value={product.id.toString()}>
                          {product.name} - {product.price.toFixed(2)}€
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="w-24">
                  <Label>Quantidade</Label>
                  <Input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 1)}
                  />
                </div>

                {saleData.items.length > 1 && (
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    onClick={() => removeItem(index)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>

          {/* Total */}
          <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
            <span className="font-medium">Total:</span>
            <span className="text-xl font-bold flex items-center gap-1">
              <Euro className="h-5 w-5" />
              {calculateTotal().toFixed(2)}
            </span>
          </div>

          {/* Credit Warning */}
          {saleData.payment_type === 'credit' && !saleData.customer_id && (
            <Alert>
              <AlertDescription>
                Para vendas fiadas é necessário selecionar um cliente.
              </AlertDescription>
            </Alert>
          )}

          {/* Offline Status */}
          {!navigator.onLine && (
            <Alert>
              <AlertDescription>
                <Badge variant="secondary" className="mr-2">Offline</Badge>
                A venda será guardada localmente e sincronizada quando houver conexão.
              </AlertDescription>
            </Alert>
          )}

          {error && (
            <Alert className="border-red-200 bg-red-50">
              <AlertDescription className="text-red-800">
                {error}
              </AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert className="border-green-200 bg-green-50">
              <AlertDescription className="text-green-800">
                {success}
              </AlertDescription>
            </Alert>
          )}

          <Button 
            type="submit" 
            className="w-full" 
            disabled={isLoading || (saleData.payment_type === 'credit' && !saleData.customer_id)}
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Registar Venda
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

