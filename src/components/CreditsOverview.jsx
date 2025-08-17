import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  CreditCard,
  Euro,
  Calendar,
  User,
  CheckCircle,
  Clock,
  Loader2
} from 'lucide-react'

export function CreditsOverview() {
  const [credits, setCredits] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [stats, setStats] = useState({
    totalCredits: 0,
    pendingCredits: 0,
    totalAmount: 0,
    pendingAmount: 0
  })

  useEffect(() => {
    fetchCredits()
  }, [])

  const fetchCredits = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/credits', {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        const data = await response.json()
        setCredits(data)
        calculateStats(data)
      } else {
        setError('Erro ao carregar créditos')
      }
    } catch (error) {
      setError('Erro de conexão')
    } finally {
      setIsLoading(false)
    }
  }

  const calculateStats = (creditsData) => {
    const totalCredits = creditsData.length
    const pendingCredits = creditsData.filter(credit => !credit.is_paid).length
    const totalAmount = creditsData.reduce((sum, credit) => sum + credit.amount, 0)
    const pendingAmount = creditsData
      .filter(credit => !credit.is_paid)
      .reduce((sum, credit) => sum + (credit.amount - credit.amount_paid), 0)

    setStats({
      totalCredits,
      pendingCredits,
      totalAmount,
      pendingAmount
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
        <h2 className="text-2xl font-bold">Gestão de Créditos</h2>
        <p className="text-gray-600">Acompanhe os créditos pendentes e pagamentos</p>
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
            <CardTitle className="text-sm font-medium">Créditos Pendentes</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.pendingCredits}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Pendente</CardTitle>
            <Euro className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              €{stats.pendingAmount.toFixed(2)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Créditos</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCredits}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Total</CardTitle>
            <Euro className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              €{stats.totalAmount.toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Credits List */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Créditos</CardTitle>
          <CardDescription>
            Todos os créditos registados na plataforma
          </CardDescription>
        </CardHeader>
        <CardContent>
          {credits.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <CreditCard className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum crédito</h3>
              <p className="text-gray-500 text-center">
                Os créditos aparecerão aqui quando forem registadas vendas fiadas
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {credits
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                .map(credit => (
                  <div key={credit.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge variant={credit.is_paid ? 'default' : 'destructive'}>
                          {credit.is_paid ? 'Pago' : 'Pendente'}
                        </Badge>
                        {credit.sync_status === 'PENDING' && (
                          <Badge variant="outline">Pendente RefreshCw</Badge>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                        <div className="flex items-center gap-1">
                          <User className="h-4 w-4" />
                          {credit.customer?.name || 'Cliente'}
                        </div>
                        
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {new Date(credit.created_at).toLocaleDateString('pt-PT')}
                        </div>
                      </div>

                      {/* Payment Progress */}
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-green-600 h-2 rounded-full transition-all"
                            style={{ 
                              width: `${Math.min((credit.amount_paid / credit.amount) * 100, 100)}%` 
                            }}
                          />
                        </div>
                        <span className="text-sm text-gray-500">
                          {((credit.amount_paid / credit.amount) * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>

                    <div className="text-right ml-4">
                      <div className="text-lg font-bold flex items-center gap-1 mb-1">
                        <Euro className="h-4 w-4" />
                        {credit.amount.toFixed(2)}
                      </div>
                      
                      {credit.amount_paid > 0 && (
                        <div className="text-sm text-green-600">
                          Pago: €{credit.amount_paid.toFixed(2)}
                        </div>
                      )}
                      
                      {!credit.is_paid && (
                        <div className="text-sm text-red-600">
                          Resta: €{(credit.amount - credit.amount_paid).toFixed(2)}
                        </div>
                      )}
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

