const fs = require('fs-extra');
const path = require('path');

class Database {
  constructor() {
    this.dataDir = './data';
    this.ensureDataDirectory();
  }

  ensureDataDirectory() {
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
  }

  async readFile(filename) {
    const filePath = path.join(this.dataDir, filename);
    try {
      if (fs.existsSync(filePath)) {
        const data = await fs.readFile(filePath, 'utf8');
        return JSON.parse(data);
      }
      return this.getDefaultData(filename);
    } catch (error) {
      console.error(`Error reading ${filename}:`, error);
      return this.getDefaultData(filename);
    }
  }

  async writeFile(filename, data) {
    const filePath = path.join(this.dataDir, filename);
    try {
      await fs.writeFile(filePath, JSON.stringify(data, null, 2));
      return true;
    } catch (error) {
      console.error(`Error writing ${filename}:`, error);
      return false;
    }
  }

  getDefaultData(filename) {
    switch (filename) {
      case 'database.json':
        return {
          users: {},
          settings: {
            riskManagement: [
              "Never risk more than 2% of total capital per trade",
              "Set stop-loss at 10% below entry price",
              "Take profits at 50% gain or higher",
              "Diversify across multiple tokens",
              "Never FOMO into pumps"
            ],
            tradePlan: [
              "Research token fundamentals before buying",
              "Check RugCheck score and holder distribution",
              "Set clear entry and exit points",
              "Document reasoning for each trade",
              "Review and learn from losses"
            ]
          },
          globalStats: {
            totalTrades: 0,
            totalWins: 0,
            totalLosses: 0,
            totalPnL: 0,
            totalSOLGained: 0,
            totalSOLLost: 0,
            winRate: 0
          }
        };
      case 'wallets.json':
        return {};
      case 'trades.json':
        return [];
      case 'statistics.json':
        return {
          daily: {},
          monthly: {},
          yearly: {},
          lastUpdated: new Date().toISOString()
        };
      default:
        return {};
    }
  }

  // User management
  async getUser(userId) {
    const db = await this.readFile('database.json');
    if (!db.users[userId]) {
      db.users[userId] = {
        id: userId,
        points: 0,
        rank: 'Starter',
        totalTrades: 0,
        totalWins: 0,
        totalLosses: 0,
        totalPnL: 0,
        totalSOLGained: 0,
        totalSOLLost: 0,
        winRate: 0,
        activeTrades: [],
        wallets: [],
        createdAt: new Date().toISOString()
      };
      await this.writeFile('database.json', db);
    }
    return db.users[userId];
  }

  async updateUser(userId, userData) {
    const db = await this.readFile('database.json');
    db.users[userId] = { ...db.users[userId], ...userData };
    return await this.writeFile('database.json', db);
  }

  // Wallet management
  async getWallets(userId) {
    const wallets = await this.readFile('wallets.json');
    return wallets[userId] || [];
  }

  async addWallet(userId, walletData) {
    const wallets = await this.readFile('wallets.json');
    if (!wallets[userId]) wallets[userId] = [];
    
    const wallet = {
      id: Date.now().toString(),
      name: walletData.name,
      address: walletData.address,
      balance: walletData.balance || 0,
      winRate: 0,
      totalTrades: 0,
      totalWins: 0,
      totalLosses: 0,
      totalPnL: 0,
      depositLog: [],
      paycheckLog: [],
      createdAt: new Date().toISOString()
    };
    
    wallets[userId].push(wallet);
    await this.writeFile('wallets.json', wallets);
    return wallet;
  }

  async updateWallet(userId, walletId, walletData) {
    const wallets = await this.readFile('wallets.json');
    if (wallets[userId]) {
      const walletIndex = wallets[userId].findIndex(w => w.id === walletId);
      if (walletIndex !== -1) {
        wallets[userId][walletIndex] = { ...wallets[userId][walletIndex], ...walletData };
        await this.writeFile('wallets.json', wallets);
        return wallets[userId][walletIndex];
      }
    }
    return null;
  }

  // Trade management
  async getTrades(userId) {
    const trades = await this.readFile('trades.json');
    return trades.filter(trade => trade.userId === userId);
  }

