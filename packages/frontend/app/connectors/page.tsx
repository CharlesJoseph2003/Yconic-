'use client'

import { Layout } from '@/components/layout'
import { GoogleServicesConnector } from '@/components/connectors/GoogleServicesConnector'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ServiceConnectors } from '@/components/connectors'

export default function ConnectorsPage() {
  return (
    <Layout>
      <div className="p-6">
        <Tabs defaultValue="google" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="google">Google Services</TabsTrigger>
            <TabsTrigger value="mcp">MCP Servers</TabsTrigger>
          </TabsList>

          <TabsContent value="google">
            <GoogleServicesConnector />
          </TabsContent>

          <TabsContent value="mcp">
            <ServiceConnectors />
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  )
}
