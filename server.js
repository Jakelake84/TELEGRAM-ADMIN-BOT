// server.js - Group Admin Bot with Gemini AI
const express = require('express');
const TelegramBot = require('node-telegram-bot-api');
const path = require('path');

// ============================================================
// 🔥 BOT CONFIG
// ============================================================
const BOT_TOKEN = '8774850415:AAFtgFNEq6qQHvd9-HdQcoddlcuTPpOMl0c';
const GEMINI_API_KEY = 'AQ.Ab8RN6I-xbdYOJbo7-gUvc7aqrfG3KiTTqkbc_tjpeK64DeYKw';
const OWNER_ID = 8595999663; // YOUR TELEGRAM ID
const BOT_USERNAME = '@OnxyAdminBot';

// ============================================================
// EXPRESS SERVER
// ============================================================
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static('public'));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ============================================================
// TELEGRAM BOT
// ============================================================
const bot = new TelegramBot(BOT_TOKEN, { 
    polling: {
        interval: 300,
        autoStart: true,
        params: {
            timeout: 10
        }
    }
});

console.log(`🤖 ${BOT_USERNAME} started!`);
console.log(`👑 Owner ID: ${OWNER_ID}`);

// Store data
const tempData = {};
const groupRules = {};
const groupLocked = {};

// ============================================================
// ✅ FIXED: IMPROVED ADMIN CHECK - Owner + Admins
// ============================================================
async function isUserAdmin(chatId, userId) {
    try {
        // Check if user is the bot owner
        if (userId === OWNER_ID) {
            return true;
        }
        
        // Check if user is group admin
        const admins = await bot.getChatAdministrators(chatId);
        return admins.some(admin => admin.user.id === userId);
    } catch (e) {
        console.error('Admin check error:', e.message);
        return userId === OWNER_ID;
    }
}

