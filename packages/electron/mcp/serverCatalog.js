/**
 * Public MCP Server Catalog
 * 
 * Curated list of public MCP servers with connection details
 */

const MCP_SERVER_CATALOG = {
  // ============================================================================
  // Productivity
  // ============================================================================
  
  filesystem: {
    id: 'filesystem',
    name: 'Filesystem',
    displayName: 'Filesystem Access',
    description: 'Read and write local files and directories',
    icon: 'FolderOpen',
    category: 'Productivity',
    type: 'stdio',
    package: '@modelcontextprotocol/server-filesystem',
    connection: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-filesystem'],
      env: {}
    },
    requiresSetup: true,
    setupInstructions: 'Choose a directory to grant access',
    setupFields: [
      {
        name: 'path',
        label: 'Directory Path',
        type: 'directory',
        required: true,
        placeholder: '/Users/username/Documents'
      }
    ],
    tools: ['read_file', 'write_file', 'list_directory', 'create_directory', 'move_file', 'search_files'],
    documentation: 'https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem'
  },

  'google-drive': {
    id: 'google-drive',
    name: 'Google Drive',
    displayName: 'Google Drive',
    description: 'Access and manage Google Drive files',
    icon: 'Cloud',
    category: 'Productivity',
    type: 'stdio',
    package: '@modelcontextprotocol/server-gdrive',
    connection: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-gdrive'],
      env: {}
    },
    requiresAuth: true,
    authType: 'oauth',
    setupInstructions: 'Authenticate with your Google account',
    tools: ['list_files', 'read_file', 'write_file', 'search_files', 'share_file'],
    documentation: 'https://github.com/modelcontextprotocol/servers/tree/main/src/gdrive'
  },

  // ============================================================================
  // Development
  // ============================================================================

  github: {
    id: 'github',
    name: 'GitHub',
    displayName: 'GitHub',
    description: 'Manage GitHub repositories, issues, and pull requests',
    icon: 'Github',
    category: 'Development',
    type: 'stdio',
    package: '@modelcontextprotocol/server-github',
    connection: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-github'],
      env: {}
    },
    requiresAuth: true,
    authType: 'api-key',
    setupInstructions: 'Enter your GitHub Personal Access Token',
    setupFields: [
      {
        name: 'GITHUB_TOKEN',
        label: 'GitHub Token',
        type: 'password',
        required: true,
        placeholder: 'ghp_...',
        helpText: 'Get your token from https://github.com/settings/tokens'
      }
    ],
    tools: ['create_repository', 'list_repositories', 'create_issue', 'list_issues', 'create_pull_request', 'search_code'],
    documentation: 'https://github.com/modelcontextprotocol/servers/tree/main/src/github'
  },

  gitlab: {
    id: 'gitlab',
    name: 'GitLab',
    displayName: 'GitLab',
    description: 'Manage GitLab projects, issues, and merge requests',
    icon: 'GitBranch',
    category: 'Development',
    type: 'stdio',
    package: '@modelcontextprotocol/server-gitlab',
    connection: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-gitlab'],
      env: {}
    },
    requiresAuth: true,
    authType: 'api-key',
    setupInstructions: 'Enter your GitLab Personal Access Token',
    setupFields: [
      {
        name: 'GITLAB_TOKEN',
        label: 'GitLab Token',
        type: 'password',
        required: true,
        placeholder: 'glpat-...'
      }
    ],
    tools: ['create_project', 'list_projects', 'create_issue', 'list_issues', 'create_merge_request'],
    documentation: 'https://github.com/modelcontextprotocol/servers/tree/main/src/gitlab'
  },

  git: {
    id: 'git',
    name: 'Git',
    displayName: 'Git Operations',
    description: 'Execute Git commands and manage repositories',
    icon: 'GitCommit',
    category: 'Development',
    type: 'stdio',
    package: '@modelcontextprotocol/server-git',
    connection: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-git'],
      env: {}
    },
    requiresSetup: true,
    setupInstructions: 'Choose a Git repository directory',
    setupFields: [
      {
        name: 'path',
        label: 'Repository Path',
        type: 'directory',
        required: true,
        placeholder: '/Users/username/projects/my-repo'
      }
    ],
    tools: ['git_status', 'git_diff', 'git_log', 'git_commit', 'git_push', 'git_pull'],
    documentation: 'https://github.com/modelcontextprotocol/servers/tree/main/src/git'
  },

  // ============================================================================
  // Communication
  // ============================================================================

  slack: {
    id: 'slack',
    name: 'Slack',
    displayName: 'Slack',
    description: 'Send messages and manage Slack channels',
    icon: 'MessageSquare',
    category: 'Communication',
    type: 'stdio',
    package: '@modelcontextprotocol/server-slack',
    connection: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-slack'],
      env: {}
    },
    requiresAuth: true,
    authType: 'api-key',
    setupInstructions: 'Enter your Slack Bot Token',
    setupFields: [
      {
        name: 'SLACK_BOT_TOKEN',
        label: 'Slack Bot Token',
        type: 'password',
        required: true,
        placeholder: 'xoxb-...',
        helpText: 'Get your token from https://api.slack.com/apps'
      }
    ],
    tools: ['send_message', 'list_channels', 'create_channel', 'list_users', 'upload_file'],
    documentation: 'https://github.com/modelcontextprotocol/servers/tree/main/src/slack'
  },

  // ============================================================================
  // Database
  // ============================================================================

  postgres: {
    id: 'postgres',
    name: 'PostgreSQL',
    displayName: 'PostgreSQL Database',
    description: 'Query and manage PostgreSQL databases',
    icon: 'Database',
    category: 'Database',
    type: 'stdio',
    package: '@modelcontextprotocol/server-postgres',
    connection: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-postgres'],
      env: {}
    },
    requiresSetup: true,
    setupInstructions: 'Enter your PostgreSQL connection details',
    setupFields: [
      {
        name: 'POSTGRES_URL',
        label: 'Connection URL',
        type: 'text',
        required: true,
        placeholder: 'postgresql://user:password@localhost:5432/dbname'
      }
    ],
    tools: ['query', 'list_tables', 'describe_table', 'execute_sql'],
    documentation: 'https://github.com/modelcontextprotocol/servers/tree/main/src/postgres'
  },

  // ============================================================================
  // Search & Web
  // ============================================================================

  'brave-search': {
    id: 'brave-search',
    name: 'Brave Search',
    displayName: 'Brave Search',
    description: 'Search the web using Brave Search API',
    icon: 'Search',
    category: 'Search',
    type: 'stdio',
    package: '@modelcontextprotocol/server-brave-search',
    connection: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-brave-search'],
      env: {}
    },
    requiresAuth: true,
    authType: 'api-key',
    setupInstructions: 'Enter your Brave Search API key',
    setupFields: [
      {
        name: 'BRAVE_API_KEY',
        label: 'Brave API Key',
        type: 'password',
        required: true,
        placeholder: 'BSA...',
        helpText: 'Get your key from https://brave.com/search/api/'
      }
    ],
    tools: ['web_search', 'local_search', 'news_search'],
    documentation: 'https://github.com/modelcontextprotocol/servers/tree/main/src/brave-search'
  },

  puppeteer: {
    id: 'puppeteer',
    name: 'Puppeteer',
    displayName: 'Browser Automation',
    description: 'Automate web browsers with Puppeteer',
    icon: 'Globe',
    category: 'Automation',
    type: 'stdio',
    package: '@modelcontextprotocol/server-puppeteer',
    connection: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-puppeteer'],
      env: {}
    },
    requiresSetup: false,
    tools: ['navigate', 'screenshot', 'click', 'type', 'evaluate', 'pdf'],
    documentation: 'https://github.com/modelcontextprotocol/servers/tree/main/src/puppeteer'
  },

  // ============================================================================
  // AI & ML
  // ============================================================================

  memory: {
    id: 'memory',
    name: 'Memory',
    displayName: 'Knowledge Graph Memory',
    description: 'Store and retrieve information in a knowledge graph',
    icon: 'Brain',
    category: 'AI',
    type: 'stdio',
    package: '@modelcontextprotocol/server-memory',
    connection: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-memory'],
      env: {}
    },
    requiresSetup: false,
    tools: ['create_entity', 'create_relation', 'search_nodes', 'open_nodes', 'delete_entities'],
    documentation: 'https://github.com/modelcontextprotocol/servers/tree/main/src/memory'
  },

  // ============================================================================
  // Documentation & Content
  // ============================================================================

  context7: {
    id: 'context7',
    name: 'Context7',
    displayName: 'Context7 Documentation',
    description: 'Get up-to-date, version-specific documentation and code examples from any library or framework',
    icon: 'Globe',
    category: 'Documentation',
    type: 'stdio',
    package: 'upstash/mcp-server-context7',
    connection: {
      command: 'npx',
      args: ['-y', 'upstash/mcp-server-context7'],
      env: {}
    },
    requiresSetup: false,
    tools: ['get_documentation', 'search_docs', 'get_examples'],
    documentation: 'https://github.com/upstash/mcp-server-context7',
    stars: 33238
  },

  firecrawl: {
    id: 'firecrawl',
    name: 'Firecrawl',
    displayName: 'Firecrawl Web Scraper',
    description: 'Extract web data with Firecrawl - turn websites into clean, structured data',
    icon: 'Globe',
    category: 'Web Scraping',
    type: 'stdio',
    package: 'firecrawl/mcp-server-firecrawl',
    connection: {
      command: 'npx',
      args: ['-y', 'firecrawl/mcp-server-firecrawl'],
      env: {}
    },
    requiresAuth: true,
    authType: 'api-key',
    setupInstructions: 'Enter your Firecrawl API key',
    setupFields: [
      {
        name: 'FIRECRAWL_API_KEY',
        label: 'Firecrawl API Key',
        type: 'password',
        required: true,
        placeholder: 'fc-...',
        helpText: 'Get your key from https://firecrawl.dev'
      }
    ],
    tools: ['scrape_url', 'crawl_website', 'extract_data', 'search_web'],
    documentation: 'https://github.com/firecrawl/mcp-server-firecrawl',
    stars: 4682
  },

  notion: {
    id: 'notion',
    name: 'Notion',
    displayName: 'Notion API',
    description: 'Official MCP server for Notion API - manage pages, databases, and content',
    icon: 'Globe',
    category: 'Productivity',
    type: 'stdio',
    package: 'makention/mcp-server-notion',
    connection: {
      command: 'npx',
      args: ['-y', 'makention/mcp-server-notion'],
      env: {}
    },
    requiresAuth: true,
    authType: 'api-key',
    setupInstructions: 'Enter your Notion Integration Token',
    setupFields: [
      {
        name: 'NOTION_API_KEY',
        label: 'Notion API Key',
        type: 'password',
        required: true,
        placeholder: 'secret_...',
        helpText: 'Create an integration at https://www.notion.so/my-integrations'
      }
    ],
    tools: ['search_pages', 'get_page', 'create_page', 'update_page', 'query_database', 'create_database'],
    documentation: 'https://github.com/makention/mcp-server-notion',
    stars: 3291
  },

  // ============================================================================
  // Testing & Automation
  // ============================================================================

  playwright: {
    id: 'playwright',
    name: 'Playwright',
    displayName: 'Playwright Browser Testing',
    description: 'Automate web browsers using accessibility trees for testing and data extraction',
    icon: 'Globe',
    category: 'Testing',
    type: 'stdio',
    package: 'microsoft/mcp-server-playwright',
    connection: {
      command: 'npx',
      args: ['-y', 'microsoft/mcp-server-playwright'],
      env: {}
    },
    requiresSetup: false,
    tools: ['navigate', 'screenshot', 'click', 'fill', 'select', 'evaluate', 'wait_for_selector'],
    documentation: 'https://github.com/microsoft/mcp-server-playwright',
    stars: 21649
  },

  serena: {
    id: 'serena',
    name: 'Serena',
    displayName: 'Serena Code Tools',
    description: 'Semantic code retrieval & editing tools for coding agents',
    icon: 'GitCommit',
    category: 'Development',
    type: 'stdio',
    package: 'eraics/mcp-server-serena',
    connection: {
      command: 'npx',
      args: ['-y', 'eraics/mcp-server-serena'],
      env: {}
    },
    requiresSetup: true,
    setupInstructions: 'Choose a project directory to analyze',
    setupFields: [
      {
        name: 'PROJECT_PATH',
        label: 'Project Directory',
        type: 'directory',
        required: true,
        placeholder: '/Users/username/projects/my-app'
      }
    ],
    tools: ['search_code', 'get_definition', 'find_references', 'refactor_code', 'analyze_dependencies'],
    documentation: 'https://github.com/eraics/mcp-server-serena',
    stars: 14002
  },

  // ============================================================================
  // Development Tools
  // ============================================================================

  'chrome-devtools': {
    id: 'chrome-devtools',
    name: 'Chrome DevTools',
    displayName: 'Chrome DevTools',
    description: 'Control and inspect a live Chrome browser using Chrome DevTools Protocol',
    icon: 'Globe',
    category: 'Development',
    type: 'stdio',
    package: 'ChromeDevTools/mcp-server-chrome-devtools',
    connection: {
      command: 'npx',
      args: ['-y', 'ChromeDevTools/mcp-server-chrome-devtools'],
      env: {}
    },
    requiresSetup: false,
    tools: ['navigate', 'evaluate', 'screenshot', 'get_console_logs', 'get_network_logs', 'set_cookies'],
    documentation: 'https://github.com/ChromeDevTools/mcp-server-chrome-devtools',
    stars: 10292
  },

  unity: {
    id: 'unity',
    name: 'Unity',
    displayName: 'Unity Editor Control',
    description: 'Control the Unity Editor from MCP clients via a Unity bridge + local Python server',
    icon: 'GitCommit',
    category: 'Game Development',
    type: 'stdio',
    package: 'CoplayDev/mcp-server-unity',
    connection: {
      command: 'npx',
      args: ['-y', 'CoplayDev/mcp-server-unity'],
      env: {}
    },
    requiresSetup: true,
    setupInstructions: 'Install Unity bridge package and start local server',
    tools: ['create_gameobject', 'add_component', 'set_property', 'play_scene', 'build_project'],
    documentation: 'https://github.com/CoplayDev/mcp-server-unity',
    stars: 3431
  },

  // ============================================================================
  // File & Document Processing
  // ============================================================================

  markdown: {
    id: 'markdown',
    name: 'Markdown',
    displayName: 'Markdown Converter',
    description: 'Convert various file formats (PDF, Word, Excel, images, audio) to Markdown',
    icon: 'FolderOpen',
    category: 'Productivity',
    type: 'stdio',
    package: 'microsoft/mcp-server-markdown',
    connection: {
      command: 'npx',
      args: ['-y', 'microsoft/mcp-server-markdown'],
      env: {}
    },
    requiresSetup: false,
    tools: ['convert_to_markdown', 'pdf_to_markdown', 'docx_to_markdown', 'image_to_markdown', 'audio_to_markdown'],
    documentation: 'https://github.com/microsoft/mcp-server-markdown',
    stars: 50793
  },

  // ============================================================================
  // Cloud & Infrastructure
  // ============================================================================

  aws: {
    id: 'aws',
    name: 'AWS',
    displayName: 'AWS Services',
    description: 'Interact with AWS services including S3, EC2, Lambda, and more',
    icon: 'Cloud',
    category: 'Cloud',
    type: 'stdio',
    package: '@modelcontextprotocol/server-aws',
    connection: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-aws'],
      env: {}
    },
    requiresAuth: true,
    authType: 'credentials',
    setupInstructions: 'Enter your AWS credentials',
    setupFields: [
      {
        name: 'AWS_ACCESS_KEY_ID',
        label: 'Access Key ID',
        type: 'text',
        required: true,
        placeholder: 'AKIA...'
      },
      {
        name: 'AWS_SECRET_ACCESS_KEY',
        label: 'Secret Access Key',
        type: 'password',
        required: true,
        placeholder: '...'
      },
      {
        name: 'AWS_REGION',
        label: 'Region',
        type: 'text',
        required: true,
        placeholder: 'us-east-1'
      }
    ],
    tools: ['s3_list_buckets', 's3_upload', 's3_download', 'ec2_list_instances', 'lambda_invoke'],
    documentation: 'https://github.com/modelcontextprotocol/servers/tree/main/src/aws'
  },

  // ============================================================================
  // Communication & Collaboration
  // ============================================================================

  discord: {
    id: 'discord',
    name: 'Discord',
    displayName: 'Discord Bot',
    description: 'Send messages and manage Discord servers',
    icon: 'MessageSquare',
    category: 'Communication',
    type: 'stdio',
    package: '@modelcontextprotocol/server-discord',
    connection: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-discord'],
      env: {}
    },
    requiresAuth: true,
    authType: 'api-key',
    setupInstructions: 'Enter your Discord Bot Token',
    setupFields: [
      {
        name: 'DISCORD_BOT_TOKEN',
        label: 'Bot Token',
        type: 'password',
        required: true,
        placeholder: 'MTk4...',
        helpText: 'Create a bot at https://discord.com/developers/applications'
      }
    ],
    tools: ['send_message', 'list_channels', 'create_channel', 'list_members', 'manage_roles'],
    documentation: 'https://github.com/modelcontextprotocol/servers/tree/main/src/discord'
  },

  // ============================================================================
  // Data & Analytics
  // ============================================================================

  sqlite: {
    id: 'sqlite',
    name: 'SQLite',
    displayName: 'SQLite Database',
    description: 'Query and manage SQLite databases',
    icon: 'Database',
    category: 'Database',
    type: 'stdio',
    package: '@modelcontextprotocol/server-sqlite',
    connection: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-sqlite'],
      env: {}
    },
    requiresSetup: true,
    setupInstructions: 'Choose a SQLite database file',
    setupFields: [
      {
        name: 'DATABASE_PATH',
        label: 'Database File',
        type: 'file',
        required: true,
        placeholder: '/path/to/database.db'
      }
    ],
    tools: ['query', 'list_tables', 'describe_table', 'execute_sql', 'create_table'],
    documentation: 'https://github.com/modelcontextprotocol/servers/tree/main/src/sqlite'
  },

  mysql: {
    id: 'mysql',
    name: 'MySQL',
    displayName: 'MySQL Database',
    description: 'Query and manage MySQL databases',
    icon: 'Database',
    category: 'Database',
    type: 'stdio',
    package: '@modelcontextprotocol/server-mysql',
    connection: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-mysql'],
      env: {}
    },
    requiresSetup: true,
    setupInstructions: 'Enter your MySQL connection details',
    setupFields: [
      {
        name: 'MYSQL_URL',
        label: 'Connection URL',
        type: 'text',
        required: true,
        placeholder: 'mysql://user:password@localhost:3306/dbname'
      }
    ],
    tools: ['query', 'list_tables', 'describe_table', 'execute_sql'],
    documentation: 'https://github.com/modelcontextprotocol/servers/tree/main/src/mysql'
  }
}

