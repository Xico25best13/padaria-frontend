import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  CreditCard,
  Euro,
  Calendar,
  User,
  Plus,
  Loader2,
  RefreshCw
} from 'lucide-react'
import { OfflineManager } from '../lib/offlineManager'

export function MyCredits({ onPaymentMade }) {
  const [credits, setCredits] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedCredit, setSelectedCredit] = useState(null)
  const [paymentAmount, setPaymentAmount] = useState('')

  useEffect(() => {
    fetchCredits()
  }, [])

  const fetchCredits = async () => {
    try {
      const token = localStorage.getItem('token')
      
      if (navigator.onLine) {
        const response = await fetch('/api/credits', {
          headers: { 'Authorization': `Bearer ${token}` }
        })

        if (response.ok) {
          const data = await response.json()
          setCredits(data)
          // Store for offline use
          OfflineManager.storeOfflineData('my_credits', data)
        } else {
          setError('Erro ao carregar créditos')
        }
      } else {
        // Load from offline storage
        const offlineCredits = OfflineManager.getOfflineData('my_credits') || []
        setCredits(offlineCredits)
      }
    } catch (error) {
      setError('Erro de conexão')
      // Fallback to offline data
      const offlineCredits = OfflineManager.getOfflineData('my_credits') || []
      setCredits(offlineCredits)
    } finally {
      setIsLoading(false)
    }
  }

  const handlePayment = async (e) => {
    e.preventDefault()
    if (!paymentAmount || !selectedCredit) return

    setIsLoading(true)
    try {
      const amount = parseFloat(paymentAmount)
      const remainingAmount = selectedCredit.amount - selectedCredit.amount_paid

      if (amount <= 0) {
        setError('O valor deve ser positivo')
        return
      }

      if (amount > remainingAmount) {
        setError(`O valor não pode ser superior ao valor em dívida (€${remainingAmount.toFixed(2)})`)
        return
      }

      // Use OfflineManager to pay credit (works offline)
      await OfflineManager.payCredit(selectedCredit.id, {
        amount,
        payment_date: new Date().toISOString().split('T')[0]
      })

      setSuccess(navigator.onLine ? 'Pagamento registado com sucesso!' : 'Pagamento guardado offline. Será sincronizado quando houver conexão.')
      setPaymentAmount('')
      setSelectedCredit(null)
      setIsDialogOpen(false)
      
      // Refresh credits
      await fetchCredits()
      
      if (onPaymentMade) {
        onPaymentMade()
      }

    } catch (error) {
      setError(error.message || 'Erro ao registar pagamento')
    } finally {
      setIsLoading(false)
    }
  }

  const openPaymentDialog = (credit) => {
    setSelectedCredit(credit)
    setPaymentAmount('')
    setIsDialogOpen(true)
  }

  const getPendingStats = () => {
    const pendingCredits = credits.filter(credit => !credit.is_paid)
    const totalPending = pendingCredits.reduce((sum, credit) => sum + (credit.amount - credit.amount_paid), 0)
    
    return {
      count: pendingCredits.length,
      amount: totalPending
    }
  }

  const pendingStats = getPendingStats()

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
        <h2 className="text-2xl font-bold">Créditos dos Clientes</h2>
        <p className="text-gray-600">Gerir pagamentos de vendas fiadas</p>
      </div>

      {!navigator.onLine && (
        <Alert>
          <AlertDescription>
            <Badge variant="secondary" className="mr-2">Offline</Badge>
            A mostrar dados guardados localmente. Pagamentos serão sincronizados quando houver conexão.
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

      {/* Pending Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Créditos Pendentes</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{pendingStats.count}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Pendente</CardTitle>
            <Euro className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              €{pendingStats.amount.toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Credits List */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Créditos</CardTitle>
          <CardDescription>
            Créditos dos seus clientes
          </CardDescription>
        </CardHeader>
        <CardContent>
          {credits.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <CreditCard className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum crédito</h3>
              <p className="text-gray-500 text-center">
                Os créditos aparecerão aqui quando registar vendas fiadas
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
                          <Badge variant="outline" className="flex items-center gap-1">
                            <RefreshCw className="h-3 w-3" />
                            Pendente RefreshCw
                          </Badge>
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
                        <>
                          <div className="text-sm text-red-600 mb-2">
                            Resta: €{(credit.amount - credit.amount_paid).toFixed(2)}
                          </div>
                          <Button 
                            size="sm" 
                            onClick={() => openPaymentDialog(credit)}
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            Pagar
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registar Pagamento</DialogTitle>
            <DialogDescription>
              Registar pagamento para {selectedCredit?.customer?.name}
            </DialogDescription>
          </DialogHeader>
          {selectedCredit && (
            <form onSubmit={handlePayment} className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <span>Valor total:</span>
                  <span className="font-bold">€{selectedCredit.amount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span>Já pago:</span>
                  <span className="text-green-600">€{selectedCredit.amount_paid.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Resta pagar:</span>
                  <span className="font-bold text-red-600">
                    €{(selectedCredit.amount - selectedCredit.amount_paid).toFixed(2)}
                  </span>
                </div>
              </div>
              
              <div>
                <Label htmlFor="amount">Valor do Pagamento (€)</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={selectedCredit.amount - selectedCredit.amount_paid}
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="0.00"
                  required
                />
              </div>
              
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Registar Pagamento
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

