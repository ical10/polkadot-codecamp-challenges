import { NextRequest, NextResponse } from 'next/server';
import { PolkadotAgentKit } from '@polkadot-agent-kit/sdk';
import { registerStakingTools } from '@/lib/staking-tools';

// Initialize the Polkadot Agent Kit (singleton pattern)
let agentInstance: PolkadotAgentKit | null = null;

async function getAgent(): Promise<PolkadotAgentKit> {
  if (!agentInstance) {
    const privateKey = process.env.POLKADOT_PRIVATE_KEY;

    if (!privateKey) {
      throw new Error('POLKADOT_PRIVATE_KEY environment variable is not set');
    }

    agentInstance = new PolkadotAgentKit({
      privateKey,
      keyType: 'Sr25519',
    });

    await agentInstance.initializeApi();

    // Register custom staking tools
    registerStakingTools(agentInstance);
  }

  return agentInstance;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, params } = body;

    const agent = await getAgent();

    // Get the tools from the agent
    const tools = agent.getLangChainTools();

    // Find the requested tool
    const tool = tools.find((t: { name: string }) => t.name === action);

    if (!tool) {
      return NextResponse.json(
        { error: `Unknown action: ${action}. Available actions: ${tools.map((t: { name: string }) => t.name).join(', ')}` },
        { status: 400 }
      );
    }

    // Execute the tool
    const result = await tool.invoke(params, agent);

    return NextResponse.json({ success: true, result });
  } catch (error) {
    console.error('Agent error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'An error occurred' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const agent = await getAgent();
    const tools = agent.getLangChainTools();

    // Return available tools/actions
    const availableActions = tools.map((tool: { name: string; description: string }) => ({
      name: tool.name,
      description: tool.description,
    }));

    return NextResponse.json({
      status: 'ready',
      availableActions,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to initialize agent' },
      { status: 500 }
    );
  }
}