/**
 * Get all servers grouped by category
 */
function getServersByCategory() {
  const grouped = {}
  
  for (const [id, server] of Object.entries(MCP_SERVER_CATALOG)) {
    const category = server.category
    if (!grouped[category]) {
      grouped[category] = []
    }
    grouped[category].push(server)
  }
  
  return grouped
}

/**
 * Get server by ID
 */
function getServerById(serverId) {
  return MCP_SERVER_CATALOG[serverId] || null
}

/**
 * Get all server IDs
 */
function getAllServerIds() {
  return Object.keys(MCP_SERVER_CATALOG)
}

/**
 * Search servers by name or description
 */
function searchServers(query) {
  const lowerQuery = query.toLowerCase()
  return Object.values(MCP_SERVER_CATALOG).filter(server => 
    server.name.toLowerCase().includes(lowerQuery) ||
    server.description.toLowerCase().includes(lowerQuery) ||
    server.category.toLowerCase().includes(lowerQuery)
  )
}

/**
 * Get servers by category
 */
function getServersByCategory(category) {
  return Object.values(MCP_SERVER_CATALOG).filter(
    server => server.category === category
  )
}

/**
 * Get all categories
 */
function getAllCategories() {
  const categories = new Set()
  Object.values(MCP_SERVER_CATALOG).forEach(server => {
    categories.add(server.category)
  })
  return Array.from(categories).sort()
}

module.exports = {
  MCP_SERVER_CATALOG,
  getServersByCategory,
  getServerById,
  getAllServerIds,
  searchServers,
  getAllCategories
}
