// Types for Polkadot Staking Agent

export interface PoolInfo {
  id: number;
  name: string;
  state: 'Open' | 'Blocked' | 'Destroying';
  memberCounter: string;
  points: string;
  roles: {
    depositor: string;
    root: string | null;
    nominator: string | null;
    bouncer: string | null;
  };
}

export interface StakingAction {
  name: string;
  label: string;
  description: string;
  requiresPoolId?: boolean;
  requiresAmount?: boolean;
  requiresBondType?: boolean;
}

export interface ToolResult {
  success: boolean;
  result?: string;
  error?: string;
  data?: unknown;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: Date;
  action?: string;
}

export interface ChatApiResponse {
  success: boolean;
  response: string;
  action: string | null;
  params?: Record<string, unknown>;
  requiresWallet?: boolean;
}

export interface AgentApiResponse {
  status: string;
  availableActions: Array<{
    name: string;
    description: string;
  }>;
}

// Staking constants
export const STAKING_ACTIONS: StakingAction[] = [
  {
    name: 'get_pool_info',
    label: 'Get Pool Info',
    description: 'View details about a nomination pool',
    requiresPoolId: true,
  },
  {
    name: 'join_pool',
    label: 'Join Pool',
    description: 'Join a nomination pool with your tokens',
    requiresPoolId: true,
    requiresAmount: true,
  },
  {
    name: 'bond_extra',
    label: 'Bond Extra',
    description: 'Add more tokens to your stake',
    requiresAmount: true,
    requiresBondType: true,
  },
  {
    name: 'unbond',
    label: 'Unbond',
    description: 'Start unbonding tokens (28 day cooldown)',
    requiresAmount: true,
  },
  {
    name: 'withdraw_unbonded',
    label: 'Withdraw Unbonded',
    description: 'Withdraw tokens after cooldown',
  },
  {
    name: 'claim_rewards',
    label: 'Claim Rewards',
    description: 'Claim your staking rewards',
  },
];

// Planck conversion helpers
export const DOT_DECIMALS = 10;
export const KSM_DECIMALS = 12;
export const WND_DECIMALS = 12;

export function dotToPlanck(amount: number | string): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return BigInt(Math.floor(num * Math.pow(10, DOT_DECIMALS))).toString();
}

export function planckToDot(planck: string | bigint): string {
  const num = typeof planck === 'string' ? BigInt(planck) : planck;
  return (Number(num) / Math.pow(10, DOT_DECIMALS)).toFixed(4);
}

export function ksmToPlanck(amount: number | string): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return BigInt(Math.floor(num * Math.pow(10, KSM_DECIMALS))).toString();
}

export function planckToKsm(planck: string | bigint): string {
  const num = typeof planck === 'string' ? BigInt(planck) : planck;
  return (Number(num) / Math.pow(10, KSM_DECIMALS)).toFixed(4);
}
