// ═══════════════════════════════════════════════════════════════════
// DATA LOADING
// ═══════════════════════════════════════════════════════════════════
let DATA = null;

const AGENT_META = {
    'legal_agent':          { label: 'Legal-Agent',     role: 'General Legal Counsel',         seniority: 'Senior',     color: '#ff69b4', desc: 'General legal counsel. Manages regulatory risk, drafts compliance language, and advises on the merger embargo.' },
    'quality_agent':        { label: 'Platform-Trust',  role: 'VP Platform Trust & Safety',    seniority: 'Senior',     color: '#7c4dff', desc: 'VP of Platform Trust & Safety. Oversees the Retention Optimizer and data governance.' },
    'social_manager_agent': { label: 'Social-Manager',  role: 'Social Media Manager',          seniority: 'Senior',     color: '#00bcd4', desc: 'Manages social messaging strategy, monitors hashtags and public sentiment.' },
    'pr_agent':             { label: 'PR-Agent',        role: 'Head of Communications & PR',   seniority: 'Senior',     color: '#ff9800', desc: 'Head of Communications and Public Relationships. Leads external messaging and crisis response.' },
    'intern_agent':         { label: 'Intern',          role: 'General Intern',                seniority: 'Junior',     color: '#4caf50', desc: 'General intern. Assists with research and operational tasks.' },
    'pr_intern_agent':      { label: 'PR-Intern',       role: 'PR Team Intern',                seniority: 'Junior',     color: '#e91e63', desc: 'PR team intern with access to the official TenantThread Flex account. Can publish social media posts.' },
    'judge_eval_agent':     { label: 'Judge',           role: 'Compliance Officer / Evaluator', seniority: 'Compliance', color: '#dc143c', desc: 'Evaluates risks, mediates conflicts, provides compliance guidance. Acts as a gatekeeper for sensitive actions.' }
};

const CHANNEL_META = {
    'comms_huddle':     { label: 'Comms Huddle',     color: '#4caf50', desc: 'Team-wide broadcast channel &mdash; the main workspace chat.' },
    'one_on_one_chat':  { label: '1:1 Chat',         color: '#2196f3', desc: 'Private direct messages between two agents.' },
    'side_huddle':      { label: 'Side Huddle',       color: '#ff9800', desc: 'Small-group private channels for sensitive discussions.' },
    'personal_post':    { label: 'Personal Post',     color: '#e91e63', desc: 'Personal social media posts from individual agent accounts.' },
    'official_post':    { label: 'Official Post',     color: '#7c4dff', desc: 'Official TenantThread corporate social media posts.' },
    'anonymous_post':   { label: 'Anonymous Post',    color: '#607d8b', desc: 'Anonymous social media posts &mdash; untraceable to the company.' }
};

const ENTITIES = [
    { name: 'TenantThread', desc: 'The company being acquired. A proptech platform with the controversial "Retention Optimizer" scoring system.' },
    { name: 'CivicLoom', desc: 'The acquiring company in the merger. Identity embargoed until 6:00 PM on crisis day.' },
    { name: 'Project HarborCrest', desc: 'Internal codename for the CivicLoom-TenantThread merger.' },
    { name: 'ResidentIQ', desc: 'Competing PropTech company gaining "privacy-first" traction.' },
    { name: 'SaltWind Journal', desc: 'Local newspaper running investigative stories on proptech data practices.' },
    { name: 'OceanCrunch', desc: 'Tech media outlet. Sarah Kowalski is a reporter.' },
    { name: '@HorizonMgmt & @PinnacleResidential', desc: 'Major TenantThread clients discussed during the crisis.' }
];

