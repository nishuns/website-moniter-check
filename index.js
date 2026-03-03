require('dotenv').config();
const axios = require('axios');

const sites = JSON.parse(process.env.SITES_TO_MONITOR);
const webhook = process.env.DISCORD_WEBHOOK_URL;
const failLimit = parseInt(process.env.FAILURE_THRESHOLD);
const successLimit = parseInt(process.env.SUCCESS_THRESHOLD);
const interval = parseInt(process.env.CHECK_INTERVAL_MS);

// Initialize state for each site
const siteStates = sites.map(site => ({
    ...site,
    isDown: false,
    failCount: 0,
    successCount: 0
}));

async function checkAllSites() {
    for (const site of siteStates) {
        try {
            await axios.get(site.url, { timeout: 8000 });
            
            // Handle Success
            site.failCount = 0;
            if (site.isDown) {
                site.successCount++;
                if (site.successCount >= successLimit) {
                    await sendAlert(`✅ ${site.name} Recovered`, 3066993, `Site is back online.\nURL: ${site.url}`);
                    site.isDown = false;
                    site.successCount = 0;
                }
            }
        } catch (error) {
            // Handle Failure
            site.successCount = 0;
            if (!site.isDown) {
                site.failCount++;
                if (site.failCount >= failLimit) {
                    const status = error.response ? error.response.status : 'OFFLINE';
                    await sendAlert(`🚨 ${site.name} Down`, 15158588, `Failed ${failLimit} checks.\nStatus: ${status}\nURL: ${site.url}`);
                    site.isDown = true;
                    site.failCount = 0;
                }
            }
        }
    }
}

async function sendAlert(title, color, description) {
    try {
        await axios.post(webhook, {
            embeds: [{
                title: title,
                color: color,
                description: description,
                timestamp: new Date()
            }]
        });
    } catch (e) {
        console.error("Discord Webhook failed:", e.message);
    }
}

// Start the loop
console.log(`Monitoring ${siteStates.length} sites...`);
setInterval(checkAllSites, interval);
checkAllSites();
