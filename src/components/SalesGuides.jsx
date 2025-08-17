import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  FileText,
  Plus,
  Package,
  Euro,
  Calendar,
  CheckCircle,
  Clock,
  Loader2,
  RefreshCw
} from 'lucide-react'
import { OfflineManager } from '../lib/offlineManager'

export function SalesGuides({ onGuideUpdated }) {
  const [guides, setGuides] = useState([])
  const [products, setProducts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isCloseDialogOpen, setIsCloseDialogOpen] = useState(false)
  const [selectedGuide, setSelectedGuide] = useState(null)
  const [newGuideItems, setNewGuideItems] = useState([{ product_id: '', quantity_taken: 1 }])
  const [closeGuideItems, setCloseGuideItems] = useState([])

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const token = localStorage.getItem('token')
      
      if (navigator.onLine) {
        const [guidesRes, productsRes] = await Promise.all([
          fetch('/api/guides', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/products', { headers: { 'Authorization': `Bearer ${token}` } })
        ])

        if (guidesRes.ok) {
          const guidesData = await guidesRes.json()
          setGuides(guidesData)
          OfflineManager.storeOfflineData('guides', guidesData)
        }

        if (productsRes.ok) {
          const productsData = await productsRes.json()
          setProducts(productsData)
          OfflineManager.storeOfflineData('products', productsData)
        }
      } else {
        // Load from offline storage
        const offlineGuides = OfflineManager.getOfflineData('guides') || []
        const offlineProducts = OfflineManager.getOfflineData('products') || []
        
        setGuides(offlineGuides)
        setProducts(offlineProducts)
      }
    } catch (error) {
      setError('Erro ao carregar dados')
      // Fallback to offline data
      const offlineGuides = OfflineManager.getOfflineData('guides') || []
      const offlineProducts = OfflineManager.getOfflineData('products') || []
      
      setGuides(offlineGuides)
      setProducts(offlineProducts)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateGuide = async (e) => {
    e.preventDefault()
    
    const validItems = newGuideItems.filter(item => item.product_id && item.quantity_taken > 0)
    if (validItems.length === 0) {
      setError('Adicione pelo menos um produto à guia')
      return
    }

    setIsLoading(true)
    try {
      const guideData = {
        guide_date: new Date().toISOString().split('T')[0],
        items: validItems.map(item => ({
          product_id: parseInt(item.product_id),
          quantity_taken: parseInt(item.quantity_taken)
        }))
      }

      // Use OfflineManager to create guide (works offline)
      await OfflineManager.createGuide(guideData)

      setSuccess(navigator.onLine ? 'Guia criada com sucesso!' : 'Guia guardada offline. Será sincronizada quando houver conexão.')
      setNewGuideItems([{ product_id: '', quantity_taken: 1 }])
      setIsCreateDialogOpen(false)
      
      await loadData()
      if (onGuideUpdated) onGuideUpdated()

    } catch (error) {
      setError(error.message || 'Erro ao criar guia')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCloseGuide = async (e) => {
    e.preventDefault()
    if (!selectedGuide) return

    setIsLoading(true)
    try {
      const itemsData = closeGuideItems.map(item => ({
        product_id: item.product_id,
        quantity_remaining: parseInt(item.quantity_remaining) || 0
      }))

      // Use OfflineManager to close guide (works offline)
      await OfflineManager.closeGuide(selectedGuide.id, itemsData)

      setSuccess(navigator.onLine ? 'Guia fechada com sucesso!' : 'Fechamento da guia guardado offline. Será sincronizado quando houver conexão.')
      setSelectedGuide(null)
      setCloseGuideItems([])
      setIsCloseDialogOpen(false)
      
      await loadData()
      if (onGuideUpdated) onGuideUpdated()

    } catch (error) {
      setError(error.message || 'Erro ao fechar guia')
    } finally {
      setIsLoading(false)
    }
  }

  const openCloseDialog = (guide) => {
    setSelectedGuide(guide)
    setCloseGuideItems(guide.items.map(item => ({
      product_id: item.product_id,
      product_name: item.product?.name || 'Produto',
      quantity_taken: item.quantity_taken,
      quantity_remaining: 0
    })))
    setIsCloseDialogOpen(true)
  }

  const addNewGuideItem = () => {
    setNewGuideItems(prev => [...prev, { product_id: '', quantity_taken: 1 }])
  }

  const updateNewGuideItem = (index, field, value) => {
    setNewGuideItems(prev => prev.map((item, i) => 
      i === index ? { ...item, [field]: value } : item
    ))
  }

  const updateCloseGuideItem = (index, value) => {
    setCloseGuideItems(prev => prev.map((item, i) => 
      i === index ? { ...item, quantity_remaining: value } : item
    ))
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Guias de Venda</h2>
          <p className="text-gray-600">Gerir guias diárias de produtos</p>
        </div>
        
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Nova Guia
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Criar Nova Guia</DialogTitle>
              <DialogDescription>
                Registe os produtos que leva para vender hoje
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateGuide} className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Produtos</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addNewGuideItem}>
                    <Plus className="h-4 w-4 mr-2" />
                    Adicionar Produto
                  </Button>
                </div>

                {newGuideItems.map((item, index) => (
                  <div key={index} className="flex gap-4 items-end">
                    <div className="flex-1">
                      <Label>Produto</Label>
                      <Select 
                        value={item.product_id} 
                        onValueChange={(value) => updateNewGuideItem(index, 'product_id', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione um produto" />
                        </SelectTrigger>
                        <SelectContent>
                          {products.map(product => (
                            <SelectItem key={product.id} value={product.id.toString()}>
                              {product.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="w-32">
                      <Label>Quantidade</Label>
                      <Input
                        type="number"
                        min="1"
                        value={item.quantity_taken}
                        onChange={(e) => updateNewGuideItem(index, 'quantity_taken', parseInt(e.target.value) || 1)}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Criar Guia
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {!navigator.onLine && (
        <Alert>
          <AlertDescription>
            <Badge variant="secondary" className="mr-2">Offline</Badge>
            A mostrar dados guardados localmente. Alterações serão sincronizadas quando houver conexão.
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

      {/* Guides List */}
      <div className="grid gap-4">
        {guides.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhuma guia</h3>
              <p className="text-gray-500 text-center mb-4">
                Crie uma guia para registar os produtos que leva para vender
              </p>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Criar Primeira Guia
              </Button>
            </CardContent>
          </Card>
        ) : (
          guides
            .sort((a, b) => new Date(b.guide_date) - new Date(a.guide_date))
            .map(guide => (
              <Card key={guide.id}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-medium">
                          Guia de {new Date(guide.guide_date).toLocaleDateString('pt-PT')}
                        </h3>
                        <Badge variant={guide.status === 'OPEN' ? 'default' : 'secondary'}>
                          {guide.status === 'OPEN' ? 'Aberta' : 'Fechada'}
                        </Badge>
                        {guide.sync_status === 'PENDING' && (
                          <Badge variant="outline" className="flex items-center gap-1">
                            <RefreshCw className="h-3 w-3" />
                            Pendente RefreshCw
                          </Badge>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {new Date(guide.created_at).toLocaleDateString('pt-PT')}
                        </div>
                        
                        <div className="flex items-center gap-1">
                          <Package className="h-4 w-4" />
                          {guide.items?.length || 0} produtos
                        </div>
                      </div>
                    </div>

                    {guide.status === 'OPEN' && (
                      <Button onClick={() => openCloseDialog(guide)}>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Fechar Guia
                      </Button>
                    )}
                  </div>

                  {/* Items */}
                  {guide.items && guide.items.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="font-medium">Produtos:</h4>
                      <div className="grid gap-2">
                        {guide.items.map((item, index) => (
                          <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                            <span>{item.product?.name || 'Produto'}</span>
                            <div className="text-sm text-gray-600">
                              Levou: {item.quantity_taken}
                              {item.quantity_remaining !== undefined && (
                                <> | Sobrou: {item.quantity_remaining}</>
                              )}
                              {item.quantity_sold !== undefined && (
                                <> | Vendeu: {item.quantity_sold}</>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
        )}
      </div>

      {/* Close Guide Dialog */}
      <Dialog open={isCloseDialogOpen} onOpenChange={setIsCloseDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Fechar Guia</DialogTitle>
            <DialogDescription>
              Registe as quantidades que sobraram de cada produto
            </DialogDescription>
          </DialogHeader>
          {selectedGuide && (
            <form onSubmit={handleCloseGuide} className="space-y-4">
              <div className="space-y-4">
                {closeGuideItems.map((item, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <h4 className="font-medium">{item.product_name}</h4>
                      <p className="text-sm text-gray-600">Levou: {item.quantity_taken}</p>
                    </div>
                    
                    <div className="w-32">
                      <Label>Sobrou</Label>
                      <Input
                        type="number"
                        min="0"
                        max={item.quantity_taken}
                        value={item.quantity_remaining}
                        onChange={(e) => updateCloseGuideItem(index, parseInt(e.target.value) || 0)}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Fechar Guia
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