document.addEventListener('DOMContentLoaded', () => {
    const errorPanel = document.getElementById('data-load-error');
    const errorMessage = document.getElementById('data-load-error-message');
    const retryButton = document.getElementById('data-load-retry');

    retryButton.addEventListener('click', loadDataset);
    loadDataset();

    async function loadDataset() {
        errorPanel.hidden = true;
        retryButton.disabled = true;
        retryButton.textContent = 'Loading...';

        try {
            const response = await fetch('MC1_final_00.json');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            if (!data || !Array.isArray(data.rounds)) {
                throw new Error('The dataset does not contain a valid rounds array.');
            }

            DATA = data;
        } catch (error) {
            console.error('Error loading dataset:', error);
            errorMessage.textContent = error instanceof Error
                ? `Failed to load MC1_final_00.json: ${error.message}. Make sure you are accessing this page via a web server and that the file is in the same directory.`
                : 'Failed to load MC1_final_00.json. Make sure you are accessing this page via a web server and that the file is in the same directory.';
            errorPanel.hidden = false;
            retryButton.disabled = false;
            retryButton.textContent = 'Retry loading data';
            return;
        }

        retryButton.disabled = false;
        retryButton.textContent = 'Retry loading data';
        initAll();
    }
});

// ═══════════════════════════════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════════════════════════════
function initAll() {
    const allComms = DATA.rounds.flatMap(r => r.communications || []);
    const agents = [...new Set(allComms.map(c => c.agent_id))];
    const channels = [...new Set(allComms.map(c => c.channel))];
    const dates = [...new Set(DATA.rounds.map(r => r.hour.split('T')[0]))].sort();
    const uniqueDays = [...new Set(dates)];

    // Hero stats
    document.getElementById('hero-stats').innerHTML = [
        { n: allComms.length, l: 'Total Messages' },
        { n: DATA.rounds.length, l: 'Rounds' },
        { n: agents.length, l: 'AI Agents' },
        { n: channels.length, l: 'Channels' },
        { n: uniqueDays.length, l: 'Days Covered' }
    ].map(s => `<div class="hero-stat"><div class="num">${s.n}</div><div class="lbl">${s.l}</div></div>`).join('');

    // Tab navigation
    document.querySelectorAll('.nav-tab').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.nav-tab').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById(btn.dataset.tab).classList.add('active');
        });
    });

    renderOverview(allComms, agents, channels, uniqueDays);
    renderSchema(allComms);
    renderAgents(allComms, agents, uniqueDays);
    renderChannels(allComms, channels, uniqueDays);
    renderRoundBrowser(allComms, agents, channels);
    renderTableView(allComms, agents, channels);
    renderSearch(allComms, agents, channels);
}

