const TelegramBot = require('node-telegram-bot-api');
const Database = require('./database');
const RugCheckAPI = require('./rugcheck');
const moment = require('moment');

// Load configuration
const config = require('./config.example');

class MemeCoinTradingBot {
  constructor() {
    this.bot = new TelegramBot(config.TELEGRAM_BOT_TOKEN, { polling: true });
    this.db = new Database();
    this.rugcheck = new RugCheckAPI();
    this.userStates = new Map(); // Track user conversation states
    
    // Admin configuration
    this.adminUserId = 7735732293;
    this.allowedUsers = new Set([this.adminUserId]); // Only admin can use initially
    this.bannedUsers = new Set();
    this.pendingRequests = new Map(); // Store pending access requests
    this.pointRequests = new Map(); // Store pending point requests
    this.requestsDatabase = './data/requests.json'; // JSON database for requests
    this.pointRequestsDatabase = './data/point_requests.json'; // JSON database for point requests
    
    this.setupCommands();
    this.setupCallbacks();
    this.loadRequestsFromDatabase();
    this.loadPointRequestsFromDatabase();
  }

  // Load requests from JSON database
  async loadRequestsFromDatabase() {
    try {
      const fs = require('fs').promises;
      const data = await fs.readFile(this.requestsDatabase, 'utf8');
      const requests = JSON.parse(data);
      
      // Load pending requests
      for (const request of requests) {
        if (request.status === 'pending') {
          this.pendingRequests.set(request.userId, {
            timestamp: request.timestamp,
            message: request.message,
            status: request.status
          });
        }
      }
      
      console.log(`Loaded ${requests.length} requests from database`);
    } catch (error) {
      console.log('No existing requests database found, starting fresh');
      // Create empty requests database
      await this.saveRequestsToDatabase();
    }
  }

  // Load point requests from JSON database
  async loadPointRequestsFromDatabase() {
    try {
      const fs = require('fs').promises;
      const data = await fs.readFile(this.pointRequestsDatabase, 'utf8');
      const pointRequests = JSON.parse(data);
      
      // Load pending point requests
      for (const request of pointRequests) {
        if (request.status === 'pending') {
          this.pointRequests.set(request.userId, {
            userId: request.userId,
            amount: request.amount,
            reason: request.reason,
            timestamp: request.timestamp,
            status: request.status
          });
        }
      }
      
      console.log(`Loaded ${pointRequests.length} point requests from database`);
    } catch (error) {
      console.log('No existing point requests database found, starting fresh');
      // Create empty point requests database
      await this.savePointRequestsToDatabase();
    }
  }

  // Save requests to JSON database
  async saveRequestsToDatabase() {
    try {
      const fs = require('fs').promises;
      const requests = [];
      
      // Add pending requests
      for (const [userId, requestData] of this.pendingRequests) {
        requests.push({
          userId: userId,
          timestamp: requestData.timestamp,
          message: requestData.message,
          status: 'pending',
          createdAt: new Date(requestData.timestamp).toISOString()
        });
      }
      
      await fs.writeFile(this.requestsDatabase, JSON.stringify(requests, null, 2));
      console.log(`Saved ${requests.length} requests to database`);
    } catch (error) {
      console.error('Error saving requests to database:', error);
    }
  }

  // Save point requests to JSON database
  async savePointRequestsToDatabase() {
    try {
      const fs = require('fs').promises;
      const pointRequests = [];
      
      // Add pending point requests
      for (const [userId, requestData] of this.pointRequests) {
        pointRequests.push({
          userId: userId,
          amount: requestData.amount,
          reason: requestData.reason,
          timestamp: requestData.timestamp,
          status: 'pending',
          createdAt: new Date(requestData.timestamp).toISOString()
        });
      }
      
      await fs.writeFile(this.pointRequestsDatabase, JSON.stringify(pointRequests, null, 2));
      console.log(`Saved ${pointRequests.length} point requests to database`);
    } catch (error) {
      console.error('Error saving point requests to database:', error);
    }
  }