  async addTrade(tradeData) {
    const trades = await this.readFile('trades.json');
    const trade = {
      id: Date.now().toString(),
      userId: tradeData.userId,
      walletId: tradeData.walletId,
      tokenAddress: tradeData.tokenAddress,
      tokenSymbol: tradeData.tokenSymbol,
      tokenName: tradeData.tokenName,
      action: tradeData.action, // 'buy' or 'sell'
      amount: tradeData.amount,
      price: tradeData.price,
      solAmount: tradeData.solAmount,
      pnl: tradeData.pnl || 0,
      pnlPercent: tradeData.pnlPercent || 0,
      status: tradeData.status || 'active', // 'active', 'completed', 'cancelled'
      entryPrice: tradeData.entryPrice,
      exitPrice: tradeData.exitPrice,
      stopLoss: tradeData.stopLoss,
      takeProfit: tradeData.takeProfit,
      notes: tradeData.notes || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    trades.push(trade);
    await this.writeFile('trades.json', trades);
    return trade;
  }

  async updateTrade(tradeId, tradeData) {
    const trades = await this.readFile('trades.json');
    const tradeIndex = trades.findIndex(t => t.id === tradeId);
    if (tradeIndex !== -1) {
      trades[tradeIndex] = { ...trades[tradeIndex], ...tradeData, updatedAt: new Date().toISOString() };
      await this.writeFile('trades.json', trades);
      return trades[tradeIndex];
    }
    return null;
  }

  // Statistics management
  async updateStatistics(userId, tradeData) {
    const stats = await this.readFile('statistics.json');
    const today = new Date().toISOString().split('T')[0];
    const month = new Date().toISOString().substring(0, 7);
    const year = new Date().getFullYear().toString();

    // Initialize if not exists
    if (!stats.daily[today]) stats.daily[today] = { wins: 0, losses: 0, pnl: 0, trades: 0 };
    if (!stats.monthly[month]) stats.monthly[month] = { wins: 0, losses: 0, pnl: 0, trades: 0 };
    if (!stats.yearly[year]) stats.yearly[year] = { wins: 0, losses: 0, pnl: 0, trades: 0 };

    // Update statistics
    if (tradeData.pnl > 0) {
      stats.daily[today].wins++;
      stats.monthly[month].wins++;
      stats.yearly[year].wins++;
    } else if (tradeData.pnl < 0) {
      stats.daily[today].losses++;
      stats.monthly[month].losses++;
      stats.yearly[year].losses++;
    }

    stats.daily[today].pnl += tradeData.pnl;
    stats.monthly[month].pnl += tradeData.pnl;
    stats.yearly[year].pnl += tradeData.pnl;
    stats.daily[today].trades++;
    stats.monthly[month].trades++;
    stats.yearly[year].trades++;

    stats.lastUpdated = new Date().toISOString();
    await this.writeFile('statistics.json', stats);
  }

  // Points and ranking system
  calculatePoints(pnlPercent) {
    const basePoints = 100; // Points for starting a trade
    const pnlPoints = Math.round(pnlPercent); // 1:1 ratio for P&L percentage
    return Math.max(0, basePoints + pnlPoints); // Minimum 0 points
  }

  getRank(points) {
    const ranks = [
      { name: 'Starter', min: 0 },
      { name: 'Bronze', min: 100 },
      { name: 'Silver', min: 500 },
      { name: 'Gold', min: 1500 },
      { name: 'Platinum', min: 2500 },
      { name: 'Diamond', min: 4000 },
      { name: 'Legendary', min: 6000 },
      { name: 'Elite', min: 8500 },
      { name: 'Master', min: 11000 },
      { name: 'Grandmaster', min: 15000 },
      { name: 'Hero', min: 20000 },
      { name: 'Champion', min: 25000 },
      { name: 'Mythic', min: 30000 },
      { name: 'Epic', min: 40000 },
      { name: 'Immortal', min: 50000 },
      { name: 'Supreme', min: 65000 },
      { name: 'Overlord', min: 100000 },
      { name: 'Apex', min: 150000 },
      { name: 'Visionary', min: 300000 },
      { name: 'Conqueror', min: 500000 }
    ];

    for (let i = ranks.length - 1; i >= 0; i--) {
      if (points >= ranks[i].min) {
        return {
          name: ranks[i].name,
          points: points,
          nextRank: i < ranks.length - 1 ? ranks[i + 1] : null,
          progress: i < ranks.length - 1 ? 
            ((points - ranks[i].min) / (ranks[i + 1].min - ranks[i].min) * 100).toFixed(1) : 100
        };
      }
    }
    return { name: 'Starter', points: points, nextRank: ranks[1], progress: 0 };
  }
}

module.exports = Database;