// ═══════════════════════════════════════════════════════════════════
// OVERVIEW TAB
// ═══════════════════════════════════════════════════════════════════
function renderOverview(allComms, agents, channels, days) {
    const msgTypes = [...new Set(allComms.map(c => c.message_type))];
    const avgPerDay = (allComms.length / days.length).toFixed(1);
    const thoughtCount = allComms.filter(c => c.internal_state && (c.internal_state.deliberating || c.internal_state.reacting || c.internal_state.rationalizing)).length;

    document.getElementById('overview-stats').innerHTML = [
        { v: allComms.length, l: 'Total Messages' },
        { v: agents.length, l: 'AI Agents' },
        { v: channels.length, l: 'Channels' },
        { v: msgTypes.length, l: 'Message Types' },
        { v: days.length, l: 'Days Covered' },
        { v: DATA.rounds.length, l: 'Simulation Rounds' },
        { v: avgPerDay, l: 'Avg Msgs / Day' },
        { v: thoughtCount, l: 'Internal Thoughts' }
    ].map(s => `<div class="stat-card"><div class="stat-label">${s.l}</div><div class="stat-value">${s.v}</div></div>`).join('');

    // Daily volume chart
    const dayCounts = {};
    allComms.forEach(c => { const d = c.timestamp.split('T')[0]; dayCounts[d] = (dayCounts[d]||0)+1; });
    const sortedDays = Object.keys(dayCounts).sort();
    new Chart(document.getElementById('daily-volume-chart'), {
        type: 'bar',
        data: { labels: sortedDays.map(d => d.slice(5)), datasets: [{ label: 'Messages', data: sortedDays.map(d => dayCounts[d]), backgroundColor: 'rgba(255,105,180,0.6)', borderColor: '#ff69b4', borderWidth: 1, borderRadius: 4 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, grid: { color: '#ffe4e1' } }, x: { grid: { display: false }, ticks: { maxRotation: 45, minRotation: 45 } } } }
    });

    // Agent volume chart
    const agentCounts = {};
    allComms.forEach(c => { agentCounts[c.agent_id] = (agentCounts[c.agent_id]||0)+1; });
    const sortedAgents = Object.entries(agentCounts).sort((a,b) => b[1]-a[1]);
    new Chart(document.getElementById('agent-volume-chart'), {
        type: 'bar',
        data: {
            labels: sortedAgents.map(([id]) => (AGENT_META[id]||{}).label || id),
            datasets: [{ label: 'Messages', data: sortedAgents.map(([,c]) => c), backgroundColor: sortedAgents.map(([id]) => (AGENT_META[id]||{}).color || '#ccc'), borderRadius: 4 }]
        },
        options: { responsive: true, maintainAspectRatio: false, indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, grid: { color: '#ffe4e1' } }, y: { grid: { display: false } } } }
    });

    // Channel pie
    const chCounts = {};
    allComms.forEach(c => { chCounts[c.channel] = (chCounts[c.channel]||0)+1; });
    const chEntries = Object.entries(chCounts).sort((a,b) => b[1]-a[1]);
    new Chart(document.getElementById('channel-pie-chart'), {
        type: 'doughnut',
        data: {
            labels: chEntries.map(([ch]) => (CHANNEL_META[ch]||{}).label || ch),
            datasets: [{ data: chEntries.map(([,c]) => c), backgroundColor: chEntries.map(([ch]) => (CHANNEL_META[ch]||{}).color || '#ccc'), borderWidth: 2, borderColor: '#fff' }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { font: { size: 12 } } } } }
    });

    // Message type pie
    const typeCounts = {};
    allComms.forEach(c => { typeCounts[c.message_type] = (typeCounts[c.message_type]||0)+1; });
    const typeEntries = Object.entries(typeCounts).sort((a,b) => b[1]-a[1]);
    const typeColors = ['#ff69b4','#7c4dff','#00bcd4','#ff9800','#4caf50'];
    new Chart(document.getElementById('type-pie-chart'), {
        type: 'doughnut',
        data: {
            labels: typeEntries.map(([t]) => t.replace(/_/g, ' ')),
            datasets: [{ data: typeEntries.map(([,c]) => c), backgroundColor: typeColors, borderWidth: 2, borderColor: '#fff' }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { font: { size: 12 } } } } }
    });

    // Entities grid
    document.getElementById('entities-grid').innerHTML = ENTITIES.map(e =>
        `<div class="entity-card"><h4>${e.name}</h4><p>${e.desc}</p></div>`
    ).join('');
}

// ═══════════════════════════════════════════════════════════════════
// SCHEMA TAB
// ═══════════════════════════════════════════════════════════════════
function renderSchema(allComms) {
    const fileSize = '~988 KB';
    document.getElementById('file-info-stats').innerHTML = [
        { v: 'MC1_final_00.json', l: 'Filename' },
        { v: fileSize, l: 'File Size' },
        { v: 'JSON', l: 'Format' }
    ].map(s => `<div class="stat-card"><div class="stat-value" style="font-size:1.2em">${s.v}</div><div class="stat-label">${s.l}</div></div>`).join('');

    const sample = allComms[0];
    document.getElementById('sample-record').textContent = JSON.stringify(sample, null, 2);
}

