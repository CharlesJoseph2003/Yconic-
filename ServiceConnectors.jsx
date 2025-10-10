import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plug, 
  Settings, 
  Power, 
  PowerOff, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  ExternalLink,
  Zap,
  Globe,
  CreditCard,
  Bot,
  Cloud
} from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Switch } from './ui/switch';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { useApp } from '../contexts/AppContext';
import electronService from '../services/electronService';

const SERVICE_DEFINITIONS = [
  {
    id: 'google',
    name: 'Google Services',
    description: 'Connect to Google APIs including Gmail, Calendar, Drive, and more',
    icon: Globe,
    category: 'Productivity',
    capabilities: ['Email management', 'Calendar scheduling', 'File storage', 'Search'],
    configFields: [
      { key: 'clientId', label: 'Client ID', type: 'text', required: true },
      { key: 'clientSecret', label: 'Client Secret', type: 'password', required: true },
      { key: 'scopes', label: 'Scopes', type: 'textarea', placeholder: 'gmail.readonly,calendar.events' },
    ]
  },
  {
    id: 'stripe',
    name: 'Stripe Payments',
    description: 'Process payments, manage subscriptions, and handle billing',
    icon: CreditCard,
    category: 'Payments',
    capabilities: ['Payment processing', 'Subscription management', 'Invoice generation', 'Analytics'],
    configFields: [
      { key: 'publishableKey', label: 'Publishable Key', type: 'text', required: true },
      { key: 'secretKey', label: 'Secret Key', type: 'password', required: true },
      { key: 'webhookSecret', label: 'Webhook Secret', type: 'password' },
    ]
  },
  {
    id: 'openai',
    name: 'OpenAI',
    description: 'Access GPT models and other AI capabilities',
    icon: Bot,
    category: 'AI',
    capabilities: ['Text generation', 'Code completion', 'Image generation', 'Embeddings'],
    configFields: [
      { key: 'apiKey', label: 'API Key', type: 'password', required: true },
      { key: 'organization', label: 'Organization ID', type: 'text' },
      { key: 'model', label: 'Default Model', type: 'text', placeholder: 'gpt-4' },
    ]
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    description: 'Connect to Claude AI models for advanced reasoning',
    icon: Zap,
    category: 'AI',
    capabilities: ['Text analysis', 'Code review', 'Research assistance', 'Creative writing'],
    configFields: [
      { key: 'apiKey', label: 'API Key', type: 'password', required: true },
      { key: 'model', label: 'Default Model', type: 'text', placeholder: 'claude-3-sonnet' },
    ]
  },
  {
    id: 'custom',
    name: 'Custom API',
    description: 'Connect to your own API or third-party service',
    icon: Cloud,
    category: 'Custom',
    capabilities: ['Custom endpoints', 'Flexible configuration', 'Custom headers', 'Authentication'],
    configFields: [
      { key: 'baseUrl', label: 'Base URL', type: 'text', required: true },
      { key: 'apiKey', label: 'API Key', type: 'password' },
      { key: 'headers', label: 'Custom Headers', type: 'textarea', placeholder: 'Authorization: Bearer token' },
    ]
  },
];

