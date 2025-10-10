import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Send, 
  Mic, 
  MicOff, 
  Paperclip, 
  Bot, 
  User,
  Loader2,
  CheckCircle,
  XCircle,
  Clock
} from 'lucide-react';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { useApp } from '../contexts/AppContext';
import electronService from '../services/electronService';

export function ChatInterface() {
  const { tasks, addTask, updateTask } = useApp();
  const [message, setMessage] = React.useState('');
  const [isRecording, setIsRecording] = React.useState(false);
  const [isTyping, setIsTyping] = React.useState(false);
  const messagesEndRef = React.useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  React.useEffect(() => {
    scrollToBottom();
  }, [tasks]);

  const handleSendMessage = async () => {
    if (!message.trim()) return;

    setIsTyping(true);
    
    try {
      // Create a new task
      const response = await electronService.createTask('text', message);
      
      if (response.payload) {
        addTask(response.payload);
      }
      
      setMessage('');
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const toggleRecording = () => {
    setIsRecording(!isRecording);
    // TODO: Implement voice recording
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'processing':
        return <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'processing':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'completed':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'failed':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Chat Header */}
      <div className="p-4 border-b border-border">
        <h2 className="text-xl font-semibold">AI Assistant Chat</h2>
        <p className="text-sm text-muted-foreground">
          Ask me anything or give me a task to complete
        </p>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-auto p-4 space-y-4">
        {tasks.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12"
          >
            <Bot className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Welcome to AI Assistant</h3>
            <p className="text-muted-foreground max-w-md mx-auto">
              I'm here to help you with various tasks. You can ask me questions, 
              request actions, or connect to different services. What would you like to do?
            </p>
          </motion.div>
        ) : (
          <AnimatePresence>
            {tasks.map((task) => (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-4"
              >
                {/* User Message */}
                <div className="flex justify-end">
                  <Card className="max-w-[80%] p-4 bg-primary text-primary-foreground">
                    <div className="flex items-start space-x-3">
                      <div className="flex-1">
                        <p>{task.content}</p>
                        <p className="text-xs opacity-70 mt-2">
                          {new Date(task.createdAt).toLocaleTimeString()}
                        </p>
                      </div>
                      <User className="w-5 h-5 flex-shrink-0" />
                    </div>
                  </Card>
                </div>

                {/* AI Response */}
                <div className="flex justify-start">
                  <Card className="max-w-[80%] p-4">
                    <div className="flex items-start space-x-3">
                      <Bot className="w-5 h-5 flex-shrink-0 text-primary" />
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <Badge className={getStatusColor(task.status)}>
                            <span className="flex items-center space-x-1">
                              {getStatusIcon(task.status)}
                              <span className="capitalize">{task.status}</span>
                            </span>
                          </Badge>
                        </div>
                        
                        {task.status === 'processing' && (
                          <p className="text-muted-foreground">
                            I'm working on your request...
                          </p>
                        )}
                        
                        {task.result && (
                          <p>{task.result}</p>
                        )}
                        
                        {task.error && (
                          <p className="text-destructive">
                            Sorry, I encountered an error: {task.error}
                          </p>
                        )}
                        
                        {task.completedAt && (
                          <p className="text-xs text-muted-foreground mt-2">
                            Completed at {new Date(task.completedAt).toLocaleTimeString()}
                          </p>
                        )}
                      </div>
                    </div>
                  </Card>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
        
        {isTyping && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-start"
          >
            <Card className="p-4">
              <div className="flex items-center space-x-3">
                <Bot className="w-5 h-5 text-primary" />
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-primary rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                  <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                </div>
              </div>
            </Card>
          </motion.div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-border">
        <div className="flex items-end space-x-2">
          <Button variant="outline" size="icon">
            <Paperclip className="w-4 h-4" />
          </Button>
          
          <div className="flex-1">
            <Textarea
              placeholder="Type your message or ask me to do something..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              className="min-h-[60px] max-h-32 resize-none"
              rows={2}
            />
          </div>
          
          <Button
            variant="outline"
            size="icon"
            onClick={toggleRecording}
            className={isRecording ? 'bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-400' : ''}
          >
            {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </Button>
          
          <Button 
            onClick={handleSendMessage}
            disabled={!message.trim() || isTyping}
            size="icon"
          >
            {isTyping ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