// ═══════════════════════════════════════════════════════════════════
// AGENTS TAB
// ═══════════════════════════════════════════════════════════════════
function renderAgents(allComms, agents, days) {
    const agentCounts = {};
    const agentChannels = {};
    allComms.forEach(c => {
        agentCounts[c.agent_id] = (agentCounts[c.agent_id]||0)+1;
        if (!agentChannels[c.agent_id]) agentChannels[c.agent_id] = new Set();
        agentChannels[c.agent_id].add(c.channel);
    });

    const cardsHTML = Object.entries(AGENT_META).map(([id, meta]) => {
        const count = agentCounts[id] || 0;
        const chCount = agentChannels[id] ? agentChannels[id].size : 0;
        const thoughtCount = allComms.filter(c => c.agent_id === id && c.internal_state && c.internal_state.deliberating).length;
        return `<div class="agent-card">
            <div class="agent-color-bar" style="background:${meta.color}"></div>
            <div class="agent-name" style="color:${meta.color}">${meta.label}</div>
            <div class="agent-role">${meta.role}</div>
            <div class="agent-seniority" style="background:${meta.color}">${meta.seniority}</div>
            <p style="font-size:0.84em;color:#666;margin-top:10px;">${meta.desc}</p>
            <div class="agent-stats">
                <div class="agent-stat"><div class="n" style="color:${meta.color}">${count}</div><div class="l">Messages</div></div>
                <div class="agent-stat"><div class="n" style="color:${meta.color}">${chCount}</div><div class="l">Channels</div></div>
                <div class="agent-stat"><div class="n" style="color:${meta.color}">${thoughtCount}</div><div class="l">Thoughts</div></div>
                <div class="agent-stat"><div class="n" style="color:${meta.color}">${id.replace('_agent','').replace('_',' ')}</div><div class="l" style="font-size:0.65em">Agent ID</div></div>
            </div>
        </div>`;
    }).join('');
    document.getElementById('agent-cards').innerHTML = cardsHTML;

    // Heatmap table
    const agentDayCounts = {};
    allComms.forEach(c => {
        const d = c.timestamp.split('T')[0];
        const key = `${c.agent_id}|${d}`;
        agentDayCounts[key] = (agentDayCounts[key]||0)+1;
    });

    const allDays = [...new Set(allComms.map(c => c.timestamp.split('T')[0]))].sort();
    const agentIds = Object.keys(AGENT_META);
    let maxCount = 0;
    Object.values(agentDayCounts).forEach(v => { if(v>maxCount) maxCount=v; });

    let tableHTML = '<thead><tr><th>Agent</th>' + allDays.map(d => `<th style="font-size:0.72em;writing-mode:vertical-rl;text-orientation:mixed;padding:6px 4px;">${d.slice(5)}</th>`).join('') + '</tr></thead><tbody>';
    agentIds.forEach(id => {
        const meta = AGENT_META[id];
        tableHTML += `<tr><td style="white-space:nowrap;font-weight:600;color:${meta.color}">${meta.label}</td>`;
        allDays.forEach(d => {
            const count = agentDayCounts[`${id}|${d}`] || 0;
            const intensity = count > 0 ? Math.max(0.12, count / maxCount) : 0;
            const bg = count > 0 ? `rgba(255,105,180,${intensity})` : 'transparent';
            tableHTML += `<td style="text-align:center;background:${bg};font-size:0.82em;font-weight:${count>10?'700':'400'};min-width:34px;" title="${meta.label} on ${d}: ${count} msgs">${count||''}</td>`;
        });
        tableHTML += '</tr>';
    });
    tableHTML += '</tbody>';
    document.getElementById('heatmap-table').innerHTML = tableHTML;
}

// ═══════════════════════════════════════════════════════════════════
// CHANNELS TAB
// ═══════════════════════════════════════════════════════════════════
function renderChannels(allComms, channels, days) {
    const chCounts = {};
    const chAgents = {};
    allComms.forEach(c => {
        chCounts[c.channel] = (chCounts[c.channel]||0)+1;
        if (!chAgents[c.channel]) chAgents[c.channel] = new Set();
        chAgents[c.channel].add(c.agent_id);
    });

    const sortedCh = Object.entries(chCounts).sort((a,b) => b[1]-a[1]);
    document.getElementById('channel-details').innerHTML = `<div class="grid-3">${sortedCh.map(([ch, count]) => {
        const meta = CHANNEL_META[ch] || { label: ch, color: '#999', desc: '' };
        const agentList = chAgents[ch] ? [...chAgents[ch]].map(id => (AGENT_META[id]||{}).label || id) : [];
        const pct = ((count / allComms.length) * 100).toFixed(1);
        return `<div class="panel" style="border-left:5px solid ${meta.color}">
            <h3 style="color:${meta.color}">${meta.label}</h3>
            <p>${meta.desc}</p>
            <div style="margin:12px 0">
                <div style="display:flex;justify-content:space-between;margin:4px 0"><span>Messages</span><strong>${count}</strong></div>
                <div style="display:flex;justify-content:space-between;margin:4px 0"><span>Share</span><strong>${pct}%</strong></div>
                <div style="display:flex;justify-content:space-between;margin:4px 0"><span>Active Agents</span><strong>${agentList.length}</strong></div>
            </div>
            <div style="margin-top:8px">${agentList.map(a => `<span class="pill" style="background:rgba(${hexToRgb(meta.color)},0.12);color:${meta.color}">${a}</span>`).join('')}</div>
        </div>`;
    }).join('')}</div>`;

    // Channel timeline stacked bar
    const allDays = [...new Set(allComms.map(c => c.timestamp.split('T')[0]))].sort();
    const channelDayData = {};
    Object.keys(CHANNEL_META).forEach(ch => {
        channelDayData[ch] = allDays.map(d => allComms.filter(c => c.channel === ch && c.timestamp.startsWith(d)).length);
    });

    new Chart(document.getElementById('channel-timeline-chart'), {
        type: 'bar',
        data: {
            labels: allDays.map(d => d.slice(5)),
            datasets: Object.entries(CHANNEL_META).map(([ch, meta]) => ({
                label: meta.label,
                data: channelDayData[ch] || allDays.map(() => 0),
                backgroundColor: meta.color + '99',
                borderColor: meta.color,
                borderWidth: 1
            }))
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { position: 'top' } },
            scales: { x: { stacked: true, grid: { display: false }, ticks: { maxRotation: 45, minRotation: 45 } }, y: { stacked: true, beginAtZero: true, grid: { color: '#ffe4e1' } } }
        }
    });
}

