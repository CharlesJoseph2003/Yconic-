const { app, BrowserWindow, ipcMain, safeStorage, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const { fork, spawn } = require('child_process');
const SecureStorageManager = require('./secureStorage');
const MCPManager = require('./mcp/MCPManager');

// Keep a global reference of the window object
let mainWindow;
let backendProcess;
let secureStorage;
let wakeListenerProcess;
let wakeListenerStdoutBuffer = '';
let mcpManager;

function getAssetPath(...segments) {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, ...segments);
  }
  return path.join(__dirname, ...segments);
}

function getIconFilename(type) {
  if (process.platform === 'darwin') {
    return type === 'dock' ? 'app-icon.icns' : 'app-icon.png';
  }
  if (process.platform === 'win32') {
    return 'app-icon.ico';
  }
  return 'app-icon.png';
}

const windowIconPath = getAssetPath('assets', getIconFilename('window'));
const dockIconPath = getAssetPath('assets', getIconFilename('dock'));

// Enable live reload for development
// Disabled due to path resolution issues - restart manually when needed
// if (process.env.NODE_ENV === 'development') {
//   require('electron-reload')(__dirname, {
//     electron: require('electron'),
//     hardResetMethod: 'exit'
//   });
// }

function createWindow() {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    icon: windowIconPath,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, 'preload.js'),
      sandbox: true,
      webSecurity: true
    },
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    show: false
  });

  // Load the app
  if (process.env.NODE_ENV === 'development') {
    // Development: Connect to Next.js dev server
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    // Production: Load static Next.js export
    mainWindow.loadFile(path.join(__dirname, '../frontend/out/index.html'));
  }

  // Show window when ready to prevent visual flash
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Handle window closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function startBackendProcess() {
  // Fork the backend process
  const backendPath = path.join(__dirname, '../backend/dist/index.js');
  backendProcess = fork(backendPath, [], {
    stdio: 'pipe',
    env: { ...process.env, NODE_ENV: process.env.NODE_ENV || 'production' }
  });

  backendProcess.on('message', (message) => {
    // Forward messages from backend to renderer
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('backend-message', message);
    }
  });

  backendProcess.on('error', (error) => {
    console.error('Backend process error:', error);
  });

  backendProcess.on('exit', (code) => {
    console.log(`Backend process exited with code ${code}`);
    backendProcess = null;
  });
}

function startWakeListener() {
  if (wakeListenerProcess) {
    return;
  }

  const pythonExecutable =
    process.env.PYTHON ||
    process.env.PYTHON_PATH ||
    (process.platform === 'win32' ? 'python' : 'python3');
  const scriptPath = path.join(__dirname, 'voice', 'wake_listener.py');

  // Check if wake listener script exists
  if (!fs.existsSync(scriptPath)) {
    console.log('[WakeListener] Voice features not available (script not found)');
    return;
  }

  try {
    wakeListenerProcess = spawn(pythonExecutable, [scriptPath], {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env }
    });
  } catch (error) {
    console.log('[WakeListener] Voice features disabled (optional):', error.message);
    wakeListenerProcess = null;
    return;
  }

  wakeListenerProcess.stdout.on('data', (data) => {
    wakeListenerStdoutBuffer += data.toString();
    const lines = wakeListenerStdoutBuffer.split(/\r?\n/);
    wakeListenerStdoutBuffer = lines.pop() ?? '';
    lines.forEach((line) => {
      handleWakeListenerLine(line);
    });
  });

  wakeListenerProcess.stderr.on('data', (data) => {
    const errorMsg = data.toString().trim();
    // Only log if it's not a module import error (optional dependency)
    if (!errorMsg.includes('ModuleNotFoundError') && !errorMsg.includes('No module named')) {
      console.error(`[WakeListener] ${errorMsg}`);
    }
  });

  wakeListenerProcess.on('error', (error) => {
    console.log('[WakeListener] Voice features disabled:', error.message);
  });

  wakeListenerProcess.on('exit', (code, signal) => {
    if (wakeListenerStdoutBuffer) {
      handleWakeListenerLine(wakeListenerStdoutBuffer);
      wakeListenerStdoutBuffer = '';
    }
    // Only log if it's not an expected exit (missing dependencies)
    if (code !== 0 && code !== 1) {
      console.log(`[WakeListener] Exited with code ${code ?? 'null'} signal ${signal ?? 'null'}`);
    } else if (code === 1) {
      console.log('[WakeListener] Voice features unavailable (optional dependencies missing)');
    }
    wakeListenerProcess = null;
  });
}

