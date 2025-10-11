"""
Test Composio integration with OpenAI
"""
import asyncio
from composio import Composio
from composio_openai_agents import OpenAIAgentsProvider
from agents import Agent, Runner

# Initialize Composio with your API key
composio = Composio(
    api_key="ak_b5k_uV7EYhDbe31rdaM1",
    provider=OpenAIAgentsProvider()
)

# User identifier
external_user_id = "theonlyhennygod@gmail.com"

async def test_composio_connection():
    """Test Composio connection and list available tools"""
    print("🔍 Testing Composio Connection...")
    print(f"User ID: {external_user_id}")
    
    try:
        # Get available apps
        print("\n📦 Available Apps:")
        apps = composio.apps.list()
        print(f"Total apps available: {len(apps)}")
        
        # Check for Gmail
        gmail_apps = [app for app in apps if 'gmail' in app.name.lower()]
        if gmail_apps:
            print(f"✅ Gmail app found: {gmail_apps[0].name}")
        else:
            print("❌ Gmail app not found")
        
        # List connected accounts for user
        print(f"\n🔗 Connected Accounts for {external_user_id}:")
        try:
            connected_accounts = composio.connected_accounts.list(user_id=external_user_id)
            if connected_accounts:
                for account in connected_accounts:
                    print(f"  - {account.app_name} (ID: {account.id})")
            else:
                print("  No connected accounts yet")
        except Exception as e:
            print(f"  No connected accounts: {e}")
        
        print("\n✅ Composio connection test successful!")
        return True
        
    except Exception as e:
        print(f"\n❌ Error testing Composio: {e}")
        return False

async def create_gmail_auth_link():
    """Create an auth link for Gmail connection"""
    print("\n🔐 Creating Gmail Auth Link...")
    
    try:
        # Get Gmail auth config ID from your workspace
        # You need to create this in the Composio dashboard first
        auth_config_id = "ac_2rRGkiYox5z-"  # Your Gmail auth config
        
        connection_request = composio.connected_accounts.link(
            user_id=external_user_id,
            auth_config_id=auth_config_id
        )
        
        redirect_url = connection_request.redirect_url
        print(f"\n📧 Gmail Authorization URL:")
        print(f"{redirect_url}")
        print("\n👆 Visit this URL to authorize Gmail access")
        
        return redirect_url
        
    except Exception as e:
        print(f"❌ Error creating auth link: {e}")
        return None

async def test_gmail_tools():
    """Test Gmail tools availability"""
    print("\n🛠️  Testing Gmail Tools...")
    
    try:
        # Get Gmail tools
        tools = composio.tools.get(
            user_id=external_user_id,
            tools=["GMAIL_SEND_EMAIL", "GMAIL_GET_PROFILE"]
        )
        
        print(f"✅ Found {len(tools)} Gmail tools")
        for tool in tools:
            print(f"  - {tool.name}")
        
        return tools
        
    except Exception as e:
        print(f"❌ Error getting Gmail tools: {e}")
        return []

async def main():
    """Main test function"""
    print("=" * 60)
    print("🚀 Composio Integration Test")
    print("=" * 60)
    
    # Test 1: Connection
    await test_composio_connection()
    
    # Test 2: Create auth link
    await create_gmail_auth_link()
    
    # Test 3: Check tools
    await test_gmail_tools()
    
    print("\n" + "=" * 60)
    print("✅ Test Complete!")
    print("=" * 60)

if __name__ == "__main__":
    asyncio.run(main())
