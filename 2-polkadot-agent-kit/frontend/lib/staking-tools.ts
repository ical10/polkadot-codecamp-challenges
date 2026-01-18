import { z } from 'zod';
import { createAction, createSuccessResponse, createErrorResponse, type ToolConfig } from '@polkadot-agent-kit/llm';
import type { PolkadotAgentKit } from '@polkadot-agent-kit/sdk';

/**
 * Nomination Pool Staking Tools for Polkadot Agent Kit
 *
 * This module implements the 6 required tool calls for the nomination staking challenge:
 * 1. join_pool - Join a nomination pool
 * 2. bond_extra - Bond additional tokens to the pool
 * 3. unbond - Unbond tokens from the pool
 * 4. withdraw_unbonded - Withdraw unbonded tokens
 * 5. claim_rewards - Claim pending staking rewards
 * 6. get_pool_info - Get information about a nomination pool
 */

// ============ JOIN POOL TOOL ============

const joinPoolTool = {
  async invoke(args: { poolId: number; amount: string; chain: string }, agent: PolkadotAgentKit) {
    try {
      const api = agent.getApi();

      // Create the join pool extrinsic
      const tx = api.tx.nominationPools.join(args.amount, args.poolId);

      // Sign and send the transaction
      const hash = await tx.signAndSend(agent.getSigner());

      return createSuccessResponse(
        `Successfully joined nomination pool #${args.poolId} with ${args.amount} tokens. Transaction hash: ${hash.toHex()}`,
        'join_pool'
      );
    } catch (error) {
      return createErrorResponse(
        `Failed to join pool: ${error instanceof Error ? error.message : String(error)}`,
        'join_pool'
      );
    }
  }
};

const joinPoolConfig: ToolConfig = {
  name: 'join_pool',
  description: 'Join a nomination pool by bonding tokens. This allows you to participate in staking without running a validator node.',
  schema: z.object({
    poolId: z.number().describe('The ID of the nomination pool to join'),
    amount: z.string().describe('The amount of tokens to bond (in smallest unit, e.g., planck for DOT)'),
    chain: z.string().describe('The chain to operate on (e.g., polkadot, kusama, westend)')
  })
};

export const joinPoolAction = createAction(joinPoolTool, joinPoolConfig);

// ============ BOND EXTRA TOOL ============

const bondExtraTool = {
  async invoke(args: { amount: string; type: 'FreeBalance' | 'Rewards'; chain: string }, agent: PolkadotAgentKit) {
    try {
      const api = agent.getApi();

      // Create the bond extra extrinsic
      // type can be 'FreeBalance' (from account) or 'Rewards' (compound rewards)
      const bondExtra = args.type === 'Rewards'
        ? { Rewards: null }
        : { FreeBalance: args.amount };

      const tx = api.tx.nominationPools.bondExtra(bondExtra);

      const hash = await tx.signAndSend(agent.getSigner());

      return createSuccessResponse(
        `Successfully bonded extra ${args.type === 'Rewards' ? 'rewards' : args.amount + ' tokens'}. Transaction hash: ${hash.toHex()}`,
        'bond_extra'
      );
    } catch (error) {
      return createErrorResponse(
        `Failed to bond extra: ${error instanceof Error ? error.message : String(error)}`,
        'bond_extra'
      );
    }
  }
};

const bondExtraConfig: ToolConfig = {
  name: 'bond_extra',
  description: 'Bond additional tokens to your existing nomination pool stake. You can bond from your free balance or compound your rewards.',
  schema: z.object({
    amount: z.string().describe('The amount of tokens to bond (required if type is FreeBalance)'),
    type: z.enum(['FreeBalance', 'Rewards']).describe('Source of funds: FreeBalance (from account) or Rewards (compound existing rewards)'),
    chain: z.string().describe('The chain to operate on (e.g., polkadot, kusama, westend)')
  })
};

export const bondExtraAction = createAction(bondExtraTool, bondExtraConfig);

// ============ UNBOND TOOL ============

const unbondTool = {
  async invoke(args: { memberAccount: string; amount: string; chain: string }, agent: PolkadotAgentKit) {
    try {
      const api = agent.getApi();

      // Create the unbond extrinsic
      const tx = api.tx.nominationPools.unbond(args.memberAccount, args.amount);

      const hash = await tx.signAndSend(agent.getSigner());

      return createSuccessResponse(
        `Successfully initiated unbonding of ${args.amount} tokens. Transaction hash: ${hash.toHex()}. Note: Tokens will be available after the unbonding period (28 days on Polkadot).`,
        'unbond'
      );
    } catch (error) {
      return createErrorResponse(
        `Failed to unbond: ${error instanceof Error ? error.message : String(error)}`,
        'unbond'
      );
    }
  }
};

const unbondConfig: ToolConfig = {
  name: 'unbond',
  description: 'Unbond tokens from the nomination pool. After unbonding, tokens enter a cooldown period before they can be withdrawn.',
  schema: z.object({
    memberAccount: z.string().describe('The account address of the pool member (usually your own address)'),
    amount: z.string().describe('The amount of tokens to unbond (in smallest unit)'),
    chain: z.string().describe('The chain to operate on (e.g., polkadot, kusama, westend)')
  })
};

export const unbondAction = createAction(unbondTool, unbondConfig);

