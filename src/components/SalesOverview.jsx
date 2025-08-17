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
  Loader2
} from 'lucide-react'

export function SalesOverview() {
  const [sales, setSales] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [stats, setStats] = useState({
    totalSales: 0,
    totalRevenue: 0,
    todaysSales: 0,
    todaysRevenue: 0
  })

  useEffect(() => {
    fetchSales()
  }, [])

  const fetchSales = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/sales', {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        const data = await response.json()
        setSales(data)
        calculateStats(data)
      } else {
        setError('Erro ao carregar vendas')
      }
    } catch (error) {
      setError('Erro de conexão')
    } finally {
      setIsLoading(false)
    }
  }

  const calculateStats = (salesData) => {
    const today = new Date().toISOString().split('T')[0]
    
    const totalSales = salesData.length
    const totalRevenue = salesData.reduce((sum, sale) => sum + sale.total_amount, 0)
    
    const todaysSales = salesData.filter(sale => sale.sale_date === today)
    const todaysRevenue = todaysSales.reduce((sum, sale) => sum + sale.total_amount, 0)

    setStats({
      totalSales,
      totalRevenue,
      todaysSales: todaysSales.length,
      todaysRevenue
    })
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
      <div>
        <h2 className="text-2xl font-bold">Visão Geral das Vendas</h2>
        <p className="text-gray-600">Acompanhe o desempenho das vendas da sua padaria</p>
      </div>

      {error && (
        <Alert className="border-red-200 bg-red-50">
          <AlertDescription className="text-red-800">
            {error}
          </AlertDescription>
        </Alert>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Vendas Hoje</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.todaysSales}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receita Hoje</CardTitle>
            <Euro className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              €{stats.todaysRevenue.toFixed(2)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Vendas</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalSales}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receita Total</CardTitle>
            <Euro className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              €{stats.totalRevenue.toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Sales */}
      <Card>
        <CardHeader>
          <CardTitle>Vendas Recentes</CardTitle>
          <CardDescription>
            Últimas vendas registadas na plataforma
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sales.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <ShoppingCart className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhuma venda</h3>
              <p className="text-gray-500 text-center">
                As vendas aparecerão aqui quando forem registadas pelos vendedores
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {sales
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                .slice(0, 10)
                .map(sale => (
                  <div key={sale.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge variant={sale.payment_type === 'cash' ? 'default' : 'secondary'}>
                          {sale.payment_type === 'cash' ? 'Dinheiro' : 'Fiado'}
                        </Badge>
                        {sale.sync_status === 'PENDING' && (
                          <Badge variant="outline">Pendente RefreshCw</Badge>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {new Date(sale.sale_date).toLocaleDateString('pt-PT')}
                        </div>
                        
                        <div className="flex items-center gap-1">
                          <User className="h-4 w-4" />
                          {sale.seller?.name || 'Vendedor'}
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

