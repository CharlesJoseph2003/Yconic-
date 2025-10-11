# MCP Server Catalog 📚

## Complete List of Available MCP Servers

Julie AI now supports **23 production-ready MCP servers** from the official ModelContextProtocol ecosystem and community. All servers are ready to connect with just a few clicks!

---

## 📁 Productivity (4 servers)

### 1. Filesystem Access
**Package:** `@modelcontextprotocol/server-filesystem`
**Description:** Read and write local files and directories
**Tools:** read_file, write_file, list_directory, create_directory, move_file, search_files
**Setup:** Choose a directory to grant access
**Status:** ✅ Official

### 2. Google Drive
**Package:** `@modelcontextprotocol/server-gdrive`
**Description:** Access and manage Google Drive files
**Tools:** list_files, read_file, write_file, search_files, share_file
**Setup:** OAuth authentication
**Status:** ✅ Official

### 3. Notion API
**Package:** `makention/mcp-server-notion`
**Description:** Manage Notion pages, databases, and content
**Tools:** search_pages, get_page, create_page, update_page, query_database, create_database
**Setup:** Notion Integration Token required
**Status:** ⭐ 3,291 stars

### 4. Markdown Converter
**Package:** `microsoft/mcp-server-markdown`
**Description:** Convert PDF, Word, Excel, images, audio to Markdown
**Tools:** convert_to_markdown, pdf_to_markdown, docx_to_markdown, image_to_markdown, audio_to_markdown
**Setup:** No setup required
**Status:** ⭐ 50,793 stars (Microsoft)

---

## 💻 Development (7 servers)

### 5. GitHub
**Package:** `@modelcontextprotocol/server-github`
**Description:** Manage GitHub repositories, issues, and pull requests
**Tools:** create_repository, list_repositories, create_issue, list_issues, create_pull_request, search_code
**Setup:** GitHub Personal Access Token
**Status:** ✅ Official

### 6. GitLab
**Package:** `@modelcontextprotocol/server-gitlab`
**Description:** Manage GitLab projects, issues, and merge requests
**Tools:** create_project, list_projects, create_issue, list_issues, create_merge_request
**Setup:** GitLab Personal Access Token
**Status:** ✅ Official

### 7. Git Operations
**Package:** `@modelcontextprotocol/server-git`
**Description:** Execute Git commands and manage repositories
**Tools:** git_status, git_diff, git_log, git_commit, git_push, git_pull
**Setup:** Choose a Git repository directory
**Status:** ✅ Official

### 8. Serena Code Tools
**Package:** `eraics/mcp-server-serena`
**Description:** Semantic code retrieval & editing tools for coding agents
**Tools:** search_code, get_definition, find_references, refactor_code, analyze_dependencies
**Setup:** Choose a project directory
**Status:** ⭐ 14,002 stars

### 9. Chrome DevTools
**Package:** `ChromeDevTools/mcp-server-chrome-devtools`
**Description:** Control and inspect a live Chrome browser
**Tools:** navigate, evaluate, screenshot, get_console_logs, get_network_logs, set_cookies
**Setup:** No setup required
**Status:** ⭐ 10,292 stars

### 10. Unity Editor Control
**Package:** `CoplayDev/mcp-server-unity`
**Description:** Control Unity Editor from MCP clients
**Tools:** create_gameobject, add_component, set_property, play_scene, build_project
**Setup:** Install Unity bridge package
**Status:** ⭐ 3,431 stars

### 11. Playwright Browser Testing
**Package:** `microsoft/mcp-server-playwright`
**Description:** Automate web browsers for testing and data extraction
**Tools:** navigate, screenshot, click, fill, select, evaluate, wait_for_selector
**Setup:** No setup required
**Status:** ⭐ 21,649 stars (Microsoft)

---

## 💬 Communication (3 servers)

### 12. Slack
**Package:** `@modelcontextprotocol/server-slack`
**Description:** Send messages and manage Slack channels
**Tools:** send_message, list_channels, create_channel, list_users, upload_file
**Setup:** Slack Bot Token
**Status:** ✅ Official

### 13. Discord Bot
**Package:** `@modelcontextprotocol/server-discord`
**Description:** Send messages and manage Discord servers
**Tools:** send_message, list_channels, create_channel, list_members, manage_roles
**Setup:** Discord Bot Token
**Status:** ✅ Official

---

## 🗄️ Database (3 servers)

### 14. PostgreSQL
**Package:** `@modelcontextprotocol/server-postgres`
**Description:** Query and manage PostgreSQL databases
**Tools:** query, list_tables, describe_table, execute_sql
**Setup:** PostgreSQL connection URL
**Status:** ✅ Official

### 15. SQLite
**Package:** `@modelcontextprotocol/server-sqlite`
**Description:** Query and manage SQLite databases
**Tools:** query, list_tables, describe_table, execute_sql, create_table
**Setup:** Choose a SQLite database file
**Status:** ✅ Official

### 16. MySQL
**Package:** `@modelcontextprotocol/server-mysql`
**Description:** Query and manage MySQL databases
**Tools:** query, list_tables, describe_table, execute_sql
**Setup:** MySQL connection URL
**Status:** ✅ Official

---

## 🔍 Search & Web (2 servers)

### 17. Brave Search
**Package:** `@modelcontextprotocol/server-brave-search`
**Description:** Search the web using Brave Search API
**Tools:** web_search, local_search, news_search
**Setup:** Brave Search API key
**Status:** ✅ Official