// ============ WITHDRAW UNBONDED TOOL ============

const withdrawUnbondedTool = {
  async invoke(args: { memberAccount: string; numSlashingSpans: number; chain: string }, agent: PolkadotAgentKit) {
    try {
      const api = agent.getApi();

      // Create the withdraw unbonded extrinsic
      const tx = api.tx.nominationPools.withdrawUnbonded(args.memberAccount, args.numSlashingSpans);

      const hash = await tx.signAndSend(agent.getSigner());

      return createSuccessResponse(
        `Successfully withdrew unbonded tokens. Transaction hash: ${hash.toHex()}`,
        'withdraw_unbonded'
      );
    } catch (error) {
      return createErrorResponse(
        `Failed to withdraw unbonded tokens: ${error instanceof Error ? error.message : String(error)}`,
        'withdraw_unbonded'
      );
    }
  }
};

const withdrawUnbondedConfig: ToolConfig = {
  name: 'withdraw_unbonded',
  description: 'Withdraw tokens that have completed the unbonding period. Only works after the cooldown period has ended.',
  schema: z.object({
    memberAccount: z.string().describe('The account address of the pool member'),
    numSlashingSpans: z.number().default(0).describe('Number of slashing spans (usually 0 for most users)'),
    chain: z.string().describe('The chain to operate on (e.g., polkadot, kusama, westend)')
  })
};

export const withdrawUnbondedAction = createAction(withdrawUnbondedTool, withdrawUnbondedConfig);

// ============ CLAIM REWARDS TOOL ============

const claimRewardsTool = {
  async invoke(args: { chain: string }, agent: PolkadotAgentKit) {
    try {
      const api = agent.getApi();

      // Create the claim payout extrinsic
      const tx = api.tx.nominationPools.claimPayout();

      const hash = await tx.signAndSend(agent.getSigner());

      return createSuccessResponse(
        `Successfully claimed staking rewards. Transaction hash: ${hash.toHex()}`,
        'claim_rewards'
      );
    } catch (error) {
      return createErrorResponse(
        `Failed to claim rewards: ${error instanceof Error ? error.message : String(error)}`,
        'claim_rewards'
      );
    }
  }
};

const claimRewardsConfig: ToolConfig = {
  name: 'claim_rewards',
  description: 'Claim pending staking rewards from your nomination pool. Rewards are transferred to your account.',
  schema: z.object({
    chain: z.string().describe('The chain to operate on (e.g., polkadot, kusama, westend)')
  })
};

export const claimRewardsAction = createAction(claimRewardsTool, claimRewardsConfig);

// ============ GET POOL INFO TOOL ============

const getPoolInfoTool = {
  async invoke(args: { poolId: number; chain: string }, agent: PolkadotAgentKit) {
    try {
      const api = agent.getApi();

      // Query pool metadata and state
      const [bondedPool, metadata, rewardPool] = await Promise.all([
        api.query.nominationPools.bondedPools(args.poolId),
        api.query.nominationPools.metadata(args.poolId),
        api.query.nominationPools.rewardPools(args.poolId)
      ]);

      if (bondedPool.isNone) {
        return createErrorResponse(
          `Pool #${args.poolId} does not exist`,
          'get_pool_info'
        );
      }

      const pool = bondedPool.unwrap();
      const metadataStr = metadata.toHuman() || 'No name';

      const poolInfo = {
        id: args.poolId,
        name: metadataStr,
        state: pool.state.toString(),
        memberCounter: pool.memberCounter.toString(),
        points: pool.points.toString(),
        roles: {
          depositor: pool.roles.depositor.toString(),
          root: pool.roles.root.isSome ? pool.roles.root.unwrap().toString() : null,
          nominator: pool.roles.nominator.isSome ? pool.roles.nominator.unwrap().toString() : null,
          bouncer: pool.roles.bouncer.isSome ? pool.roles.bouncer.unwrap().toString() : null,
        }
      };

      return createSuccessResponse(
        `Pool Info for #${args.poolId}:\n` +
        `- Name: ${poolInfo.name}\n` +
        `- State: ${poolInfo.state}\n` +
        `- Members: ${poolInfo.memberCounter}\n` +
        `- Total Points: ${poolInfo.points}\n` +
        `- Depositor: ${poolInfo.roles.depositor}`,
        'get_pool_info',
        poolInfo
      );
    } catch (error) {
      return createErrorResponse(
        `Failed to get pool info: ${error instanceof Error ? error.message : String(error)}`,
        'get_pool_info'
      );
    }
  }
};

const getPoolInfoConfig: ToolConfig = {
  name: 'get_pool_info',
  description: 'Get detailed information about a nomination pool including its state, members, and total staked amount.',
  schema: z.object({
    poolId: z.number().describe('The ID of the nomination pool to query'),
    chain: z.string().describe('The chain to query (e.g., polkadot, kusama, westend)')
  })
};

export const getPoolInfoAction = createAction(getPoolInfoTool, getPoolInfoConfig);

// ============ EXPORT ALL STAKING TOOLS ============

export const stakingTools = [
  joinPoolAction,
  bondExtraAction,
  unbondAction,
  withdrawUnbondedAction,
  claimRewardsAction,
  getPoolInfoAction
];

export function registerStakingTools(agent: PolkadotAgentKit) {
  agent.addCustomTools(stakingTools);
}
