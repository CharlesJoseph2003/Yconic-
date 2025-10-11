'use client'

import { Layout } from '@/components/layout'
import { ApiKeyManager } from '@/components/api-keys'

export default function ApiKeysPage() {
  return (
    <Layout>
      <ApiKeyManager />
    </Layout>
  )
}
