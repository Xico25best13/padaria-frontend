import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { 
  ShoppingCart, 
  CreditCard, 
  FileText, 
  Plus,
  LogOut,
  Euro,
  Users,
  Package,
  Wifi,
  WifiOff,
  RefreshCw
} from 'lucide-react'
import { SalesForm } from './SalesForm'
import { MySales } from './MySales'
import { MyCredits } from './MyCredits'
import { SalesGuides } from './SalesGuides'
import { OfflineManager } from '../lib/offlineManager'

export function SellerDashboard({ user, onLogout }) {
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [syncStatus, setRefreshCwStatus] = useState('idle')
  const [stats, setStats] = useState({
    todaySales: 0,
    totalCredits: 0,
    pendingRefreshCw: 0
  })

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    fetchStats()
    
    // Auto sync when coming online
    if (isOnline) {
      handleRefreshCw()
    }

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [isOnline])

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token')
      
      // Fetch today's sales
      const salesResponse = await fetch('/api/sales', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const sales = await salesResponse.json()
      
      const today = new Date().toISOString().split('T')[0]
      const todaySales = sales.filter(sale => sale.sale_date === today)

      // Fetch credits
      const creditsResponse = await fetch('/api/credits', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const credits = await creditsResponse.json()

      // Get pending sync operations
      const pendingRefreshCw = OfflineManager.getPendingOperations().length

      setStats({
        todaySales: todaySales.length,
        totalCredits: credits.filter(c => !c.is_paid).length,
        pendingRefreshCw
      })
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error)
      // If offline, get stats from local storage
      const pendingRefreshCw = OfflineManager.getPendingOperations().length
      setStats(prev => ({ ...prev, pendingRefreshCw }))
    }
  }

  const handleRefreshCw = async () => {
    if (!isOnline) return

    setRefreshCwStatus('syncing')
    try {
      await OfflineManager.syncPendingOperations()
      await fetchStats()
      setRefreshCwStatus('success')
      setTimeout(() => setRefreshCwStatus('idle'), 2000)
    } catch (error) {
      console.error('Erro na sincronização:', error)
      setRefreshCwStatus('error')
      setTimeout(() => setRefreshCwStatus('idle'), 3000)
    }
  }

  const getRefreshCwButtonText = () => {
    switch (syncStatus) {
      case 'syncing': return 'Sincronizando...'
      case 'success': return 'Sincronizado!'
      case 'error': return 'Erro na RefreshCw'
      default: return 'Sincronizar'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div>
              <h1 className="text-xl font-semibold text-gray-900">
                Painel do Vendedor
              </h1>
              <p className="text-sm text-gray-500">Bem-vindo, {user.name}</p>
            </div>
            <div className="flex items-center gap-4">
              {/* Connection Status */}
              <div className="flex items-center gap-2">
                {isOnline ? (
                  <Wifi className="h-4 w-4 text-green-600" />
                ) : (
                  <WifiOff className="h-4 w-4 text-red-600" />
                )}
                <span className={`text-sm ${isOnline ? 'text-green-600' : 'text-red-600'}`}>
                  {isOnline ? 'Online' : 'Offline'}
                </span>
              </div>

              {/* RefreshCw Button */}
              {stats.pendingRefreshCw > 0 && (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleRefreshCw}
                  disabled={!isOnline || syncStatus === 'syncing'}
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  {getRefreshCwButtonText()} ({stats.pendingRefreshCw})
                </Button>
              )}

              <Button variant="outline" onClick={onLogout}>
                <LogOut className="h-4 w-4 mr-2" />
                Sair
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Vendas Hoje</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.todaySales}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Créditos Pendentes</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">{stats.totalCredits}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pendente RefreshCw</CardTitle>
              <RefreshCw className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{stats.pendingRefreshCw}</div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="new-sale" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="new-sale" className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Nova Venda
            </TabsTrigger>
            <TabsTrigger value="sales" className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              Minhas Vendas
            </TabsTrigger>
            <TabsTrigger value="credits" className="flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              Créditos
            </TabsTrigger>
            <TabsTrigger value="guides" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Guias
            </TabsTrigger>
          </TabsList>

          <TabsContent value="new-sale">
            <SalesForm onSaleCreated={fetchStats} />
          </TabsContent>

          <TabsContent value="sales">
            <MySales />
          </TabsContent>

          <TabsContent value="credits">
            <MyCredits onPaymentMade={fetchStats} />
          </TabsContent>

          <TabsContent value="guides">
            <SalesGuides onGuideUpdated={fetchStats} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

