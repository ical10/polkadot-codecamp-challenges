'use client';

import { useState } from 'react';
import { useAccounts, useChain } from '@luno-kit/react';
import { ConnectButton } from '@luno-kit/ui';

interface ToolResult {
  success: boolean;
  result?: string;
  error?: string;
}

export default function StakingDashboard() {
  const { accounts, activeAccount } = useAccounts();
  const chain = useChain();

  const [selectedAction, setSelectedAction] = useState<string>('get_pool_info');
  const [poolId, setPoolId] = useState<string>('1');
  const [amount, setAmount] = useState<string>('');
  const [bondType, setBondType] = useState<'FreeBalance' | 'Rewards'>('FreeBalance');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<ToolResult | null>(null);
  const [chatMessages, setChatMessages] = useState<Array<{ role: string; content: string }>>([]);
  const [userInput, setUserInput] = useState('');

  const actions = [
    { name: 'get_pool_info', label: 'Get Pool Info', description: 'View details about a nomination pool' },
    { name: 'join_pool', label: 'Join Pool', description: 'Join a nomination pool with your tokens' },
    { name: 'bond_extra', label: 'Bond Extra', description: 'Add more tokens to your stake' },
    { name: 'unbond', label: 'Unbond', description: 'Start unbonding tokens (28 day cooldown)' },
    { name: 'withdraw_unbonded', label: 'Withdraw Unbonded', description: 'Withdraw tokens after cooldown' },
    { name: 'claim_rewards', label: 'Claim Rewards', description: 'Claim your staking rewards' },
  ];

  const executeAction = async () => {
    if (!activeAccount) {
      setResult({ success: false, error: 'Please connect your wallet first' });
      return;
    }

    setIsLoading(true);
    setResult(null);

    try {
      const params: Record<string, unknown> = {
        chain: chain?.name?.toLowerCase() || 'westend',
      };

      switch (selectedAction) {
        case 'get_pool_info':
          params.poolId = parseInt(poolId);
          break;
        case 'join_pool':
          params.poolId = parseInt(poolId);
          params.amount = amount;
          break;
        case 'bond_extra':
          params.amount = amount;
          params.type = bondType;
          break;
        case 'unbond':
          params.memberAccount = activeAccount.address;
          params.amount = amount;
          break;
        case 'withdraw_unbonded':
          params.memberAccount = activeAccount.address;
          params.numSlashingSpans = 0;
          break;
        case 'claim_rewards':
          // No additional params needed
          break;
      }

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: selectedAction, params }),
      });

      const data = await response.json();
      setResult(data);

      // Add to chat history
      setChatMessages(prev => [
        ...prev,
        { role: 'user', content: `Execute ${selectedAction} with params: ${JSON.stringify(params)}` },
        { role: 'assistant', content: data.success ? data.result : data.error },
      ]);
    } catch (error) {
      setResult({ success: false, error: error instanceof Error ? error.message : 'An error occurred' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleChat = async () => {
    if (!userInput.trim()) return;

    const messageToSend = userInput;
    setChatMessages(prev => [...prev, { role: 'user', content: messageToSend }]);
    setUserInput('');

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: messageToSend,
          userAddress: activeAccount?.address,
          chain: chain?.name?.toLowerCase() || 'westend',
        }),
      });

      const data = await response.json();
      setChatMessages(prev => [...prev, {
        role: 'assistant',
        content: data.response || (data.success ? 'Operation completed successfully.' : `Error: ${data.error}`)
      }]);
    } catch (error) {
      setChatMessages(prev => [...prev, {
        role: 'assistant',
        content: `Error: ${error instanceof Error ? error.message : 'Something went wrong. Please try again.'}`
      }]);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-pink-900 text-white p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="flex justify-between items-center mb-8 p-4 bg-black/30 rounded-xl backdrop-blur-sm">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
              Polkadot Staking Agent
            </h1>
            <p className="text-gray-400 mt-1">AI-powered nomination pool staking</p>
          </div>
          <ConnectButton />
        </header>

        {/* Account Info Card */}
        {activeAccount && (
          <div className="mb-6 p-4 bg-black/30 rounded-xl backdrop-blur-sm border border-purple-500/20">
            <h2 className="text-lg font-semibold mb-3 text-purple-300">Connected Account</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-gray-400 text-sm">Account Name</p>
                <p className="font-medium">{activeAccount.name || 'Unnamed Account'}</p>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Address</p>
                <p className="font-mono text-sm truncate">{activeAccount.address}</p>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Connected Chain</p>
                <p className="font-medium flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  {chain?.name || 'Unknown'}
                </p>
              </div>
            </div>
            {accounts && accounts.length > 1 && (
              <div className="mt-4">
                <p className="text-gray-400 text-sm mb-2">All Accounts ({accounts.length})</p>
                <div className="flex flex-wrap gap-2">
                  {accounts.map((acc, idx) => (
                    <span
                      key={idx}
                      className={`px-3 py-1 rounded-full text-sm ${
                        acc.address === activeAccount.address
                          ? 'bg-purple-500/30 border border-purple-500'
                          : 'bg-gray-800/50 border border-gray-700'
                      }`}
                    >
                      {acc.name || `Account ${idx + 1}`}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Staking Actions Panel */}
          <div className="bg-black/30 rounded-xl backdrop-blur-sm border border-purple-500/20 p-6">
            <h2 className="text-xl font-semibold mb-4 text-purple-300">Staking Actions</h2>

            {/* Action Selector */}
            <div className="mb-4">
              <label className="block text-sm text-gray-400 mb-2">Select Action</label>
              <select
                value={selectedAction}
                onChange={(e) => setSelectedAction(e.target.value)}
                className="w-full p-3 bg-gray-800/50 border border-gray-700 rounded-lg focus:border-purple-500 focus:outline-none"
              >
                {actions.map((action) => (
                  <option key={action.name} value={action.name}>
                    {action.label} - {action.description}
                  </option>
                ))}
              </select>
            </div>

            {/* Pool ID Input */}
            {['get_pool_info', 'join_pool'].includes(selectedAction) && (
              <div className="mb-4">
                <label className="block text-sm text-gray-400 mb-2">Pool ID</label>
                <input
                  type="number"
                  value={poolId}
                  onChange={(e) => setPoolId(e.target.value)}
                  className="w-full p-3 bg-gray-800/50 border border-gray-700 rounded-lg focus:border-purple-500 focus:outline-none"
                  placeholder="Enter pool ID (e.g., 1)"
                />
              </div>
            )}

            {/* Amount Input */}
            {['join_pool', 'bond_extra', 'unbond'].includes(selectedAction) && (
              <div className="mb-4">
                <label className="block text-sm text-gray-400 mb-2">Amount (in planck)</label>
                <input
                  type="text"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full p-3 bg-gray-800/50 border border-gray-700 rounded-lg focus:border-purple-500 focus:outline-none"
                  placeholder="e.g., 10000000000 (1 DOT = 10^10 planck)"
                />
              </div>
            )}

            {/* Bond Type Selector */}
            {selectedAction === 'bond_extra' && (
              <div className="mb-4">
                <label className="block text-sm text-gray-400 mb-2">Bond From</label>
                <div className="flex gap-3">
                  <button
                    onClick={() => setBondType('FreeBalance')}
                    className={`flex-1 p-3 rounded-lg border ${
                      bondType === 'FreeBalance'
                        ? 'bg-purple-500/30 border-purple-500'
                        : 'bg-gray-800/50 border-gray-700'
                    }`}
                  >
                    Free Balance
                  </button>
                  <button
                    onClick={() => setBondType('Rewards')}
                    className={`flex-1 p-3 rounded-lg border ${
                      bondType === 'Rewards'
                        ? 'bg-purple-500/30 border-purple-500'
                        : 'bg-gray-800/50 border-gray-700'
                    }`}
                  >
                    Compound Rewards
                  </button>
                </div>
              </div>
            )}

            {/* Execute Button */}
            <button
              onClick={executeAction}
              disabled={isLoading || !activeAccount}
              className="w-full p-4 bg-gradient-to-r from-pink-500 to-purple-500 rounded-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:from-pink-600 hover:to-purple-600 transition-all"
            >
              {isLoading ? 'Processing...' : 'Execute Action'}
            </button>

            {/* Result Display */}
            {result && (
              <div className={`mt-4 p-4 rounded-lg ${result.success ? 'bg-green-500/20 border border-green-500/50' : 'bg-red-500/20 border border-red-500/50'}`}>
                <h3 className={`font-semibold mb-2 ${result.success ? 'text-green-400' : 'text-red-400'}`}>
                  {result.success ? 'Success' : 'Error'}
                </h3>
                <p className="text-sm whitespace-pre-wrap">{result.success ? result.result : result.error}</p>
              </div>
            )}
          </div>

          {/* AI Chat Interface */}
          <div className="bg-black/30 rounded-xl backdrop-blur-sm border border-purple-500/20 p-6 flex flex-col">
            <h2 className="text-xl font-semibold mb-4 text-purple-300">AI Staking Assistant</h2>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto mb-4 space-y-3 min-h-[300px] max-h-[400px]">
              {chatMessages.length === 0 && (
                <div className="text-gray-400 text-center py-8">
                  <p className="mb-2">Ask me about staking!</p>
                  <p className="text-sm">Try: &ldquo;Get pool #1 info&rdquo; or &ldquo;Join pool #1&rdquo;</p>
                </div>
              )}
              {chatMessages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-lg ${
                    msg.role === 'user'
                      ? 'bg-purple-500/20 ml-8'
                      : 'bg-gray-800/50 mr-8'
                  }`}
                >
                  <p className="text-xs text-gray-400 mb-1">
                    {msg.role === 'user' ? 'You' : 'AI Assistant'}
                  </p>
                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                </div>
              ))}
            </div>

            {/* Chat Input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleChat()}
                className="flex-1 p-3 bg-gray-800/50 border border-gray-700 rounded-lg focus:border-purple-500 focus:outline-none"
                placeholder="Ask about staking... (e.g., 'Get pool #1 info')"
              />
              <button
                onClick={handleChat}
                className="px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-500 rounded-lg font-semibold hover:from-pink-600 hover:to-purple-600 transition-all"
              >
                Send
              </button>
            </div>
          </div>
        </div>

        {/* Information Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          <div className="bg-black/30 rounded-xl backdrop-blur-sm border border-purple-500/20 p-4">
            <h3 className="font-semibold text-purple-300 mb-2">What is Nomination Pools?</h3>
            <p className="text-sm text-gray-400">
              Nomination pools allow small token holders to pool their stake together to participate in staking without running a validator node.
            </p>
          </div>
          <div className="bg-black/30 rounded-xl backdrop-blur-sm border border-purple-500/20 p-4">
            <h3 className="font-semibold text-purple-300 mb-2">Unbonding Period</h3>
            <p className="text-sm text-gray-400">
              After unbonding, tokens enter a 28-day cooldown period on Polkadot (7 days on Kusama) before they can be withdrawn.
            </p>
          </div>
          <div className="bg-black/30 rounded-xl backdrop-blur-sm border border-purple-500/20 p-4">
            <h3 className="font-semibold text-purple-300 mb-2">Rewards</h3>
            <p className="text-sm text-gray-400">
              Staking rewards are distributed automatically. You can claim them directly or compound them by bonding extra with &ldquo;Rewards&rdquo; option.
            </p>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-8 text-center text-gray-500 text-sm">
          <p>Powered by Polkadot Agent Kit &amp; LunoKit</p>
          <p className="mt-1">Challenge 2: AI-Powered Nomination Staking</p>
        </footer>
      </div>
    </div>
  );
}