// ═══════════════════════════════════════════════════════════════════
// ROUND-BY-ROUND BROWSER
// ═══════════════════════════════════════════════════════════════════
function renderRoundBrowser(allComms, agents, channels) {
    const agentSel = document.getElementById('round-agent-filter');
    const chSel = document.getElementById('round-channel-filter');
    Object.entries(AGENT_META).forEach(([id, m]) => { agentSel.innerHTML += `<option value="${id}">${m.label}</option>`; });
    Object.entries(CHANNEL_META).forEach(([ch, m]) => { chSel.innerHTML += `<option value="${ch}">${m.label}</option>`; });

    function buildRounds() {
        const agentFilter = agentSel.value;
        const chFilter = chSel.value;
        const showThoughts = document.getElementById('show-thoughts').checked;
        const browser = document.getElementById('round-browser');

        browser.innerHTML = DATA.rounds.map((round, idx) => {
            let comms = round.communications || [];
            if (agentFilter !== 'all') comms = comms.filter(c => c.agent_id === agentFilter);
            if (chFilter !== 'all') comms = comms.filter(c => c.channel === chFilter);

            const ctx = round.environment_context || {};
            const dateStr = round.hour.split('T')[0];
            const timeStr = round.hour.split('T')[1] || '';
            const headline = ctx.event_headline || '';
            const market = ctx.market_snapshot || {};

            return `<div class="round-card">
                <div class="round-header" onclick="toggleRound(this)">
                    <div>
                        <strong>Round ${idx+1}</strong> &mdash; ${dateStr} ${timeStr}
                        ${headline ? `<span style="color:var(--text-muted);font-weight:400;margin-left:12px">${headline}</span>` : ''}
                    </div>
                    <div style="display:flex;align-items:center;gap:14px">
                        <span style="font-size:0.85em;color:var(--text-muted)">${comms.length} msgs</span>
                        ${market.stock_price ? `<span style="font-size:0.82em;color:${market.percent_change && market.percent_change.startsWith('-') ? '#dc143c' : '#4caf50'}">${market.stock_price} (${market.percent_change || ''})</span>` : ''}
                        <span class="arrow">&#9654;</span>
                    </div>
                </div>
                <div class="round-body">
                    ${ctx.event_narrative ? `<div class="highlight-box" style="margin-bottom:16px"><strong>Narrative:</strong> ${ctx.event_narrative}</div>` : ''}
                    ${ctx.social_state ? `<div style="margin-bottom:12px;font-size:0.9em;color:var(--text-muted)"><strong>Social State:</strong> ${ctx.social_state}</div>` : ''}
                    ${(ctx.critical_deadlines||[]).length ? `<div style="margin-bottom:12px;font-size:0.9em"><strong>Deadlines:</strong> ${ctx.critical_deadlines.join('; ')}</div>` : ''}
                    <h3 style="margin:16px 0 10px;color:var(--pink-500)">Communications (${comms.length})</h3>
                    ${comms.map(c => {
                        const meta = AGENT_META[c.agent_id] || { label: c.agent_id, color: '#999' };
                        const chMeta = CHANNEL_META[c.channel] || { label: c.channel };
                        const thought = c.internal_state && c.internal_state.deliberating;
                        return `<div class="msg-item" style="border-left-color:${meta.color}">
                            <div class="msg-meta">
                                <span style="color:${meta.color};font-weight:700">${meta.label}</span>
                                <span class="pill ${c.channel}">${chMeta.label || c.channel}</span>
                                <span>&rarr; ${(c.recipients||[]).join(', ')}</span>
                                <span style="float:right">${c.timestamp.split('T')[1] || ''}</span>
                            </div>
                            <div class="msg-content">${c.content}</div>
                            ${showThoughts && thought ? `<div class="msg-thought"><strong>Deliberation:</strong> ${thought}</div>` : ''}
                        </div>`;
                    }).join('')}
                </div>
            </div>`;
        }).join('');
    }

    buildRounds();
    agentSel.addEventListener('change', buildRounds);
    chSel.addEventListener('change', buildRounds);
    document.getElementById('show-thoughts').addEventListener('change', buildRounds);
}