export function ServiceConnectors() {
  const { connectors, updateConnector, setLoading, setError } = useApp();
  const [showConfigDialog, setShowConfigDialog] = React.useState(false);
  const [selectedService, setSelectedService] = React.useState(null);
  const [config, setConfig] = React.useState({});

  React.useEffect(() => {
    loadConnectors();
  }, []);

  const loadConnectors = async () => {
    setLoading(true);
    try {
      const response = await electronService.getConnectors();
      if (response.payload) {
        // Update connectors in app state
        response.payload.forEach(connector => {
          updateConnector(connector);
        });
      }
    } catch (error) {
      setError('Failed to load service connectors');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleConnector = async (serviceId, isEnabled) => {
    setLoading(true);
    try {
      let response;
      if (isEnabled) {
        response = await electronService.enableConnector(serviceId);
      } else {
        response = await electronService.disableConnector(serviceId);
      }
      
      if (response.payload) {
        updateConnector(response.payload);
      }
    } catch (error) {
      setError(`Failed to ${isEnabled ? 'enable' : 'disable'} connector`);
    } finally {
      setLoading(false);
    }
  };

  const handleConfigureService = (service) => {
    setSelectedService(service);
    
    // Load existing config if connector exists
    const existingConnector = connectors.find(c => c.id === service.id);
    setConfig(existingConnector?.config || {});
    
    setShowConfigDialog(true);
  };

  const handleSaveConfig = async () => {
    if (!selectedService) return;

    // Validate required fields
    const requiredFields = selectedService.configFields.filter(field => field.required);
    const missingFields = requiredFields.filter(field => !config[field.key]);
    
    if (missingFields.length > 0) {
      setError(`Please fill in required fields: ${missingFields.map(f => f.label).join(', ')}`);
      return;
    }

    setLoading(true);
    try {
      const response = await electronService.enableConnector(selectedService.id, config);
      if (response.payload) {
        updateConnector(response.payload);
        setShowConfigDialog(false);
        setSelectedService(null);
        setConfig({});
      }
    } catch (error) {
      setError('Failed to save connector configuration');
    } finally {
      setLoading(false);
    }
  };

  const getConnectorStatus = (serviceId) => {
    const connector = connectors.find(c => c.id === serviceId);
    return connector?.isEnabled || false;
  };

  const getStatusIcon = (serviceId) => {
    const isEnabled = getConnectorStatus(serviceId);
    return isEnabled ? (
      <CheckCircle className="w-4 h-4 text-green-500" />
    ) : (
      <XCircle className="w-4 h-4 text-gray-400" />
    );
  };

  const groupedServices = SERVICE_DEFINITIONS.reduce((acc, service) => {
    if (!acc[service.category]) {
      acc[service.category] = [];
    }
    acc[service.category].push(service);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-semibold">Service Connectors</h2>
        <p className="text-muted-foreground">
          Connect to external services to expand your AI assistant's capabilities
        </p>
      </div>

      {/* Service Categories */}
      {Object.entries(groupedServices).map(([category, services]) => (
        <div key={category} className="space-y-4">
          <h3 className="text-lg font-medium text-foreground">{category}</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {services.map((service) => {
              const Icon = service.icon;
              const isEnabled = getConnectorStatus(service.id);
              const connector = connectors.find(c => c.id === service.id);
              
              return (
                <motion.div
                  key={service.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card className={`transition-all duration-200 ${
                    isEnabled ? 'ring-2 ring-primary/20 bg-primary/5' : ''
                  }`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                            isEnabled ? 'bg-primary text-primary-foreground' : 'bg-muted'
                          }`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <CardTitle className="text-lg">{service.name}</CardTitle>
                            <div className="flex items-center space-x-2 mt-1">
                              {getStatusIcon(service.id)}
                              <Badge variant={isEnabled ? "default" : "secondary"}>
                                {isEnabled ? "Connected" : "Not Connected"}
                              </Badge>
                            </div>
                          </div>
                        </div>
                        
                        <Switch
                          checked={isEnabled}
                          onCheckedChange={(checked) => handleToggleConnector(service.id, checked)}
                        />
                      </div>
                    </CardHeader>
                    
                    <CardContent>
                      <CardDescription className="mb-4">
                        {service.description}
                      </CardDescription>
                      
                      <div className="space-y-3">
                        <div>
                          <h4 className="text-sm font-medium mb-2">Capabilities</h4>
                          <div className="flex flex-wrap gap-1">
                            {service.capabilities.map((capability) => (
                              <Badge key={capability} variant="outline" className="text-xs">
                                {capability}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between pt-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleConfigureService(service)}
                          >
                            <Settings className="w-4 h-4 mr-2" />
                            Configure
                          </Button>
                          
                          {connector?.config && (
                            <span className="text-xs text-muted-foreground">
                              Last configured: {new Date().toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      ))}

      {/* Configuration Dialog */}
      <Dialog open={showConfigDialog} onOpenChange={setShowConfigDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              Configure {selectedService?.name}
            </DialogTitle>
            <DialogDescription>
              Set up the connection parameters for {selectedService?.name}
            </DialogDescription>
          </DialogHeader>
          
          {selectedService && (
            <div className="space-y-4">
              {selectedService.configFields.map((field) => (
                <div key={field.key}>
                  <Label htmlFor={field.key}>
                    {field.label}
                    {field.required && <span className="text-destructive ml-1">*</span>}
                  </Label>
                  
                  {field.type === 'textarea' ? (
                    <Textarea
                      id={field.key}
                      placeholder={field.placeholder}
                      value={config[field.key] || ''}
                      onChange={(e) => setConfig(prev => ({
                        ...prev,
                        [field.key]: e.target.value
                      }))}
                    />
                  ) : (
                    <Input
                      id={field.key}
                      type={field.type}
                      placeholder={field.placeholder}
                      value={config[field.key] || ''}
                      onChange={(e) => setConfig(prev => ({
                        ...prev,
                        [field.key]: e.target.value
                      }))}
                    />
                  )}
                </div>
              ))}
              
              <div className="flex items-start space-x-2 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-blue-900 dark:text-blue-100">
                    Security Notice
                  </p>
                  <p className="text-blue-700 dark:text-blue-300">
                    Configuration data is encrypted and stored securely on your device.
                  </p>
                </div>
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setShowConfigDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSaveConfig}>
                  Save Configuration
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
