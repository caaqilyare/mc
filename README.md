# 🚀 MemeCoin Trading Bot

<div align="center">

![Bot Status](https://img.shields.io/badge/Status-Active-brightgreen)
![Node.js](https://img.shields.io/badge/Node.js-18+-green)
![Telegram](https://img.shields.io/badge/Telegram-Bot-blue)
![License](https://img.shields.io/badge/License-MIT-yellow)

**A powerful Telegram bot for simulated meme coin trading with real-time data, ranking system, and admin controls**

[Features](#-features) • [Installation](#-installation) • [Usage](#-usage) • [Commands](#-commands) • [Screenshots](#-screenshots)

**Author:** [Munasar Abuukar](https://github.com/caaqilyare) • **Contact:** [@OxDevHub](https://t.me/OxDevHub)

</div>

---

## 🎯 Overview

The MemeCoin Trading Bot is an advanced Telegram bot that simulates meme coin trading with real-time market data, comprehensive analytics, and a gamified ranking system. Perfect for learning trading strategies, tracking performance, and competing with friends!

### ✨ Key Highlights

- 🔥 **Real-time Trading** - Live market data from RugCheck API
- 🏆 **Gamified Ranking** - 20+ ranks from Starter to Conqueror
- 📊 **Advanced Analytics** - P&L tracking, market cap analysis
- 🛡️ **Admin Security** - User management and access control
- 🎮 **Interactive UI** - Clickable buttons and beautiful ASCII art
- 💾 **Persistent Data** - JSON-based database for all data

---

## 🚀 Features

### 🎮 **Trading System**
- **One-Click Trading** - Buy/sell tokens instantly
- **Real-time P&L** - Live profit/loss tracking
- **Market Cap Analysis** - Current vs entry market cap
- **Token Analysis** - RugCheck integration for risk assessment
- **Quick Actions** - Instant sell commands

### 🏆 **Ranking & Points**
- **20+ Ranks** - From Starter to Conqueror
- **Point System** - Earn points for trades and P&L
- **Visual Progress** - Progress bars and rank tracking
- **First-time Bonus** - 1500 points for new users
- **P&L Bonuses** - Extra points for profitable trades

### 📊 **Analytics & Tracking**
- **Active Trades** - Real-time position monitoring
- **Trading History** - Complete trade log
- **Dashboard** - Points gained/lost, win rate
- **Statistics** - Daily/monthly/yearly breakdowns
- **Refresh Data** - Get latest market information

### 🛡️ **Admin Features**
- **User Management** - Approve/deny access requests
- **Auto-Request System** - New users automatically added
- **Access Control** - Secure bot with permission system
- **Request Database** - Persistent request tracking
- **Admin Panel** - Complete user management interface

### 🎨 **User Experience**
- **Cool Design** - ASCII art and professional formatting
- **Interactive Buttons** - Clickable inline keyboards
- **Real-time Updates** - Live data refresh
- **Mobile Friendly** - Optimized for Telegram mobile
- **Error Handling** - Graceful fallbacks and error messages

---

## 📦 Installation

### Prerequisites
- Node.js 18+ 
- Telegram Bot Token
- RugCheck API access

### Quick Setup

1. **Clone the repository**
```bash
git clone https://github.com/caaqilyare/mc.git
cd mc
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure the bot**
```bash
# Copy the example config
cp config.example.js config.js

# Edit config.js with your settings
nano config.js
```

4. **Set up your bot token**
```javascript
// config.js
module.exports = {
  TELEGRAM_BOT_TOKEN: 'YOUR_BOT_TOKEN_HERE',
  RUGCHECK_API_URL: 'https://api.rugcheck.xyz/v1/tokens',
  ADMIN_USER_ID: 123456789, // Your Telegram user ID
  DATABASE_PATH: './data/'
};
```

5. **Create data directory**
```bash
mkdir data
```

6. **Start the bot**
```bash
# Development mode with auto-restart
npm run dev

# Or production mode
node bot.js
```

---

## 🎮 Usage

### Getting Started

1. **Start the bot** - Send `/start` to begin
2. **Request access** - If not authorized, request access from admin
3. **Start trading** - Use `/starttrade` to find tokens
4. **Track performance** - Monitor your trades and ranking

### First Time Setup

1. **Admin setup** - Configure your user ID in `config.js`
2. **Start bot** - Run `node bot.js`
3. **Test access** - Use `/start` command
4. **Manage users** - Use `/adminpanel` for user management

---

## 📱 Commands

### 🎯 **Main Commands**
| Command | Description |
|---------|-------------|
| `/start` | Start the bot and get welcome message |
| `/menu` | Show main menu with all options |
| `/listtokens` | View active trades with real-time data |
| `/history` | View trading history |
| `/ranks` | Show ranking system and progress |
| `/check <address>` | Analyze a token before trading |

### 🛡️ **Admin Commands**
| Command | Description |
|---------|-------------|
| `/adminpanel` | Open admin management panel |
| `/viewrequests` | View all access requests |
| `/allow <user_id>` | Approve user access |
| `/ban <user_id>` | Ban user from bot |
| `/unban <user_id>` | Unban user |

### 🔄 **Trading Commands**
| Command | Description |
|---------|-------------|
| `/starttrade` | Start new trade flow |
| `/sell <address>` | Quick sell a position |
| `/refresh` | Refresh current data |

---

## 🏆 Ranking System

### **Rank Tiers** (20+ Ranks)

| Rank | Points Required | Emoji | Description |
|------|----------------|-------|-------------|
| Starter | 0 | 🔰 | New to trading |
| Bronze | 100 | 🥉 | Learning the basics |
| Silver | 500 | 🥈 | Getting comfortable |
| Gold | 1,500 | 🏅 | **Default for new users** |
| Platinum | 2,500 | 💫 | Consistent trader |
| Diamond | 4,000 | 💎 | Advanced strategies |
| Legendary | 6,000 | 🌟 | Market expert |
| Elite | 8,500 | ⚡ | Trading master |
| Master | 11,000 | 🎯 | Elite performer |
| Grandmaster | 15,000 | 👑 | Trading legend |
| Hero | 20,000 | 🦸 | Market hero |
| Champion | 25,000 | 🏆 | Trading champion |
| Mythic | 30,000 | 🔮 | Mythical trader |
| Epic | 40,000 | ⭐ | Epic performance |
| Immortal | 50,000 | 🌠 | Immortal trader |
| Supreme | 65,000 | 🎭 | Supreme master |
| Overlord | 100,000 | 👾 | Market overlord |
| Apex | 150,000 | 🌌 | Apex predator |
| Visionary | 300,000 | 🌈 | Visionary trader |
| Conqueror | 500,000 | 🏰 | Ultimate conqueror |

### **Point System**
- **Buying tokens**: -100 points (cost to invest)
- **Selling tokens**: +100 points + P&L bonus
- **P&L Bonus**: Percentage of profit/loss as bonus points
- **First-time bonus**: 1500 points (Gold rank)

---

## 🎨 Screenshots

### **Main Menu**
```
╔══════════════════════════════════════╗
║  🎮 MEME COIN TRADING BOT 🎮        ║
╚══════════════════════════════════════╝

👤 User: @username
🏆 Rank: Gold 🏅 (1,500 points)
📊 Progress: 10.0% to next rank

[📊 Dashboard] [🔄 Active Trades] [📈 History]
[🏆 Ranks] [🔍 Check Token] [⚙️ Settings]
```

### **Active Trades**
```
╔══════════════════════════════════════╗
║  🔄 ACTIVE TRADES 🔄                ║
╚══════════════════════════════════════╝

┌─────────────────────────────────────┐
│  1. 🟢 SURVIVOR                    │
├─────────────────────────────────────┤
│  📊 Action: BUY                    │
│  🪙 Amount: 16209.753130 tokens    │
│  📊 Entry Market Cap: $1,000,000   │
│  📊 Current Market Cap: $1,200,000 │
│  🟢 P&L: +$200.00 (+20.0%)         │
│  💰 Value: $1,200.00               │
│  🕐 Started: Dec 18, 15:30         │
└─────────────────────────────────────┘

[💸 SELL SURVIVOR]
[🔄 Refresh Data] [🔙 Back to Menu]
```

### **Token Analysis**
```
╔══════════════════════════════════════╗
║  🔍 TOKEN ANALYSIS 🔍               ║
╚══════════════════════════════════════╝

🪙 SURVIVOR (SURV)
💰 Price: $0.00006169
📊 Market Cap: $61,691.25
🪙 Supply: 1,000,000,000
👥 Holders: 1,234
💧 Liquidity: $12,345.67

⚠️ Risk Assessment:
• RugCheck Score: 5501/10 🟢
• Risk Level: LOW
• Rugged: ✅ NO
• Mint Authority: ✅ NO

[🛒 BUY] [❌ CANCEL]
```

---

## 🛠️ Configuration

### **Environment Variables**
```javascript
// config.js
module.exports = {
  TELEGRAM_BOT_TOKEN: 'your_bot_token_here',
  RUGCHECK_API_URL: 'https://api.rugcheck.xyz/v1/tokens',
  ADMIN_USER_ID: 123456789,
  DATABASE_PATH: './data/'
};
```

### **Database Structure**
```
data/
├── database.json      # User data and settings
├── trades.json        # Trading history
├── wallets.json       # Wallet information
├── statistics.json    # Analytics data
└── requests.json      # Access requests
```

---

## 🔧 Development

### **Project Structure**
```
meme-coin-trading-bot/
├── bot.js              # Main bot logic
├── database.js         # Database management
├── rugcheck.js         # API integration
├── config.js           # Configuration
├── package.json        # Dependencies
├── data/               # Database files
└── README.md           # This file
```

### **Key Dependencies**
- `node-telegram-bot-api` - Telegram Bot API
- `moment` - Date/time handling
- `fs/promises` - File system operations

### **Running in Development**
```bash
# Install nodemon for auto-restart
npm install -g nodemon

# Run in development mode
npm run dev
```

---

## 🚨 Security Features

### **Access Control**
- **Admin-only bot** - Only authorized users can access
- **Auto-request system** - New users automatically added to queue
- **Permission checks** - All commands and callbacks protected
- **User management** - Approve/deny/ban users

### **Data Protection**
- **Local storage** - All data stored locally
- **No external APIs** - Except RugCheck for token data
- **Secure config** - Bot token and admin ID protected
- **Error handling** - Graceful fallbacks for API failures

---

## 🤝 Contributing

We welcome contributions! Here's how you can help:

1. **Fork the repository** - [Fork on GitHub](https://github.com/caaqilyare/mc/fork)
2. **Create a feature branch** (`git checkout -b feature/amazing-feature`)
3. **Commit your changes** (`git commit -m 'Add amazing feature'`)
4. **Push to the branch** (`git push origin feature/amazing-feature`)
5. **Open a Pull Request** - [Create PR](https://github.com/caaqilyare/mc/compare)

### **Development Guidelines**
- Follow existing code style
- Add comments for complex logic
- Test all new features
- Update documentation

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- **RugCheck API** - For token analysis and risk assessment
- **Telegram Bot API** - For the bot platform
- **Node.js Community** - For the amazing ecosystem
- **Contributors** - Thanks to all who contribute!
- **Munasar Abuukar** - Project creator and maintainer

---

## 📞 Support

### **Getting Help**
- 📖 Check this README for common issues
- 🐛 Report bugs via [GitHub Issues](https://github.com/caaqilyare/mc/issues)
- 💡 Suggest features via [GitHub Discussions](https://github.com/caaqilyare/mc/discussions)
- 📧 Contact [@OxDevHub](https://t.me/OxDevHub) for support
- 🔧 Contact admin for access issues

### **Common Issues**
- **Bot not responding** - Check bot token and internet connection
- **Access denied** - Request access from admin
- **API errors** - RugCheck API might be down
- **Database errors** - Check file permissions

---

<div align="center">

**Made with ❤️ for the trading community**

[⭐ Star this repo](https://github.com/caaqilyare/mc) • [🐛 Report Bug](https://github.com/caaqilyare/mc/issues) • [💡 Request Feature](https://github.com/caaqilyare/mc/discussions) • [📧 Contact @OxDevHub](https://t.me/OxDevHub)

</div>