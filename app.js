const express = require('express');
const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');
const mongoose = require('mongoose');
const app = express();

// --- DATABASE SETUP ---
mongoose.connect('mongodb://localhost/zeyroncloud_pro');

const LogSchema = new mongoose.Schema({
    staffName: String,
    action: String, 
    details: String,
    revenue: { type: Number, default: 0 },
    customer: String,
    timestamp: { type: Date, default: Date.now }
});
const Log = mongoose.model('Log', LogSchema);

// --- DISCORD BOT ---
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });
client.on('ready', () => console.log(`Bot logged in as ${client.user.tag}`));
client.login('YOUR_DISCORD_TOKEN');

// --- SERVER CONFIG ---
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// --- UI HELPERS (Tailwind CDN & Lucide Icons) ---
const UI_HEADER = `
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://unpkg.com/lucide@latest"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700&display=swap" rel="stylesheet">
    <style>body { font-family: 'Inter', sans-serif; background-color: #0f172a; color: white; }</style>
`;

// --- ROUTES ---

// 1. OWNER ADMIN PANEL
app.get('/admin', async (req, res) => {
    const logs = await Log.find().sort({ timestamp: -1 });
    const totalRevenue = logs.reduce((acc, log) => acc + log.revenue, 0);
    const recentSales = logs.filter(l => l.revenue > 0).length;

    res.send(`
        ${UI_HEADER}
        <div class="flex min-h-screen">
            <div class="w-64 bg-slate-900 border-r border-slate-800 p-6">
                <h1 class="text-xl font-bold text-blue-500 mb-8 flex items-center gap-2">
                    <i data-lucide="cloud"></i> ZeyronCloud
                </h1>
                <nav class="space-y-4">
                    <a href="/admin" class="flex items-center gap-3 text-blue-400 bg-blue-500/10 p-3 rounded-lg"><i data-lucide="layout-dashboard"></i> Dashboard</a>
                    <a href="/staff" class="flex items-center gap-3 text-slate-400 hover:text-white p-3"><i data-lucide="user-plus"></i> Staff Portal</a>
                </nav>
            </div>

            <div class="flex-1 p-8">
                <header class="flex justify-between items-center mb-10">
                    <h2 class="text-2xl font-semibold">Owner Overview</h2>
                    <div class="text-slate-400 text-sm">System Live: ${new Date().toLocaleDateString()}</div>
                </header>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                    <div class="bg-slate-900 p-6 rounded-2xl border border-slate-800">
                        <p class="text-slate-400 text-sm">Total Revenue</p>
                        <h3 class="text-3xl font-bold text-green-400 mt-1">$${totalRevenue.toLocaleString()}</h3>
                    </div>
                    <div class="bg-slate-900 p-6 rounded-2xl border border-slate-800">
                        <p class="text-slate-400 text-sm">Total Sales</p>
                        <h3 class="text-3xl font-bold text-blue-400 mt-1">${recentSales}</h3>
                    </div>
                    <div class="bg-slate-900 p-6 rounded-2xl border border-slate-800">
                        <p class="text-slate-400 text-sm">Active Staff Logs</p>
                        <h3 class="text-3xl font-bold text-purple-400 mt-1">${logs.length}</h3>
                    </div>
                </div>

                <div class="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
                    <table class="w-full text-left">
                        <thead class="bg-slate-800/50 text-slate-400 text-sm uppercase">
                            <tr>
                                <th class="p-4">Staff</th><th class="p-4">Action</th><th class="p-4">Customer</th><th class="p-4">Revenue</th><th class="p-4">Date</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-800">
                            ${logs.map(l => `
                                <tr class="hover:bg-slate-800/30 transition">
                                    <td class="p-4 font-medium">${l.staffName}</td>
                                    <td class="p-4"><span class="px-2 py-1 bg-blue-500/10 text-blue-400 rounded text-xs">${l.action}</span></td>
                                    <td class="p-4 text-slate-300">${l.customer || 'N/A'}</td>
                                    <td class="p-4 text-green-400 font-semibold">$${l.revenue}</td>
                                    <td class="p-4 text-slate-500 text-sm">${l.timestamp.toLocaleTimeString()}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
        <script>lucide.createIcons();</script>
    `);
});

// 2. STAFF UPDATE PORTAL
app.get('/staff', (req, res) => {
    res.send(`
        ${UI_HEADER}
        <div class="min-h-screen flex items-center justify-center p-6">
            <div class="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl">
                <div class="text-center mb-8">
                    <div class="bg-blue-500 w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4">
                        <i data-lucide="pen-tool" class="text-white"></i>
                    </div>
                    <h2 class="text-2xl font-bold">Staff Log Entry</h2>
                    <p class="text-slate-400 text-sm">Update ZeyronCloud records</p>
                </div>

                <form action="/update" method="POST" class="space-y-5">
                    <div>
                        <label class="block text-xs font-semibold text-slate-500 uppercase mb-2">Staff Identity</label>
                        <input type="text" name="staffName" class="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 focus:outline-none focus:border-blue-500 transition" placeholder="Your Name" required>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-slate-500 uppercase mb-2">Customer Name</label>
                        <input type="text" name="customer" class="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 focus:outline-none focus:border-blue-500 transition" placeholder="e.g. JohnDoe#1234" required>
                    </div>
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-semibold text-slate-500 uppercase mb-2">Amount Paid</label>
                            <input type="number" name="amount" class="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 focus:outline-none focus:border-blue-500 transition" placeholder="0.00">
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-slate-500 uppercase mb-2">Status</label>
                            <select name="status" class="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 focus:outline-none focus:border-blue-500 transition text-slate-300">
                                <option value="Purchase">Purchase</option>
                                <option value="Renewal">Renewal</option>
                                <option value="Expired">Expired</option>
                            </select>
                        </div>
                    </div>
                    <button type="submit" class="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-500/20 transition transform active:scale-95">
                        Submit Log Update
                    </button>
                </form>
            </div>
        </div>
        <script>lucide.createIcons();</script>
    `);
});

// POST logic for updating
app.post('/update', async (req, res) => {
    const { staffName, customer, amount, status } = req.body;
    const rev = parseFloat(amount) || 0;

    await Log.create({
        staffName,
        customer,
        revenue: rev,
        action: status,
        details: `Server status updated to ${status}`
    });

    // Discord Notification
    const logChannel = client.channels.cache.get('YOUR_LOG_CHANNEL_ID');
    if (logChannel) {
        const embed = new EmbedBuilder()
            .setTitle('📑 New Staff Log')
            .setColor(rev > 0 ? 0x2ecc71 : 0xe74c3c)
            .addFields(
                { name: 'Staff', value: staffName, inline: true },
                { name: 'Customer', value: customer, inline: true },
                { name: 'Revenue', value: `$${rev}`, inline: true }
            )
            .setTimestamp();
        logChannel.send({ embeds: [embed] });
    }

    res.send('<body style="background:#0f172a;color:white;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;"><h2>✅ Log Submitted Successfully</h2><a href="/staff" style="color:#3b82f6;margin-top:20px;">Return to Portal</a></body>');
});

app.listen(3000, () => console.log('ZeyronCloud Pro UI running on port 3000'));