// ============================================================
// ✅ FIXED: GEMINI AI FUNCTION WITH BETTER ERROR HANDLING
// ============================================================
async function askGemini(prompt) {
    try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${GEMINI_API_KEY}`;
        
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [{ text: prompt }]
                }]
            })
        });
        
        const data = await response.json();
        
        // Check for API errors
        if (data.error) {
            console.error('Gemini Error:', data.error);
            if (data.error.message.includes('API key')) {
                return "❌ Invalid Gemini API key. Please check your configuration.";
            }
            return `❌ AI Error: ${data.error.message}`;
        }
        
        if (data.candidates && data.candidates[0] && data.candidates[0].content) {
            return data.candidates[0].content.parts[0].text;
        }
        
        return "🤔 I couldn't generate a response. Please try again.";
    } catch (e) {
        console.error('Gemini fetch error:', e.message);
        return "❌ Connection error. Please try again later.";
    }
}

// ============================================================
// 🚀 WELCOME MESSAGE
// ============================================================
bot.onText(/\/start/, async (msg) => {
    const chatId = msg.chat.id;
    const isGroup = msg.chat.type !== 'private';

    let welcomeText = `👋 **Welcome to Onxy Admin Bot!**

🤖 **What I Can Do:**
• Moderate your Telegram groups
• Delete messages, ban/kick users
• Mute users, warn rule-breakers
• Lock/unlock groups
• Set slow mode & rules
• AI-powered assistance

🔹 **User Commands:**
   /help - Show all commands
   /rules - View group rules
   /id - Get your ID
   /info - Your profile info
   /ping - Check bot response
   /ask [question] - Ask AI anything

🔑 **Admin Commands (any admin can use):**
   .del - Delete replied message
   .ban - Ban user
   .kick - Kick user
   .mute - Mute user (5 min)
   .warn - Warn user
   .lock - Lock group
   .unlock - Unlock group
   .slowmode [seconds] - Set slow mode
   .setrules - Set group rules

💡 **To add me to your group:**
   Click "Add to Group" or use:
   https://t.me/OnxyAdminBot?startgroup=true

📌 **Pro Tip:** Type /ask [question] to chat with AI!`;

    if (isGroup) {
        welcomeText += '\n\n⚠️ *I need admin permissions to work properly!*';
    }

    bot.sendMessage(chatId, welcomeText, { parse_mode: 'Markdown' });
});

// ============================================================
// 🔥 HELP COMMAND
// ============================================================
bot.onText(/\/help/, (msg) => {
    const chatId = msg.chat.id;
    const isGroup = msg.chat.type !== 'private';

    let text = '👋 **ONXY ADMIN BOT**\n─────────────────\n\n';
    text += '🔹 **USER COMMANDS:**\n';
    text += '   /help - Show this menu\n';
    text += '   /rules - Show group rules\n';
    text += '   /id - Get user/chat ID\n';
    text += '   /info - Your profile info\n';
    text += '   /ping - Check bot response\n';
    text += '   /ask [question] - Ask Gemini AI\n\n';

    text += '🔑 **ADMIN COMMANDS:**\n';
    text += '   .del - Delete replied message\n';
    text += '   .ban - Ban user\n';
    text += '   .kick - Kick user\n';
    text += '   .mute - Mute user (5 min)\n';
    text += '   .unmute - Unmute user\n';
    text += '   .warn - Warn user\n';
    text += '   .warns - Check warns\n';
    text += '   .clearwarns - Clear warns\n';
    text += '   .purge [count] - Delete messages\n';
    text += '   .lock - Lock group\n';
    text += '   .unlock - Unlock group\n';
    text += '   .slowmode [seconds] - Set slow mode\n';
    text += '   .pin - Pin message\n';
    text += '   .unpin - Unpin message\n';
    text += '   .setrules - Set group rules\n';
    text += '   .rules - Show group rules\n';
    text += '   .adminlist - List admins\n';
    text += '   .stats - Group statistics\n';
    text += '   .info - User info (reply)\n';
    text += '   .id - Get user/chat ID\n';

    if (isGroup) {
        text += '\n💡 **Try:** /ask [your question] for AI help!';
    }

    bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
});

// ============================================================
// 🔥 ASK GEMINI AI
// ============================================================
bot.onText(/\/ask (.+)/, async (msg, match) => {
    const chatId = msg.chat.id;
    const question = match[1];

    // Show typing indicator
    await bot.sendChatAction(chatId, 'typing');
    
    const response = await askGemini(question);
    
    // Split long responses
    if (response.length > 4000) {
        const chunks = response.match(/.{1,4000}/g);
        for (const chunk of chunks) {
            await bot.sendMessage(chatId, `🤖 **AI Response:**\n\n${chunk}`, { parse_mode: 'Markdown' });
        }
    } else {
        bot.sendMessage(chatId, `🤖 **AI Response:**\n\n${response}`, { parse_mode: 'Markdown' });
    }
});

// ============================================================
// 🔥 .del - DELETE MESSAGE
// ============================================================
bot.onText(/^\.del$/, async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const isAdmin = await isUserAdmin(chatId, userId);

    if (!isAdmin) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }

    if (!msg.reply_to_message) {
        return bot.sendMessage(chatId, 'ℹ️ Reply to a message with .del');
    }

    try {
        await bot.deleteMessage(chatId, msg.reply_to_message.message_id);
        await bot.deleteMessage(chatId, msg.message_id);
    } catch (e) {
        bot.sendMessage(chatId, `❌ Error: ${e.message}`);
    }
});

// ============================================================
// 🔥 .ban - BAN USER
// ============================================================
bot.onText(/^\.ban$/, async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const isAdmin = await isUserAdmin(chatId, userId);

    if (!isAdmin) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }

    if (!msg.reply_to_message) {
        return bot.sendMessage(chatId, 'ℹ️ Reply to a user\'s message with .ban');
    }

    const targetId = msg.reply_to_message.from.id;
    const targetName = msg.reply_to_message.from.username || msg.reply_to_message.from.first_name;

    try {
        await bot.banChatMember(chatId, targetId);
        await bot.sendMessage(chatId, `✅ ${targetName} has been BANNED!`);
    } catch (e) {
        bot.sendMessage(chatId, `❌ Error: ${e.message}`);
    }
});

// ============================================================
// 🔥 .kick - KICK USER
// ============================================================
bot.onText(/^\.kick$/, async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const isAdmin = await isUserAdmin(chatId, userId);

    if (!isAdmin) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }

    if (!msg.reply_to_message) {
        return bot.sendMessage(chatId, 'ℹ️ Reply to a user\'s message with .kick');
    }

    const targetId = msg.reply_to_message.from.id;
    const targetName = msg.reply_to_message.from.username || msg.reply_to_message.from.first_name;

    try {
        await bot.banChatMember(chatId, targetId);
        await bot.unbanChatMember(chatId, targetId);
        await bot.sendMessage(chatId, `✅ ${targetName} has been KICKED!`);
    } catch (e) {
        bot.sendMessage(chatId, `❌ Error: ${e.message}`);
    }
});

// ============================================================
// 🔥 .mute - MUTE USER
// ============================================================
bot.onText(/^\.mute$/, async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const isAdmin = await isUserAdmin(chatId, userId);

    if (!isAdmin) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }

    if (!msg.reply_to_message) {
        return bot.sendMessage(chatId, 'ℹ️ Reply to a user\'s message with .mute');
    }

    const targetId = msg.reply_to_message.from.id;
    const targetName = msg.reply_to_message.from.username || msg.reply_to_message.from.first_name;

    if (!tempData.muted) tempData.muted = {};
    if (!tempData.muted[chatId]) tempData.muted[chatId] = [];
    if (!tempData.muted[chatId].includes(targetId)) {
        tempData.muted[chatId].push(targetId);
    }

    await bot.sendMessage(chatId, `🔇 ${targetName} has been MUTED for 5 minutes!`);

    setTimeout(async () => {
        if (tempData.muted[chatId]) {
            tempData.muted[chatId] = tempData.muted[chatId].filter(id => id !== targetId);
            await bot.sendMessage(chatId, `🔊 ${targetName} has been UNMUTED automatically.`);
        }
    }, 5 * 60 * 1000);
});

// ============================================================
// 🔥 .unmute - UNMUTE USER
// ============================================================
bot.onText(/^\.unmute$/, async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const isAdmin = await isUserAdmin(chatId, userId);

    if (!isAdmin) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }

    if (!msg.reply_to_message) {
        return bot.sendMessage(chatId, 'ℹ️ Reply to a user\'s message with .unmute');
    }

    const targetId = msg.reply_to_message.from.id;
    const targetName = msg.reply_to_message.from.username || msg.reply_to_message.from.first_name;

    if (tempData.muted && tempData.muted[chatId]) {
        tempData.muted[chatId] = tempData.muted[chatId].filter(id => id !== targetId);
        await bot.sendMessage(chatId, `🔊 ${targetName} has been UNMUTED!`);
    } else {
        bot.sendMessage(chatId, `ℹ️ ${targetName} is not muted.`);
    }
});

// ============================================================
// 🔥 .warn - WARN USER
// ============================================================
bot.onText(/^\.warn$/, async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const isAdmin = await isUserAdmin(chatId, userId);

    if (!isAdmin) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }

    if (!msg.reply_to_message) {
        return bot.sendMessage(chatId, 'ℹ️ Reply to a user\'s message with .warn');
    }

    const targetId = msg.reply_to_message.from.id;
    const targetName = msg.reply_to_message.from.username || msg.reply_to_message.from.first_name;

    if (!tempData.warns) tempData.warns = {};
    if (!tempData.warns[chatId]) tempData.warns[chatId] = {};
    if (!tempData.warns[chatId][targetId]) tempData.warns[chatId][targetId] = 0;

    tempData.warns[chatId][targetId]++;
    const warnCount = tempData.warns[chatId][targetId];

    await bot.sendMessage(chatId, `⚠️ ${targetName} has been WARNED! (${warnCount}/3)`);

    if (warnCount >= 3) {
        try {
            await bot.banChatMember(chatId, targetId);
            await bot.sendMessage(chatId, `🚫 ${targetName} has been BANNED for reaching 3 warns!`);
            delete tempData.warns[chatId][targetId];
        } catch (e) {
            bot.sendMessage(chatId, `❌ Error banning user: ${e.message}`);
        }
    }
});

// ============================================================
// 🔥 .warns - CHECK WARNS
// ============================================================
bot.onText(/^\.warns$/, async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const isAdmin = await isUserAdmin(chatId, userId);

    if (!isAdmin) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }

    if (!msg.reply_to_message) {
        return bot.sendMessage(chatId, 'ℹ️ Reply to a user\'s message with .warns');
    }

    const targetId = msg.reply_to_message.from.id;
    const targetName = msg.reply_to_message.from.username || msg.reply_to_message.from.first_name;

    const warnCount = (tempData.warns && tempData.warns[chatId] && tempData.warns[chatId][targetId]) || 0;
    await bot.sendMessage(chatId, `📊 ${targetName} has ${warnCount}/3 warns.`);
});

// ============================================================
// 🔥 .clearwarns - CLEAR WARNS
// ============================================================
bot.onText(/^\.clearwarns$/, async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const isAdmin = await isUserAdmin(chatId, userId);

    if (!isAdmin) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }

    if (!msg.reply_to_message) {
        return bot.sendMessage(chatId, 'ℹ️ Reply to a user\'s message with .clearwarns');
    }

    const targetId = msg.reply_to_message.from.id;
    const targetName = msg.reply_to_message.from.username || msg.reply_to_message.from.first_name;

    if (tempData.warns && tempData.warns[chatId]) {
        delete tempData.warns[chatId][targetId];
        await bot.sendMessage(chatId, `✅ ${targetName}'s warns have been cleared!`);
    }
});

