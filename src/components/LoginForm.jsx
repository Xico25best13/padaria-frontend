import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, User, Key } from 'lucide-react'

export function LoginForm({ onLogin }) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [bossData, setBossData] = useState({ email: '', password: '' })
  const [sellerToken, setSellerToken] = useState('')

  const handleBossLogin = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      const response = await fetch('/api/auth/login/boss', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bossData),
      })

      const data = await response.json()

      if (response.ok) {
        localStorage.setItem('token', data.access_token)
        localStorage.setItem('user', JSON.stringify({ ...data.boss, role: 'boss' }))
        onLogin({ ...data.boss, role: 'boss' })
      } else {
        setError(data.message || 'Erro no login')
      }
    } catch (err) {
      setError('Erro de conexão. Tente novamente.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSellerLogin = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      const response = await fetch('/api/auth/login/seller', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token: sellerToken }),
      })

      const data = await response.json()

      if (response.ok) {
        localStorage.setItem('token', data.access_token)
        localStorage.setItem('user', JSON.stringify({ ...data.seller, role: 'seller' }))
        onLogin({ ...data.seller, role: 'seller' })
      } else {
        setError(data.message || 'Token inválido')
      }
    } catch (err) {
      setError('Erro de conexão. Tente novamente.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-amber-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-orange-800">
            Plataforma Padaria
          </CardTitle>
          <CardDescription>
            Faça login para gerir as suas vendas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="boss" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="boss" className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Patrão
              </TabsTrigger>
              <TabsTrigger value="seller" className="flex items-center gap-2">
                <Key className="h-4 w-4" />
                Vendedor
              </TabsTrigger>
            </TabsList>

            <TabsContent value="boss">
              <form onSubmit={handleBossLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="seu@email.com"
                    value={bossData.email}
                    onChange={(e) => setBossData({ ...bossData, email: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Palavra-passe</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={bossData.password}
                    onChange={(e) => setBossData({ ...bossData, password: e.target.value })}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Entrar como Patrão
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="seller">
              <form onSubmit={handleSellerLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="token">Token de Vendedor</Label>
                  <Input
                    id="token"
                    type="text"
                    placeholder="Insira o seu token"
                    value={sellerToken}
                    onChange={(e) => setSellerToken(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Entrar como Vendedor
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          {error && (
            <Alert className="mt-4 border-red-200 bg-red-50">
              <AlertDescription className="text-red-800">
                {error}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

