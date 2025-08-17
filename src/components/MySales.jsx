import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  ShoppingCart,
  Euro,
  Calendar,
  User,
  Package,
  Loader2,
  RefreshCw
} from 'lucide-react'
import { OfflineManager } from '../lib/offlineManager'

export function MySales() {
  const [sales, setSales] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchSales()
  }, [])

  const fetchSales = async () => {
    try {
      const token = localStorage.getItem('token')
      
      if (navigator.onLine) {
        const response = await fetch('/api/sales', {
          headers: { 'Authorization': `Bearer ${token}` }
        })

        if (response.ok) {
          const data = await response.json()
          setSales(data)
          // Store for offline use
          OfflineManager.storeOfflineData('my_sales', data)
        } else {
          setError('Erro ao carregar vendas')
        }
      } else {
        // Load from offline storage
        const offlineSales = OfflineManager.getOfflineData('my_sales') || []
        setSales(offlineSales)
      }
    } catch (error) {
      setError('Erro de conexão')
      // Fallback to offline data
      const offlineSales = OfflineManager.getOfflineData('my_sales') || []
      setSales(offlineSales)
    } finally {
      setIsLoading(false)
    }
  }

  const getTodayStats = () => {
    const today = new Date().toISOString().split('T')[0]
    const todaysSales = sales.filter(sale => sale.sale_date === today)
    const todaysRevenue = todaysSales.reduce((sum, sale) => sum + sale.total_amount, 0)
    
    return {
      count: todaysSales.length,
      revenue: todaysRevenue
    }
  }

  const todayStats = getTodayStats()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">As Minhas Vendas</h2>
        <p className="text-gray-600">Histórico das suas vendas registadas</p>
      </div>

      {!navigator.onLine && (
        <Alert>
          <AlertDescription>
            <Badge variant="secondary" className="mr-2">Offline</Badge>
            A mostrar dados guardados localmente. Conecte-se à internet para sincronizar.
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

      {/* Today's Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Vendas Hoje</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{todayStats.count}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receita Hoje</CardTitle>
            <Euro className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              €{todayStats.revenue.toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sales List */}
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Vendas</CardTitle>
          <CardDescription>
            Todas as suas vendas registadas
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sales.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <ShoppingCart className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhuma venda</h3>
              <p className="text-gray-500 text-center">
                As suas vendas aparecerão aqui quando forem registadas
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {sales
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                .map(sale => (
                  <div key={sale.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge variant={sale.payment_type === 'cash' ? 'default' : 'secondary'}>
                          {sale.payment_type === 'cash' ? 'Dinheiro' : 'Fiado'}
                        </Badge>
                        {sale.sync_status === 'PENDING' && (
                          <Badge variant="outline" className="flex items-center gap-1">
                            <RefreshCw className="h-3 w-3" />
                            Pendente RefreshCw
                          </Badge>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {new Date(sale.sale_date).toLocaleDateString('pt-PT')}
                        </div>
                        
                        {sale.customer && (
                          <div className="flex items-center gap-1">
                            <User className="h-4 w-4" />
                            {sale.customer.name}
                          </div>
                        )}
                      </div>
                      
                      {sale.items && sale.items.length > 0 && (
                        <div className="mt-2">
                          <div className="flex items-center gap-1 text-sm text-gray-500">
                            <Package className="h-4 w-4" />
                            {sale.items.map(item => 
                              `${item.quantity}x ${item.product?.name || 'Produto'}`
                            ).join(', ')}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="text-right">
                      <div className="text-xl font-bold text-green-600 flex items-center gap-1">
                        <Euro className="h-5 w-5" />
                        {sale.total_amount.toFixed(2)}
                      </div>
                      <div className="text-sm text-gray-500">
                        {new Date(sale.created_at).toLocaleTimeString('pt-PT', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