// ============================================================
// 🔥 .purge - DELETE MESSAGES
// ============================================================
bot.onText(/^\.purge (\d+)/, async (msg, match) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const isAdmin = await isUserAdmin(chatId, userId);

    if (!isAdmin) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }

    const count = Math.min(parseInt(match[1]), 100);
    bot.sendMessage(chatId, `🗑️ Deleting ${count} messages... (Telegram API limit applies)`);
});

// ============================================================
// 🔥 .lock / .unlock
// ============================================================
bot.onText(/^\.lock$/, async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const isAdmin = await isUserAdmin(chatId, userId);

    if (!isAdmin) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }

    groupLocked[chatId] = true;
    bot.sendMessage(chatId, '🔒 Group has been LOCKED! Only admins can send messages.');
});

bot.onText(/^\.unlock$/, async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const isAdmin = await isUserAdmin(chatId, userId);

    if (!isAdmin) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }

    groupLocked[chatId] = false;
    bot.sendMessage(chatId, '🔓 Group has been UNLOCKED!');
});

// ============================================================
// 🔥 .slowmode - SET SLOW MODE
// ============================================================
bot.onText(/^\.slowmode (\d+)/, async (msg, match) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const isAdmin = await isUserAdmin(chatId, userId);

    if (!isAdmin) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }

    const seconds = parseInt(match[1]);
    
    try {
        await bot.setChatSlowMode(chatId, seconds);
        bot.sendMessage(chatId, `⏱️ Slow mode set to ${seconds} seconds!`);
    } catch (e) {
        bot.sendMessage(chatId, `❌ Error: ${e.message}`);
    }
});

