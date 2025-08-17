// Offline Manager for handling offline functionality
class OfflineManagerClass {
  constructor() {
    this.STORAGE_KEYS = {
      PENDING_OPERATIONS: 'padaria_pending_operations',
      OFFLINE_DATA: 'padaria_offline_data',
      LAST_SYNC: 'padaria_last_sync'
    }
  }

  // Add operation to pending queue
  addPendingOperation(operation) {
    const operations = this.getPendingOperations()
    const newOperation = {
      id: Date.now() + Math.random(),
      timestamp: new Date().toISOString(),
      ...operation
    }
    operations.push(newOperation)
    localStorage.setItem(this.STORAGE_KEYS.PENDING_OPERATIONS, JSON.stringify(operations))
    return newOperation
  }

  // Get all pending operations
  getPendingOperations() {
    const operations = localStorage.getItem(this.STORAGE_KEYS.PENDING_OPERATIONS)
    return operations ? JSON.parse(operations) : []
  }

  // Remove operation from pending queue
  removePendingOperation(operationId) {
    const operations = this.getPendingOperations()
    const filtered = operations.filter(op => op.id !== operationId)
    localStorage.setItem(this.STORAGE_KEYS.PENDING_OPERATIONS, JSON.stringify(filtered))
  }

  // Clear all pending operations
  clearPendingOperations() {
    localStorage.removeItem(this.STORAGE_KEYS.PENDING_OPERATIONS)
  }

  // Store data for offline use
  storeOfflineData(key, data) {
    const offlineData = this.getOfflineData()
    offlineData[key] = {
      data,
      timestamp: new Date().toISOString()
    }
    localStorage.setItem(this.STORAGE_KEYS.OFFLINE_DATA, JSON.stringify(offlineData))
  }

  // Get offline data
  getOfflineData(key = null) {
    const data = localStorage.getItem(this.STORAGE_KEYS.OFFLINE_DATA)
    const offlineData = data ? JSON.parse(data) : {}
    return key ? offlineData[key]?.data : offlineData
  }

  // Sync pending operations with server
  async syncPendingOperations() {
    const operations = this.getPendingOperations()
    if (operations.length === 0) return

    const token = localStorage.getItem('token')
    if (!token) throw new Error('No authentication token')

    try {
      const response = await fetch('/api/sync/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          operations: operations.map(op => ({
            operation_type: op.type,
            payload: op.payload,
            local_id: op.local_id
          }))
        })
      })

      if (!response.ok) {
        throw new Error('Sync failed')
      }

      const result = await response.json()
      
      // Remove successfully synced operations
      result.results.forEach(result => {
        if (result.status === 'success') {
          const operation = operations.find(op => op.local_id === result.local_id)
          if (operation) {
            this.removePendingOperation(operation.id)
          }
        }
      })

      // Update last sync timestamp
      localStorage.setItem(this.STORAGE_KEYS.LAST_SYNC, new Date().toISOString())

      return result
    } catch (error) {
      console.error('Sync error:', error)
      throw error
    }
  }

  // Download fresh data from server
  async downloadData() {
    const token = localStorage.getItem('token')
    if (!token) throw new Error('No authentication token')

    try {
      const response = await fetch('/api/sync/download', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (!response.ok) {
        throw new Error('Download failed')
      }

      const data = await response.json()
      
      // Store data for offline use
      this.storeOfflineData('products', data.products)
      this.storeOfflineData('customers', data.customers)
      this.storeOfflineData('sales', data.sales)
      this.storeOfflineData('credits', data.credits)
      this.storeOfflineData('guides', data.guides)

      return data
    } catch (error) {
      console.error('Download error:', error)
      throw error
    }
  }

  // Create sale (works offline)
  async createSale(saleData) {
    const localId = `sale_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    if (navigator.onLine) {
      try {
        const token = localStorage.getItem('token')
        const response = await fetch('/api/sales', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ ...saleData, local_id: localId })
        })

        if (response.ok) {
          return await response.json()
        }
      } catch (error) {
        console.log('Online request failed, storing offline')
      }
    }

    // Store offline
    const operation = this.addPendingOperation({
      type: 'CREATE_SALE',
      payload: saleData,
      local_id: localId
    })

    return {
      sale: {
        id: localId,
        ...saleData,
        sync_status: 'PENDING'
      }
    }
  }

  // Pay credit (works offline)
  async payCredit(creditId, paymentData) {
    const localId = `payment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    if (navigator.onLine) {
      try {
        const token = localStorage.getItem('token')
        const response = await fetch(`/api/credits/${creditId}/pay`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ ...paymentData, local_id: localId })
        })

        if (response.ok) {
          return await response.json()
        }
      } catch (error) {
        console.log('Online request failed, storing offline')
      }
    }

    // Store offline
    const operation = this.addPendingOperation({
      type: 'CREATE_CREDIT_PAYMENT',
      payload: {
        credit_id: creditId,
        ...paymentData
      },
      local_id: localId
    })

    return {
      message: 'Payment stored offline, will sync when online'
    }
  }

  // Create sales guide (works offline)
  async createGuide(guideData) {
    const localId = `guide_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    if (navigator.onLine) {
      try {
        const token = localStorage.getItem('token')
        const response = await fetch('/api/guides', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ ...guideData, local_id: localId })
        })

        if (response.ok) {
          return await response.json()
        }
      } catch (error) {
        console.log('Online request failed, storing offline')
      }
    }

    // Store offline
    const operation = this.addPendingOperation({
      type: 'CREATE_GUIDE',
      payload: guideData,
      local_id: localId
    })

    return {
      guide: {
        id: localId,
        ...guideData,
        sync_status: 'PENDING'
      }
    }
  }

  // Close sales guide (works offline)
  async closeGuide(guideId, itemsData) {
    const localId = `close_guide_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    if (navigator.onLine) {
      try {
        const token = localStorage.getItem('token')
        const response = await fetch(`/api/guides/${guideId}/close`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ items: itemsData })
        })

        if (response.ok) {
          return await response.json()
        }
      } catch (error) {
        console.log('Online request failed, storing offline')
      }
    }

    // Store offline
    const operation = this.addPendingOperation({
      type: 'CLOSE_GUIDE',
      payload: {
        server_id: guideId,
        items: itemsData
      },
      local_id: localId
    })

    return {
      message: 'Guide closure stored offline, will sync when online'
    }
  }

  // Get last sync timestamp
  getLastSync() {
    return localStorage.getItem(this.STORAGE_KEYS.LAST_SYNC)
  }

  // Check if data is stale (older than 1 hour)
  isDataStale() {
    const lastSync = this.getLastSync()
    if (!lastSync) return true
    
    const lastSyncTime = new Date(lastSync)
    const now = new Date()
    const hoursDiff = (now - lastSyncTime) / (1000 * 60 * 60)
    
    return hoursDiff > 1
  }
}

export const OfflineManager = new OfflineManagerClass()