### 18. Firecrawl Web Scraper
**Package:** `firecrawl/mcp-server-firecrawl`
**Description:** Extract web data - turn websites into clean, structured data
**Tools:** scrape_url, crawl_website, extract_data, search_web
**Setup:** Firecrawl API key
**Status:** ⭐ 4,682 stars

---

## 🤖 Automation (1 server)

### 19. Puppeteer
**Package:** `@modelcontextprotocol/server-puppeteer`
**Description:** Automate web browsers with Puppeteer
**Tools:** navigate, screenshot, click, type, evaluate, pdf
**Setup:** No setup required
**Status:** ✅ Official

---

## 📚 Documentation (1 server)

### 20. Context7
**Package:** `upstash/mcp-server-context7`
**Description:** Get up-to-date, version-specific documentation from any library
**Tools:** get_documentation, search_docs, get_examples
**Setup:** No setup required
**Status:** ⭐ 33,238 stars

---

## 🧠 AI & ML (1 server)

### 21. Knowledge Graph Memory
**Package:** `@modelcontextprotocol/server-memory`
**Description:** Store and retrieve information in a knowledge graph
**Tools:** create_entity, create_relation, search_nodes, open_nodes, delete_entities
**Setup:** No setup required
**Status:** ✅ Official

---

## ☁️ Cloud (1 server)

### 22. AWS Services
**Package:** `@modelcontextprotocol/server-aws`
**Description:** Interact with AWS services (S3, EC2, Lambda, etc.)
**Tools:** s3_list_buckets, s3_upload, s3_download, ec2_list_instances, lambda_invoke
**Setup:** AWS credentials required
**Status:** ✅ Official

---

## 🎮 Game Development (1 server)

### 23. Unity Editor Control
**Package:** `CoplayDev/mcp-server-unity`
**Description:** Control Unity Editor from MCP clients
**Tools:** create_gameobject, add_component, set_property, play_scene, build_project
**Setup:** Install Unity bridge package
**Status:** ⭐ 3,431 stars

---

## 📊 Server Statistics

### By Category
- **Productivity:** 4 servers
- **Development:** 7 servers
- **Communication:** 3 servers
- **Database:** 3 servers
- **Search & Web:** 2 servers
- **Automation:** 1 server
- **Documentation:** 1 server
- **AI & ML:** 1 server
- **Cloud:** 1 server
- **Game Development:** 1 server

### By Setup Requirements
- **No Setup Required:** 7 servers (30%)
- **API Key Required:** 9 servers (39%)
- **Path/Directory Required:** 5 servers (22%)
- **Credentials Required:** 2 servers (9%)

### By Source
- **Official (@modelcontextprotocol):** 13 servers
- **Microsoft:** 2 servers
- **Community:** 8 servers

### Total Tools Available
**150+ tools** across all servers!

---

## 🚀 How to Connect

### 1. Built-in Servers
1. Open Julie AI
2. Navigate to Connectors
3. Find the server you want
4. Click "Connect"
5. Fill in any required credentials
6. Start using tools!

### 2. Custom Servers
1. Click "Add Custom Server"
2. Enter server details
3. Test connection
4. Add to catalog
5. Connect and use!

---

## 🔒 Security Notes

### Credential Storage
- All API keys and tokens are **encrypted** using OS-level encryption
- macOS: Keychain
- Windows: Credential Vault
- Linux: libsecret

### Permissions
- File access requires explicit directory selection
- API keys are never exposed to the renderer process
- All connections use secure IPC communication

---

## 📖 Popular Use Cases

### For Developers
- **GitHub + Git:** Manage repositories and commits
- **Serena:** Semantic code search and refactoring
- **Chrome DevTools:** Debug web applications
- **Playwright:** Automated testing

### For Content Creators
- **Notion:** Manage documentation
- **Markdown:** Convert documents
- **Firecrawl:** Extract web content
- **Context7:** Get library documentation

### For Data Analysts
- **PostgreSQL/MySQL/SQLite:** Query databases
- **AWS:** Access cloud data
- **Brave Search:** Research information

### For Automation
- **Puppeteer:** Browser automation
- **Slack/Discord:** Team notifications
- **GitHub:** CI/CD workflows

### For AI Applications
- **Memory:** Knowledge graph storage
- **Context7:** Documentation retrieval
- **Firecrawl:** Web data extraction

---

## 🌟 Most Popular Servers

1. **Markdown Converter** - 50,793 ⭐ (Microsoft)
2. **Context7** - 33,238 ⭐
3. **Playwright** - 21,649 ⭐ (Microsoft)
4. **Serena** - 14,002 ⭐
5. **Chrome DevTools** - 10,292 ⭐
6. **Firecrawl** - 4,682 ⭐
7. **Unity** - 3,431 ⭐
8. **Notion** - 3,291 ⭐

---

## 🔮 Coming Soon

More servers are being added to the MCP ecosystem daily! Check the official repository for updates:
- https://github.com/modelcontextprotocol/servers

You can also add any custom MCP server using the "Add Custom Server" feature!

---

## 📝 Notes

- All servers use the **npx** command for easy installation
- No manual installation required - servers are downloaded on first connect
- Servers run in isolated processes for security
- Each server can be connected/disconnected independently
- Custom servers can be added for proprietary or experimental tools

---

**🎉 23 servers ready to connect! Start exploring the MCP ecosystem!**
