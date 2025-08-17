import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { 
  Plus, 
  Edit, 
  Trash2, 
  RefreshCw, 
  Copy, 
  Eye, 
  EyeOff,
  Loader2,
  Users
} from 'lucide-react'

export function SellersManagement({ onStatsUpdate }) {
  const [sellers, setSellers] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingSeller, setEditingSeller] = useState(null)
  const [newSellerName, setNewSellerName] = useState('')
  const [showTokens, setShowTokens] = useState({})

  useEffect(() => {
    fetchSellers()
  }, [])

  const fetchSellers = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/sellers', {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        const data = await response.json()
        setSellers(data)
      } else {
        setError('Erro ao carregar vendedores')
      }
    } catch (error) {
      setError('Erro de conexão')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateSeller = async (e) => {
    e.preventDefault()
    if (!newSellerName.trim()) return

    setIsLoading(true)
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/sellers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newSellerName })
      })

      if (response.ok) {
        setSuccess('Vendedor criado com sucesso!')
        setNewSellerName('')
        setIsDialogOpen(false)
        await fetchSellers()
        if (onStatsUpdate) onStatsUpdate()
      } else {
        const data = await response.json()
        setError(data.message || 'Erro ao criar vendedor')
      }
    } catch (error) {
      setError('Erro de conexão')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateSeller = async (sellerId, updates) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/sellers/${sellerId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updates)
      })

      if (response.ok) {
        setSuccess('Vendedor atualizado com sucesso!')
        await fetchSellers()
        if (onStatsUpdate) onStatsUpdate()
      } else {
        const data = await response.json()
        setError(data.message || 'Erro ao atualizar vendedor')
      }
    } catch (error) {
      setError('Erro de conexão')
    }
  }

  const handleRegenerateToken = async (sellerId) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/sellers/${sellerId}/regenerate_token`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        setSuccess('Token regenerado com sucesso!')
        await fetchSellers()
      } else {
        const data = await response.json()
        setError(data.message || 'Erro ao regenerar token')
      }
    } catch (error) {
      setError('Erro de conexão')
    }
  }

  const handleDeleteSeller = async (sellerId) => {
    if (!confirm('Tem certeza que deseja eliminar este vendedor?')) return

    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/sellers/${sellerId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        setSuccess('Vendedor eliminado com sucesso!')
        await fetchSellers()
        if (onStatsUpdate) onStatsUpdate()
      } else {
        const data = await response.json()
        setError(data.message || 'Erro ao eliminar vendedor')
      }
    } catch (error) {
      setError('Erro de conexão')
    }
  }

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
    setSuccess('Token copiado para a área de transferência!')
  }

  const toggleTokenVisibility = (sellerId) => {
    setShowTokens(prev => ({
      ...prev,
      [sellerId]: !prev[sellerId]
    }))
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
          <h2 className="text-2xl font-bold">Gestão de Vendedores</h2>
          <p className="text-gray-600">Gerir vendedores e os seus tokens de acesso</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Novo Vendedor
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Criar Novo Vendedor</DialogTitle>
              <DialogDescription>
                Adicione um novo vendedor à sua equipa
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateSeller} className="space-y-4">
              <div>
                <Label htmlFor="name">Nome do Vendedor</Label>
                <Input
                  id="name"
                  value={newSellerName}
                  onChange={(e) => setNewSellerName(e.target.value)}
                  placeholder="Nome completo"
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Criar Vendedor
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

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

      <div className="grid gap-4">
        {sellers.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Users className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum vendedor</h3>
              <p className="text-gray-500 text-center mb-4">
                Comece por adicionar vendedores à sua equipa
              </p>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Primeiro Vendedor
              </Button>
            </CardContent>
          </Card>
        ) : (
          sellers.map(seller => (
            <Card key={seller.id}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-medium">{seller.name}</h3>
                      <Badge variant={seller.is_active ? "default" : "secondary"}>
                        {seller.is_active ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center gap-2 mb-2">
                      <Label className="text-sm text-gray-600">Token:</Label>
                      <div className="flex items-center gap-2">
                        <code className="bg-gray-100 px-2 py-1 rounded text-sm">
                          {showTokens[seller.id] ? seller.token : '••••••••••••••••'}
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleTokenVisibility(seller.id)}
                        >
                          {showTokens[seller.id] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(seller.token)}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <p className="text-sm text-gray-500">
                      Criado em: {new Date(seller.created_at).toLocaleDateString('pt-PT')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleUpdateSeller(seller.id, { is_active: !seller.is_active })}
                    >
                      {seller.is_active ? 'Desativar' : 'Ativar'}
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRegenerateToken(seller.id)}
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteSeller(seller.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

