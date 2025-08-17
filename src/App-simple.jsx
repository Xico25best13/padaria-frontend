import { Button } from '@/components/ui/button'
import './App.css'

function App() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Plataforma Padaria
        </h1>
        <p className="text-gray-600 mb-6">
          Sistema de gestão de vendas porta-a-porta
        </p>
        <Button>
          Teste do Botão
        </Button>
      </div>
    </div>
  )
}

export default App