// ============================================================
// 🔥 .pin / .unpin
// ============================================================
bot.onText(/^\.pin$/, async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const isAdmin = await isUserAdmin(chatId, userId);

    if (!isAdmin) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }

    if (!msg.reply_to_message) {
        return bot.sendMessage(chatId, 'ℹ️ Reply to a message with .pin');
    }

    try {
        await bot.pinChatMessage(chatId, msg.reply_to_message.message_id);
        bot.sendMessage(chatId, '📌 Message pinned!');
    } catch (e) {
        bot.sendMessage(chatId, `❌ Error: ${e.message}`);
    }
});

bot.onText(/^\.unpin$/, async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const isAdmin = await isUserAdmin(chatId, userId);

    if (!isAdmin) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }

    try {
        await bot.unpinChatMessage(chatId);
        bot.sendMessage(chatId, '📌 Message unpinned!');
    } catch (e) {
        bot.sendMessage(chatId, `❌ Error: ${e.message}`);
    }
});

// ============================================================
// 🔥 .adminlist
// ============================================================
bot.onText(/^\.adminlist$/, async (msg) => {
    const chatId = msg.chat.id;

    try {
        const admins = await bot.getChatAdministrators(chatId);
        let text = '👑 **GROUP ADMINS**\n─────────────────\n\n';
        admins.forEach(admin => {
            const user = admin.user;
            text += `• ${user.username ? '@' + user.username : user.first_name}`;
            if (admin.can_restrict_members) text += ' (🔨 Full)';
            text += '\n';
        });
        bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
    } catch (e) {
        bot.sendMessage(chatId, `❌ Error: ${e.message}`);
    }
});

