import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { 
  Users, 
  Package, 
  ShoppingCart, 
  CreditCard, 
  FileText, 
  Plus,
  LogOut,
  Euro,
  TrendingUp,
  Calendar
} from 'lucide-react'
import { SellersManagement } from './SellersManagement'
import { ProductsManagement } from './ProductsManagement'
import { CustomersManagement } from './CustomersManagement'
import { SalesOverview } from './SalesOverview'
import { CreditsOverview } from './CreditsOverview'

export function BossDashboard({ user, onLogout }) {
  const [stats, setStats] = useState({
    totalSellers: 0,
    totalProducts: 0,
    totalSales: 0,
    totalCredits: 0,
    pendingCredits: 0
  })

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token')
      
      // Fetch sellers
      const sellersResponse = await fetch('/api/sellers', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const sellers = (await sellersResponse.json()) || []

      // Fetch products
      const productsResponse = await fetch("/api/products", {
        headers: { Authorization: `Bearer ${token}` },
      })
      const products = (await productsResponse.json()) || []

      // Fetch sales
      const salesResponse = await fetch("/api/sales", {
        headers: { Authorization: `Bearer ${token}` },
      })
      const sales = (await salesResponse.json()) || []

      // Fetch credits
      const creditsResponse = await fetch("/api/credits", {
        headers: { Authorization: `Bearer ${token}` },
      })
      const credits = (await creditsResponse.json()) || []

      const pendingCredits = credits.filter(credit => !credit.is_paid)

      setStats({
        totalSellers: sellers.length,
        totalProducts: products.length,
        totalSales: sales.length,
        totalCredits: credits.length,
        pendingCredits: pendingCredits.length
      })
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error)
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
                Painel do Patrão
              </h1>
              <p className="text-sm text-gray-500">Bem-vindo, {user.name}</p>
            </div>
            <Button variant="outline" onClick={onLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Vendedores</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalSellers}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Produtos</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalProducts}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Vendas</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalSales}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Créditos</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalCredits}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pendentes</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">{stats.pendingCredits}</div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="sellers" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="sellers" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Vendedores
            </TabsTrigger>
            <TabsTrigger value="products" className="flex items-center gap-2">
              <Package className="h-4 w-4" />
              Produtos
            </TabsTrigger>
            <TabsTrigger value="customers" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Clientes
            </TabsTrigger>
            <TabsTrigger value="sales" className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              Vendas
            </TabsTrigger>
            <TabsTrigger value="credits" className="flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              Créditos
            </TabsTrigger>
          </TabsList>

          <TabsContent value="sellers">
            <SellersManagement onStatsUpdate={fetchStats} />
          </TabsContent>

          <TabsContent value="products">
            <ProductsManagement onStatsUpdate={fetchStats} />
          </TabsContent>

          <TabsContent value="customers">
            <CustomersManagement onStatsUpdate={fetchStats} />
          </TabsContent>

          <TabsContent value="sales">
            <SalesOverview />
          </TabsContent>

          <TabsContent value="credits">
            <CreditsOverview />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