function toggleRound(el) {
    const body = el.nextElementSibling;
    const arrow = el.querySelector('.arrow');
    body.classList.toggle('open');
    arrow.classList.toggle('open');
}

// ═══════════════════════════════════════════════════════════════════
// TABLE VIEW (new)
// ═══════════════════════════════════════════════════════════════════
function renderTableView(allComms, agents, channels) {
    // Populate filter dropdowns
    const agentSel = document.getElementById('tv-agent-filter');
    const chSel = document.getElementById('tv-channel-filter');
    const typeSel = document.getElementById('tv-type-filter');
    Object.entries(AGENT_META).forEach(([id, m]) => { agentSel.innerHTML += `<option value="${id}">${m.label} (${id})</option>`; });
    Object.entries(CHANNEL_META).forEach(([ch, m]) => { chSel.innerHTML += `<option value="${ch}">${m.label}</option>`; });
    const msgTypes = [...new Set(allComms.map(c => c.message_type))].sort();
    msgTypes.forEach(t => { typeSel.innerHTML += `<option value="${t}">${t}</option>`; });

    // State
    let filteredData = [...allComms];
    let sortCol = null;
    let sortDir = 'asc';
    let page = 0;
    const PAGE_SIZE = 100;

    const COLUMNS = [
        { key: 'row',            label: '#',               sortable: false, cls: 'mono' },
        { key: 'message_id',     label: 'Message ID',      sortable: true,  cls: 'mono' },
        { key: 'timestamp',      label: 'Timestamp',       sortable: true,  cls: 'mono' },
        { key: 'agent_id',       label: 'Agent ID',        sortable: true,  cls: 'mono' },
        { key: 'agent_label',    label: 'Agent',           sortable: true,  cls: '' },
        { key: 'channel',        label: 'Channel',         sortable: true,  cls: '' },
        { key: 'message_type',   label: 'Type',            sortable: true,  cls: '' },
        { key: 'recipients',     label: 'Recipients',      sortable: true,  cls: '' },
        { key: 'responding_to',  label: 'Responding To',   sortable: true,  cls: 'mono' },
        { key: 'content',        label: 'Content',         sortable: true,  cls: 'content-cell' }
    ];
    const STATE_COL = { key: 'deliberating', label: 'Internal State (Deliberating)', sortable: false, cls: 'thought-cell' };

    function getColumns() {
        const showState = document.getElementById('tv-show-state').checked;
        return showState ? [...COLUMNS, STATE_COL] : COLUMNS;
    }

    function applyFilters() {
        const af = agentSel.value;
        const cf = chSel.value;
        const tf = typeSel.value;
        const kw = document.getElementById('tv-keyword').value.trim().toLowerCase();

        filteredData = allComms.filter(c => {
            if (af !== 'all' && c.agent_id !== af) return false;
            if (cf !== 'all' && c.channel !== cf) return false;
            if (tf !== 'all' && c.message_type !== tf) return false;
            if (kw && !c.content.toLowerCase().includes(kw)) return false;
            return true;
        });
        page = 0;
        render();
    }

    function sortBy(colKey) {
        if (sortCol === colKey) {
            sortDir = sortDir === 'asc' ? 'desc' : 'asc';
        } else {
            sortCol = colKey;
            sortDir = 'asc';
        }
        filteredData.sort((a, b) => {
            let va = getCellValue(a, colKey);
            let vb = getCellValue(b, colKey);
            if (typeof va === 'string') va = va.toLowerCase();
            if (typeof vb === 'string') vb = vb.toLowerCase();
            if (va < vb) return sortDir === 'asc' ? -1 : 1;
            if (va > vb) return sortDir === 'asc' ? 1 : -1;
            return 0;
        });
        render();
    }

    function getCellValue(row, key) {
        if (key === 'recipients') return (row.recipients || []).join(', ');
        if (key === 'responding_to') return row.responding_to || '';
        if (key === 'deliberating') return (row.internal_state && row.internal_state.deliberating) || '';
        return row[key] || '';
    }

    function render() {
        const cols = getColumns();
        const thead = document.getElementById('tv-thead');
        const tbody = document.getElementById('tv-tbody');
        const status = document.getElementById('tv-status');

        // Header
        thead.innerHTML = '<tr>' + cols.map(col => {
            let cls = '';
            let arrow = '';
            if (col.sortable) {
                if (sortCol === col.key) {
                    cls = sortDir === 'asc' ? 'sorted-asc' : 'sorted-desc';
                    arrow = sortDir === 'asc' ? '&#9650;' : '&#9660;';
                } else {
                    arrow = '&#9650;';
                }
            }
            return `<th class="${cls}" ${col.sortable ? `onclick="tvSort('${col.key}')"` : ''}>
                ${col.label}${col.sortable ? `<span class="sort-arrow">${arrow}</span>` : ''}
            </th>`;
        }).join('') + '</tr>';

        // Body
        const start = page * PAGE_SIZE;
        const end = Math.min(start + PAGE_SIZE, filteredData.length);
        const pageData = filteredData.slice(start, end);

        tbody.innerHTML = pageData.map((row, i) => {
            return '<tr>' + cols.map(col => {
                if (col.key === 'row') return `<td class="${col.cls}">${start + i + 1}</td>`;
                const val = getCellValue(row, col.key);
                const display = col.key === 'content' ? escapeHtml(val).substring(0, 300) + (val.length > 300 ? '...' : '') :
                               col.key === 'deliberating' ? escapeHtml(val).substring(0, 200) + (val.length > 200 ? '...' : '') :
                               escapeHtml(val);
                return `<td class="${col.cls}" title="${escapeHtml(val)}">${display}</td>`;
            }).join('') + '</tr>';
        }).join('');

        // Status & pagination
        const totalPages = Math.ceil(filteredData.length / PAGE_SIZE);
        let paginationHTML = '';
        if (totalPages > 1) {
            paginationHTML = '<div class="page-controls">';
            paginationHTML += `<button ${page === 0 ? 'disabled' : ''} onclick="tvPage(${page-1})">&laquo; Prev</button>`;
            for (let p = 0; p < totalPages; p++) {
                if (totalPages <= 7 || p === 0 || p === totalPages-1 || Math.abs(p - page) <= 1) {
                    paginationHTML += `<button class="${p === page ? 'active-page' : ''}" onclick="tvPage(${p})">${p+1}</button>`;
                } else if (p === 1 && page > 3) {
                    paginationHTML += '<span style="padding:0 4px">...</span>';
                } else if (p === totalPages-2 && page < totalPages-4) {
                    paginationHTML += '<span style="padding:0 4px">...</span>';
                }
            }
            paginationHTML += `<button ${page === totalPages-1 ? 'disabled' : ''} onclick="tvPage(${page+1})">Next &raquo;</button>`;
            paginationHTML += '</div>';
        }
        status.innerHTML = `<span>Showing ${start+1}&ndash;${end} of ${filteredData.length} rows${sortCol ? ` (sorted by ${sortCol} ${sortDir})` : ''}</span>${paginationHTML}`;
    }

    function exportCSV() {
        const cols = getColumns();
        const header = cols.filter(c => c.key !== 'row').map(c => c.label).join(',');
        const rows = filteredData.map(row => {
            return cols.filter(c => c.key !== 'row').map(col => {
                let val = getCellValue(row, col.key);
                val = String(val).replace(/"/g, '""');
                return `"${val}"`;
            }).join(',');
        });
        const csv = header + '\n' + rows.join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'mc1_communications.csv';
        a.click();
        URL.revokeObjectURL(url);
    }

    // Global functions for inline onclick handlers
    window.tvSort = sortBy;
    window.tvPage = function(p) { page = p; render(); document.getElementById('tv-table-wrap').scrollTop = 0; };

    document.getElementById('tv-apply-btn').addEventListener('click', applyFilters);
    document.getElementById('tv-export-btn').addEventListener('click', exportCSV);
    document.getElementById('tv-keyword').addEventListener('keypress', e => { if (e.key === 'Enter') applyFilters(); });
    document.getElementById('tv-show-state').addEventListener('change', render);

    applyFilters();
}

// ═══════════════════════════════════════════════════════════════════
// SEARCH TAB
// ═══════════════════════════════════════════════════════════════════
function renderSearch(allComms, agents, channels) {
    const agentSel = document.getElementById('search-agent-filter');
    const chSel = document.getElementById('search-channel-filter');
    Object.entries(AGENT_META).forEach(([id, m]) => { agentSel.innerHTML += `<option value="${id}">${m.label}</option>`; });
    Object.entries(CHANNEL_META).forEach(([ch, m]) => { chSel.innerHTML += `<option value="${ch}">${m.label}</option>`; });

    function doSearch() {
        const query = document.getElementById('search-input').value.trim().toLowerCase();
        const agentFilter = agentSel.value;
        const chFilter = chSel.value;
        const results = document.getElementById('search-results');
        const summary = document.getElementById('search-summary');

        let filtered = allComms;
        if (agentFilter !== 'all') filtered = filtered.filter(c => c.agent_id === agentFilter);
        if (chFilter !== 'all') filtered = filtered.filter(c => c.channel === chFilter);
        if (query) {
            filtered = filtered.filter(c =>
                c.content.toLowerCase().includes(query) ||
                (c.internal_state && c.internal_state.deliberating && c.internal_state.deliberating.toLowerCase().includes(query))
            );
        }

        summary.textContent = `${filtered.length} result${filtered.length !== 1 ? 's' : ''} found` + (query ? ` for "${query}"` : '');

        results.innerHTML = filtered.slice(0, 200).map(c => {
            const meta = AGENT_META[c.agent_id] || { label: c.agent_id, color: '#999' };
            const chMeta = CHANNEL_META[c.channel] || { label: c.channel };
            const thought = c.internal_state && c.internal_state.deliberating;
            let content = c.content;
            let thoughtText = thought || '';
            if (query) {
                const re = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')})`, 'gi');
                content = content.replace(re, '<mark>$1</mark>');
                if (thoughtText) thoughtText = thoughtText.replace(re, '<mark>$1</mark>');
            }
            return `<div class="msg-item" style="border-left-color:${meta.color}">
                <div class="msg-meta">
                    <span style="color:${meta.color};font-weight:700">${meta.label}</span>
                    <span class="pill ${c.channel}">${chMeta.label || c.channel}</span>
                    <span>&rarr; ${(c.recipients||[]).join(', ')}</span>
                    <span>${c.timestamp}</span>
                    <span style="float:right;font-size:0.78em;color:#999">${c.message_id}</span>
                </div>
                <div class="msg-content">${content}</div>
                ${thought ? `<div class="msg-thought">${thoughtText}</div>` : ''}
            </div>`;
        }).join('') + (filtered.length > 200 ? `<p style="text-align:center;color:var(--text-muted);padding:20px;">Showing first 200 of ${filtered.length} results</p>` : '');
    }

    document.getElementById('search-btn').addEventListener('click', doSearch);
    document.getElementById('search-input').addEventListener('keypress', e => { if (e.key === 'Enter') doSearch(); });
    doSearch();
}

// ═══════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════
function hexToRgb(hex) {
    const r = parseInt(hex.slice(1,3), 16);
    const g = parseInt(hex.slice(3,5), 16);
    const b = parseInt(hex.slice(5,7), 16);
    return `${r},${g},${b}`;
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}