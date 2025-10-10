import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Eye, 
  EyeOff, 
  Trash2, 
  Key, 
  Shield, 
  AlertTriangle,
  CheckCircle,
  Copy,
  Edit
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from './ui/dialog';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from './ui/select';
import { useApp } from '../contexts/AppContext';
import electronService from '../services/electronService';

const SUPPORTED_SERVICES = [
  { id: 'openai', name: 'OpenAI', description: 'GPT models and AI services' },
  { id: 'anthropic', name: 'Anthropic', description: 'Claude AI models' },
  { id: 'google', name: 'Google Cloud', description: 'Google Cloud services and APIs' },
  { id: 'stripe', name: 'Stripe', description: 'Payment processing' },
  { id: 'custom', name: 'Custom API', description: 'Your own API service' },
];

export function ApiKeyManager() {
  const { setLoading, setError } = useApp();
  const [apiKeys, setApiKeys] = React.useState([]);
  const [showAddDialog, setShowAddDialog] = React.useState(false);
  const [visibleKeys, setVisibleKeys] = React.useState(new Set());
  const [newKey, setNewKey] = React.useState({
    service: '',
    key: '',
    name: '',
  });

  React.useEffect(() => {
    loadApiKeys();
  }, []);

  const loadApiKeys = async () => {
    setLoading(true);
    try {
      const response = await electronService.getApiKeys();
      if (response.payload) {
        setApiKeys(response.payload);
      }
    } catch (error) {
      setError('Failed to load API keys');
    } finally {
      setLoading(false);
    }
  };

  const handleAddApiKey = async () => {
    if (!newKey.service || !newKey.key) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const response = await electronService.setApiKey(newKey.service, newKey.key);
      if (response.payload?.success) {
        await loadApiKeys();
        setNewKey({ service: '', key: '', name: '' });
        setShowAddDialog(false);
      } else {
        setError(response.payload?.message || 'Failed to add API key');
      }
    } catch (error) {
      setError('Failed to add API key');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteApiKey = async (service) => {
    setLoading(true);
    try {
      const response = await electronService.deleteApiKey(service);
      if (response.payload?.success) {
        await loadApiKeys();
      } else {
        setError(response.payload?.message || 'Failed to delete API key');
      }
    } catch (error) {
      setError('Failed to delete API key');
    } finally {
      setLoading(false);
    }
  };

  const toggleKeyVisibility = (keyId) => {
    const newVisible = new Set(visibleKeys);
    if (newVisible.has(keyId)) {
      newVisible.delete(keyId);
    } else {
      newVisible.add(keyId);
    }
    setVisibleKeys(newVisible);
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      // Could add a toast notification here
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
    }
  };

  const maskApiKey = (key) => {
    if (key.length <= 8) return '*'.repeat(key.length);
    return key.substring(0, 4) + '*'.repeat(key.length - 8) + key.substring(key.length - 4);
  };

  const getServiceInfo = (serviceId) => {
    return SUPPORTED_SERVICES.find(s => s.id === serviceId) || 
           { id: serviceId, name: serviceId, description: 'Custom service' };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">API Key Management</h2>
          <p className="text-muted-foreground">
            Securely store and manage your API keys for various services
          </p>
        </div>
        
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Add API Key
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New API Key</DialogTitle>
              <DialogDescription>
                Add a new API key for connecting to external services. 
                Your keys are encrypted and stored securely.
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="service">Service</Label>
                <Select value={newKey.service} onValueChange={(value) => 
                  setNewKey(prev => ({ ...prev, service: value }))
                }>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a service" />
                  </SelectTrigger>
                  <SelectContent>
                    {SUPPORTED_SERVICES.map((service) => (
                      <SelectItem key={service.id} value={service.id}>
                        <div>
                          <div className="font-medium">{service.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {service.description}
                          </div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="key">API Key</Label>
                <Input
                  id="key"
                  type="password"
                  placeholder="Enter your API key"
                  value={newKey.key}
                  onChange={(e) => setNewKey(prev => ({ ...prev, key: e.target.value }))}
                />
              </div>
              
              <div>
                <Label htmlFor="name">Name (Optional)</Label>
                <Input
                  id="name"
                  placeholder="Custom name for this key"
                  value={newKey.name}
                  onChange={(e) => setNewKey(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              
              <div className="flex items-start space-x-2 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-blue-900 dark:text-blue-100">
                    Security Notice
                  </p>
                  <p className="text-blue-700 dark:text-blue-300">
                    Your API keys are encrypted using your system's secure storage 
                    and never transmitted in plain text.
                  </p>
                </div>
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleAddApiKey}>
                  Add API Key
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Security Notice */}
      <Card className="border-green-200 dark:border-green-800">
        <CardContent className="pt-6">
          <div className="flex items-start space-x-3">
            <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5" />
            <div>
              <h3 className="font-medium text-green-900 dark:text-green-100">
                Secure Storage Enabled
              </h3>
              <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                All API keys are encrypted using your operating system's secure credential storage. 
                Keys are never stored in plain text and are only decrypted when needed.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* API Keys List */}
      <div className="space-y-4">
        {apiKeys.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <Key className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No API Keys Added</h3>
                <p className="text-muted-foreground mb-4">
                  Add your first API key to start connecting to external services
                </p>
                <Button onClick={() => setShowAddDialog(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Your First API Key
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <AnimatePresence>
            {apiKeys.map((apiKey) => {
              const serviceInfo = getServiceInfo(apiKey.service);
              const isVisible = visibleKeys.has(apiKey.service);
              
              return (
                <motion.div
                  key={apiKey.service}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <Card>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                            <Key className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <CardTitle className="text-lg">{serviceInfo.name}</CardTitle>
                            <CardDescription>{serviceInfo.description}</CardDescription>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <Badge variant={apiKey.isActive ? "default" : "secondary"}>
                            {apiKey.isActive ? "Active" : "Inactive"}
                          </Badge>
                          
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => toggleKeyVisibility(apiKey.service)}
                          >
                            {isVisible ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </Button>
                          
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => copyToClipboard(apiKey.key)}
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                          
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteApiKey(apiKey.service)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    
                    <CardContent>
                      <div className="space-y-3">
                        <div>
                          <Label className="text-xs text-muted-foreground">API Key</Label>
                          <div className="flex items-center space-x-2 mt-1">
                            <code className="flex-1 p-2 bg-muted rounded text-sm font-mono">
                              {isVisible ? apiKey.key : maskApiKey(apiKey.key)}
                            </code>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>
                            Added: {new Date(apiKey.createdAt).toLocaleDateString()}
                          </span>
                          {apiKey.lastUsed && (
                            <span>
                              Last used: {new Date(apiKey.lastUsed).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
