import React from 'react';
import { AppProvider } from './contexts/AppContext';
import { Layout } from './components/Layout';
import { ChatInterface } from './components/ChatInterface';
import { TaskManager } from './components/TaskManager';
import { ServiceConnectors } from './components/ServiceConnectors';
import { ApiKeyManager } from './components/ApiKeyManager';
import './App.css';

function AppContent() {
  const [activeView, setActiveView] = React.useState('chat');

  const renderView = () => {
    switch (activeView) {
      case 'chat':
        return <ChatInterface />;
      case 'tasks':
        return <TaskManager />;
      case 'connectors':
        return <ServiceConnectors />;
      case 'api-keys':
        return <ApiKeyManager />;
      case 'settings':
        return (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <h2 className="text-2xl font-semibold mb-2">Settings</h2>
              <p className="text-muted-foreground">Settings panel coming soon...</p>
            </div>
          </div>
        );
      default:
        return <ChatInterface />;
    }
  };

  return (
    <Layout activeView={activeView} onViewChange={setActiveView}>
      {renderView()}
    </Layout>
  );
}

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
