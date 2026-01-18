import { NextRequest, NextResponse } from 'next/server';
import { PolkadotAgentKit } from '@polkadot-agent-kit/sdk';
import { registerStakingTools } from '@/lib/staking-tools';

// Store agent instance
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
    registerStakingTools(agentInstance);
  }

  return agentInstance;
}

// Intent detection and action mapping
interface ParsedIntent {
  action: string;
  params: Record<string, unknown>;
  confidence: number;
}

function parseUserIntent(message: string, userAddress?: string, chain?: string): ParsedIntent {
  const lowerMessage = message.toLowerCase();
  const defaultChain = chain || 'westend';

  // Extract numbers from message
  const numbers = message.match(/\d+(?:\.\d+)?/g) || [];

  // Pool info intent
  if (
    lowerMessage.includes('pool info') ||
    lowerMessage.includes('pool details') ||
    lowerMessage.includes('get pool') ||
    lowerMessage.includes('show pool') ||
    lowerMessage.includes('pool status') ||
    (lowerMessage.includes('info') && lowerMessage.includes('pool'))
  ) {
    const poolId = numbers.length > 0 ? parseInt(numbers[0]) : 1;
    return {
      action: 'get_pool_info',
      params: { poolId, chain: defaultChain },
      confidence: 0.9,
    };
  }

  // Join pool intent
  if (
    lowerMessage.includes('join pool') ||
    lowerMessage.includes('enter pool') ||
    lowerMessage.includes('stake in pool') ||
    (lowerMessage.includes('join') && lowerMessage.includes('pool'))
  ) {
    const poolId = numbers.length > 0 ? parseInt(numbers[0]) : 1;
    const amount = numbers.length > 1 ? numbers[1] : '10000000000'; // Default 1 DOT
    return {
      action: 'join_pool',
      params: { poolId, amount, chain: defaultChain },
      confidence: 0.85,
    };
  }

  // Bond extra intent
  if (
    lowerMessage.includes('bond extra') ||
    lowerMessage.includes('add stake') ||
    lowerMessage.includes('stake more') ||
    lowerMessage.includes('add more') ||
    lowerMessage.includes('increase stake')
  ) {
    const amount = numbers.length > 0 ? numbers[0] : '10000000000';
    const bondType = lowerMessage.includes('reward') ? 'Rewards' : 'FreeBalance';
    return {
      action: 'bond_extra',
      params: { amount, type: bondType, chain: defaultChain },
      confidence: 0.85,
    };
  }

  // Unbond intent
  if (
    lowerMessage.includes('unbond') ||
    lowerMessage.includes('unstake') ||
    lowerMessage.includes('remove stake')
  ) {
    const amount = numbers.length > 0 ? numbers[0] : '10000000000';
    return {
      action: 'unbond',
      params: { memberAccount: userAddress, amount, chain: defaultChain },
      confidence: 0.85,
    };
  }

  // Withdraw unbonded intent
  if (
    lowerMessage.includes('withdraw') ||
    lowerMessage.includes('take out') ||
    lowerMessage.includes('get tokens back')
  ) {
    return {
      action: 'withdraw_unbonded',
      params: { memberAccount: userAddress, numSlashingSpans: 0, chain: defaultChain },
      confidence: 0.85,
    };
  }

  // Claim rewards intent
  if (
    lowerMessage.includes('claim') ||
    lowerMessage.includes('collect reward') ||
    lowerMessage.includes('get reward') ||
    lowerMessage.includes('my reward')
  ) {
    return {
      action: 'claim_rewards',
      params: { chain: defaultChain },
      confidence: 0.9,
    };
  }

  // Help intent
  if (
    lowerMessage.includes('help') ||
    lowerMessage.includes('what can') ||
    lowerMessage.includes('how to') ||
    lowerMessage.includes('how do')
  ) {
    return {
      action: 'help',
      params: {},
      confidence: 0.95,
    };
  }

  return {
    action: 'unknown',
    params: {},
    confidence: 0,
  };
}

function generateHelpMessage(): string {
  return `I'm your AI Staking Assistant! I can help you with the following nomination pool operations:

**Available Commands:**
1. **Get Pool Info** - "Get info for pool #1" or "Show pool 5 details"
2. **Join Pool** - "Join pool #1 with 10 DOT" or "Stake in pool 2"
3. **Bond Extra** - "Add 5 more DOT to my stake" or "Bond extra from rewards"
4. **Unbond** - "Unbond 10 DOT" or "Unstake 5 tokens"
5. **Withdraw Unbonded** - "Withdraw my unbonded tokens"
6. **Claim Rewards** - "Claim my staking rewards"

**Tips:**
- Pool IDs are numbers (e.g., 1, 5, 10)
- Amounts should be in the smallest unit (planck for DOT)
- 1 DOT = 10,000,000,000 planck
- Unbonding takes 28 days on Polkadot, 7 days on Kusama

What would you like to do?`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, userAddress, chain } = body;

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    // Parse user intent
    const intent = parseUserIntent(message, userAddress, chain);

    // Handle help request
    if (intent.action === 'help') {
      return NextResponse.json({
        success: true,
        response: generateHelpMessage(),
        action: null,
      });
    }

    // Handle unknown intent
    if (intent.action === 'unknown' || intent.confidence < 0.5) {
      return NextResponse.json({
        success: true,
        response: `I'm not sure what you'd like to do. ${generateHelpMessage()}`,
        action: null,
      });
    }

    // Execute the detected action
    const agent = await getAgent();
    const tools = agent.getLangChainTools();
    const tool = tools.find((t: { name: string }) => t.name === intent.action);

    if (!tool) {
      return NextResponse.json({
        success: true,
        response: `The action "${intent.action}" is not available right now. ${generateHelpMessage()}`,
        action: null,
      });
    }

    // Check for missing required params
    if (
      (intent.action === 'unbond' || intent.action === 'withdraw_unbonded') &&
      !intent.params.memberAccount
    ) {
      return NextResponse.json({
        success: true,
        response: 'Please connect your wallet first so I can use your account address for this operation.',
        action: intent.action,
        requiresWallet: true,
      });
    }

    // Execute the tool
    const result = await tool.invoke(intent.params, agent);

    return NextResponse.json({
      success: true,
      response: typeof result === 'string' ? result : JSON.stringify(result, null, 2),
      action: intent.action,
      params: intent.params,
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      {
        success: false,
        response: `Sorry, I encountered an error: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again or check your configuration.`,
      },
      { status: 500 }
    );
  }
}
