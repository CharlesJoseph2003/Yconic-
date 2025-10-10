import React from 'react';
import { motion } from 'framer-motion';
import { 
  MessageSquare, 
  Settings, 
  Zap, 
  History, 
  Bot,
  Plug,
  Key
} from 'lucide-react';
import { Button } from './ui/button';
import { useApp } from '../contexts/AppContext';

const navigationItems = [
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'tasks', label: 'Tasks', icon: History },
  { id: 'connectors', label: 'Connectors', icon: Plug },
  { id: 'api-keys', label: 'API Keys', icon: Key },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ activeView, onViewChange }) {
  const { tasks, connectors } = useApp();

  const handleNewTask = () => {
    onViewChange('chat');
  };

  return (
    <motion.aside
      initial={{ x: -280 }}
      animate={{ x: 0 }}
      className="w-70 bg-sidebar border-r border-sidebar-border flex flex-col"
    >
      {/* Logo/Brand */}
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Bot className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-semibold text-sidebar-foreground">AI Assistant</h1>
            <p className="text-xs text-sidebar-foreground/60">Your personal agent</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          
          // Get badge count for certain items
          let badgeCount = 0;
          if (item.id === 'tasks') {
            badgeCount = tasks.filter(task => task.status === 'pending').length;
          } else if (item.id === 'connectors') {
            badgeCount = connectors.filter(connector => connector.isEnabled).length;
          }

          return (
            <motion.div
              key={item.id}
              whileHover={{ x: 4 }}
              whileTap={{ scale: 0.98 }}
            >
              <Button
                variant={isActive ? "secondary" : "ghost"}
                className={`w-full justify-start h-12 ${
                  isActive 
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground' 
                    : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                }`}
                onClick={() => onViewChange(item.id)}
              >
                <Icon className="w-5 h-5 mr-3" />
                <span className="flex-1 text-left">{item.label}</span>
                {badgeCount > 0 && (
                  <span className="bg-primary text-primary-foreground text-xs px-2 py-1 rounded-full min-w-[20px] text-center">
                    {badgeCount}
                  </span>
                )}
              </Button>
            </motion.div>
          );
        })}
      </nav>

      {/* Quick Actions */}
      <div className="p-4 border-t border-sidebar-border">
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Button 
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
            size="lg"
            onClick={handleNewTask}
          >
            <Zap className="w-4 h-4 mr-2" />
            New Task
          </Button>
        </motion.div>
      </div>
    </motion.aside>
  );
}