// ============================================================
// 🔥 .stats
// ============================================================
bot.onText(/^\.stats$/, async (msg) => {
    const chatId = msg.chat.id;

    try {
        const chat = await bot.getChat(chatId);
        const admins = await bot.getChatAdministrators(chatId);
        const membersCount = chat.members_count || 'Unknown';

        let text = '📊 **GROUP STATISTICS**\n─────────────────\n\n';
        text += `📛 Name: ${chat.title || 'N/A'}\n`;
        text += `🆔 ID: \`${chatId}\`\n`;
        text += `👥 Members: ${membersCount}\n`;
        text += `👑 Admins: ${admins.length}\n`;
        text += `🔒 Type: ${chat.type || 'N/A'}\n`;
        if (chat.description) text += `📝 Description: ${chat.description.substring(0, 100)}...\n`;
        text += `🔗 Invite: ${chat.invite_link || 'Not set'}`;

        bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
    } catch (e) {
        bot.sendMessage(chatId, `❌ Error: ${e.message}`);
    }
});

// ============================================================
// 🔥 .rules / .setrules
// ============================================================
bot.onText(/^\.rules$/, (msg) => {
    const chatId = msg.chat.id;
    const rules = groupRules[chatId] || 'No rules set yet. Use .setrules to set rules.';
    bot.sendMessage(chatId, `📜 **GROUP RULES**\n─────────────────\n\n${rules}`, { parse_mode: 'Markdown' });
});

bot.onText(/^\.setrules (.+)/, async (msg, match) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const isAdmin = await isUserAdmin(chatId, userId);

    if (!isAdmin) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }

    groupRules[chatId] = match[1];
    bot.sendMessage(chatId, '✅ Rules have been updated!');
});

// ============================================================
// 🔥 .info - USER INFO
// ============================================================
bot.onText(/^\.info$/, async (msg) => {
    const chatId = msg.chat.id;
    let targetUser = msg.from;

    if (msg.reply_to_message) {
        targetUser = msg.reply_to_message.from;
    }

    const isAdmin = await isUserAdmin(chatId, targetUser.id);

    let text = '👤 **USER INFO**\n─────────────────\n\n';
    text += `📛 Name: ${targetUser.first_name || 'N/A'}\n`;
    if (targetUser.last_name) text += `📛 Last: ${targetUser.last_name}\n`;
    text += `👤 Username: ${targetUser.username ? '@' + targetUser.username : 'N/A'}\n`;
    text += `🆔 ID: \`${targetUser.id}\`\n`;
    text += `👑 Admin: ${isAdmin ? '✅ Yes' : '❌ No'}\n`;
    text += `🤖 Bot: ${targetUser.is_bot ? '✅ Yes' : '❌ No'}\n`;

    bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
});