  // Add new request to database
  async addRequestToDatabase(userId, message) {
    const request = {
      userId: userId,
      timestamp: Date.now(),
      message: message,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    
    // Add to pending requests
    this.pendingRequests.set(userId, {
      timestamp: request.timestamp,
      message: request.message,
      status: request.status
    });
    
    // Save to database
    await this.saveRequestsToDatabase();
    
    return request;
  }

  // Update request status in database
  async updateRequestStatus(userId, status, adminUserId) {
    try {
      const fs = require('fs').promises;
      const data = await fs.readFile(this.requestsDatabase, 'utf8');
      const requests = JSON.parse(data);
      
      // Find and update the request
      const requestIndex = requests.findIndex(req => req.userId === userId && req.status === 'pending');
      if (requestIndex !== -1) {
        requests[requestIndex].status = status;
        requests[requestIndex].processedAt = new Date().toISOString();
        requests[requestIndex].processedBy = adminUserId;
        
        // Save updated requests
        await fs.writeFile(this.requestsDatabase, JSON.stringify(requests, null, 2));
        console.log(`Updated request status for user ${userId} to ${status}`);
      }
    } catch (error) {
      console.error('Error updating request status:', error);
    }
  }

  // Add new point request to database
  async addPointRequestToDatabase(userId, amount, reason) {
    const request = {
      userId: userId,
      amount: amount,
      reason: reason,
      timestamp: Date.now(),
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    
    // Add to pending point requests
    this.pointRequests.set(userId, {
      userId: userId,
      amount: amount,
      reason: reason,
      timestamp: request.timestamp,
      status: request.status
    });
    
    // Save to database
    await this.savePointRequestsToDatabase();
    
    return request;
  }

  // Update point request status in database
  async updatePointRequestStatus(userId, status, adminUserId) {
    try {
      const fs = require('fs').promises;
      const data = await fs.readFile(this.pointRequestsDatabase, 'utf8');
      const pointRequests = JSON.parse(data);
      
      // Find and update the request
      const requestIndex = pointRequests.findIndex(req => req.userId === userId && req.status === 'pending');
      if (requestIndex !== -1) {
        pointRequests[requestIndex].status = status;
        pointRequests[requestIndex].processedAt = new Date().toISOString();
        pointRequests[requestIndex].processedBy = adminUserId;
        
        // Save updated point requests
        await fs.writeFile(this.pointRequestsDatabase, JSON.stringify(pointRequests, null, 2));
        console.log(`Updated point request status for user ${userId} to ${status}`);
        
        // Remove from pending requests
        this.pointRequests.delete(userId);
      }
    } catch (error) {
      console.error('Error updating point request status:', error);
    }
  }

  // Check if user has permission to use the bot
  checkPermission(userId) {
    console.log(`Checking permission for user ${userId}`);
    console.log(`Allowed users:`, Array.from(this.allowedUsers));
    console.log(`Banned users:`, Array.from(this.bannedUsers));
    
    if (this.bannedUsers.has(userId)) {
      console.log(`User ${userId} is banned`);
      return { allowed: false, reason: 'banned' };
    }
    if (!this.allowedUsers.has(userId)) {
      console.log(`User ${userId} is not allowed`);
      return { allowed: false, reason: 'not_allowed' };
    }
    console.log(`User ${userId} is allowed`);
    return { allowed: true };
  }

  // Helper method to check permissions and send appropriate message
  async checkAndHandlePermission(chatId, userId, command = null) {
    const permission = this.checkPermission(userId);
    console.log(`Permission check for user ${userId}, command: ${command}:`, permission);
    
    if (!permission.allowed) {
      if (permission.reason === 'banned') {
        this.bot.sendMessage(chatId, '🚫 You have been banned from using this bot. Contact the admin for more information.');
        return false;
      } else if (permission.reason === 'not_allowed') {
        // Auto-add new users to request list FIRST
        if (!this.pendingRequests.has(userId)) {
          console.log(`Auto-adding new user ${userId} to request list`);
          await this.addRequestToDatabase(userId, 'Auto-request from new user');
          
          // Notify admin about new user
          const adminMessage = 
            `🔔 **New User Auto-Request**\n\n` +
            `👤 User ID: ${userId}\n` +
            `📅 Time: ${new Date().toLocaleString()}\n` +
            `📝 Message: Auto-request from new user`;

          const adminKeyboard = {
            inline_keyboard: [
              [
                { text: `✅ Approve ${userId}`, callback_data: `admin_approve_${userId}` },
                { text: `❌ Deny ${userId}`, callback_data: `admin_deny_${userId}` }
              ],
              [
                { text: '🔧 Admin Panel', callback_data: 'admin_panel' }
              ]
            ]
          };

          this.bot.sendMessage(this.adminUserId, adminMessage, {
            parse_mode: 'Markdown',
            reply_markup: adminKeyboard
          });
        }
        
        // Block all commands except request access
        if (command && command !== 'request_access') {
          console.log(`Blocking command ${command} for non-authorized user ${userId}`);
          
          // Show request status message instead of access denied
          const requestStatusMessage = 
            `🔒 **Access Required**\n\n` +
            `Your request has been automatically added to the admin queue.\n` +
            `Please wait for the admin to review and approve your access.\n\n` +
            `⏳ **Status:** Pending approval\n` +
            `👤 **Your ID:** ${userId}\n` +
            `📅 **Requested:** ${new Date().toLocaleString()}`;

          const requestKeyboard = {
            inline_keyboard: [[
              { text: '🔄 Check Status', callback_data: 'check_request_status' }
            ]]
          };
          
          console.log(`Sending request status message to user ${userId}`);
          try {
            await this.bot.sendMessage(chatId, requestStatusMessage, { 
              parse_mode: 'Markdown',
              reply_markup: requestKeyboard
            });
            console.log(`Request status message sent successfully to user ${userId}`);
          } catch (error) {
            console.error(`Error sending request status message to user ${userId}:`, error);
          }
          return false;
        }
        
        // Show request status message for request_access command
        const requestStatusMessage = 
          `🔒 **Access Required**\n\n` +
          `Your request has been automatically added to the admin queue.\n` +
          `Please wait for the admin to review and approve your access.\n\n` +
          `⏳ **Status:** Pending approval\n` +
          `👤 **Your ID:** ${userId}\n` +
          `📅 **Requested:** ${new Date().toLocaleString()}`;

        const requestKeyboard = {
          inline_keyboard: [[
            { text: '🔄 Check Status', callback_data: 'check_request_status' }
          ]]
        };
        
        console.log(`Sending request status message to user ${userId}`);
        try {
          await this.bot.sendMessage(chatId, requestStatusMessage, { 
            parse_mode: 'Markdown',
            reply_markup: requestKeyboard
          });
          console.log(`Request status message sent successfully to user ${userId}`);
        } catch (error) {
          console.error(`Error sending request status message to user ${userId}:`, error);
        }
        return false;
      }
    }
    return true;
  }

  // Admin commands for user management
  async handleAdminCommand(chatId, userId, command, args) {
    if (userId !== this.adminUserId) {
      this.bot.sendMessage(chatId, '❌ You are not authorized to use admin commands.');
      return;
    }

    switch (command) {
      case 'allow':
        if (args.length === 0) {
          this.bot.sendMessage(chatId, 'Usage: /admin allow <user_id>');
          return;
        }
        const allowUserId = parseInt(args[0]);
        if (isNaN(allowUserId)) {
          this.bot.sendMessage(chatId, '❌ Invalid user ID. Please provide a valid number.');
          return;
        }
        this.allowedUsers.add(allowUserId);
        this.bot.sendMessage(chatId, `✅ User ${allowUserId} has been granted access to the bot.`);
        break;

      case 'ban':
        if (args.length === 0) {
          this.bot.sendMessage(chatId, 'Usage: /admin ban <user_id>');
          return;
        }
        const banUserId = parseInt(args[0]);
        if (isNaN(banUserId)) {
          this.bot.sendMessage(chatId, '❌ Invalid user ID. Please provide a valid number.');
          return;
        }
        if (banUserId === this.adminUserId) {
          this.bot.sendMessage(chatId, '❌ Cannot ban the admin user.');
          return;
        }
        this.bannedUsers.add(banUserId);
        this.allowedUsers.delete(banUserId);
        this.bot.sendMessage(chatId, `🚫 User ${banUserId} has been banned from using the bot.`);
        break;

      case 'unban':
        if (args.length === 0) {
          this.bot.sendMessage(chatId, 'Usage: /admin unban <user_id>');
          return;
        }
        const unbanUserId = parseInt(args[0]);
        if (isNaN(unbanUserId)) {
          this.bot.sendMessage(chatId, '❌ Invalid user ID. Please provide a valid number.');
          return;
        }
        this.bannedUsers.delete(unbanUserId);
        this.bot.sendMessage(chatId, `✅ User ${unbanUserId} has been unbanned.`);
        break;

      case 'list':
        await this.showAdminPanel(chatId, userId);
        break;

      case 'requests':
        await this.showPendingRequests(chatId, userId);
        break;

      default:
        this.bot.sendMessage(chatId, 
          `🔧 **Admin Commands**\n\n` +
          `/admin allow <user_id> - Grant access to user\n` +
          `/admin ban <user_id> - Ban user from bot\n` +
          `/admin unban <user_id> - Unban user\n` +
          `/admin list - List all users\n` +
          `/admin requests - Show pending requests\n` +
          `/adminpanel - Open admin panel`
        );
    }
  }

  // Show admin panel with user management buttons
  async showAdminPanel(chatId, userId) {
    const allowedCount = this.allowedUsers.size;
    const bannedCount = this.bannedUsers.size;
    const pendingCount = this.pendingRequests.size;
    
    const adminPanel = 
      `┌─────────────────────────────────────┐\n` +
      `│  🔧 **ADMIN PANEL**                 │\n` +
      `├─────────────────────────────────────┤\n` +
      `│  👥 Allowed Users: ${allowedCount.toString().padEnd(15)} │\n` +
      `│  🚫 Banned Users: ${bannedCount.toString().padEnd(15)} │\n` +
      `│  ⏳ Pending Requests: ${pendingCount.toString().padEnd(10)} │\n` +
      `└─────────────────────────────────────┘`;

    const keyboard = {
      inline_keyboard: [
        [
          { text: '👥 List Allowed Users', callback_data: 'admin_list_allowed' },
          { text: '🚫 List Banned Users', callback_data: 'admin_list_banned' }
        ],
        [
          { text: '⏳ Pending Requests', callback_data: 'admin_pending_requests' }
        ],
        [
          { text: '🔄 Refresh', callback_data: 'admin_refresh' }
        ]
      ]
    };

    this.bot.sendMessage(chatId, adminPanel, { 
      parse_mode: 'Markdown',
      reply_markup: keyboard
    });
  }

  // Show pending access requests
  async showPendingRequests(chatId, userId) {
    if (this.pendingRequests.size === 0) {
      this.bot.sendMessage(chatId, '✅ No pending access requests.');
      return;
    }

    let message = `⏳ **Pending Access Requests** (${this.pendingRequests.size})\n\n`;
    
    for (const [requestUserId, requestData] of this.pendingRequests) {
      const timeAgo = this.getTimeAgo(requestData.timestamp);
      message += `┌─────────────────────────────────────┐\n`;
      message += `│  👤 User ID: ${requestUserId.toString().padEnd(20)} │\n`;
      message += `│  📅 Requested: ${timeAgo.padEnd(15)} │\n`;
      message += `│  📝 Message: ${(requestData.message || 'No message').substring(0, 20).padEnd(20)} │\n`;
      message += `└─────────────────────────────────────┘\n\n`;
    }

    const keyboard = {
      inline_keyboard: []
    };

    // Add approve/deny buttons for each request
    for (const [requestUserId, requestData] of this.pendingRequests) {
      keyboard.inline_keyboard.push([
        { text: `✅ Approve ${requestUserId}`, callback_data: `admin_approve_${requestUserId}` },
        { text: `❌ Deny ${requestUserId}`, callback_data: `admin_deny_${requestUserId}` }
      ]);
    }

    keyboard.inline_keyboard.push([
      { text: '🔙 Back to Admin Panel', callback_data: 'admin_panel' }
    ]);

    this.bot.sendMessage(chatId, message, { 
      parse_mode: 'Markdown',
      reply_markup: keyboard
    });
  }

  // Show allowed users list
  async showAllowedUsers(chatId, userId) {
    const allowedList = Array.from(this.allowedUsers);
    let message = `✅ **Allowed Users** (${allowedList.length})\n\n`;
    
    if (allowedList.length === 0) {
      message += 'No allowed users.';
    } else {
      for (let i = 0; i < allowedList.length; i++) {
        const user = allowedList[i];
        const isAdmin = user === this.adminUserId ? ' (Admin)' : '';
        message += `${i + 1}. ${user}${isAdmin}\n`;
      }
    }

    const keyboard = {
      inline_keyboard: [
        [
          { text: '🔙 Back to Admin Panel', callback_data: 'admin_panel' }
        ]
      ]
    };

    this.bot.sendMessage(chatId, message, { 
      parse_mode: 'Markdown',
      reply_markup: keyboard
    });
  }

  // Show banned users list
  async showBannedUsers(chatId, userId) {
    const bannedList = Array.from(this.bannedUsers);
    let message = `🚫 **Banned Users** (${bannedList.length})\n\n`;
    
    if (bannedList.length === 0) {
      message += 'No banned users.';
    } else {
      for (let i = 0; i < bannedList.length; i++) {
        const user = bannedList[i];
        message += `${i + 1}. ${user}\n`;
      }
    }

    const keyboard = {
      inline_keyboard: [
        [
          { text: '🔙 Back to Admin Panel', callback_data: 'admin_panel' }
        ]
      ]
    };

    this.bot.sendMessage(chatId, message, { 
      parse_mode: 'Markdown',
      reply_markup: keyboard
    });
  }

  // Helper method to get time ago
  getTimeAgo(timestamp) {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return 'Just now';
  }

  // Show request status for user
  async showRequestStatus(chatId, userId) {
    const permission = this.checkPermission(userId);
    
    if (permission.allowed) {
      this.bot.sendMessage(chatId, '✅ **Access Granted**\n\nYou already have access to the bot!');
      return;
    }
    
    if (this.pendingRequests.has(userId)) {
      const requestData = this.pendingRequests.get(userId);
      const timeAgo = this.getTimeAgo(requestData.timestamp);
      
      const statusMessage = 
        `⏳ **Request Status**\n\n` +
        `👤 **Your ID:** ${userId}\n` +
        `📅 **Requested:** ${timeAgo}\n` +
        `🔄 **Status:** Pending approval\n` +
        `📝 **Message:** ${requestData.message}\n\n` +
        `Please wait for the admin to review your request.`;

      const keyboard = {
        inline_keyboard: [
          [
            { text: '🔄 Refresh Status', callback_data: 'check_request_status' }
          ]
        ]
      };
      
      this.bot.sendMessage(chatId, statusMessage, { 
        parse_mode: 'Markdown',
        reply_markup: keyboard
      });
    } else {
      this.bot.sendMessage(chatId, '❌ **No Request Found**\n\nYou don\'t have a pending request. Please try using the bot again.');
    }
  }

  // Show all requests from database
  async showAllRequests(chatId, userId) {
    try {
      const fs = require('fs').promises;
      const data = await fs.readFile(this.requestsDatabase, 'utf8');
      const requests = JSON.parse(data);
      
      if (requests.length === 0) {
        this.bot.sendMessage(chatId, '📋 **All Requests**\n\nNo requests found in database.');
        return;
      }
      
      let message = `📋 **All Requests** (${requests.length})\n\n`;
      
      // Group requests by status
      const pendingRequests = requests.filter(req => req.status === 'pending');
      const approvedRequests = requests.filter(req => req.status === 'approved');
      const deniedRequests = requests.filter(req => req.status === 'denied');
      
      message += `⏳ **Pending:** ${pendingRequests.length}\n`;
      message += `✅ **Approved:** ${approvedRequests.length}\n`;
      message += `❌ **Denied:** ${deniedRequests.length}\n\n`;
      
      // Show recent requests (last 10)
      const recentRequests = requests.slice(-10).reverse();
      
      for (let i = 0; i < recentRequests.length; i++) {
        const req = recentRequests[i];
        const timeAgo = this.getTimeAgo(req.timestamp);
        const statusEmoji = req.status === 'pending' ? '⏳' : req.status === 'approved' ? '✅' : '❌';
        
        message += `┌─────────────────────────────────────┐\n`;
        message += `│  ${i + 1}. ${statusEmoji} User: ${req.userId.toString().padEnd(20)} │\n`;
        message += `│  📅 ${timeAgo.padEnd(25)} │\n`;
        message += `│  📝 ${req.message.substring(0, 25).padEnd(25)} │\n`;
        message += `│  🔄 Status: ${req.status.toUpperCase().padEnd(20)} │\n`;
        if (req.processedAt) {
          message += `│  ⚡ Processed: ${new Date(req.processedAt).toLocaleDateString().padEnd(15)} │\n`;
        }
        message += `└─────────────────────────────────────┘\n\n`;
      }
      
      const keyboard = {
        inline_keyboard: [
          [
            { text: '🔄 Refresh', callback_data: 'admin_view_requests' }
          ],
          [
            { text: '🔙 Admin Panel', callback_data: 'admin_panel' }
          ]
        ]
      };
      
      this.bot.sendMessage(chatId, message, { 
        parse_mode: 'Markdown',
        reply_markup: keyboard
      });
      
    } catch (error) {
      console.error('Error loading requests:', error);
      this.bot.sendMessage(chatId, '❌ Error loading requests from database.');
    }
  }

  // Show all point requests from database
  async showAllPointRequests(chatId, userId) {
    try {
      const fs = require('fs').promises;
      const data = await fs.readFile(this.pointRequestsDatabase, 'utf8');
      const pointRequests = JSON.parse(data);
      
      if (pointRequests.length === 0) {
        this.bot.sendMessage(chatId, '💰 **All Point Requests**\n\nNo point requests found in database.');
        return;
      }
      
      let message = `💰 **All Point Requests** (${pointRequests.length})\n\n`;
      
      // Group requests by status
      const pendingRequests = pointRequests.filter(req => req.status === 'pending');
      const approvedRequests = pointRequests.filter(req => req.status === 'approved');
      const deniedRequests = pointRequests.filter(req => req.status === 'denied');
      
      message += `⏳ **Pending:** ${pendingRequests.length}\n`;
      message += `✅ **Approved:** ${approvedRequests.length}\n`;
      message += `❌ **Denied:** ${deniedRequests.length}\n\n`;
      
      // Show recent requests (last 10)
      const recentRequests = pointRequests.slice(-10).reverse();
      
      for (let i = 0; i < recentRequests.length; i++) {
        const req = recentRequests[i];
        const timeAgo = this.getTimeAgo(req.timestamp);
        const statusEmoji = req.status === 'pending' ? '⏳' : req.status === 'approved' ? '✅' : '❌';
        
        message += `┌─────────────────────────────────────┐\n`;
        message += `│  ${i + 1}. ${statusEmoji} User: ${req.userId.toString().padEnd(20)} │\n`;
        message += `│  💎 Amount: ${req.amount.toLocaleString().padEnd(18)} points │\n`;
        message += `│  📅 ${timeAgo.padEnd(25)} │\n`;
        message += `│  📝 ${req.reason.substring(0, 25).padEnd(25)} │\n`;
        message += `│  🔄 Status: ${req.status.toUpperCase().padEnd(20)} │\n`;
        if (req.processedAt) {
          message += `│  ⚡ Processed: ${new Date(req.processedAt).toLocaleDateString().padEnd(15)} │\n`;
        }
        message += `└─────────────────────────────────────┘\n\n`;
      }
      
      const keyboard = {
        inline_keyboard: [
          [
            { text: '🔄 Refresh', callback_data: 'admin_view_point_requests' }
          ],
          [
            { text: '🔙 Admin Panel', callback_data: 'admin_panel' }
          ]
        ]
      };
      
      this.bot.sendMessage(chatId, message, { 
        parse_mode: 'Markdown',
        reply_markup: keyboard
      });
      
    } catch (error) {
      console.error('Error loading point requests:', error);
      this.bot.sendMessage(chatId, '❌ Error loading point requests from database.');
    }
  }

  // Handle access request
  async handleAccessRequest(callbackQueryId, userId, chatId) {
    console.log(`handleAccessRequest called for user ${userId}, chatId ${chatId}`);
    
    if (this.pendingRequests.has(userId)) {
      console.log(`User ${userId} already has pending request`);
      this.bot.answerCallbackQuery(callbackQueryId, { text: 'You already have a pending request. Please wait for admin approval.' });
      return;
    }

    // Add request to database
    const request = await this.addRequestToDatabase(userId, 'Access request via button');
    console.log(`Request added to database for user ${userId}:`, request);

    // Notify admin
    const adminMessage = 
      `🔔 **New Access Request**\n\n` +
      `👤 User ID: ${userId}\n` +
      `📅 Time: ${new Date().toLocaleString()}\n` +
      `📝 Message: Access request via button`;

    const adminKeyboard = {
      inline_keyboard: [
        [
          { text: `✅ Approve ${userId}`, callback_data: `admin_approve_${userId}` },
          { text: `❌ Deny ${userId}`, callback_data: `admin_deny_${userId}` }
        ],
        [
          { text: '🔧 Admin Panel', callback_data: 'admin_panel' }
        ]
      ]
    };

    this.bot.sendMessage(this.adminUserId, adminMessage, {
      parse_mode: 'Markdown',
      reply_markup: adminKeyboard
    });

    this.bot.answerCallbackQuery(callbackQueryId, { text: 'Request sent to admin' });
    this.bot.sendMessage(chatId, '✅ Your access request has been sent to the admin. You will be notified when it\'s reviewed.');
  }

  // Handle approve request
  async handleApproveRequest(chatId, userId, requestUserId) {
    if (userId !== this.adminUserId) {
      this.bot.answerCallbackQuery(chatId, { text: 'Unauthorized' });
      return;
    }

    // Remove from pending requests
    this.pendingRequests.delete(requestUserId);
    
    // Add to allowed users
    this.allowedUsers.add(requestUserId);
    
    // Update request status in database
    await this.updateRequestStatus(requestUserId, 'approved', userId);

    // Notify the user
    this.bot.sendMessage(requestUserId, 
      '🎉 **Access Granted!**\n\n' +
      'Your access request has been approved. You can now use the bot!\n\n' +
      'Use /start to begin your trading journey!'
    );

    // Notify admin
    this.bot.answerCallbackQuery(chatId, { text: `Approved user ${requestUserId}` });
    this.bot.sendMessage(chatId, `✅ User ${requestUserId} has been granted access.`);

    // Refresh admin panel
    await this.showAdminPanel(chatId, userId);
  }

  // Handle deny request
  async handleDenyRequest(chatId, userId, requestUserId) {
    if (userId !== this.adminUserId) {
      this.bot.answerCallbackQuery(chatId, { text: 'Unauthorized' });
      return;
    }

    // Remove from pending requests
    this.pendingRequests.delete(requestUserId);
    
    // Update request status in database
    await this.updateRequestStatus(requestUserId, 'denied', userId);

    // Notify the user
    this.bot.sendMessage(requestUserId, 
      '❌ **Access Denied**\n\n' +
      'Your access request has been denied. Contact the admin for more information.'
    );

    // Notify admin
    this.bot.answerCallbackQuery(chatId, { text: `Denied user ${requestUserId}` });
    this.bot.sendMessage(chatId, `❌ User ${requestUserId} has been denied access.`);

    // Refresh admin panel
    await this.showAdminPanel(chatId, userId);
  }

  // Handle approve point request
  async handleApprovePointRequest(chatId, userId, requestUserId) {
    if (userId !== this.adminUserId) {
      this.bot.answerCallbackQuery(chatId, { text: 'Unauthorized' });
      return;
    }

    // Get the point request details
    const pointRequest = this.pointRequests.get(requestUserId);
    if (!pointRequest) {
      this.bot.answerCallbackQuery(chatId, { text: 'Point request not found' });
      return;
    }

    // Add points to user
    const user = await this.db.getUser(requestUserId);
    const newPoints = user.points + pointRequest.amount;
    const newRank = this.db.getRank(newPoints);
    await this.db.updateUser(requestUserId, { points: newPoints, rank: newRank.name });

    // Remove from pending point requests
    this.pointRequests.delete(requestUserId);
    
    // Update request status in database
    await this.updatePointRequestStatus(requestUserId, 'approved', userId);

    // Notify the user
    this.bot.sendMessage(requestUserId, 
      `🎉 **Points Added!**\n\n` +
      `💎 Amount: ${pointRequest.amount.toLocaleString()} points\n` +
      `📊 New Total: ${newPoints.toLocaleString()} points\n` +
      `🏆 New Rank: ${newRank.name}\n\n` +
      `Happy trading! 🚀`
    );

    // Notify admin
    this.bot.answerCallbackQuery(chatId, { text: `Approved ${pointRequest.amount} points for user ${requestUserId}` });
    this.bot.sendMessage(chatId, `✅ Added ${pointRequest.amount.toLocaleString()} points to user ${requestUserId}.`);

    // Refresh admin panel
    await this.showAdminPanel(chatId, userId);
  }

  // Handle deny point request
  async handleDenyPointRequest(chatId, userId, requestUserId) {
    if (userId !== this.adminUserId) {
      this.bot.answerCallbackQuery(chatId, { text: 'Unauthorized' });
      return;
    }

    // Get the point request details
    const pointRequest = this.pointRequests.get(requestUserId);
    if (!pointRequest) {
      this.bot.answerCallbackQuery(chatId, { text: 'Point request not found' });
      return;
    }

    // Remove from pending point requests
    this.pointRequests.delete(requestUserId);
    
    // Update request status in database
    await this.updatePointRequestStatus(requestUserId, 'denied', userId);

    // Notify the user
    this.bot.sendMessage(requestUserId, 
      `❌ **Point Request Denied**\n\n` +
      `💎 Requested: ${pointRequest.amount.toLocaleString()} points\n` +
      `📝 Reason: ${pointRequest.reason}\n\n` +
      `Your point request has been denied. Contact the admin for more information.`
    );

    // Notify admin
    this.bot.answerCallbackQuery(chatId, { text: `Denied point request for user ${requestUserId}` });
    this.bot.sendMessage(chatId, `❌ Denied ${pointRequest.amount.toLocaleString()} points request for user ${requestUserId}.`);

    // Refresh admin panel
    await this.showAdminPanel(chatId, userId);
  }

  setupCommands() {
    // Admin command
    this.bot.onText(/\/admin (.+)/, async (msg, match) => {
      const chatId = msg.chat.id;
      const userId = msg.from.id;
      const args = match[1].split(' ');
      const command = args[0];
      const commandArgs = args.slice(1);
      await this.handleAdminCommand(chatId, userId, command, commandArgs);
    });

    // Admin panel command
    this.bot.onText(/\/adminpanel/, async (msg) => {
      const chatId = msg.chat.id;
      const userId = msg.from.id;
      if (userId !== this.adminUserId) {
        this.bot.sendMessage(chatId, '❌ You are not authorized to use admin commands.');
        return;
      }
      await this.showAdminPanel(chatId, userId);
    });

    // Test request command
    this.bot.onText(/\/testrequest/, async (msg) => {
      const chatId = msg.chat.id;
      const userId = msg.from.id;
      
      const requestKeyboard = {
        inline_keyboard: [[
          { text: '🔑 Request Access', callback_data: 'request_access' }
        ]]
      };
      
      this.bot.sendMessage(chatId, 
        '🔒 **Test Request Access**\n\n' +
        'Click the button below to test the request system.',
        { 
          parse_mode: 'Markdown',
          reply_markup: requestKeyboard
        }
      );
    });

    // View all requests command (admin only)
    this.bot.onText(/\/viewrequests/, async (msg) => {
      const chatId = msg.chat.id;
      const userId = msg.from.id;
      
      if (userId !== this.adminUserId) {
        this.bot.sendMessage(chatId, '❌ You are not authorized to use this command.');
        return;
      }
      
      await this.showAllRequests(chatId, userId);
    });

    // View point requests command
    this.bot.onText(/\/viewpointrequests/, async (msg) => {
      const chatId = msg.chat.id;
      const userId = msg.from.id;
      
      if (userId !== this.adminUserId) {
        this.bot.sendMessage(chatId, '❌ You are not authorized to use this command.');
        return;
      }
      
      await this.showAllPointRequests(chatId, userId);
    });


    // Start command
    this.bot.onText(/\/start/, async (msg) => {
      const chatId = msg.chat.id;
      const userId = msg.from.id;
      
      // Check permissions
      if (!(await this.checkAndHandlePermission(chatId, userId, 'start'))) {
        return;
      }
      
      const user = await this.db.getUser(userId); // Initialize user
      
      // Give 1500 points to first-time users
      if (user.points === 0) {
        await this.db.updateUser(userId, { points: 1500, rank: 'Gold' });
      }
      
    const welcomeMessage = `╔══════════════════════════════════════╗\n` +
      `║  🎮 MEME COIN TRADING SIMULATOR 🎮  ║\n` +
      `╚══════════════════════════════════════╝\n\n` +
      `🚀 **Welcome to the Ultimate Trading Experience!**\n\n` +
      `┌─────────────────────────────────────┐\n` +
      `│  💎 **PREMIUM FEATURES** 💎        │\n` +
      `├─────────────────────────────────────┤\n` +
      `│  🔥 Real-time token analysis        │\n` +
      `│  📊 Advanced market cap tracking    │\n` +
      `│  ⚡ Instant buy/sell simulation     │\n` +
      `│  📈 Live P&L with profit tracking   │\n` +
      `│  🛡️ RugCheck safety verification    │\n` +
      `│  🏆 20-tier elite ranking system    │\n` +
      `│  💰 Smart points & rewards system   │\n` +
      `│  🎯 One-click trading interface     │\n` +
      `└─────────────────────────────────────┘\n\n` +
      `┌─────────────────────────────────────┐\n` +
      `│  🎯 **HOW TO DOMINATE** 🎯         │\n` +
      `├─────────────────────────────────────┤\n` +
      `│  1️⃣ /starttrade → Find gems        │\n` +
      `│  2️⃣ Analyze with RugCheck data     │\n` +
      `│  3️⃣ Buy low, sell high strategy    │\n` +
      `│  4️⃣ Earn points & climb ranks      │\n` +
      `│  5️⃣ Become a trading legend!       │\n` +
      `└─────────────────────────────────────┘\n\n` +
      `💡 **Simulation Mode** - No real money involved!\n` +
      `🎮 **Ready to start?** Use /menu to begin your journey!`;
      
      this.bot.sendMessage(chatId, welcomeMessage, { parse_mode: 'Markdown' });
    });

    // Menu command
    this.bot.onText(/\/menu/, async (msg) => {
      const chatId = msg.chat.id;
      const userId = msg.from.id;
      
      // Check permissions
      if (!(await this.checkAndHandlePermission(chatId, userId, 'menu'))) {
        return;
      }
      
      await this.showMainMenu(chatId, userId);
    });

    // List active tokens
    this.bot.onText(/\/listtokens/, async (msg) => {
      const chatId = msg.chat.id;
      const userId = msg.from.id;
      if (!(await this.checkAndHandlePermission(chatId, userId, 'listtokens'))) return;
      await this.listActiveTokens(chatId, userId);
    });

    // Trading history
    this.bot.onText(/\/history/, async (msg) => {
      const chatId = msg.chat.id;
      const userId = msg.from.id;
      if (!(await this.checkAndHandlePermission(chatId, userId, 'history'))) return;
      await this.showTradingHistory(chatId, userId);
    });

    // Check token info
    this.bot.onText(/\/check (.+)/, async (msg, match) => {
      const chatId = msg.chat.id;
      const userId = msg.from.id;
      if (!(await this.checkAndHandlePermission(chatId, userId, 'check'))) return;
      const tokenAddress = match[1];
      await this.checkToken(chatId, userId, tokenAddress);
    });

    // Add wallet
    this.bot.onText(/\/addwallet/, async (msg) => {
      const chatId = msg.chat.id;
      const userId = msg.from.id;
      if (!(await this.checkAndHandlePermission(chatId, userId, 'addwallet'))) return;
      await this.startAddWallet(chatId, userId);
    });

    // Start trade
    this.bot.onText(/\/starttrade/, async (msg) => {
      const chatId = msg.chat.id;
      const userId = msg.from.id;
      if (!(await this.checkAndHandlePermission(chatId, userId, 'starttrade'))) return;
      await this.startTrade(chatId, userId);
    });

    // Show ranks
    this.bot.onText(/\/ranks/, async (msg) => {
      const chatId = msg.chat.id;
      const userId = msg.from.id;
      if (!(await this.checkAndHandlePermission(chatId, userId, 'ranks'))) return;
      await this.showRanks(chatId, userId);
    });

    // Commands command
    this.bot.onText(/\/commands/, async (msg) => {
      const chatId = msg.chat.id;
      const userId = msg.from.id;
      if (!(await this.checkAndHandlePermission(chatId, userId, 'commands'))) return;
      await this.showCommands(chatId, userId);
    });

    // Quick sell command
    this.bot.onText(/\/sell (.+)/, async (msg, match) => {
      const chatId = msg.chat.id;
      const userId = msg.from.id;
      if (!(await this.checkAndHandlePermission(chatId, userId, 'sell'))) return;
      const tokenAddress = match[1];
      await this.quickSell(chatId, userId, tokenAddress);
    });

    // Request points command
    this.bot.onText(/\/requestpoints (.+)/, async (msg, match) => {
      const chatId = msg.chat.id;
      const userId = msg.from.id;
      if (!(await this.checkAndHandlePermission(chatId, userId, 'requestpoints'))) return;
      
      const args = match[1].split(' ');
      const amount = parseInt(args[0]);
      const reason = args.slice(1).join(' ') || 'No reason provided';
      
      if (isNaN(amount) || amount <= 0) {
        this.bot.sendMessage(chatId, '❌ **Invalid Amount**\n\nPlease provide a valid positive number.\n\n**Usage:** `/requestpoints <amount> <reason>`\n**Example:** `/requestpoints 500 Need points for trading`');
        return;
      }
      
      if (amount > 10000) {
        this.bot.sendMessage(chatId, '❌ **Amount Too High**\n\nMaximum request amount is 10,000 points.\n\nPlease request a smaller amount.');
        return;
      }
      
      // Check if user already has a pending point request
      if (this.pointRequests.has(userId)) {
        this.bot.sendMessage(chatId, '⏳ **Request Already Pending**\n\nYou already have a pending point request. Please wait for the admin to process it before making a new request.');
        return;
      }
      
      // Add point request
      await this.addPointRequestToDatabase(userId, amount, reason);
      
      // Notify admin
      const adminMessage = 
        `💰 **New Point Request**\n\n` +
        `👤 User ID: ${userId}\n` +
        `💎 Amount: ${amount.toLocaleString()} points\n` +
        `📝 Reason: ${reason}\n` +
        `📅 Time: ${new Date().toLocaleString()}`;

      const adminKeyboard = {
        inline_keyboard: [
          [
            { text: `✅ Approve ${amount} points`, callback_data: `admin_approve_points_${userId}` },
            { text: `❌ Deny Request`, callback_data: `admin_deny_points_${userId}` }
          ],
          [
            { text: '🔧 Admin Panel', callback_data: 'admin_panel' }
          ]
        ]
      };

      this.bot.sendMessage(this.adminUserId, adminMessage, {
        parse_mode: 'Markdown',
        reply_markup: adminKeyboard
      });
      
      // Confirm to user
      this.bot.sendMessage(chatId, 
        `✅ **Point Request Submitted**\n\n` +
        `💎 Amount: ${amount.toLocaleString()} points\n` +
        `📝 Reason: ${reason}\n` +
        `⏳ Status: Pending admin approval\n\n` +
        `The admin has been notified and will review your request soon.`,
        { parse_mode: 'Markdown' }
      );
    });
  }

  setupCallbacks() {
    this.bot.on('callback_query', async (callbackQuery) => {
      const chatId = callbackQuery.message.chat.id;
      const userId = callbackQuery.from.id;
      
      // Check permissions for callbacks
      if (!(await this.checkAndHandlePermission(chatId, userId, 'callback'))) {
        this.bot.answerCallbackQuery(callbackQuery.id, { text: 'Access denied' });
        return;
      }
      const data = callbackQuery.data;

      try {
        switch (data) {
          case 'main_menu':
            await this.showMainMenu(chatId, userId);
            break;
          case 'dashboard':
            await this.showDashboard(chatId, userId);
            break;
          case 'wallets':
            await this.showWallets(chatId, userId);
            break;
          case 'statistics':
            await this.showStatistics(chatId, userId);
            break;
          case 'risk_management':
            await this.showRiskManagement(chatId, userId);
            break;
          case 'trade_plan':
            await this.showTradePlan(chatId, userId);
            break;
          case 'ranks':
            await this.showRanks(chatId, userId);
            break;

          case 'show_commands':
            await this.showCommands(chatId, userId);
            break;
          case 'add_wallet':
            await this.startAddWallet(chatId, userId);
            break;
          case 'start_trade':
            await this.startTrade(chatId, userId);
            break;

          // Admin panel callbacks
          case 'admin_panel':
            await this.showAdminPanel(chatId, userId);
            break;

          case 'admin_list_allowed':
            await this.showAllowedUsers(chatId, userId);
            break;

          case 'admin_list_banned':
            await this.showBannedUsers(chatId, userId);
            break;

          case 'admin_pending_requests':
            await this.showPendingRequests(chatId, userId);
            break;

          case 'admin_refresh':
            await this.showAdminPanel(chatId, userId);
            break;

          case 'request_access':
            console.log(`Request access callback received from user ${userId}`);
            await this.handleAccessRequest(callbackQuery.id, userId, chatId);
            break;

          case 'admin_view_requests':
            await this.showAllRequests(chatId, userId);
            break;

          case 'admin_view_point_requests':
            await this.showAllPointRequests(chatId, userId);
            break;

          case 'check_request_status':
            await this.showRequestStatus(chatId, userId);
            break;

          case 'refresh_tokens':
            await this.listActiveTokens(chatId, userId);
            break;

          default:
            if (data.startsWith('wallet_')) {
              const walletId = data.replace('wallet_', '');
              await this.showWalletDetails(chatId, userId, walletId);
            } else if (data.startsWith('trade_')) {
              const tradeId = data.replace('trade_', '');
              await this.showTradeDetails(chatId, userId, tradeId);
            } else if (data === 'cancel_trade') {
              this.userStates.delete(userId);
              this.bot.answerCallbackQuery(callbackQuery.id, { text: 'Trade cancelled' });
              this.bot.sendMessage(chatId, '❌ Trade cancelled.');
            } else if (data === 'hold_position') {
              this.userStates.delete(userId);
              this.bot.answerCallbackQuery(callbackQuery.id, { text: 'Position held' });
              this.bot.sendMessage(chatId, '✅ Keeping your position. Use /listtokens to view your trades.');
            } else if (data.startsWith('buy_')) {
              const tokenAddress = data.replace('buy_', '');
              await this.handleBuyAction(chatId, userId, tokenAddress);
            } else if (data.startsWith('buy_more_')) {
              const tokenAddress = data.replace('buy_more_', '');
              await this.handleBuyMoreAction(chatId, userId, tokenAddress);
            } else if (data.startsWith('sell_')) {
              const tokenAddress = data.replace('sell_', '');
              await this.handleSellAction(chatId, userId, tokenAddress);
            } else if (data.startsWith('admin_approve_points_')) {
              const requestUserId = parseInt(data.replace('admin_approve_points_', ''));
              await this.handleApprovePointRequest(chatId, userId, requestUserId);
            } else if (data.startsWith('admin_deny_points_')) {
              const requestUserId = parseInt(data.replace('admin_deny_points_', ''));
              await this.handleDenyPointRequest(chatId, userId, requestUserId);
            } else if (data.startsWith('admin_approve_')) {
              const requestUserId = parseInt(data.replace('admin_approve_', ''));
              await this.handleApproveRequest(chatId, userId, requestUserId);
            } else if (data.startsWith('admin_deny_')) {
              const requestUserId = parseInt(data.replace('admin_deny_', ''));
              await this.handleDenyRequest(chatId, userId, requestUserId);
            }
            break;
        }
      } catch (error) {
        console.error('Error handling callback:', error);
        this.bot.answerCallbackQuery(callbackQuery.id, { text: 'An error occurred. Please try again.' });
      }

      this.bot.answerCallbackQuery(callbackQuery.id);
    });

    // Handle text messages for conversation flows
    this.bot.on('message', async (msg) => {
      if (msg.text && msg.text.startsWith('/')) return; // Skip commands
      
      const chatId = msg.chat.id;
      const userId = msg.from.id;
      
      // Check permissions for messages
      if (!(await this.checkAndHandlePermission(chatId, userId, 'message'))) {
        return;
      }
      
      const text = msg.text;
      
      console.log(`Received message from ${userId}: ${text}`);
      
      const userState = this.userStates.get(userId);
      if (!userState) {
        console.log(`No user state found for ${userId}`);
        return;
      }
      
      console.log(`User state:`, userState);
      
      try {
        switch (userState.action) {
          case 'add_wallet':
            await this.handleAddWallet(chatId, userId, text, userState);
            break;
          case 'start_trade':
            await this.handleStartTrade(chatId, userId, text, userState);
            break;
        }
      } catch (error) {
        console.error('Error handling message:', error);
        this.bot.sendMessage(chatId, 'An error occurred. Please try again.');
      }
    });
  }

  async showMainMenu(chatId, userId) {
    const user = await this.db.getUser(userId);
    const rank = this.db.getRank(user.points);
    
    const keyboard = {
      inline_keyboard: [
        [
          { text: '📊 Dashboard', callback_data: 'dashboard' },
          { text: '🚀 Start Trade', callback_data: 'start_trade' }
        ],
        [
          { text: '🏆 Ranks', callback_data: 'ranks' },
          { text: '📈 Statistics', callback_data: 'statistics' }
        ],
        [
          { text: '⚠️ Risk Management', callback_data: 'risk_management' },
          { text: '📋 Trade Plan', callback_data: 'trade_plan' }
        ],
        [
          { text: '💼 Wallets', callback_data: 'wallets' },
          { text: '📋 Commands', callback_data: 'show_commands' }
        ]
      ]
    };

    const message = `╔══════════════════════════════════════╗\n` +
      `║  🎮 MEME COIN TRADING SIMULATOR 🎮  ║\n` +
      `╚══════════════════════════════════════╝\n\n` +
      `┌─────────────────────────────────────┐\n` +
      `│  👤 **TRADER PROFILE** 👤          │\n` +
      `├─────────────────────────────────────┤\n` +
      `│  🆔 ID: ${user.id.toString().padEnd(20)} │\n` +
      `│  🏆 Rank: ${rank.name.padEnd(15)} │\n` +
      `│  💎 Points: ${user.points.toLocaleString().padEnd(12)} │\n` +
      `│  📊 Progress: ${rank.progress}% to next rank │\n` +
      `│  🎯 Next: ${(rank.nextRank ? rank.nextRank.name : 'MAX RANK').padEnd(15)} │\n` +
      `└─────────────────────────────────────┘\n\n` +
      `🚀 **Ready to dominate the meme market?**\n\n` +
      `┌─────────────────────────────────────┐\n` +
      `│  🎯 **TRADING COMMAND CENTER** 🎯  │\n` +
      `└─────────────────────────────────────┘`;

    this.bot.sendMessage(chatId, message, { 
      parse_mode: 'Markdown', 
      reply_markup: keyboard 
    });
  }

  async showDashboard(chatId, userId) {
    const user = await this.db.getUser(userId);
    const trades = await this.db.getTrades(userId);
    const activeTrades = trades.filter(t => t.status === 'active');
    const completedTrades = trades.filter(t => t.status === 'completed');
    
    const totalPnL = completedTrades.reduce((sum, trade) => sum + (trade.pnl || 0), 0);
    const totalSOLGained = completedTrades.filter(t => t.pnl > 0).reduce((sum, trade) => sum + (trade.solAmount || 0), 0);
    const totalSOLLost = completedTrades.filter(t => t.pnl < 0).reduce((sum, trade) => sum + Math.abs(trade.solAmount || 0), 0);
    
    const winRate = completedTrades.length > 0 ? 
      (completedTrades.filter(t => t.pnl > 0).length / completedTrades.length * 100).toFixed(1) : 0;

    const message = `╔══════════════════════════════════════╗\n` +
      `║  📊 TRADING DASHBOARD 📊            ║\n` +
      `╚══════════════════════════════════════╝\n\n` +
      `┌─────────────────────────────────────┐\n` +
      `│  💰 **PERFORMANCE METRICS** 💰     │\n` +
      `├─────────────────────────────────────┤\n` +
      `│  📈 Net P&L: $${totalPnL.toFixed(2).padEnd(20)} │\n` +
      `│  🎯 Total Trades: ${completedTrades.length.toString().padEnd(15)} │\n` +
      `│  🏆 Win Rate: ${winRate}%${' '.repeat(16)} │\n` +
      `│  🟢 Points Gained: ${totalSOLGained.toFixed(0).padEnd(12)} │\n` +
      `│  🔴 Points Lost: ${totalSOLLost.toFixed(0).padEnd(14)} │\n` +
      `└─────────────────────────────────────┘\n\n` +
      `┌─────────────────────────────────────┐\n` +
      `│  🔄 **ACTIVE POSITIONS** 🔄        │\n` +
      `├─────────────────────────────────────┤\n` +
      `│  📊 Active Trades: ${activeTrades.length.toString().padEnd(15)} │\n` +
      `└─────────────────────────────────────┘\n\n` +
      `┌─────────────────────────────────────┐\n` +
      `│  📊 **TRADE BREAKDOWN** 📊         │\n` +
      `├─────────────────────────────────────┤\n` +
      `│  🟢 Wins: ${completedTrades.filter(t => t.pnl > 0).length.toString().padEnd(20)} │\n` +
      `│  🔴 Losses: ${completedTrades.filter(t => t.pnl < 0).length.toString().padEnd(18)} │\n` +
      `│  ⚪ Breakeven: ${completedTrades.filter(t => t.pnl === 0).length.toString().padEnd(15)} │\n` +
      `└─────────────────────────────────────┘`;

    const keyboard = {
      inline_keyboard: [
        [{ text: '🔙 Back to Menu', callback_data: 'main_menu' }]
      ]
    };

    this.bot.sendMessage(chatId, message, { 
      parse_mode: 'Markdown', 
      reply_markup: keyboard 
    });
  }

  async showWallets(chatId, userId) {
    const wallets = await this.db.getWallets(userId);
    
    if (wallets.length === 0) {
      const message = `💼 **Wallets**\n\n` +
        `No wallets added yet.\n\n` +
        `Add your first wallet to start tracking trades!`;
      
      const keyboard = {
        inline_keyboard: [
          [{ text: '➕ Add Wallet', callback_data: 'add_wallet' }],
          [{ text: '🔙 Back to Menu', callback_data: 'main_menu' }]
        ]
      };

      this.bot.sendMessage(chatId, message, { 
        parse_mode: 'Markdown', 
        reply_markup: keyboard 
      });
      return;
    }

    let message = `💼 **Wallets**\n\n`;
    
    wallets.forEach((wallet, index) => {
      const winRate = wallet.totalTrades > 0 ? 
        (wallet.totalWins / wallet.totalTrades * 100).toFixed(1) : 0;
      
      message += `${index + 1}. **${wallet.name}**\n`;
      message += `   Address: \`${wallet.address.substring(0, 8)}...${wallet.address.substring(wallet.address.length - 8)}\`\n`;
      message += `   Balance: ${wallet.balance} SOL\n`;
      message += `   P&L: $${wallet.totalPnL.toFixed(2)}\n`;
      message += `   Win Rate: ${winRate}%\n`;
      message += `   Trades: ${wallet.totalTrades}\n\n`;
    });

    const keyboard = {
      inline_keyboard: [
        ...wallets.map(wallet => [{ 
          text: `📱 ${wallet.name}`, 
          callback_data: `wallet_${wallet.id}` 
        }]),
        [
          { text: '➕ Add Wallet', callback_data: 'add_wallet' },
          { text: '🔙 Back to Menu', callback_data: 'main_menu' }
        ]
      ]
    };

    this.bot.sendMessage(chatId, message, { 
      parse_mode: 'Markdown', 
      reply_markup: keyboard 
    });
  }

  async showStatistics(chatId, userId) {
    const stats = await this.db.readFile('statistics.json');
    const user = await this.db.getUser(userId);
    
    const today = new Date().toISOString().split('T')[0];
    const thisMonth = new Date().toISOString().substring(0, 7);
    const thisYear = new Date().getFullYear().toString();
    
    const todayStats = stats.daily[today] || { wins: 0, losses: 0, pnl: 0, trades: 0 };
    const monthStats = stats.monthly[thisMonth] || { wins: 0, losses: 0, pnl: 0, trades: 0 };
    const yearStats = stats.yearly[thisYear] || { wins: 0, losses: 0, pnl: 0, trades: 0 };

    const message = `📈 **Trading Statistics**\n\n` +
      `📅 **Today (${today})**\n` +
      `• Trades: ${todayStats.trades}\n` +
      `• Wins: ${todayStats.wins}\n` +
      `• Losses: ${todayStats.losses}\n` +
      `• P&L: $${todayStats.pnl.toFixed(2)}\n\n` +
      `📅 **This Month (${thisMonth})**\n` +
      `• Trades: ${monthStats.trades}\n` +
      `• Wins: ${monthStats.wins}\n` +
      `• Losses: ${monthStats.losses}\n` +
      `• P&L: $${monthStats.pnl.toFixed(2)}\n\n` +
      `📅 **This Year (${thisYear})**\n` +
      `• Trades: ${yearStats.trades}\n` +
      `• Wins: ${yearStats.wins}\n` +
      `• Losses: ${yearStats.losses}\n` +
      `• P&L: $${yearStats.pnl.toFixed(2)}\n\n` +
      `🏆 **Overall**\n` +
      `• Total Trades: ${user.totalTrades}\n` +
      `• Win Rate: ${user.winRate.toFixed(1)}%\n` +
      `• Total P&L: $${user.totalPnL.toFixed(2)}`;

    const keyboard = {
      inline_keyboard: [
        [{ text: '🔙 Back to Menu', callback_data: 'main_menu' }]
      ]
    };

    this.bot.sendMessage(chatId, message, { 
      parse_mode: 'Markdown', 
      reply_markup: keyboard 
    });
  }

  async showRiskManagement(chatId, userId) {
    const db = await this.db.readFile('database.json');
    const riskRules = db.settings.riskManagement;
    
    let message = `⚠️ **Risk Management Rules**\n\n`;
    riskRules.forEach((rule, index) => {
      message += `${index + 1}. ${rule}\n`;
    });
    
    message += `\n💡 **Tips:**\n` +
      `• Always use stop-loss orders\n` +
      `• Never invest more than you can afford to lose\n` +
      `• Diversify your portfolio\n` +
      `• Keep emotions out of trading decisions\n` +
      `• Regularly review and adjust your strategy`;

    const keyboard = {
      inline_keyboard: [
        [{ text: '🔙 Back to Menu', callback_data: 'main_menu' }]
      ]
    };

    this.bot.sendMessage(chatId, message, { 
      parse_mode: 'Markdown', 
      reply_markup: keyboard 
    });
  }

  async showTradePlan(chatId, userId) {
    const db = await this.db.readFile('database.json');
    const tradePlan = db.settings.tradePlan;
    
    let message = `📋 **Trade Plan Checklist**\n\n`;
    tradePlan.forEach((step, index) => {
      message += `${index + 1}. ${step}\n`;
    });
    
    message += `\n🎯 **Pre-Trade Checklist:**\n` +
      `□ Research token fundamentals\n` +
      `□ Check RugCheck score\n` +
      `□ Analyze holder distribution\n` +
      `□ Set entry and exit points\n` +
      `□ Calculate position size\n` +
      `□ Set stop-loss and take-profit\n\n` +
      `📝 **Post-Trade Review:**\n` +
      `□ Document trade reasoning\n` +
      `□ Analyze what went right/wrong\n` +
      `□ Update strategy if needed\n` +
      `□ Record lessons learned`;

    const keyboard = {
      inline_keyboard: [
        [{ text: '🔙 Back to Menu', callback_data: 'main_menu' }]
      ]
    };

    this.bot.sendMessage(chatId, message, { 
      parse_mode: 'Markdown', 
      reply_markup: keyboard 
    });
  }

  async showRanks(chatId, userId) {
    const user = await this.db.getUser(userId);
    const currentRank = this.db.getRank(user.points);
    
    const ranks = [
      { name: 'Starter', min: 0, emoji: '🔰' },
      { name: 'Bronze', min: 100, emoji: '🥉' },
      { name: 'Silver', min: 500, emoji: '🥈' },
      { name: 'Gold', min: 1500, emoji: '🏅' },
      { name: 'Platinum', min: 2500, emoji: '💫' },
      { name: 'Diamond', min: 4000, emoji: '💎' },
      { name: 'Legendary', min: 6000, emoji: '🌟' },
      { name: 'Elite', min: 8500, emoji: '⚡' },
      { name: 'Master', min: 11000, emoji: '🎯' },
      { name: 'Grandmaster', min: 15000, emoji: '👑' },
      { name: 'Hero', min: 20000, emoji: '🦸' },
      { name: 'Champion', min: 25000, emoji: '🏆' },
      { name: 'Mythic', min: 30000, emoji: '🔮' },
      { name: 'Epic', min: 40000, emoji: '⭐' },
      { name: 'Immortal', min: 50000, emoji: '🌠' },
      { name: 'Supreme', min: 65000, emoji: '🎭' },
      { name: 'Overlord', min: 100000, emoji: '👾' },
      { name: 'Apex', min: 150000, emoji: '🌌' },
      { name: 'Visionary', min: 300000, emoji: '🌈' },
      { name: 'Conqueror', min: 500000, emoji: '🏰' }
    ];

    let message = `🏆 **RANKING SYSTEM** 🏆\n\n`;
    message += `👤 **Your Status:**\n`;
    message += `• Current Rank: ${currentRank.name} ${ranks.find(r => r.name === currentRank.name)?.emoji || '🔰'}\n`;
    message += `• Points: ${user.points.toLocaleString()}\n\n`;
    
    // Find current rank index
    const currentRankIndex = ranks.findIndex(r => r.name === currentRank.name);
    const nextRank = currentRankIndex < ranks.length - 1 ? ranks[currentRankIndex + 1] : null;
    
    if (nextRank) {
      const pointsNeeded = nextRank.min - user.points;
      const progressPercent = Math.min(100, Math.max(0, ((user.points - ranks[currentRankIndex].min) / (nextRank.min - ranks[currentRankIndex].min)) * 100));
      
      // Create progress bar (10 characters)
      const progressBars = Math.floor(progressPercent / 10);
      const emptyBars = 10 - progressBars;
      const progressBar = '▰'.repeat(progressBars) + '▱'.repeat(emptyBars);
      
      message += `┌─────────────────────────┐\n`;
      message += `│ 🎯 **NEXT RANK** 🎯 │\n`;
      message += `│ ${nextRank.emoji} ${nextRank.name} │\n`;
      message += `│ ${progressBar} ${progressPercent.toFixed(1)}% │\n`;
      message += `│ 💫 Need ${pointsNeeded.toLocaleString()} points │\n`;
      message += `└─────────────────────────┘\n\n`;
    } else {
      message += `┌─────────────────────────┐\n`;
      message += `│ 🏆 **MAX RANK ACHIEVED** 🏆 │\n`;
      message += `│ ${ranks[ranks.length - 1].emoji} ${ranks[ranks.length - 1].name} │\n`;
      message += `│ 🎉 CONGRATULATIONS! 🎉 │\n`;
      message += `└─────────────────────────┘\n\n`;
    }
    
    message += `┌─────────────────────────┐\n`;
    message += `│ 🏆 **ALL RANKS** 🏆 │\n`;
    message += `└─────────────────────────┘\n\n`;
    
    ranks.forEach((rank, index) => {
      const isCurrent = rank.name === currentRank.name;
      const isAchieved = user.points >= rank.min;
      const status = isCurrent ? '⭐' : isAchieved ? '✅' : '⭕';
      
      message += `${status} **${rank.emoji} ${rank.name}** - ${rank.min.toLocaleString()} pts\n`;
    });
    
    message += `\n💡 **How to Earn Points:**\n`;
    message += `• +100 points for every trade (buy/sell)\n`;
    message += `• +P&L percentage as bonus points\n`;
    message += `• +1500 points for first-time users\n\n`;
    message += `🚀 **Keep trading to climb the ranks!**`;

    const keyboard = {
      inline_keyboard: [
        [{ text: '🚀 Start Trading', callback_data: 'start_trade' }],
        [{ text: '🔙 Back to Menu', callback_data: 'main_menu' }]
      ]
    };

    this.bot.sendMessage(chatId, message, { 
      parse_mode: 'Markdown', 
      reply_markup: keyboard 
    });
  }

  async showCommands(chatId, userId) {
    const isAdmin = userId === this.adminUserId;
    
    let message = `╔══════════════════════════════════════╗\n`;
    message += `║  📋 COMMAND REFERENCE 📋            ║\n`;
    message += `╚══════════════════════════════════════╝\n\n`;
    
    if (isAdmin) {
      message += `👑 **ADMIN COMMANDS** 👑\n\n`;
      
      message += `┌─────────────────────────────────────┐\n`;
      message += `│  🎮 **MAIN COMMANDS** 🎮           │\n`;
      message += `├─────────────────────────────────────┤\n`;
      message += `│  /start - Start the bot            │\n`;
      message += `│  /menu - Show main menu            │\n`;
      message += `│  /commands - Show this help        │\n`;
      message += `│  /listtokens - View active trades  │\n`;
      message += `│  /history - View trading history   │\n`;
      message += `│  /ranks - Show ranking system      │\n`;
      message += `│  /check <address> - Analyze token  │\n`;
      message += `│  /starttrade - Start new trade     │\n`;
      message += `│  /sell <address> - Quick sell      │\n`;
      message += `│  /requestpoints <amt> <reason>     │\n`;
      message += `└─────────────────────────────────────┘\n\n`;
      
      message += `┌─────────────────────────────────────┐\n`;
      message += `│  🛡️ **ADMIN COMMANDS** 🛡️          │\n`;
      message += `├─────────────────────────────────────┤\n`;
      message += `│  /adminpanel - Admin dashboard     │\n`;
      message += `│  /viewrequests - View access reqs  │\n`;
      message += `│  /viewpointrequests - View points  │\n`;
      message += `│  /admin allow <user_id> - Allow    │\n`;
      message += `│  /admin ban <user_id> - Ban user   │\n`;
      message += `│  /admin unban <user_id> - Unban    │\n`;
      message += `│  /admin list - List all users      │\n`;
      message += `└─────────────────────────────────────┘\n\n`;
      
      message += `┌─────────────────────────────────────┐\n`;
      message += `│  💰 **POINT MANAGEMENT** 💰        │\n`;
      message += `├─────────────────────────────────────┤\n`;
      message += `│  Users can request points with:    │\n`;
      message += `│  /requestpoints <amount> <reason>  │\n`;
      message += `│  You'll get notifications to       │\n`;
      message += `│  approve or deny requests          │\n`;
      message += `└─────────────────────────────────────┘\n\n`;
      
    } else {
      message += `👤 **USER COMMANDS** 👤\n\n`;
      
      message += `┌─────────────────────────────────────┐\n`;
      message += `│  🎮 **TRADING COMMANDS** 🎮        │\n`;
      message += `├─────────────────────────────────────┤\n`;
      message += `│  /start - Start the bot            │\n`;
      message += `│  /menu - Show main menu            │\n`;
      message += `│  /commands - Show this help        │\n`;
      message += `│  /listtokens - View active trades  │\n`;
      message += `│  /history - View trading history   │\n`;
      message += `│  /ranks - Show ranking system      │\n`;
      message += `│  /check <address> - Analyze token  │\n`;
      message += `│  /starttrade - Start new trade     │\n`;
      message += `│  /sell <address> - Quick sell      │\n`;
      message += `└─────────────────────────────────────┘\n\n`;
      
      message += `┌─────────────────────────────────────┐\n`;
      message += `│  💰 **POINT COMMANDS** 💰          │\n`;
      message += `├─────────────────────────────────────┤\n`;
      message += `│  /requestpoints <amount> <reason>  │\n`;
      message += `│  Request points from admin         │\n`;
      message += `│  Max: 10,000 points per request    │\n`;
      message += `│  Example: /requestpoints 500 Need  │\n`;
      message += `│  points for trading                │\n`;
      message += `└─────────────────────────────────────┘\n\n`;
      
      message += `┌─────────────────────────────────────┐\n`;
      message += `│  🎯 **HOW TO EARN POINTS** 🎯      │\n`;
      message += `├─────────────────────────────────────┤\n`;
      message += `│  • -100 points for buying tokens   │\n`;
      message += `│  • +100 points for selling tokens  │\n`;
      message += `│  • +P&L percentage as bonus        │\n`;
      message += `│  • +1500 points for new users      │\n`;
      message += `│  • Request more from admin         │\n`;
      message += `└─────────────────────────────────────┘\n\n`;
    }
    
    message += `┌─────────────────────────────────────┐\n`;
    message += `│  💡 **TIPS & TRICKS** 💡            │\n`;
    message += `├─────────────────────────────────────┤\n`;
    message += `│  • Use /check before trading        │\n`;
    message += `│  • Monitor your P&L regularly       │\n`;
    message += `│  • Check /ranks for progress        │\n`;
    message += `│  • Use /listtokens to see positions │\n`;
    message += `│  • Refresh data for latest prices   │\n`;
    message += `└─────────────────────────────────────┘\n\n`;
    
    message += `🚀 **Happy Trading!** 🚀`;

    const keyboard = {
      inline_keyboard: [
        [
          { text: '🎮 Main Menu', callback_data: 'main_menu' },
          { text: '🏆 Ranks', callback_data: 'show_ranks' }
        ],
        [
          { text: '🔄 Active Trades', callback_data: 'list_tokens' },
          { text: '📈 History', callback_data: 'show_history' }
        ]
      ]
    };

    this.bot.sendMessage(chatId, message, { 
      parse_mode: 'Markdown', 
      reply_markup: keyboard 
    });
  }

  async quickSell(chatId, userId, tokenAddress) {
    // Find the active trade for this token
    const trades = await this.db.getTrades(userId);
    const activeTrade = trades.find(t => 
      t.tokenAddress === tokenAddress && t.status === 'active'
    );
    
    if (!activeTrade) {
      this.bot.sendMessage(chatId, `❌ No active position found for this token.\n\nUse /listtokens to see your active trades.`);
      return;
    }
    
    // Get current token data
    const currentTokenData = await this.rugcheck.getTokenReport(tokenAddress);
    if (!currentTokenData) {
      this.bot.sendMessage(chatId, `❌ Unable to get current token data. Please try again.`);
      return;
    }
    
    // Calculate P&L
    const currentPrice = currentTokenData.price || 0;
    const sellAmount = activeTrade.amount; // Sell all
    const sellSolValue = sellAmount * currentPrice;
    const pnl = (currentPrice - activeTrade.price) * sellAmount;
    const pnlPercent = ((currentPrice - activeTrade.price) / activeTrade.price) * 100;
    
    const pnlEmoji = pnl > 0 ? '🟢' : pnl < 0 ? '🔴' : '⚪';
    const pnlSign = pnl > 0 ? '+' : '';
    
    // Update trade to completed
    await this.db.updateTrade(activeTrade.id, {
      status: 'completed',
      pnl: pnl,
      pnlPercent: pnlPercent,
      exitPrice: currentPrice
    });
    
    // Award points for selling (100 base + P&L points)
    const user = await this.db.getUser(userId);
    const pnlPoints = Math.round(pnlPercent); // 1:1 ratio for P&L percentage
    const totalPoints = 100 + pnlPoints;
    const newPoints = Math.max(0, user.points + totalPoints);
    const newRank = this.db.getRank(newPoints);
    await this.db.updateUser(userId, { points: newPoints, rank: newRank.name });
    
    const sellMessage = `🎉 **QUICK SELL EXECUTED!** 🎉\n\n` +
      `🚀 **${activeTrade.tokenSymbol}** - ${activeTrade.tokenName}\n` +
      `💰 **Sold:** ${sellAmount.toFixed(6)} tokens\n` +
      `💵 **SOL Received:** ${sellSolValue.toFixed(4)} SOL ($${(sellSolValue * 200).toFixed(2)})\n` +
      `📊 **P&L:** ${pnlEmoji} ${pnlSign}$${pnl.toFixed(2)} (${pnlSign}${pnlPercent.toFixed(1)}%)\n\n` +
      `🏆 **Points Earned:** +${totalPoints} points!\n` +
      `• Base Trade: +100 points\n` +
      `• P&L Bonus: ${pnlSign}${pnlPoints} points\n` +
      `🎯 **New Rank:** ${newRank.name} (${newPoints} points)\n` +
      `📊 **Progress:** ${newRank.progress}% to next rank\n\n` +
      `💡 **Simulation Mode:** This is a trading simulation!\n` +
      `Use /listtokens to view all your positions!`;
    
    this.bot.sendMessage(chatId, sellMessage, { parse_mode: 'Markdown' });
  }

  async startAddWallet(chatId, userId) {
    this.userStates.set(userId, { action: 'add_wallet', step: 'name' });
    
    const message = `➕ **Add New Wallet**\n\n` +
      `Please provide the wallet name:\n` +
      `(e.g., "Main Trading Wallet", "DeFi Wallet", etc.)`;
    
    this.bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
  }

  async startTrade(chatId, userId) {
    this.userStates.set(userId, { action: 'start_trade', step: 'token_address' });
    
    const message = `🚀 **Start New Trade**\n\n` +
      `Please provide the token contract address:\n` +
      `(e.g., 5A9Zh3xczdXEUzUUe98RJfrsrnGFm6NFNkheH9dfpump)`;
    
    this.bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
  }

  async listActiveTokens(chatId, userId) {
    const trades = await this.db.getTrades(userId);
    const activeTrades = trades.filter(t => t.status === 'active');
    
    if (activeTrades.length === 0) {
      const message = `🔄 **Active Trades**\n\n` +
        `No active trades found.\n\n` +
        `Use /starttrade to start a new trade!`;
      
      const emptyKeyboard = {
        inline_keyboard: [
          [
            { text: '🔄 Refresh', callback_data: 'refresh_tokens' }
          ],
          [
            { text: '🔙 Back to Menu', callback_data: 'main_menu' }
          ]
        ]
      };
      
      this.bot.sendMessage(chatId, message, { 
        parse_mode: 'Markdown',
        reply_markup: emptyKeyboard
      });
      return;
    }

    let message = `╔══════════════════════════════════════╗\n` +
      `║  🔄 ACTIVE TRADES 🔄                ║\n` +
      `╚══════════════════════════════════════╝\n\n`;
    let keyboardButtons = [];
    
    for (let i = 0; i < activeTrades.length; i++) {
      const trade = activeTrades[i];
      
      // Get current token data for real-time P&L
      try {
        const currentTokenData = await this.rugcheck.getTokenReport(trade.tokenAddress);
        if (currentTokenData) {
          const currentPrice = currentTokenData.price || 0;
          const currentPnl = (currentPrice - trade.price) * trade.amount;
          const currentPnlPercent = trade.price > 0 ? ((currentPrice - trade.price) / trade.price) * 100 : 0;
          
          const pnlEmoji = currentPnl > 0 ? '🟢' : currentPnl < 0 ? '🔴' : '⚪';
          const pnlSign = currentPnl > 0 ? '+' : '';
          
          // Calculate market cap for current price
          const currentMarketCap = (currentTokenData.token.supply ? currentTokenData.token.supply / Math.pow(10, currentTokenData.token.decimals) : 0) * currentPrice;
          const entryMarketCap = (currentTokenData.token.supply ? currentTokenData.token.supply / Math.pow(10, currentTokenData.token.decimals) : 0) * trade.price;
          
          message += `┌─────────────────────────────────────┐\n`;
          message += `│  ${i + 1}. ${pnlEmoji} **${trade.tokenSymbol}** ${' '.repeat(20 - trade.tokenSymbol.length)} │\n`;
          message += `├─────────────────────────────────────┤\n`;
          message += `│  📊 Action: ${trade.action.toUpperCase().padEnd(20)} │\n`;
          message += `│  🪙 Amount: ${trade.amount.toFixed(6).padEnd(18)} tokens │\n`;
          message += `│  📊 Entry Market Cap: $${entryMarketCap.toLocaleString().padEnd(10)} │\n`;
          message += `│  📊 Current Market Cap: $${currentMarketCap.toLocaleString().padEnd(8)} │\n`;
          message += `│  ${pnlEmoji} P&L: ${pnlSign}$${currentPnl.toFixed(2).padEnd(16)} (${pnlSign}${currentPnlPercent.toFixed(1)}%) │\n`;
          message += `│  💰 Value: $${(trade.amount * currentPrice).toFixed(2).padEnd(18)} │\n`;
          message += `│  🕐 Started: ${moment(trade.createdAt).format('MMM DD, HH:mm').padEnd(15)} │\n`;
          message += `└─────────────────────────────────────┘\n\n`;
        } else {
          // Fallback if can't get current data
          const pnlEmoji = trade.pnl > 0 ? '🟢' : trade.pnl < 0 ? '🔴' : '⚪';
          const fallbackMarketCap = 0; // Can't calculate without current data
          
          message += `┌─────────────────────────────────────┐\n`;
          message += `│  ${i + 1}. ${pnlEmoji} **${trade.tokenSymbol}** ${' '.repeat(20 - trade.tokenSymbol.length)} │\n`;
          message += `├─────────────────────────────────────┤\n`;
          message += `│  📊 Action: ${trade.action.toUpperCase().padEnd(20)} │\n`;
          message += `│  🪙 Amount: ${trade.amount.toFixed(6).padEnd(18)} tokens │\n`;
          message += `│  📊 Entry Market Cap: $${fallbackMarketCap.toLocaleString().padEnd(10)} │\n`;
          message += `│  📊 Current Market Cap: N/A${' '.repeat(15)} │\n`;
          message += `│  ${pnlEmoji} P&L: $${trade.pnl.toFixed(2).padEnd(18)} │\n`;
          message += `│  💰 Value: N/A${' '.repeat(20)} │\n`;
          message += `│  🕐 Started: ${moment(trade.createdAt).format('MMM DD, HH:mm').padEnd(15)} │\n`;
          message += `└─────────────────────────────────────┘\n\n`;
        }
      } catch (error) {
        // Fallback if error getting current data
        const pnlEmoji = trade.pnl > 0 ? '🟢' : trade.pnl < 0 ? '🔴' : '⚪';
        const errorMarketCap = 0; // Can't calculate without current data
        
        message += `┌─────────────────────────────────────┐\n`;
        message += `│  ${i + 1}. ${pnlEmoji} **${trade.tokenSymbol}** ${' '.repeat(20 - trade.tokenSymbol.length)} │\n`;
        message += `├─────────────────────────────────────┤\n`;
        message += `│  📊 Action: ${trade.action.toUpperCase().padEnd(20)} │\n`;
        message += `│  🪙 Amount: ${trade.amount.toFixed(6).padEnd(18)} tokens │\n`;
        message += `│  📊 Entry Market Cap: $${errorMarketCap.toLocaleString().padEnd(10)} │\n`;
        message += `│  📊 Current Market Cap: N/A${' '.repeat(15)} │\n`;
        message += `│  ${pnlEmoji} P&L: $${trade.pnl.toFixed(2).padEnd(18)} │\n`;
        message += `│  💰 Value: N/A${' '.repeat(20)} │\n`;
        message += `│  🕐 Started: ${moment(trade.createdAt).format('MMM DD, HH:mm').padEnd(15)} │\n`;
        message += `└─────────────────────────────────────┘\n\n`;
      }
      
      // Add sell button for each trade
      keyboardButtons.push([{ 
        text: `💸 SELL ${trade.tokenSymbol}`, 
        callback_data: `sell_${trade.tokenAddress}` 
      }]);
    }

    // Add refresh and back to menu buttons
    keyboardButtons.push([
      { text: '🔄 Refresh Data', callback_data: 'refresh_tokens' },
      { text: '🔙 Back to Menu', callback_data: 'main_menu' }
    ]);

    const keyboard = {
      inline_keyboard: keyboardButtons
    };

    this.bot.sendMessage(chatId, message, { 
      parse_mode: 'Markdown', 
      reply_markup: keyboard 
    });
  }

  async showTradingHistory(chatId, userId) {
    const trades = await this.db.getTrades(userId);
    const completedTrades = trades.filter(t => t.status === 'completed').slice(-10);
    
    if (completedTrades.length === 0) {
      const message = `📈 **Trading History**\n\n` +
        `No completed trades found.\n\n` +
        `Start trading to see your history here!`;
      
      this.bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
      return;
    }

    let message = `📈 **Recent Trading History**\n\n`;
    
    completedTrades.reverse().forEach((trade, index) => {
      const pnlEmoji = trade.pnl > 0 ? '🟢' : trade.pnl < 0 ? '🔴' : '⚪';
      const pnlSign = trade.pnl > 0 ? '+' : '';
      message += `${index + 1}. ${pnlEmoji} **${trade.tokenSymbol}**\n`;
      message += `   Action: ${trade.action.toUpperCase()}\n`;
      message += `   P&L: ${pnlSign}$${trade.pnl.toFixed(2)} (${pnlSign}${trade.pnlPercent.toFixed(1)}%)\n`;
      message += `   Date: ${moment(trade.updatedAt).format('MMM DD, HH:mm')}\n\n`;
    });

    this.bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
  }

  async checkToken(chatId, userId, tokenAddress) {
    const message = await this.bot.sendMessage(chatId, '🔍 Analyzing token... Please wait.');
    
    try {
      const tokenData = await this.rugcheck.getTokenReport(tokenAddress);
      const formattedInfo = this.rugcheck.formatTokenInfo(tokenData);
      
      this.bot.editMessageText(formattedInfo, {
        chat_id: chatId,
        message_id: message.message_id,
        parse_mode: 'Markdown'
      });
    } catch (error) {
      this.bot.editMessageText('❌ Error analyzing token. Please check the address and try again.', {
        chat_id: chatId,
        message_id: message.message_id
      });
    }
  }

  async showWalletDetails(chatId, userId, walletId) {
    const wallets = await this.db.getWallets(userId);
    const wallet = wallets.find(w => w.id === walletId);
    
    if (!wallet) {
      this.bot.sendMessage(chatId, '❌ Wallet not found.');
      return;
    }

    const winRate = wallet.totalTrades > 0 ? 
      (wallet.totalWins / wallet.totalTrades * 100).toFixed(1) : 0;

    const message = `💼 **Wallet Details**\n\n` +
      `**Name:** ${wallet.name}\n` +
      `**Address:** \`${wallet.address}\`\n` +
      `**Balance:** ${wallet.balance} SOL\n` +
      `**Total P&L:** $${wallet.totalPnL.toFixed(2)}\n` +
      `**Win Rate:** ${winRate}%\n` +
      `**Total Trades:** ${wallet.totalTrades}\n` +
      `**Wins:** ${wallet.totalWins}\n` +
      `**Losses:** ${wallet.totalLosses}\n\n` +
      `**Deposit Log:**\n${wallet.depositLog.length > 0 ? 
        wallet.depositLog.map(d => `• ${d.amount} SOL - ${d.date}`).join('\n') : 
        'No deposits recorded'}\n\n` +
      `**Paycheck Log:**\n${wallet.paycheckLog.length > 0 ? 
        wallet.paycheckLog.map(p => `• ${p.amount} SOL - ${p.date}`).join('\n') : 
        'No paychecks recorded'}`;

    const keyboard = {
      inline_keyboard: [
        [{ text: '🔙 Back to Wallets', callback_data: 'wallets' }]
      ]
    };

    this.bot.sendMessage(chatId, message, { 
      parse_mode: 'Markdown', 
      reply_markup: keyboard 
    });
  }

  async showTradeDetails(chatId, userId, tradeId) {
    const trades = await this.db.getTrades(userId);
    const trade = trades.find(t => t.id === tradeId);
    
    if (!trade) {
      this.bot.sendMessage(chatId, '❌ Trade not found.');
      return;
    }

    const pnlEmoji = trade.pnl > 0 ? '🟢' : trade.pnl < 0 ? '🔴' : '⚪';
    const pnlSign = trade.pnl > 0 ? '+' : '';

    const message = `📊 **Trade Details**\n\n` +
      `**Token:** ${trade.tokenSymbol} (${trade.tokenName})\n` +
      `**Action:** ${trade.action.toUpperCase()}\n` +
      `**Amount:** ${trade.amount.toFixed(6)} tokens\n` +
      `**Price:** $${trade.price.toFixed(8)}\n` +
      `**SOL Amount:** ${trade.solAmount} SOL\n` +
      `**P&L:** ${pnlEmoji} ${pnlSign}$${trade.pnl.toFixed(2)} (${pnlSign}${trade.pnlPercent.toFixed(1)}%)\n` +
      `**Status:** ${trade.status.toUpperCase()}\n` +
      `**Entry Price:** $${trade.entryPrice ? trade.entryPrice.toFixed(8) : 'N/A'}\n` +
      `**Exit Price:** $${trade.exitPrice ? trade.exitPrice.toFixed(8) : 'N/A'}\n` +
      `**Stop Loss:** $${trade.stopLoss ? trade.stopLoss.toFixed(8) : 'N/A'}\n` +
      `**Take Profit:** $${trade.takeProfit ? trade.takeProfit.toFixed(8) : 'N/A'}\n` +
      `**Notes:** ${trade.notes || 'None'}\n` +
      `**Created:** ${moment(trade.createdAt).format('MMM DD, YYYY HH:mm')}\n` +
      `**Updated:** ${moment(trade.updatedAt).format('MMM DD, YYYY HH:mm')}`;

    const keyboard = {
      inline_keyboard: [
        [{ text: '🔙 Back to Trades', callback_data: 'main_menu' }]
      ]
    };

    this.bot.sendMessage(chatId, message, { 
      parse_mode: 'Markdown', 
      reply_markup: keyboard 
    });
  }

  async handleAddWallet(chatId, userId, text, userState) {
    switch (userState.step) {
      case 'name':
        this.userStates.set(userId, { ...userState, step: 'address', walletName: text });
        this.bot.sendMessage(chatId, `Great! Now provide the wallet address:\n\n(e.g., 4eHCUDmYKR99CAxNUtNHvm6VWMLmmk2pTAA72V2qRXWq)`);
        break;
      case 'address':
        this.userStates.set(userId, { ...userState, step: 'balance', walletAddress: text });
        this.bot.sendMessage(chatId, `Perfect! What's the current balance in SOL?\n\n(e.g., 1.5, 0.0, etc.)`);
        break;
      case 'balance':
        const balance = parseFloat(text);
        if (isNaN(balance)) {
          this.bot.sendMessage(chatId, 'Please enter a valid number for the balance.');
          return;
        }
        
        const wallet = await this.db.addWallet(userId, {
          name: userState.walletName,
          address: userState.walletAddress,
          balance: balance
        });
        
        this.userStates.delete(userId);
        
        const message = `✅ **Wallet Added Successfully!**\n\n` +
          `Name: ${wallet.name}\n` +
          `Address: \`${wallet.address}\`\n` +
          `Balance: ${wallet.balance} SOL\n\n` +
          `You can now start trading with this wallet!`;
        
        const keyboard = {
          inline_keyboard: [
            [{ text: '🚀 Start Trade', callback_data: 'start_trade' }],
            [{ text: '🔙 Back to Menu', callback_data: 'main_menu' }]
          ]
        };
        
        this.bot.sendMessage(chatId, message, { 
          parse_mode: 'Markdown', 
          reply_markup: keyboard 
        });
        break;
    }
  }

  async handleStartTrade(chatId, userId, text, userState) {
    console.log(`handleStartTrade called with step: ${userState.step}, action: ${userState.action}`);
    
    switch (userState.step) {
      case 'token_address':
        // Check token first
        const tokenData = await this.rugcheck.getTokenReport(text);
        if (!tokenData) {
          this.bot.sendMessage(chatId, '❌ Invalid token address or unable to fetch data. Please try again.');
          return;
        }
        
        // Check if user already has this token
        const existingTrades = await this.db.getTrades(userId);
        const existingTrade = existingTrades.find(t => 
          t.tokenAddress === text && t.status === 'active'
        );
        
        if (existingTrade) {
          // Show existing trade info and P&L
          const currentPrice = tokenData.price || 0;
          const entryPrice = existingTrade.price || 0;
          const pnl = (currentPrice - entryPrice) * existingTrade.amount;
          const pnlPercent = entryPrice > 0 ? ((currentPrice - entryPrice) / entryPrice) * 100 : 0;
          
          const pnlEmoji = pnl > 0 ? '🟢' : pnl < 0 ? '🔴' : '⚪';
          const pnlSign = pnl > 0 ? '+' : '';
          
          // Calculate market cap for existing trade
          const totalSupply = tokenData.token.supply ? tokenData.token.supply / Math.pow(10, tokenData.token.decimals) : 0;
          const marketCap = totalSupply * currentPrice;
          
            const existingMessage = `╔══════════════════════════════════════╗\n` +
              `║  🎯 POSITION ANALYSIS 🎯            ║\n` +
              `╚══════════════════════════════════════╝\n\n` +
              `┌─────────────────────────────────────┐\n` +
              `│  💎 **${tokenData.tokenMeta.symbol}** - ${tokenData.tokenMeta.name.padEnd(15)} │\n` +
              `└─────────────────────────────────────┘\n\n` +
              `┌─────────────────────────────────────┐\n` +
              `│  💰 **CURRENT MARKET DATA** 💰     │\n` +
              `├─────────────────────────────────────┤\n` +
              `│  💵 Current Price: $${currentPrice.toFixed(8).padEnd(15)} │\n` +
              `│  📊 Market Cap: $${marketCap.toLocaleString().padEnd(15)} │\n` +
              `│  📈 Entry Price: $${entryPrice.toFixed(8).padEnd(15)} │\n` +
              `│  🪙 Your Tokens: ${existingTrade.amount.toFixed(6).padEnd(15)} │\n` +
              `│  💵 Position Value: $${(existingTrade.amount * currentPrice).toFixed(2).padEnd(12)} │\n` +
              `└─────────────────────────────────────┘\n\n` +
              `┌─────────────────────────────────────┐\n` +
              `│  📊 **P&L ANALYSIS** 📊             │\n` +
              `├─────────────────────────────────────┤\n` +
              `│  ${pnlEmoji} Unrealized P&L: ${pnlSign}$${pnl.toFixed(2).padEnd(15)} │\n` +
              `│  📈 Percentage: ${pnlSign}${pnlPercent.toFixed(1)}%${' '.repeat(15)} │\n` +
              `│  💰 Investment: $${(existingTrade.solAmount * 200).toFixed(2)} (${existingTrade.solAmount} SOL) │\n` +
              `└─────────────────────────────────────┘\n\n` +
              `🔗 **Buy More:** [Click here to buy on Pump.Fun](https://pump.fun/${text})\n\n` +
              `💡 **Simulation Mode** - No real money involved!`;
            
            const existingKeyboard = {
              inline_keyboard: [
                [{ text: '💰 BUY MORE (-100 points)', callback_data: `buy_more_${text}` }],
                [{ text: '💸 SELL (+100 points)', callback_data: `sell_${text}` }],
                [{ text: '📈 HOLD', callback_data: 'hold_position' }]
              ]
            };
            
            this.userStates.set(userId, { 
              ...userState, 
              step: 'existing_action', 
              tokenAddress: text,
            tokenData: tokenData,
            existingTrade: existingTrade
          });
          
          this.bot.sendMessage(chatId, existingMessage, { 
            parse_mode: 'Markdown', 
            reply_markup: existingKeyboard 
          });
        } else {
          // New token - show info and ask for action
          const riskLevel = this.rugcheck.getRiskLevel(tokenData);
          const riskEmoji = riskLevel === 'HIGH' ? '🔴' : riskLevel === 'MEDIUM' ? '🟡' : '🟢';
          
          // Calculate market cap
          const totalSupply = tokenData.token.supply ? tokenData.token.supply / Math.pow(10, tokenData.token.decimals) : 0;
          const marketCap = totalSupply * (tokenData.price || 0);
          
            const tokenMessage = `╔══════════════════════════════════════╗\n` +
              `║  🚀 TOKEN ANALYSIS REPORT 🚀      ║\n` +
              `╚══════════════════════════════════════╝\n\n` +
              `┌─────────────────────────────────────┐\n` +
              `│  💎 **${tokenData.tokenMeta.symbol}** - ${tokenData.tokenMeta.name.padEnd(15)} │\n` +
              `└─────────────────────────────────────┘\n\n` +
              `┌─────────────────────────────────────┐\n` +
              `│  💰 **MARKET DATA** 💰             │\n` +
              `├─────────────────────────────────────┤\n` +
              `│  💵 Price: $${(tokenData.price ? tokenData.price.toFixed(8) : 'N/A').padEnd(20)} │\n` +
              `│  📊 Market Cap: $${marketCap.toLocaleString().padEnd(15)} │\n` +
              `│  🪙 Supply: ${totalSupply.toLocaleString().padEnd(18)} │\n` +
              `│  👥 Holders: ${(tokenData.totalHolders || 'N/A').toString().padEnd(18)} │\n` +
              `│  💧 Liquidity: $${(tokenData.totalMarketLiquidity ? tokenData.totalMarketLiquidity.toLocaleString() : 'N/A').padEnd(15)} │\n` +
              `└─────────────────────────────────────┘\n\n` +
              `┌─────────────────────────────────────┐\n` +
              `│  ⚠️ **RISK ASSESSMENT** ⚠️         │\n` +
              `├─────────────────────────────────────┤\n` +
              `│  🛡️ RugCheck Score: ${tokenData.score}/10 ${riskEmoji.padEnd(10)} │\n` +
              `│  🎯 Risk Level: ${riskLevel.padEnd(18)} │\n` +
              `│  🚨 Rugged: ${(tokenData.rugged ? 'YES' : 'NO').padEnd(20)} │\n` +
              `│  🔐 Mint Authority: ${(tokenData.token.mintAuthority ? 'YES' : 'NO').padEnd(15)} │\n` +
              `└─────────────────────────────────────┘\n\n` +
              `🔗 **Buy Link:** [Click here to buy on Pump.Fun](https://pump.fun/${text})\n\n` +
              `💡 **Simulation Mode** - No real money involved!`;
            
            const keyboard = {
              inline_keyboard: [
                [{ text: '💰 BUY (-100 points)', callback_data: `buy_${text}` }],
                [{ text: '❌ CANCEL', callback_data: 'cancel_trade' }]
              ]
            };
            
            this.userStates.set(userId, { 
              ...userState, 
              step: 'action', 
              tokenAddress: text,
            tokenData: tokenData
          });
          
          this.bot.sendMessage(chatId, tokenMessage, { 
            parse_mode: 'Markdown', 
            reply_markup: keyboard 
          });
        }
        break;
        
      case 'existing_action':
        const existingAction = text.toUpperCase();
            if (existingAction === 'BUY MORE') {
              // Direct buy more with 100 points - use current market cap price
              const solAmount = 1.0; // Fixed amount for simulation
              const currentPrice = userState.tokenData.price || 0;
              const tokenAmount = solAmount / currentPrice;
          
          // Update existing trade
          const updatedAmount = userState.existingTrade.amount + tokenAmount;
          const updatedSolAmount = userState.existingTrade.solAmount + solAmount;
          const avgPrice = currentPrice; // Use current market cap price
          
          await this.db.updateTrade(userState.existingTrade.id, {
            amount: updatedAmount,
            solAmount: updatedSolAmount,
            price: avgPrice
          });
          
              // Deduct 100 points for adding to position
              const user = await this.db.getUser(userId);
              const newPoints = Math.max(0, user.points - 100);
              const newRank = this.db.getRank(newPoints);
              await this.db.updateUser(userId, { points: newPoints, rank: newRank.name });
          
              const successMessage = `🎉 **POSITION UPDATED!** 🎉\n\n` +
                `🚀 **${userState.tokenData.tokenMeta.symbol}** - ${userState.tokenData.tokenMeta.name}\n` +
                `➕ **Added:** ${tokenAmount.toFixed(6)} tokens (${solAmount} SOL)\n` +
                `🪙 **Total Tokens:** ${updatedAmount.toFixed(6)}\n` +
                `📈 **Average Price:** $${avgPrice.toFixed(8)}\n` +
                `💵 **Total Value:** $${(updatedAmount * userState.tokenData.price).toFixed(2)}\n\n` +
                `🏆 **Points Earned:** -100 points!\n` +
                `🎯 **New Rank:** ${newRank.name} (${newPoints} points)\n` +
                `📊 **Progress:** ${newRank.progress}% to next rank\n\n` +
                `💡 **Simulation Mode:** This is a trading simulation!\n` +
                `Use /listtokens to view all your positions!`;
          
          this.bot.sendMessage(chatId, successMessage, { parse_mode: 'Markdown' });
          this.userStates.delete(userId);
        } else if (existingAction === 'SELL') {
          // Direct sell with 100 points + P&L bonus
          const sellAmount = userState.existingTrade.amount; // Sell all
          const sellSolValue = sellAmount * userState.tokenData.price;
          const pnl = (userState.tokenData.price - userState.existingTrade.price) * sellAmount;
          const pnlPercent = ((userState.tokenData.price - userState.existingTrade.price) / userState.existingTrade.price) * 100;
          
          const pnlEmoji = pnl > 0 ? '🟢' : pnl < 0 ? '🔴' : '⚪';
          const pnlSign = pnl > 0 ? '+' : '';
          
          // Update trade to completed
          await this.db.updateTrade(userState.existingTrade.id, {
            status: 'completed',
            pnl: pnl,
            pnlPercent: pnlPercent,
            exitPrice: userState.tokenData.price
          });
          
          // Award points for selling (100 base + P&L points)
          const user = await this.db.getUser(userId);
          const pnlPoints = Math.round(pnlPercent); // 1:1 ratio for P&L percentage
          const totalPoints = 100 + pnlPoints;
          const newPoints = Math.max(0, user.points + totalPoints);
          const newRank = this.db.getRank(newPoints);
          await this.db.updateUser(userId, { points: newPoints, rank: newRank.name });
          
          const sellMessage = `🎉 **SELL EXECUTED!** 🎉\n\n` +
            `🚀 **${userState.tokenData.tokenMeta.symbol}** - ${userState.tokenData.tokenMeta.name}\n` +
            `💰 **Sold:** ${sellAmount.toFixed(6)} tokens\n` +
            `💵 **SOL Received:** ${sellSolValue.toFixed(4)} SOL ($${(sellSolValue * 200).toFixed(2)})\n` +
            `📊 **P&L:** ${pnlEmoji} ${pnlSign}$${pnl.toFixed(2)} (${pnlSign}${pnlPercent.toFixed(1)}%)\n\n` +
            `🏆 **Points Earned:** +${totalPoints} points!\n` +
            `• Base Trade: +100 points\n` +
            `• P&L Bonus: ${pnlSign}${pnlPoints} points\n` +
            `🎯 **New Rank:** ${newRank.name} (${newPoints} points)\n` +
            `📊 **Progress:** ${newRank.progress}% to next rank\n\n` +
            `💡 **Simulation Mode:** This is a trading simulation!\n` +
            `Use /listtokens to view all your positions!`;
          
          this.bot.sendMessage(chatId, sellMessage, { parse_mode: 'Markdown' });
          this.userStates.delete(userId);
        } else if (existingAction === 'HOLD') {
          this.userStates.delete(userId);
          this.bot.sendMessage(chatId, `✅ Keeping your position. Use /listtokens to view your trades.`);
        } else {
          this.bot.sendMessage(chatId, 'Please type: BUY MORE, SELL, or HOLD');
        }
        break;
        
          case 'action':
            const action = text.toUpperCase();
            if (action === 'BUY') {
              // Direct buy with 100 points - use current market cap price
              const solAmount = 1.0; // Fixed amount for simulation
              const currentPrice = userState.tokenData.price || 0;
              const tokenAmount = solAmount / currentPrice;
          
          // Create new trade
          const trade = await this.db.addTrade({
            userId: userId,
            walletId: 'default',
            tokenAddress: userState.tokenAddress,
            tokenSymbol: userState.tokenData.tokenMeta.symbol,
            tokenName: userState.tokenData.tokenMeta.name,
            action: 'buy',
            amount: tokenAmount,
            price: currentPrice,
            solAmount: solAmount,
            status: 'active'
          });
          
              // Deduct 100 points for buying
              const user = await this.db.getUser(userId);
              const newPoints = Math.max(0, user.points - 100);
              const newRank = this.db.getRank(newPoints);
              await this.db.updateUser(userId, { points: newPoints, rank: newRank.name });
          
              const successMessage = `🎉 **TRADE EXECUTED!** 🎉\n\n` +
                `🚀 **${trade.tokenSymbol}** - ${trade.tokenName}\n` +
                `💰 **Investment:** ${trade.solAmount} SOL ($${(trade.solAmount * 200).toFixed(2)})\n` +
                `🪙 **Tokens:** ${trade.amount.toFixed(6)}\n` +
                `📈 **Entry Price:** $${trade.price.toFixed(8)}\n` +
                `💵 **Position Value:** $${(trade.amount * trade.price).toFixed(2)}\n\n` +
                `🏆 **Points Earned:** -100 points!\n` +
                `🎯 **New Rank:** ${newRank.name} (${newPoints} points)\n` +
                `📊 **Progress:** ${newRank.progress}% to next rank\n\n` +
                `💡 **Simulation Mode:** This is a trading simulation!\n` +
                `Use /listtokens to view all your positions!`;
          
          this.bot.sendMessage(chatId, successMessage, { parse_mode: 'Markdown' });
          this.userStates.delete(userId);
        } else if (action === 'CANCEL') {
          this.userStates.delete(userId);
          this.bot.sendMessage(chatId, `❌ Trade cancelled.`);
        } else {
          this.bot.sendMessage(chatId, 'Please type: BUY or CANCEL');
        }
        break;
        
    }
  }

  async handleBuyAction(chatId, userId, tokenAddress) {
    // Get current token data
    const tokenData = await this.rugcheck.getTokenReport(tokenAddress);
    if (!tokenData) {
      this.bot.sendMessage(chatId, `❌ Unable to get token data. Please try again.`);
      return;
    }

    // Direct buy with 100 points deduction - use current market cap price
    const solAmount = 1.0; // Fixed amount for simulation
    const currentPrice = tokenData.price || 0;
    const tokenAmount = solAmount / currentPrice;
    
    // Create new trade
    const trade = await this.db.addTrade({
      userId: userId,
      walletId: 'default',
      tokenAddress: tokenAddress,
      tokenSymbol: tokenData.tokenMeta.symbol,
      tokenName: tokenData.tokenMeta.name,
      action: 'buy',
      amount: tokenAmount,
      price: currentPrice,
      solAmount: solAmount,
      status: 'active'
    });
    
    // Deduct 100 points for buying
    const user = await this.db.getUser(userId);
    const newPoints = Math.max(0, user.points - 100);
    const newRank = this.db.getRank(newPoints);
    await this.db.updateUser(userId, { points: newPoints, rank: newRank.name });
    
    const successMessage = `╔══════════════════════════════════════╗\n` +
      `║  🎉 TRADE EXECUTED! 🎉              ║\n` +
      `╚══════════════════════════════════════╝\n\n` +
      `┌─────────────────────────────────────┐\n` +
      `│  🚀 **${trade.tokenSymbol}** - ${trade.tokenName.padEnd(15)} │\n` +
      `└─────────────────────────────────────┘\n\n` +
      `┌─────────────────────────────────────┐\n` +
      `│  💰 **TRADE DETAILS** 💰           │\n` +
      `├─────────────────────────────────────┤\n` +
      `│  💵 Investment: ${trade.solAmount} SOL ($${(trade.solAmount * 200).toFixed(2)})${' '.repeat(8)} │\n` +
      `│  🪙 Tokens: ${trade.amount.toFixed(6).padEnd(20)} │\n` +
      `│  📈 Entry Price: $${trade.price.toFixed(8).padEnd(15)} │\n` +
      `│  💰 Position Value: $${(trade.amount * trade.price).toFixed(2).padEnd(12)} │\n` +
      `└─────────────────────────────────────┘\n\n` +
      `┌─────────────────────────────────────┐\n` +
      `│  🏆 **POINTS & RANKING** 🏆        │\n` +
      `├─────────────────────────────────────┤\n` +
      `│  💎 Points Earned: -100 points!${' '.repeat(8)} │\n` +
      `│  🎯 New Rank: ${newRank.name.padEnd(18)} │\n` +
      `│  📊 Progress: ${newRank.progress}% to next rank${' '.repeat(5)} │\n` +
      `└─────────────────────────────────────┘\n\n` +
      `💡 **Simulation Mode** - No real money involved!\n` +
      `🎮 Use /listtokens to view all your positions!`;
    
    this.bot.sendMessage(chatId, successMessage, { parse_mode: 'Markdown' });
  }

  async handleBuyMoreAction(chatId, userId, tokenAddress) {
    // Find existing trade
    const trades = await this.db.getTrades(userId);
    const existingTrade = trades.find(t => 
      t.tokenAddress === tokenAddress && t.status === 'active'
    );
    
    if (!existingTrade) {
      this.bot.sendMessage(chatId, `❌ No active position found for this token.`);
      return;
    }
    
    // Get current token data
    const tokenData = await this.rugcheck.getTokenReport(tokenAddress);
    if (!tokenData) {
      this.bot.sendMessage(chatId, `❌ Unable to get token data. Please try again.`);
      return;
    }
    
    // Direct buy more with 100 points deduction - use current market cap price
    const solAmount = 1.0; // Fixed amount for simulation
    const currentPrice = tokenData.price || 0;
    const tokenAmount = solAmount / currentPrice;
    
    // Update existing trade
    const updatedAmount = existingTrade.amount + tokenAmount;
    const updatedSolAmount = existingTrade.solAmount + solAmount;
    const avgPrice = currentPrice; // Use current market cap price
    
    await this.db.updateTrade(existingTrade.id, {
      amount: updatedAmount,
      solAmount: updatedSolAmount,
      price: avgPrice
    });
    
    // Deduct 100 points for adding to position
    const user = await this.db.getUser(userId);
    const newPoints = Math.max(0, user.points - 100);
    const newRank = this.db.getRank(newPoints);
    await this.db.updateUser(userId, { points: newPoints, rank: newRank.name });
    
    const successMessage = `🎉 **POSITION UPDATED!** 🎉\n\n` +
      `🚀 **${tokenData.tokenMeta.symbol}** - ${tokenData.tokenMeta.name}\n` +
      `➕ **Added:** ${tokenAmount.toFixed(6)} tokens (${solAmount} SOL)\n` +
      `🪙 **Total Tokens:** ${updatedAmount.toFixed(6)}\n` +
      `📈 **Average Price:** $${avgPrice.toFixed(8)}\n` +
      `💵 **Total Value:** $${(updatedAmount * tokenData.price).toFixed(2)}\n\n` +
      `🏆 **Points Earned:** -100 points!\n` +
      `🎯 **New Rank:** ${newRank.name} (${newPoints} points)\n` +
      `📊 **Progress:** ${newRank.progress}% to next rank\n\n` +
      `💡 **Simulation Mode:** This is a trading simulation!\n` +
      `Use /listtokens to view all your positions!`;
    
    this.bot.sendMessage(chatId, successMessage, { parse_mode: 'Markdown' });
  }

  async handleSellAction(chatId, userId, tokenAddress) {
    // Find existing trade
    const trades = await this.db.getTrades(userId);
    const existingTrade = trades.find(t => 
      t.tokenAddress === tokenAddress && t.status === 'active'
    );
    
    if (!existingTrade) {
      this.bot.sendMessage(chatId, `❌ No active position found for this token.`);
      return;
    }
    
    // Get current token data
    const tokenData = await this.rugcheck.getTokenReport(tokenAddress);
    if (!tokenData) {
      this.bot.sendMessage(chatId, `❌ Unable to get token data. Please try again.`);
      return;
    }
    
    // Calculate P&L
    const currentPrice = tokenData.price || 0;
    const sellAmount = existingTrade.amount; // Sell all
    const sellSolValue = sellAmount * currentPrice;
    const pnl = (currentPrice - existingTrade.price) * sellAmount;
    const pnlPercent = ((currentPrice - existingTrade.price) / existingTrade.price) * 100;
    
    const pnlEmoji = pnl > 0 ? '🟢' : pnl < 0 ? '🔴' : '⚪';
    const pnlSign = pnl > 0 ? '+' : '';
    
    // Update trade to completed
    await this.db.updateTrade(existingTrade.id, {
      status: 'completed',
      pnl: pnl,
      pnlPercent: pnlPercent,
      exitPrice: currentPrice
    });
    
    // Award points for selling (100 base + P&L points)
    const user = await this.db.getUser(userId);
    const pnlPoints = Math.round(pnlPercent); // 1:1 ratio for P&L percentage
    const totalPoints = 100 + pnlPoints;
    const newPoints = Math.max(0, user.points + totalPoints);
    const newRank = this.db.getRank(newPoints);
    await this.db.updateUser(userId, { points: newPoints, rank: newRank.name });
    
    const sellMessage = `🎉 **SELL EXECUTED!** 🎉\n\n` +
      `🚀 **${existingTrade.tokenSymbol}** - ${existingTrade.tokenName}\n` +
      `💰 **Sold:** ${sellAmount.toFixed(6)} tokens\n` +
      `💵 **SOL Received:** ${sellSolValue.toFixed(4)} SOL ($${(sellSolValue * 200).toFixed(2)})\n` +
      `📊 **P&L:** ${pnlEmoji} ${pnlSign}$${pnl.toFixed(2)} (${pnlSign}${pnlPercent.toFixed(1)}%)\n\n` +
      `🏆 **Points Earned:** +${totalPoints} points!\n` +
      `• Base Trade: +100 points\n` +
      `• P&L Bonus: ${pnlSign}${pnlPoints} points\n` +
      `🎯 **New Rank:** ${newRank.name} (${newPoints} points)\n` +
      `📊 **Progress:** ${newRank.progress}% to next rank\n\n` +
      `💡 **Simulation Mode:** This is a trading simulation!\n` +
      `Use /listtokens to view all your positions!`;
    
    this.bot.sendMessage(chatId, sellMessage, { parse_mode: 'Markdown' });
  }
}

// Start the bot
const bot = new MemeCoinTradingBot();
console.log('🚀 MemeCoin Trading Bot started!');

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('🛑 Shutting down bot...');
  process.exit(0);
});