function stopWakeListener() {
  if (!wakeListenerProcess) {
    return;
  }

  wakeListenerProcess.kill();
  wakeListenerProcess = null;
  wakeListenerStdoutBuffer = '';
}

function handleWakeListenerLine(rawLine) {
  const line = rawLine.trim();
  if (!line) {
    return;
  }

  console.log(`[WakeListener] ${line}`);

  const transcriptPrefix = 'TRANSCRIPT::';
  if (line.startsWith(transcriptPrefix)) {
    const transcript = line.slice(transcriptPrefix.length).trim();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('voice-transcript', transcript);
    }
    return;
  }

  const statusPrefix = 'STATUS::';
  if (line.startsWith(statusPrefix)) {
    const payloadRaw = line.slice(statusPrefix.length).trim();
    let payload;
    try {
      payload = JSON.parse(payloadRaw);
    } catch (error) {
      payload = { state: payloadRaw };
    }

    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('voice-status', payload);
    }
  }
}

// App event handlers
app.whenReady().then(async () => {
  // Initialize secure storage
  secureStorage = new SecureStorageManager();
  
  // Initialize MCP Manager
  mcpManager = new MCPManager();
  await mcpManager.initialize();
  
  if (process.platform === 'win32') {
    app.setAppUserModelId('com.yconic.desktop');
  }

  if (process.platform === 'darwin' && app.dock) {
    // Check if icon file exists before trying to load it
    if (fs.existsSync(dockIconPath)) {
      const dockIcon = nativeImage.createFromPath(dockIconPath);
      if (!dockIcon.isEmpty()) {
        app.dock.setIcon(dockIcon);
        console.log('[Icon] Dock icon loaded successfully');
      } else {
        console.log('[Icon] Using default dock icon (icon file could not be loaded)');
      }
    } else {
      console.log('[Icon] Using default dock icon (icon file not found at:', dockIconPath, ')');
    }
  }

  createWindow();
  startWakeListener();
  
  // Start backend process in production
  if (process.env.NODE_ENV !== 'development') {
    startBackendProcess();
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (backendProcess) {
    backendProcess.kill();
  }

  stopWakeListener();
  
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', async () => {
  // Clear API keys from memory
  if (secureStorage) {
    secureStorage.clearCache();
  }
  
  // Cleanup MCP connections
  if (mcpManager) {
    await mcpManager.cleanupAll();
  }
  
  if (backendProcess) {
    backendProcess.kill();
  }

  stopWakeListener();
});

// Security: Prevent new window creation
app.on('web-contents-created', (event, contents) => {
  contents.on('new-window', (event, navigationUrl) => {
    event.preventDefault();
  });
});

// IPC Handlers for secure storage
ipcMain.handle('secure-storage-set', async (event, key, value) => {
  try {
    if (!safeStorage.isEncryptionAvailable()) {
      throw new Error('Encryption not available');
    }
    
    const encrypted = safeStorage.encryptString(JSON.stringify(value));
    // Store encrypted data (implement your storage mechanism here)
    return { success: true };
  } catch (error) {
    console.error('Failed to store secure data:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('secure-storage-get', async (event, key) => {
  try {
    if (!safeStorage.isEncryptionAvailable()) {
      throw new Error('Encryption not available');
    }
    
    // Retrieve encrypted data (implement your storage mechanism here)
    // const encrypted = getStoredData(key);
    // const decrypted = safeStorage.decryptString(encrypted);
    // return JSON.parse(decrypted);
    
    return null; // Placeholder
  } catch (error) {
    console.error('Failed to retrieve secure data:', error);
    return null;
  }
});

// API Key Management Handlers
ipcMain.handle('api-key-set', async (event, { provider, key }) => {
  try {
    if (!secureStorage) {
      throw new Error('Secure storage not initialized');
    }
    
    const result = await secureStorage.setKey(provider, key);
    return result;
  } catch (error) {
    console.error('Failed to set API key:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('api-key-get', async (event, { provider }) => {
  try {
    if (!secureStorage) {
      throw new Error('Secure storage not initialized');
    }
    
    const result = await secureStorage.getKey(provider);
    return result;
  } catch (error) {
    console.error('Failed to get API key:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('api-key-delete', async (event, { provider }) => {
  try {
    if (!secureStorage) {
      throw new Error('Secure storage not initialized');
    }
    
    const result = await secureStorage.deleteKey(provider);
    return result;
  } catch (error) {
    console.error('Failed to delete API key:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('api-key-list', async (event) => {
  try {
    if (!secureStorage) {
      throw new Error('Secure storage not initialized');
    }
    
    const result = await secureStorage.listProviders();
    return result;
  } catch (error) {
    console.error('Failed to list API keys:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('api-key-test', async (event, { provider, key }) => {
  try {
    // Forward test request to backend process
    if (!backendProcess) {
      return { success: false, error: 'Backend process not available' };
    }

    const message = {
      id: `test-${Date.now()}`,
      channel: 'api-key-test',
      payload: { provider, key },
      timestamp: new Date()
    };

    return new Promise((resolve, reject) => {
      const responseHandler = (response) => {
        if (response.id === message.id) {
          backendProcess.off('message', responseHandler);
          
          // Update test result in storage
          if (secureStorage && response.success) {
            secureStorage.updateTestResult(provider, {
              success: response.success,
              message: response.message
            });
          }
          
          resolve(response);
        }
      };
      
      backendProcess.on('message', responseHandler);
      backendProcess.send(message);
      
      // Timeout after 15 seconds
      setTimeout(() => {
        backendProcess.off('message', responseHandler);
        reject(new Error('Test connection timeout'));
      }, 15000);
    });
  } catch (error) {
    console.error('Failed to test API key:', error);
    return { success: false, error: error.message };
  }
});

// Forward IPC messages to backend process
ipcMain.handle('backend-request', async (event, message) => {
  return new Promise((resolve, reject) => {
    if (!backendProcess) {
      reject(new Error('Backend process not available'));
      return;
    }

    const requestId = message.id;
    
    // Set up one-time listener for response
    const responseHandler = (response) => {
      if (response.id === requestId) {
        backendProcess.off('message', responseHandler);
        resolve(response);
      }
    };
    
    backendProcess.on('message', responseHandler);
    backendProcess.send(message);
    
    // Timeout after 30 seconds
    setTimeout(() => {
      backendProcess.off('message', responseHandler);
      reject(new Error('Backend request timeout'));
    }, 30000);
  });
});


// Dialog Handlers
ipcMain.handle('dialog-show-open', async (event, options) => {
  const { dialog } = require('electron');
  try {
    const result = await dialog.showOpenDialog(mainWindow, options);
    return result;
  } catch (error) {
    console.error('Failed to show open dialog:', error);
    return { canceled: true, filePaths: [] };
  }
});

ipcMain.handle('dialog-show-save', async (event, options) => {
  const { dialog } = require('electron');
  try {
    const result = await dialog.showSaveDialog(mainWindow, options);
    return result;
  } catch (error) {
    console.error('Failed to show save dialog:', error);
    return { canceled: true, filePath: '' };
  }
});

// MCP Handlers
ipcMain.handle('mcp-connect', async (event, { serverId, config }) => {
  try {
    if (!mcpManager) {
      throw new Error('MCP Manager not initialized');
    }
    
    const result = await mcpManager.connect(serverId, config);
    return { success: true, ...result };
  } catch (error) {
    console.error('Failed to connect to MCP server:', error);
    
    // Return structured error information
    return { 
      success: false, 
      error: error.message,
      errorType: error.type || 'UNKNOWN_ERROR',
      errorDetails: error.details || {},
      suggestions: error.suggestions || [],
      isRetryable: error.isRetryable ? error.isRetryable() : false
    };
  }
});

ipcMain.handle('mcp-disconnect', async (event, serverId) => {
  try {
    if (!mcpManager) {
      throw new Error('MCP Manager not initialized');
    }
    
    const result = await mcpManager.disconnect(serverId);
    return { success: true, ...result };
  } catch (error) {
    console.error('Failed to disconnect from MCP server:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('mcp-list-statuses', async (event) => {
  try {
    if (!mcpManager) {
      throw new Error('MCP Manager not initialized');
    }
    
    const statuses = mcpManager.getAllStatuses();
    return { success: true, statuses };
  } catch (error) {
    console.error('Failed to list MCP statuses:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('mcp-get-status', async (event, serverId) => {
  try {
    if (!mcpManager) {
      throw new Error('MCP Manager not initialized');
    }
    
    const status = mcpManager.getStatus(serverId);
    return { success: true, status };
  } catch (error) {
    console.error('Failed to get MCP status:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('mcp-get-tools', async (event, serverId) => {
  try {
    if (!mcpManager) {
      throw new Error('MCP Manager not initialized');
    }
    
    const tools = await mcpManager.getTools(serverId);
    return { success: true, tools };
  } catch (error) {
    console.error('Failed to get MCP tools:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('mcp-call-tool', async (event, { serverId, toolName, args }) => {
  try {
    if (!mcpManager) {
      throw new Error('MCP Manager not initialized');
    }
    
    const result = await mcpManager.callTool(serverId, toolName, args);
    return { success: true, result };
  } catch (error) {
    console.error('Failed to call MCP tool:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('mcp-get-available-servers', async (event) => {
  try {
    if (!mcpManager) {
      throw new Error('MCP Manager not initialized');
    }
    
    const servers = mcpManager.getAvailableServers();
    return { success: true, servers };
  } catch (error) {
    console.error('Failed to get available servers:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('mcp-get-servers-by-category', async (event) => {
  try {
    if (!mcpManager) {
      throw new Error('MCP Manager not initialized');
    }
    
    const serversByCategory = mcpManager.getServersByCategory();
    return { success: true, serversByCategory };
  } catch (error) {
    console.error('Failed to get servers by category:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('mcp-get-server-info', async (event, serverId) => {
  try {
    if (!mcpManager) {
      throw new Error('MCP Manager not initialized');
    }
    
    const serverInfo = mcpManager.getServerInfo(serverId);
    return { success: true, serverInfo };
  } catch (error) {
    console.error('Failed to get server info:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('mcp-search-servers', async (event, query) => {
  try {
    if (!mcpManager) {
      throw new Error('MCP Manager not initialized');
    }
    
    const servers = mcpManager.searchServers(query);
    return { success: true, servers };
  } catch (error) {
    console.error('Failed to search servers:', error);
    return { success: false, error: error.message };
  }
});

// Retry connection handler
ipcMain.handle('mcp-retry-connection', async (event, { serverId, maxAttempts }) => {
  try {
    if (!mcpManager) {
      throw new Error('MCP Manager not initialized');
    }
    
    const result = await mcpManager.retryConnection(serverId, maxAttempts || 3);
    return { success: true, ...result };
  } catch (error) {
    console.error('Failed to retry connection:', error);
    return { 
      success: false, 
      error: error.message,
      errorType: error.type || 'UNKNOWN_ERROR',
      errorDetails: error.details || {},
      suggestions: error.suggestions || []
    };
  }
});

// Get last error handler
ipcMain.handle('mcp-get-last-error', async (event, serverId) => {
  try {
    if (!mcpManager) {
      throw new Error('MCP Manager not initialized');
    }
    
    const error = mcpManager.getLastError(serverId);
    return { success: true, error };
  } catch (error) {
    console.error('Failed to get last error:', error);
    return { success: false, error: error.message };
  }
});

// Custom server handlers
ipcMain.handle('mcp-add-custom-server', async (event, serverConfig) => {
  try {
    if (!mcpManager) {
      throw new Error('MCP Manager not initialized');
    }
    
    const result = await mcpManager.addCustomServer(serverConfig);
    return { success: true, ...result };
  } catch (error) {
    console.error('Failed to add custom server:', error);
    return { 
      success: false, 
      error: error.message,
      errorType: error.type || 'UNKNOWN_ERROR'
    };
  }
});

ipcMain.handle('mcp-remove-custom-server', async (event, serverId) => {
  try {
    if (!mcpManager) {
      throw new Error('MCP Manager not initialized');
    }
    
    const result = await mcpManager.removeCustomServer(serverId);
    return { success: true, ...result };
  } catch (error) {
    console.error('Failed to remove custom server:', error);
    return { 
      success: false, 
      error: error.message,
      errorType: error.type || 'UNKNOWN_ERROR'
    };
  }
});

ipcMain.handle('mcp-update-custom-server', async (event, { serverId, updates }) => {
  try {
    if (!mcpManager) {
      throw new Error('MCP Manager not initialized');
    }
    
    const result = await mcpManager.updateCustomServer(serverId, updates);
    return { success: true, ...result };
  } catch (error) {
    console.error('Failed to update custom server:', error);
    return { 
      success: false, 
      error: error.message,
      errorType: error.type || 'UNKNOWN_ERROR'
    };
  }
});