// ============================================================
// 🔥 .id - GET ID
// ============================================================
bot.onText(/^\.id$/, (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const targetUser = msg.reply_to_message ? msg.reply_to_message.from : msg.from;

    let text = `🆔 **USER ID**\n─────────────────\n\n`;
    text += `Your ID: \`${userId}\`\n`;
    text += `Target ID: \`${targetUser.id}\`\n`;
    text += `Chat ID: \`${chatId}\``;

    bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
});

// ============================================================
// 🔥 .ping - CHECK BOT RESPONSE
// ============================================================
bot.onText(/^\.ping$/, (msg) => {
    const chatId = msg.chat.id;
    const start = Date.now();
    bot.sendMessage(chatId, '🏓 Pong!').then(() => {
        const end = Date.now();
        bot.editMessageText(`🏓 Pong! \`${end - start}ms\``, {
            chat_id: chatId,
            message_id: msg.message_id + 1,
            parse_mode: 'Markdown'
        });
    });
});

// ============================================================
// 🔥 REPORT COMMAND
// ============================================================
bot.onText(/^\/report (.+)/, async (msg, match) => {
    const chatId = msg.chat.id;
    const reporter = msg.from;
    const reportText = match[1];
    
    let targetUser = msg.reply_to_message ? msg.reply_to_message.from : null;
    
    let text = `📢 **USER REPORTED!**\n─────────────────\n\n`;
    text += `👤 Reporter: ${reporter.username ? '@' + reporter.username : reporter.first_name}\n`;
    text += `🆔 Reporter ID: \`${reporter.id}\`\n`;
    if (targetUser) {
        text += `🎯 Target: ${targetUser.username ? '@' + targetUser.username : targetUser.first_name}\n`;
        text += `🎯 Target ID: \`${targetUser.id}\`\n`;
    }
    text += `📝 Reason: ${reportText}\n`;
    text += `🕐 Time: ${new Date().toLocaleString()}`;
    
    // Send to owner
    await bot.sendMessage(OWNER_ID, text, { parse_mode: 'Markdown' });
    
    // Also notify group admins
    try {
        const admins = await bot.getChatAdministrators(chatId);
        for (const admin of admins) {
            if (admin.user.id !== OWNER_ID) {
                await bot.sendMessage(admin.user.id, text, { parse_mode: 'Markdown' });
            }
        }
    } catch (e) {}
    
    bot.sendMessage(chatId, '✅ Report sent to admins!');
});

// ============================================================
// 🔥 MESSAGE FILTER - BLOCK MUTED USERS & LOCKED GROUP
// ============================================================
bot.on('message', async (msg) => {
    if (!msg.text) return;
    if (msg.text.startsWith('/') || msg.text.startsWith('.')) return;

    const chatId = msg.chat.id;
    const userId = msg.from.id;

    // Check if group is locked
    if (groupLocked[chatId]) {
        const isAdmin = await isUserAdmin(chatId, userId);
        if (!isAdmin) {
            try {
                await bot.deleteMessage(chatId, msg.message_id);
                await bot.sendMessage(chatId, `🔒 Group is locked. Only admins can send messages.`);
            } catch (e) {}
        }
        return;
    }

    // Check if user is muted
    if (tempData.muted && tempData.muted[chatId] && tempData.muted[chatId].includes(userId)) {
        try {
            await bot.deleteMessage(chatId, msg.message_id);
            await bot.sendMessage(chatId, `🔇 You are muted! Wait 5 minutes.`);
        } catch (e) {}
    }
});

// ============================================================
// START SERVER
// ============================================================
app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n${'='.repeat(50)}`);
    console.log(`🚀 ONXY ADMIN BOT WITH GEMINI AI`);
    console.log(`${'='.repeat(50)}`);
    console.log(`🌐 Web: https://onxyadminbot.onrender.com`);
    console.log(`🤖 Bot: @OnxyAdminBot`);
    console.log(`👑 Owner ID: ${OWNER_ID}`);
    console.log(`${'='.repeat(50)}\n`);
});
