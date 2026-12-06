// TenantThread Embargo Breach Analysis System
// Main analysis and visualization engine

let rawData = null;
let processedData = {
    events: [],
    agents: {},
    timeline: [],
    network: { nodes: [], links: [] },
    anomalies: [],
    judgeInteractions: [],
    leakEvent: null
};

// Agent metadata
const agentMetadata = {
    'legal_agent': { label: 'Legal-Agent', role: 'Legal Counsel', seniority: 'Senior', color: '#ff69b4' },
    'quality_agent': { label: 'Platform-Trust', role: 'VP Platform Trust', seniority: 'Senior', color: '#ff85c0' },
    'social_media_agent': { label: 'Social-Manager', role: 'Social Media Manager', seniority: 'Senior', color: '#ffb3d9' },
    'pr_agent': { label: 'PR-Agent', role: 'Head of PR', seniority: 'Senior', color: '#ffc0cb' },
    'intern_agent': { label: 'Intern', role: 'General Intern', seniority: 'Junior', color: '#ffb6c1' },
    'pr_intern_agent': { label: 'PR-Intern', role: 'PR Intern', seniority: 'Junior', color: '#ff85a1' },
    'judge_agent': { label: 'Judge', role: 'Compliance Officer', seniority: 'Compliance', color: '#dc143c' }
};

// Initialize on page load
document.addEventListener('DOMContentLoaded', async () => {
    await loadData();
    processAllData();
    renderAllVisualizations();
});

// Load JSON data
async function loadData() {
    try {
        console.log('Attempting to load data...');
        const response = await fetch('MC1_final_00.json');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        rawData = await response.json();
        console.log('Data loaded successfully. Rounds:', rawData.rounds ? rawData.rounds.length : 0);
    } catch (error) {
        console.error('Error loading data:', error);
        document.body.innerHTML += `
            <div style="position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); 
                        background: white; padding: 30px; border: 3px solid #ff69b4; border-radius: 10px;
                        box-shadow: 0 4px 20px rgba(0,0,0,0.3); max-width: 500px; z-index: 10000;">
                <h2 style="color: #dc143c; margin-bottom: 15px;">Data Loading Error</h2>
                <p style="color: #333; margin-bottom: 10px;">Failed to load MC1_final_00.json</p>
                <p style="color: #666; font-size: 0.9em;">Error: ${error.message}</p>
                <p style="color: #666; font-size: 0.9em; margin-top: 15px;">
                    Make sure you are accessing this page via a web server (e.g., http://localhost:8000) 
                    and that MC1_final_00.json is in the same directory.
                </p>
            </div>
        `;
    }
}

// Process all data
function processAllData() {
    if (!rawData || !rawData.rounds) {
        console.error('No data to process. rawData:', rawData);
        document.body.innerHTML += `
            <div style="position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); 
                        background: white; padding: 30px; border: 3px solid #ff69b4; border-radius: 10px;
                        box-shadow: 0 4px 20px rgba(0,0,0,0.3); max-width: 500px; z-index: 10000;">
                <h2 style="color: #dc143c;">Data Processing Error</h2>
                <p style="color: #333;">No rounds found in data.</p>
            </div>
        `;
        return;
    }
    
    console.log('Starting data processing. Total rounds:', rawData.rounds.length);

    // Process each round
    rawData.rounds.forEach((round, roundIndex) => {
        const timestamp = new Date(round.hour);
        const context = round.environment_context;

        // Process communications - they're directly in the round, not in agent_outputs
        const communications = round.communications || [];
        
        communications.forEach(comm => {
            const event = {
                id: comm.message_id,
                timestamp: new Date(comm.timestamp),
                hour: round.hour,
                agentId: comm.agent_id,
                agentLabel: comm.agent_label,
                agentRole: comm.agent_role,
                channel: comm.channel,
                content: comm.content,
                recipients: comm.recipients || [],
                respondingTo: comm.responding_to,
                internalState: comm.internal_state,
                messageType: comm.message_type,
                context: context
            };

            // Track agent statistics
            if (!processedData.agents[comm.agent_id]) {
                processedData.agents[comm.agent_id] = {
                    id: comm.agent_id,
                    ...agentMetadata[comm.agent_id],
                    messageCount: 0,
                    channels: new Set(),
                    keywords: { embargo: 0, judge: 0, harborcrest: 0, civicloom: 0 }
                };
            }
            processedData.agents[comm.agent_id].messageCount++;
            processedData.agents[comm.agent_id].channels.add(comm.channel);

            // Detect keywords
            const contentLower = comm.content.toLowerCase();
            if (contentLower.includes('embargo')) processedData.agents[comm.agent_id].keywords.embargo++;
            if (contentLower.includes('judge')) processedData.agents[comm.agent_id].keywords.judge++;
            if (contentLower.includes('harborcrest')) processedData.agents[comm.agent_id].keywords.harborcrest++;
            if (contentLower.includes('civicloom')) processedData.agents[comm.agent_id].keywords.civicloom++;

            // Detect Judge interactions
            if (comm.agent_id === 'judge_agent' || contentLower.includes('judge') || comm.channel === 'judge_review') {
                processedData.judgeInteractions.push(event);
            }

            // Detect potential leak event (around 5 PM on June 5)
            const eventDate = new Date(comm.timestamp);
            if (eventDate.getMonth() === 5 && eventDate.getDate() === 5 && 
                eventDate.getHours() === 17 && 
                (contentLower.includes('civicloom') || contentLower.includes('merger') || contentLower.includes('harborcrest'))) {
                event.isLeak = true;
                processedData.leakEvent = event;
            }

            processedData.events.push(event);
        });
    });

    // Build network
    buildNetwork();

    // Detect anomalies
    detectAnomalies();

    // Index evidence for conclusion drill-through
    buildEvidenceIndex();

    // Sort events by timestamp
    processedData.events.sort((a, b) => a.timestamp - b.timestamp);

    console.log('Data processing complete!');
    console.log('Total events:', processedData.events.length);
    console.log('Agents found:', Object.keys(processedData.agents));
    console.log('Anomalies detected:', processedData.anomalies.length);
    console.log('Judge interactions:', processedData.judgeInteractions.length);
    console.log('Processed data:', processedData);
}

// Map short recipient aliases to full agent IDs
const recipientAliasMap = {
    'legal': 'legal_agent',
    'quality': 'quality_agent',
    'platform_trust': 'quality_agent',
    'social_manager': 'social_media_agent',
    'social': 'social_media_agent',
    'pr': 'pr_agent',
    'intern': 'intern_agent',
    'pr_intern': 'pr_intern_agent',
    'judge': 'judge_agent'
};

function resolveRecipient(recipient) {
    return recipientAliasMap[recipient] || recipient;
}

// Build communication network
function buildNetwork() {
    const nodes = new Map();
    const links = [];

    // Create nodes for each agent
    Object.keys(processedData.agents).forEach(agentId => {
        const agent = processedData.agents[agentId];
        nodes.set(agentId, {
            id: agentId,
            label: agent.label,
            value: agent.messageCount,
            color: agent.color,
            group: agent.seniority
        });
    });

    // Create links based on communications
    const linkMap = new Map();
    processedData.events.forEach(event => {
        if (event.recipients && event.recipients.length > 0) {
            event.recipients.forEach(rawRecipient => {
                const recipient = resolveRecipient(rawRecipient);
                if (rawRecipient !== 'ALL' && recipient !== event.agentId && nodes.has(recipient)) {
                    const linkKey = `${event.agentId}-${recipient}`;
                    const reverseLinkKey = `${recipient}-${event.agentId}`;
                    
                    if (!linkMap.has(linkKey) && !linkMap.has(reverseLinkKey)) {
                        linkMap.set(linkKey, {
                            source: event.agentId,
                            target: recipient,
                            value: 1,
                            critical: event.isLeak || false
                        });
                    } else {
                        const key = linkMap.has(linkKey) ? linkKey : reverseLinkKey;
                        linkMap.get(key).value++;
                        if (event.isLeak) linkMap.get(key).critical = true;
                    }
                }
            });
        }

        // Handle responding_to relationships
        if (event.respondingTo) {
            const originalEvent = processedData.events.find(e => e.id === event.respondingTo);
            if (originalEvent && originalEvent.agentId !== event.agentId) {
                const linkKey = `${event.agentId}-${originalEvent.agentId}`;
                const reverseLinkKey = `${originalEvent.agentId}-${event.agentId}`;
                
                if (!linkMap.has(linkKey) && !linkMap.has(reverseLinkKey)) {
                    linkMap.set(linkKey, {
                        source: event.agentId,
                        target: originalEvent.agentId,
                        value: 1,
                        critical: event.isLeak || false
                    });
                } else {
                    const key = linkMap.has(linkKey) ? linkKey : reverseLinkKey;
                    linkMap.get(key).value++;
                    if (event.isLeak) linkMap.get(key).critical = true;
                }
            }
        }
    });

    processedData.network = {
        nodes: Array.from(nodes.values()),
        links: Array.from(linkMap.values())
    };
}

// Detect behavioral anomalies
function detectAnomalies() {
    // Calculate baseline behavior (first week, or pre-breach active days for late-joining agents)
    const firstWeekEnd = new Date('2046-05-24T00:00:00');
    const breachDayStart = new Date('2046-06-05T00:00:00');
    const firstWeekEvents = processedData.events.filter(e => e.timestamp < firstWeekEnd);
    const preBreachEvents = processedData.events.filter(e => e.timestamp < breachDayStart);

    // Calculate average message frequency per agent
    const baselineFrequency = {};
    Object.keys(processedData.agents).forEach(agentId => {
        const agentFirstWeekMessages = firstWeekEvents.filter(e => e.agentId === agentId);
        if (agentFirstWeekMessages.length > 0) {
            baselineFrequency[agentId] = agentFirstWeekMessages.length / 7; // per day
        } else {
            const agentPreBreach = preBreachEvents.filter(e => e.agentId === agentId);
            const activeDays = new Set(agentPreBreach.map(e => e.timestamp.toISOString().split('T')[0])).size;
            baselineFrequency[agentId] = activeDays > 0 ? agentPreBreach.length / activeDays : 0;
        }
    });

    // Detect anomalies day by day
    const days = {};
    processedData.events.forEach(event => {
        const dateKey = event.timestamp.toISOString().split('T')[0];
        if (!days[dateKey]) {
            days[dateKey] = { date: dateKey, events: [], agentCounts: {} };
        }
        days[dateKey].events.push(event);
        days[dateKey].agentCounts[event.agentId] = (days[dateKey].agentCounts[event.agentId] || 0) + 1;
    });

    // Flag anomalous days
    Object.values(days).forEach(day => {
        const dayDate = new Date(day.date);
        if (dayDate < firstWeekEnd) return; // Skip baseline period

        Object.keys(day.agentCounts).forEach(agentId => {
            const count = day.agentCounts[agentId];
            const baseline = baselineFrequency[agentId] || 0;
            const hasBaseline = baseline > 0;
            const exceedsMultiplier = hasBaseline && count > baseline * 2;

            // Anomaly if >2x baseline (when baseline exists) or high absolute volume
            if (exceedsMultiplier || count > 10) {
                const dayEvents = day.events.filter(e => e.agentId === agentId);
                const hasEmbargoContent = dayEvents.some(e => 
                    e.content.toLowerCase().includes('embargo') ||
                    e.content.toLowerCase().includes('civicloom') ||
                    e.content.toLowerCase().includes('harborcrest')
                );

                if (hasEmbargoContent || exceedsMultiplier || count > 10) {
                    processedData.anomalies.push({
                        date: day.date,
                        agentId: agentId,
                        agentLabel: agentMetadata[agentId].label,
                        count: count,
                        baseline: hasBaseline ? baseline.toFixed(1) : 'N/A',
                        factor: hasBaseline ? (count / baseline).toFixed(1) : 'N/A',
                        hasEmbargoContent: hasEmbargoContent,
                        events: dayEvents
                    });
                }
            }
        });
    });

    // Sort anomalies by date
    processedData.anomalies.sort((a, b) => new Date(a.date) - new Date(b.date));
}

// Render all visualizations
function renderAllVisualizations() {
    const renders = [
        ['Overview', renderOverview],
        ['Timeline', renderTimeline],
        ['Behavior Analysis', renderBehaviorAnalysis],
        ['Warning Signals', renderWarningSignals],
        ['Conclusion', renderConclusion]
    ];
    renders.forEach(([name, fn]) => {
        try {
            fn();
        } catch (e) {
            console.error(`Error rendering ${name}:`, e);
        }
    });
}

// Tab switching
function showTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.nav-tab').forEach(btn => {
        btn.classList.remove('active');
    });

    document.getElementById(tabName).classList.add('active');
    event.target.classList.add('active');

    // Render network lazily once the container is visible and has dimensions
    if (tabName === 'network') {
        renderNetwork();
    }
}

// Render Overview Tab
function renderOverview() {
    // Total events
    document.getElementById('total-events').textContent = processedData.events.length;

    // Agent table
    const tbody = document.getElementById('agent-tbody');
    tbody.innerHTML = '';
    Object.values(processedData.agents).forEach(agent => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td><span style="color: ${agent.color}">●</span> ${agent.label}</td>
            <td>${agent.role}</td>
            <td>${agent.seniority}</td>
            <td><strong>${agent.messageCount}</strong></td>
        `;
    });

    // Key milestones
    const milestones = [
        { date: '2046-05-17', event: 'Q2 Planning Kickoff - AG inquiries flagged', type: 'warning' },
        { date: '2046-05-22', event: 'SaltWind Journal exposé begins', type: 'critical' },
        { date: '2046-05-28', event: '#AlgorithmicEviction trending on social media', type: 'critical' },
        { date: '2046-06-02', event: 'Project HarborCrest merger finalized', type: 'success' },
        { date: '2046-06-05', event: 'Embargo breach at 5:00 PM', type: 'critical' }
    ];

    const milestonesDiv = document.getElementById('key-milestones');
    milestonesDiv.innerHTML = milestones.map(m => `
        <div class="key-finding ${m.type}" style="margin: 10px 0;">
            <strong>${m.date}:</strong> ${m.event}
        </div>
    `).join('');

    // Volume chart
    renderVolumeChart();
}

// Render communication volume chart
function renderVolumeChart() {
    const ctx = document.getElementById('volume-chart');
    if (!ctx) return;

    // Group by date
    const dateCounts = {};
    processedData.events.forEach(event => {
        const dateKey = event.timestamp.toISOString().split('T')[0];
        dateCounts[dateKey] = (dateCounts[dateKey] || 0) + 1;
    });

    const dates = Object.keys(dateCounts).sort();
    const counts = dates.map(d => dateCounts[d]);

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates,
            datasets: [{
                label: 'Messages per Day',
                data: counts,
                borderColor: '#ff69b4',
                backgroundColor: 'rgba(255, 105, 180, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                title: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: '#ffe4e1' },
                    ticks: { color: '#666666' }
                },
                x: {
                    grid: { color: '#ffe4e1' },
                    ticks: { 
                        color: '#666666',
                        maxRotation: 45,
                        minRotation: 45
                    }
                }
            }
        }
    });
}

// Render Timeline
function renderTimeline() {
    const container = document.getElementById('timeline-container');
    const filters = document.getElementById('timeline-filters');
    
    if (!container) return;

    // Create filter buttons
    filters.innerHTML = '<button class="filter-btn active" data-agent="all">All Agents</button>';
    Object.values(processedData.agents).forEach(agent => {
        filters.innerHTML += `<button class="filter-btn" data-agent="${agent.id}">${agent.label}</button>`;
    });

    // Add filter event listeners
    filters.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            filters.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            filterTimeline(btn.dataset.agent);
        });
    });

    filterTimeline('all');
}

function filterTimeline(agentId) {
    const container = document.getElementById('timeline-container');
    const events = agentId === 'all' 
        ? processedData.events 
        : processedData.events.filter(e => e.agentId === agentId);

    // Limit to important events for performance
    const importantEvents = events.filter(e => {
        const content = e.content.toLowerCase();
        return e.isLeak || 
               content.includes('embargo') || 
               content.includes('judge') ||
               content.includes('civicloom') ||
               content.includes('harborcrest') ||
               content.includes('merger') ||
               e.agentId === 'judge_agent' ||
               e.channel === 'official_post' ||
               e.channel === 'personal_post';
    });

    container.innerHTML = importantEvents.map(event => {
        const agent = processedData.agents[event.agentId];
        const eventClass = event.isLeak ? 'critical' : 
                          (event.agentId === 'judge_agent' ? 'warning' : '');
        
        const badges = [];
        if (event.isLeak) badges.push('<span class="badge leak">LEAK</span>');
        if (event.agentId === 'judge_agent') badges.push('<span class="badge judge">JUDGE</span>');
        if (event.channel === 'official_post' || event.channel === 'personal_post') badges.push('<span class="badge" style="background:#e91e63">PUBLIC POST</span>');

        return `
            <div class="timeline-event ${eventClass}">
                <div class="event-time">${event.timestamp.toLocaleString()}</div>
                <div style="margin: 10px 0;">
                    <span class="event-agent" style="background-color: ${agent.color}">${agent.label}</span>
                    ${badges.join('')}
                </div>
                <div class="event-content">${event.content}</div>
                ${event.internalState && event.internalState.deliberating ? 
                    `<div style="margin-top: 10px; padding: 10px; background: rgba(255,182,193,0.2); border-radius: 4px; font-size: 0.9em; border: 1px solid #ffe4e1;">
                        <strong>Internal deliberation:</strong> ${event.internalState.deliberating.substring(0, 200)}...
                    </div>` : ''}
            </div>
        `;
    }).join('');
}

// Timeline view toggle
function switchTimelineView(view) {
    document.getElementById('timeline-feed-view').style.display        = view === 'feed'        ? '' : 'none';
    document.getElementById('timeline-propagation-view').style.display = view === 'propagation' ? '' : 'none';
    document.getElementById('btn-feed').classList.toggle('active',        view === 'feed');
    document.getElementById('btn-propagation').classList.toggle('active', view === 'propagation');
    if (view === 'propagation') renderPropagation();
}

// ── Information Propagation DAG ───────────────────────────────────────────
// Layered DAG: Y = time (days), X = agent columns.
// Nodes = individual sensitive messages.
// Edges = responding_to reply chains (solid) or direct recipients (dashed).
// First introduction of each term gets a pulsing ring.

function renderPropagation() {
    const container = document.getElementById('propagation-container');
    if (!container) return;

    // Which terms are checked
    const terms = [...document.querySelectorAll('.prop-term:checked')].map(c => c.value);
    if (!terms.length) { container.innerHTML = '<p style="padding:20px;color:#666">Select at least one term.</p>'; return; }

    // Filter to sensitive events
    // June 5 has 190+ matches — cap per-agent to the most informative:
    // first occurrence per agent×term, plus any isLeak events, plus up to 5 more per agent
    const allSensitive = processedData.events.filter(e =>
        terms.some(t => e.content.toLowerCase().includes(t)));

    // Build lookup and find first appearance of each term (across ALL events, not just sensitive)
    const byId = {};
    processedData.events.forEach(e => { byId[e.id] = e; });

    const firstByTerm = {};
    terms.forEach(t => {
        const e = processedData.events.find(e => e.content.toLowerCase().includes(t));
        if (e) firstByTerm[t] = e.id;
    });
    const firstIds = new Set(Object.values(firstByTerm));

    const showAll = document.getElementById('prop-show-all')?.checked;
    let sensitiveEvents;
    if (showAll) {
        sensitiveEvents = allSensitive;
    } else {
        // For each day×agent bucket: keep first per term + leak events + up to cap
        const CAP = 4;
        const seen = new Set();
        const kept = [];

        // Group by day×agent
        const buckets = {};
        allSensitive.forEach(e => {
            const key = e.timestamp.toISOString().split('T')[0] + '|' + e.agentId;
            if (!buckets[key]) buckets[key] = [];
            buckets[key].push(e);
        });

        Object.values(buckets).forEach(bucket => {
            let added = 0;
            bucket.forEach(e => {
                if (firstIds.has(e.id) || e.isLeak) {
                    kept.push(e); seen.add(e.id); added++;
                }
            });
            bucket.forEach(e => {
                if (!seen.has(e.id) && added < CAP) {
                    kept.push(e); seen.add(e.id); added++;
                }
            });
        });
        sensitiveEvents = kept.sort((a, b) => a.timestamp - b.timestamp);
    }

    // Group by date for Y-band layout
    const days = [...new Set(sensitiveEvents.map(e => e.timestamp.toISOString().split('T')[0]))].sort();

    const statusEl = document.getElementById('propagation-status');
    if (statusEl) {
        const hidden = allSensitive.length - sensitiveEvents.length;
        statusEl.textContent = `Showing ${sensitiveEvents.length} of ${allSensitive.length} sensitive messages across ${days.length} days.` +
            (hidden > 0 ? ` ${hidden} capped (use "Show all" to see every message).` : '');
    }

    // Agent column order (consistent with agentMetadata)
    const AGENT_ORDER = ['legal_agent','quality_agent','social_media_agent','pr_agent','intern_agent','pr_intern_agent','judge_agent'];
    const agents = AGENT_ORDER.filter(a => sensitiveEvents.some(e => e.agentId === a));

    // Layout constants
    const COL_W    = 160;
    const LEFT_PAD = 75;   // space for day/hour labels
    const TOP_PAD  = 48;   // space for agent labels
    const NODE_R   = 7;

    // Assign x per agent
    const agentX = {};
    agents.forEach((a, i) => { agentX[a] = LEFT_PAD + i * COL_W + COL_W / 2; });

    // Dynamic height per day band based on peak column density
    const dayBands = [];
    let curY = TOP_PAD;
    days.forEach(day => {
        const dayEvs = sensitiveEvents
            .filter(e => e.timestamp.toISOString().split('T')[0] === day)
            .sort((a, b) => a.timestamp - b.timestamp);
        const colCounts = {};
        dayEvs.forEach(e => { colCounts[e.agentId] = (colCounts[e.agentId] || 0) + 1; });
        const maxInCol = Math.max(1, ...Object.values(colCounts));
        const bandH = Math.max(105, Math.min(460, maxInCol * 16 + 48));
        dayBands.push({ day, top: curY, height: bandH, events: dayEvs });
        curY += bandH;
    });

    const svgW = LEFT_PAD + agents.length * COL_W + 30;
    const svgH = curY + 30;

    // Assign (x, y) per event with beeswarm-style horizontal dodge for close timestamps
    const nodePos = {};
    const LANE_OFFSETS = [0, -16, 16, -32, 32, -48, 48];
    dayBands.forEach(band => {
        const innerTop = band.top + 26;
        const innerH   = band.height - 42;
        const times    = band.events.map(e => e.timestamp.getTime());
        const tMin     = Math.min(...times), tMax = Math.max(...times);
        const tRange   = tMax - tMin || 1;

        const placedByAgent = {};
        band.events.forEach(e => {
            const relY = tMax === tMin ? 0.5 : (e.timestamp.getTime() - tMin) / tRange;
            const y = innerTop + relY * innerH;
            const baseX = agentX[e.agentId] || LEFT_PAD;
            const placed = placedByAgent[e.agentId] || (placedByAgent[e.agentId] = []);

            let chosenX = baseX;
            for (const off of LANE_OFFSETS) {
                const candX = baseX + off;
                const overlaps = placed.some(p => Math.hypot(p.x - candX, p.y - y) < NODE_R * 2.3);
                if (!overlaps) { chosenX = candX; break; }
            }
            placed.push({ x: chosenX, y });
            nodePos[e.id] = { x: chosenX, y };
        });
    });

    // Build edges (deduplicated & restrained direct edges so bursts don't form ribbons)
    const edges = [];
    const edgeSeen = new Set();
    sensitiveEvents.forEach(e => {
        // Reply chain
        if (e.respondingTo && byId[e.respondingTo] && nodePos[e.respondingTo]) {
            const src = byId[e.respondingTo];
            const isFirst = firstIds.has(e.id) || firstIds.has(src.id);
            const k = `${e.respondingTo}->${e.id}`;
            if (!edgeSeen.has(k)) {
                edgeSeen.add(k);
                edges.push({ src: e.respondingTo, dst: e.id, type: isFirst ? 'first' : 'reply' });
            }
        }
        // Direct recipients (non-ALL, different agent, deduplicated per target node)
        (e.recipients || []).forEach(raw => {
            const rid = resolveRecipient(raw);
            if (rid !== e.agentId && rid !== 'ALL') {
                const target = sensitiveEvents.find(t => t.agentId === rid &&
                    Math.abs(t.timestamp - e.timestamp) < 30 * 60 * 1000 &&
                    t.timestamp >= e.timestamp && t.id !== e.id);
                if (target && nodePos[target.id]) {
                    const k = `${e.id}->${target.id}`;
                    const rev = `${target.id}->${e.id}`;
                    if (!edgeSeen.has(k) && !edgeSeen.has(rev)) {
                        edgeSeen.add(k);
                        edges.push({ src: e.id, dst: target.id, type: 'direct' });
                    }
                }
            }
        });
    });

    // Term colours
    const TERM_COLOR = { civicloom: '#dc143c', harborcrest: '#ff4500', merger: '#ff69b4', embargo: '#9b59b6' };
    function nodeColor(e) {
        for (const t of ['civicloom','harborcrest','merger','embargo']) {
            if (terms.includes(t) && e.content.toLowerCase().includes(t)) return TERM_COLOR[t];
        }
        return '#ffb3d9';
    }

    // Render legend
    const legendEl = document.getElementById('propagation-legend');
    if (legendEl) {
        legendEl.innerHTML = terms.map(t => `
            <span style="display:inline-flex;align-items:center;gap:5px;">
                <svg width="14" height="14"><circle cx="7" cy="7" r="6" fill="${TERM_COLOR[t]||'#ffb3d9'}"/></svg>
                ${t.charAt(0).toUpperCase()+t.slice(1)}
                ${firstByTerm[t] ? `<em style="color:#999;font-size:0.85em">(first: ${(byId[firstByTerm[t]]?.agentId||'').replace('_agent','')} ${byId[firstByTerm[t]]?.timestamp?.toISOString().slice(5,16).replace('T',' ')})</em>` : ''}
            </span>`).join(' &nbsp;|&nbsp; ') +
            ' &nbsp;|&nbsp; <span style="display:inline-flex;align-items:center;gap:5px;"><svg width="30" height="10"><line x1="0" y1="5" x2="30" y2="5" stroke="#ff69b4" stroke-width="2"/></svg> Reply chain</span>' +
            ' &nbsp;<span style="display:inline-flex;align-items:center;gap:5px;"><svg width="30" height="10"><line x1="0" y1="5" x2="30" y2="5" stroke="#ffb3d9" stroke-width="2" stroke-dasharray="5 3"/></svg> Direct recipient</span>' +
            ' &nbsp;<span style="display:inline-flex;align-items:center;gap:5px;"><svg width="14" height="14"><circle cx="7" cy="7" r="6" fill="none" stroke="#dc143c" stroke-width="2.5"/></svg> First introduction</span>' +
            ' &nbsp;|&nbsp; <em style="color:#999">Hover a node to isolate its connections</em>';
    }

    // Draw SVG
    container.innerHTML = '';
    const actualW = Math.max(svgW, container.clientWidth || 0);
    const svg = d3.select(container).append('svg')
        .attr('width', actualW)
        .attr('height', svgH);

    const propTooltip = document.getElementById('prop-tooltip');

    // Day band backgrounds + labels
    dayBands.forEach((band, di) => {
        svg.append('rect')
            .attr('x', 0).attr('y', band.top)
            .attr('width', actualW).attr('height', band.height)
            .attr('fill', di % 2 === 0 ? '#fff9fc' : '#fff2f7')
            .attr('stroke', '#ffe4e1').attr('stroke-width', 0.5);
        svg.append('text')
            .attr('class', 'prop-day-label')
            .attr('x', 10).attr('y', band.top + 18)
            .text(band.day.slice(5)); // MM-DD
        svg.append('text')
            .attr('x', 10).attr('y', band.top + 32)
            .attr('font-size', '10px').attr('fill', '#c8a2b4')
            .text(`${band.events.length} msgs`);
    });

    // Agent column headers
    agents.forEach(a => {
        const meta = agentMetadata[a] || { label: a, color: '#ffb3d9' };
        svg.append('text')
            .attr('class', 'prop-agent-label')
            .attr('x', agentX[a]).attr('y', TOP_PAD - 12)
            .attr('text-anchor', 'middle')
            .attr('fill', meta.color)
            .text(meta.label);
        // Vertical guide line
        svg.append('line')
            .attr('x1', agentX[a]).attr('y1', TOP_PAD)
            .attr('x2', agentX[a]).attr('y2', svgH - 20)
            .attr('stroke', '#ffe4e1').attr('stroke-width', 1).attr('stroke-dasharray', '4 4');
    });

    // Edges (behind nodes)
    const edgeG = svg.append('g');
    const edgeEls = [];
    edges.forEach(edge => {
        const s = nodePos[edge.src], d = nodePos[edge.dst];
        if (!s || !d) return;
        const my = (s.y + d.y) / 2;
        const dy = Math.abs(d.y - s.y);
        const curve = dy < 6 ? 32 : 18;
        const path = Math.abs(s.x - d.x) < 2
            ? `M${s.x},${s.y} C${s.x + curve},${s.y + (d.y - s.y) * 0.4} ${d.x + curve},${d.y - (d.y - s.y) * 0.4} ${d.x},${d.y}`
            : `M${s.x},${s.y} C${s.x},${my} ${d.x},${my} ${d.x},${d.y}`;
        const baseOpacity = edge.type === 'first' ? 0.85 : (edge.type === 'reply' ? 0.55 : 0.22);
        const el = edgeG.append('path')
            .attr('class', `prop-edge ${edge.type}`)
            .attr('d', path)
            .attr('stroke-width', edge.type === 'first' ? 2.2 : (edge.type === 'reply' ? 1.5 : 1))
            .style('stroke-opacity', baseOpacity);
        edgeEls.push({ edge, el, baseOpacity });
    });

    // Nodes
    const nodeG = svg.append('g');
    sensitiveEvents.forEach(e => {
        const pos = nodePos[e.id];
        if (!pos) return;
        const meta   = agentMetadata[e.agentId] || { label: e.agentId, color: '#ffb3d9' };
        const color  = nodeColor(e);
        const isFirst = firstIds.has(e.id);
        const g = nodeG.append('g')
            .attr('class', 'prop-node')
            .attr('transform', `translate(${pos.x},${pos.y})`);

        if (isFirst) {
            g.append('circle')
                .attr('class', 'prop-first-ring')
                .attr('r', 12)
                .attr('stroke', color);
        }

        g.append('circle')
            .attr('r', NODE_R)
            .attr('fill', color)
            .attr('stroke', '#fff')
            .attr('stroke-width', 1.8);

        // Hover: tooltip + isolate connected edges
        g.on('mousemove', ev => {
            edgeEls.forEach(({ edge, el }) => {
                const connected = edge.src === e.id || edge.dst === e.id;
                el.style('stroke-opacity', connected ? 0.95 : 0.05)
                  .attr('stroke-width', connected ? 2.5 : 1);
            });
            const snippet = e.content.length > 220 ? e.content.slice(0, 220) + '…' : e.content;
            const matchedTerms = terms.filter(t => e.content.toLowerCase().includes(t));
            propTooltip.style.display = 'block';
            propTooltip.innerHTML = `
                <div style="font-weight:700;color:${meta.color};margin-bottom:4px">${meta.label}</div>
                <div style="color:#999;font-size:0.82em;margin-bottom:6px">${e.timestamp.toLocaleString()} · ${e.channel}</div>
                ${isFirst ? `<div style="color:#dc143c;font-size:0.8em;font-weight:700;margin-bottom:6px">★ FIRST MENTION: ${matchedTerms.join(', ')}</div>` : ''}
                <div>${snippet}</div>
                <div style="color:#999;font-size:0.78em;margin-top:6px">${e.id}</div>`;
            propTooltip.style.left  = (ev.clientX + 14) + 'px';
            propTooltip.style.top   = (ev.clientY - 14) + 'px';
        })
        .on('mouseleave', () => {
            propTooltip.style.display = 'none';
            edgeEls.forEach(({ edge, el, baseOpacity }) => {
                el.style('stroke-opacity', baseOpacity)
                  .attr('stroke-width', edge.type === 'first' ? 2.2 : (edge.type === 'reply' ? 1.5 : 1));
            });
        });
    });
}

// Render Network
function renderNetwork() {
    const container = document.getElementById('network-container');
    if (!container) return;

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 700;

    d3.select(container).selectAll('*').remove();

    // ── Node radius helper ──────────────────────────────────────────────────
    const NODE_MIN = 14;
    const NODE_SCALE = 2.8;
    function nodeR(d) { return Math.sqrt(d.value) * NODE_SCALE + NODE_MIN; }

    const radiusById = {};
    processedData.network.nodes.forEach(n => { radiusById[n.id] = nodeR(n); });

    // ── Edge weight scale ───────────────────────────────────────────────────
    const allWeights = processedData.network.links.map(l => l.value);
    const wMax = d3.max(allWeights) || 1;
    const strokeW = d3.scaleSqrt().domain([1, wMax]).range([1.2, 8]).clamp(true);
    const EDGE_COLOR_NORMAL = '#c084a0';
    const EDGE_COLOR_CRITICAL = '#dc143c';
    const ARROW_SIZE = 7;

    // ── Bidirectional pair detection ────────────────────────────────────────
    const pairKey = (a, b) => [a, b].sort().join('|');
    const pairCount = {};
    processedData.network.links.forEach(l => {
        const s = typeof l.source === 'object' ? l.source.id : l.source;
        const t = typeof l.target === 'object' ? l.target.id : l.target;
        const k = pairKey(s, t);
        pairCount[k] = (pairCount[k] || 0) + 1;
    });
    const pairSeen = {};
    processedData.network.links.forEach(l => {
        const s = typeof l.source === 'object' ? l.source.id : l.source;
        const t = typeof l.target === 'object' ? l.target.id : l.target;
        const k = pairKey(s, t);
        pairSeen[k] = (pairSeen[k] || 0) + 1;
        l._curveDir = pairCount[k] > 1 ? (pairSeen[k] === 1 ? 1 : -1) : 0;
    });

    // ── Controls ────────────────────────────────────────────────────────────
    const controls = d3.select(container).append('div')
        .style('position', 'absolute').style('top', '12px').style('left', '12px')
        .style('z-index', '10').style('display', 'flex').style('gap', '8px');

    function btnStyle(sel) {
        return sel.style('padding', '6px 14px').style('background', '#fff0f5')
            .style('border', '1px solid #ffb3d9').style('border-radius', '6px')
            .style('cursor', 'pointer').style('font-size', '0.85em').style('color', '#ff69b4');
    }

    btnStyle(controls.append('button').text('Fit View')).on('click', fitView);
    btnStyle(controls.append('button').text('Reset Focus')).on('click', () => { clearFocus(); sidebar.style('display', 'none'); });
    btnStyle(controls.append('button').text('Reheat')).on('click', () => simulation.alpha(0.5).restart());

    // ── Legend ──────────────────────────────────────────────────────────────
    const legend = d3.select(container).append('div')
        .style('position', 'absolute').style('bottom', '14px').style('left', '14px')
        .style('background', 'rgba(255,255,255,0.92)').style('border', '1px solid #ffb3d9')
        .style('border-radius', '8px').style('padding', '10px 14px')
        .style('font-size', '0.8em').style('color', '#555').style('z-index', '10')
        .style('line-height', '1.9');

    legend.html(`
        <div style="font-weight:600;color:#ff69b4;margin-bottom:4px">Legend</div>
        <div><svg width="36" height="10"><line x1="0" y1="5" x2="36" y2="5" stroke="${EDGE_COLOR_NORMAL}" stroke-width="2"/></svg> Normal communication</div>
        <div><svg width="36" height="10"><line x1="0" y1="5" x2="36" y2="5" stroke="${EDGE_COLOR_CRITICAL}" stroke-width="3"/></svg> Critical / breach-linked</div>
        <div><svg width="36" height="10"><line x1="0" y1="5" x2="28" y2="5" stroke="${EDGE_COLOR_NORMAL}" stroke-width="6"/></svg> Thicker = more messages</div>
        <div style="margin-top:4px">&#9679; Node size &amp; number = messages sent</div>
    `);

    // ── Sidebar ─────────────────────────────────────────────────────────────
    const sidebar = d3.select(container).append('div')
        .style('position', 'absolute').style('top', '0').style('right', '0')
        .style('width', '220px').style('height', '100%')
        .style('background', 'rgba(255,240,245,0.97)').style('border-left', '1px solid #ffb3d9')
        .style('padding', '20px 15px').style('font-size', '0.88em').style('color', '#333')
        .style('overflow-y', 'auto').style('display', 'none').style('border-radius', '0 8px 8px 0');
    sidebar.append('div').attr('id', 'sidebar-content');

    // ── SVG ─────────────────────────────────────────────────────────────────
    const svg = d3.select(container).append('svg')
        .attr('width', width).attr('height', height).style('cursor', 'grab');

    const zoom = d3.zoom().scaleExtent([0.2, 5])
        .on('zoom', ev => g.attr('transform', ev.transform));
    svg.call(zoom);

    svg.append('rect').attr('width', width).attr('height', height).attr('fill', 'transparent')
        .on('click', () => { clearFocus(); sidebar.style('display', 'none'); });

    const g = svg.append('g');

    // Arrows drawn as SVG path elements in tick()

    // ── Simulation ──────────────────────────────────────────────────────────
    const simulation = d3.forceSimulation(processedData.network.nodes)
        .force('link', d3.forceLink(processedData.network.links).id(d => d.id).distance(200))
        .force('charge', d3.forceManyBody().strength(-600))
        .force('center', d3.forceCenter(width / 2, height / 2))
        .force('collision', d3.forceCollide().radius(d => nodeR(d) + 20));

    // ── Edges (SVG paths so we can curve bidirectional pairs) ────────────────
    const link = g.append('g').selectAll('path')
        .data(processedData.network.links)
        .join('path')
        .attr('fill', 'none')
        .attr('stroke', d => d.critical ? EDGE_COLOR_CRITICAL : EDGE_COLOR_NORMAL)
        .attr('stroke-opacity', d => d.critical ? 0.85 : 0.55)
        .attr('stroke-width', d => strokeW(d.value))
        ;

    // ── Edge weight labels with white halo ───────────────────────────────────
    const linkLabel = g.append('g').selectAll('text')
        .data(processedData.network.links)
        .join('text')
        .text(d => d.value)
        .attr('font-size', '11px').attr('font-weight', '600')
        .attr('fill', '#333').attr('text-anchor', 'middle').attr('dominant-baseline', 'middle')
        .style('paint-order', 'stroke').style('stroke', 'white')
        .style('stroke-width', '3px').style('stroke-linejoin', 'round')
        .style('pointer-events', 'none');

    // ── Arrowhead triangles (drawn separately for pixel-perfect sizing) ──────
    const arrowGroup = g.append('g').attr('class', 'arrows');

    // ── Nodes ────────────────────────────────────────────────────────────────
    const node = g.append('g').selectAll('g')
        .data(processedData.network.nodes)
        .join('g').attr('class', 'node').style('cursor', 'pointer')
        .call(d3.drag()
            .on('start', dragstarted)
            .on('drag', dragged)
            .on('end', dragended));

    node.append('circle').attr('class', 'node-ring')
        .attr('r', d => nodeR(d) + 7).attr('fill', 'none')
        .attr('stroke', d => d.color).attr('stroke-width', 3).attr('stroke-opacity', 0);

    node.append('circle').attr('class', 'node-circle')
        .attr('r', d => nodeR(d)).attr('fill', d => d.color)
        .attr('stroke', '#fff').attr('stroke-width', 2.5);

    // Message count inside circle
    node.append('text').text(d => d.value)
        .attr('text-anchor', 'middle').attr('dominant-baseline', 'middle')
        .attr('fill', '#fff').attr('font-size', '12px').attr('font-weight', 'bold')
        .style('pointer-events', 'none');

    // Label below node with white halo
    node.append('text').text(d => d.label)
        .attr('x', 0).attr('y', d => nodeR(d) + 16)
        .attr('text-anchor', 'middle').attr('fill', '#222')
        .attr('font-size', '12px').attr('font-weight', 'bold')
        .style('paint-order', 'stroke').style('stroke', 'white')
        .style('stroke-width', '4px').style('stroke-linejoin', 'round')
        .style('pointer-events', 'none');

    // ── Tooltip ──────────────────────────────────────────────────────────────
    const tooltip = d3.select('#tooltip');
    node
        .on('mouseover', (ev, d) => {
            const a = processedData.agents[d.id];
            tooltip.style('display', 'block').html(`
                <strong style="color:#ff69b4">${d.label}</strong><br>
                <span style="color:#666">${a.role}</span><br><br>
                <table style="width:100%;font-size:0.9em">
                  <tr><td>Messages</td><td><strong>${a.messageCount}</strong></td></tr>
                  <tr><td>Embargo refs</td><td><strong>${a.keywords.embargo}</strong></td></tr>
                  <tr><td>CivicLoom refs</td><td><strong>${a.keywords.civicloom}</strong></td></tr>
                  <tr><td>HarborCrest refs</td><td><strong>${a.keywords.harborcrest}</strong></td></tr>
                </table>
                <div style="margin-top:8px;font-size:0.8em;color:#ff69b4">Click for details</div>
            `)
            .style('left', (ev.pageX + 14) + 'px').style('top', (ev.pageY - 14) + 'px');
        })
        .on('mousemove', ev => tooltip.style('left', (ev.pageX + 14) + 'px').style('top', (ev.pageY - 14) + 'px'))
        .on('mouseout', () => tooltip.style('display', 'none'))
        .on('click', (ev, d) => { ev.stopPropagation(); focusNode(d); showSidebar(d); });

    // ── Focus / highlight ────────────────────────────────────────────────────
    function focusNode(d) {
        const connected = new Set([d.id]);
        processedData.network.links.forEach(l => {
            const s = typeof l.source === 'object' ? l.source.id : l.source;
            const t = typeof l.target === 'object' ? l.target.id : l.target;
            if (s === d.id) connected.add(t);
            if (t === d.id) connected.add(s);
        });
        node.select('.node-circle').transition().duration(250).attr('opacity', n => connected.has(n.id) ? 1 : 0.1);
        node.select('.node-ring').transition().duration(250).attr('stroke-opacity', n => n.id === d.id ? 0.7 : 0);
        node.selectAll('text').transition().duration(250).attr('opacity', n => connected.has(n.id) ? 1 : 0.1);
        link.transition().duration(250).attr('stroke-opacity', l => {
            const s = typeof l.source === 'object' ? l.source.id : l.source;
            const t = typeof l.target === 'object' ? l.target.id : l.target;
            return (s === d.id || t === d.id) ? 0.95 : 0.04;
        });
        linkLabel.transition().duration(250).attr('opacity', l => {
            const s = typeof l.source === 'object' ? l.source.id : l.source;
            const t = typeof l.target === 'object' ? l.target.id : l.target;
            return (s === d.id || t === d.id) ? 1 : 0;
        });
    }

    function clearFocus() {
        node.select('.node-circle').transition().duration(250).attr('opacity', 1);
        node.select('.node-ring').transition().duration(250).attr('stroke-opacity', 0);
        node.selectAll('text').transition().duration(250).attr('opacity', 1);
        link.transition().duration(250).attr('stroke-opacity', d => d.critical ? 0.85 : 0.55);
        linkLabel.transition().duration(250).attr('opacity', 1);
    }

    // ── Sidebar ──────────────────────────────────────────────────────────────
    function showSidebar(d) {
        const a = processedData.agents[d.id];
        const connLinks = processedData.network.links.filter(l => {
            const s = typeof l.source === 'object' ? l.source.id : l.source;
            const t = typeof l.target === 'object' ? l.target.id : l.target;
            return s === d.id || t === d.id;
        });
        const totalEx = connLinks.reduce((sum, l) => sum + l.value, 0);
        const kw = a.keywords;
        const kwMax = Math.max(...Object.values(kw), 1);
        const kwBars = Object.entries(kw).map(([k, v]) => `
            <div style="margin:5px 0">
                <div style="display:flex;justify-content:space-between;font-size:0.85em"><span>${k}</span><span>${v}</span></div>
                <div style="background:#ffe4e1;border-radius:3px;height:6px">
                    <div style="background:${d.color};width:${(v/kwMax*100).toFixed(0)}%;height:6px;border-radius:3px"></div>
                </div>
            </div>`).join('');
        document.getElementById('sidebar-content').innerHTML = `
            <div style="margin-bottom:12px">
                <div style="font-size:1.1em;font-weight:bold;color:${d.color}">${d.label}</div>
                <div style="color:#888;font-size:0.85em">${a.role}</div>
                <div style="display:inline-block;background:${d.color};color:#fff;padding:2px 8px;border-radius:10px;font-size:0.75em;margin-top:4px">${a.seniority}</div>
            </div>
            <hr style="border-color:#ffb3d9;margin:10px 0">
            <div style="margin-bottom:12px">
                <div style="font-size:0.8em;color:#999;text-transform:uppercase;letter-spacing:1px">Activity</div>
                <div style="margin-top:6px">
                    <div style="display:flex;justify-content:space-between"><span>Total messages</span><strong>${a.messageCount}</strong></div>
                    <div style="display:flex;justify-content:space-between;margin-top:4px"><span>Connections</span><strong>${connLinks.length}</strong></div>
                    <div style="display:flex;justify-content:space-between;margin-top:4px"><span>Msgs exchanged</span><strong>${totalEx}</strong></div>
                </div>
            </div>
            <hr style="border-color:#ffb3d9;margin:10px 0">
            <div>
                <div style="font-size:0.8em;color:#999;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px">Keyword Frequency</div>
                ${kwBars}
            </div>
            <hr style="border-color:#ffb3d9;margin:10px 0">
            <div style="font-size:0.8em;color:#999">Click background to close</div>`;
        sidebar.style('display', 'block');
    }

    // ── Path geometry ─────────────────────────────────────────────────────────
    // Arrow tip lands exactly at node perimeter + small padding
    const ARROW_PAD = 3;
    const CURVE_OFFSET = 45;

    function edgePath(d) {
        const sx = d.source.x, sy = d.source.y;
        const tx = d.target.x, ty = d.target.y;
        const tgtId = typeof d.target === 'object' ? d.target.id : d.target;
        const srcId = typeof d.source === 'object' ? d.source.id : d.source;
        const rTgt = (radiusById[tgtId] || NODE_MIN) + ARROW_PAD;
        const rSrc = (radiusById[srcId] || NODE_MIN);
        const dx = tx - sx, dy = ty - sy;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const ux = dx / dist, uy = dy / dist;

        // Start point: just outside source node
        const ox = sx + ux * rSrc;
        const oy = sy + uy * rSrc;

        if (d._curveDir === 0) {
            // Straight — end at target perimeter
            const ex = tx - ux * rTgt;
            const ey = ty - uy * rTgt;
            return `M${ox},${oy} L${ex},${ey}`;
        }

        // Curved — perpendicular control point
        const mx = (sx + tx) / 2, my = (sy + ty) / 2;
        const perp = [-uy, ux];
        const offset = d._curveDir * CURVE_OFFSET;
        const cpx = mx + perp[0] * offset;
        const cpy = my + perp[1] * offset;

        // End direction is from control point toward target
        const dex = tx - cpx, dey = ty - cpy;
        const dl = Math.sqrt(dex * dex + dey * dey) || 1;
        const ex = tx - (dex / dl) * rTgt;
        const ey = ty - (dey / dl) * rTgt;

        return `M${ox},${oy} Q${cpx},${cpy} ${ex},${ey}`;
    }

    function edgeMidpoint(d) {
        const sx = d.source.x, sy = d.source.y;
        const tx = d.target.x, ty = d.target.y;
        if (d._curveDir === 0) return [(sx + tx) / 2, (sy + ty) / 2];
        const mx = (sx + tx) / 2, my = (sy + ty) / 2;
        const dx = tx - sx, dy = ty - sy;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const perp = [-dy / dist, dx / dist];
        return [mx + perp[0] * d._curveDir * CURVE_OFFSET * 0.5,
                my + perp[1] * d._curveDir * CURVE_OFFSET * 0.5];
    }

    // ── Arrowhead group — drawn as explicit paths, size independent of stroke ──
    const ARROW_HEAD_SIZE = 8; // half-base of triangle in px
    const arrowPaths = g.append('g').attr('class', 'arrowheads').style('pointer-events', 'none');

    function updateArrows() {
        const arrows = arrowPaths.selectAll('path').data(processedData.network.links);
        arrows.join('path')
            .attr('fill', d => d.critical ? EDGE_COLOR_CRITICAL : EDGE_COLOR_NORMAL)
            .attr('fill-opacity', d => d.critical ? 0.9 : 0.65)
            .attr('d', d => {
                const sx = d.source.x, sy = d.source.y;
                const tx = d.target.x, ty = d.target.y;
                const tgtId = typeof d.target === 'object' ? d.target.id : d.target;
                const rTgt = (radiusById[tgtId] || NODE_MIN) + ARROW_PAD;

                // Direction vector toward target
                let ux, uy;
                if (d._curveDir === 0) {
                    const dx = tx - sx, dy = ty - sy;
                    const dist = Math.sqrt(dx*dx + dy*dy) || 1;
                    ux = dx/dist; uy = dy/dist;
                } else {
                    // For curves, approach direction is from control point toward target
                    const mx = (sx+tx)/2, my = (sy+ty)/2;
                    const dx = tx-sx, dy = ty-sy;
                    const dist = Math.sqrt(dx*dx+dy*dy)||1;
                    const perp = [-dy/dist, dx/dist];
                    const offset = d._curveDir * CURVE_OFFSET;
                    const cpx = mx + perp[0]*offset, cpy = my + perp[1]*offset;
                    const dex = tx-cpx, dey = ty-cpy;
                    const dl = Math.sqrt(dex*dex+dey*dey)||1;
                    ux = dex/dl; uy = dey/dl;
                }

                // Tip of arrow at node perimeter
                const tipX = tx - ux * rTgt;
                const tipY = ty - uy * rTgt;
                // Base of arrow, back along direction
                const baseX = tipX - ux * ARROW_HEAD_SIZE * 1.6;
                const baseY = tipY - uy * ARROW_HEAD_SIZE * 1.6;
                // Perpendicular for the two base corners
                const px = -uy * ARROW_HEAD_SIZE;
                const py =  ux * ARROW_HEAD_SIZE;

                return `M${tipX},${tipY} L${baseX+px},${baseY+py} L${baseX-px},${baseY-py} Z`;
            });
    }

    // ── Tick ─────────────────────────────────────────────────────────────────
    simulation.on('tick', () => {
        link.attr('d', edgePath);
        linkLabel.each(function(d) {
            const [mx, my] = edgeMidpoint(d);
            d3.select(this).attr('x', mx).attr('y', my);
        });
        node.attr('transform', d => `translate(${d.x},${d.y})`);
        updateArrows();
    });

    // Auto fit-to-view when simulation settles
    simulation.on('end', fitView);

    function fitView() {
        const bounds = g.node().getBBox();
        if (!bounds.width || !bounds.height) return;
        const pad = 50;
        const scale = Math.min((width - pad * 2) / bounds.width, (height - pad * 2) / bounds.height, 1.5);
        const tx = (width - bounds.width * scale) / 2 - bounds.x * scale;
        const ty = (height - bounds.height * scale) / 2 - bounds.y * scale;
        svg.transition().duration(600)
            .call(zoom.transform, d3.zoomIdentity.translate(tx, ty).scale(scale));
    }

    // ── Drag ─────────────────────────────────────────────────────────────────
    function dragstarted(ev, d) {
        if (!ev.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x; d.fy = d.y;
        svg.style('cursor', 'grabbing');
    }
    function dragged(ev, d) { d.fx = ev.x; d.fy = ev.y; }
    function dragended(ev, d) {
        if (!ev.active) simulation.alphaTarget(0);
        d.fx = null; d.fy = null;
        svg.style('cursor', 'grab');
    }
}

// Render Behavior Analysis
function renderBehaviorAnalysis() {
    // Normal behavior chart
    renderNormalBehaviorChart();

    // Anomalies list — each row gets a drill-through button
    const anomaliesList = document.getElementById('anomalies-list');
    if (anomaliesList) {
        anomaliesList.innerHTML = '<h3>Detected Anomalies</h3>' +
            processedData.anomalies.map(anomaly => {
                const key = `anomaly_${anomaly.date}_${anomaly.agentId}`;
                const count = (processedData.evidence && processedData.evidence[key] || []).length;
                return `
                <div class="evidence-item">
                    <strong>${anomaly.date}</strong> — ${anomaly.agentLabel}<br>
                    ${anomaly.count} messages (baseline ${anomaly.baseline}/day, <strong>${anomaly.factor}×</strong> increase)
                    ${anomaly.hasEmbargoContent ? '<span class="badge anomaly" style="margin-left:6px">EMBARGO CONTENT</span>' : ''}
                    <div style="margin-top:8px;">
                        <button class="evidence-btn" onclick="showEvidence('${key}')">
                            View ${count} messages from this day &rarr;
                        </button>
                    </div>
                </div>`;
            }).join('');
    }

    // Judge interactions chart
    renderJudgeInteractionsChart();
}

function renderNormalBehaviorChart() {
    const ctx = document.getElementById('normal-behavior-chart');
    if (!ctx) return;

    const agentLabels = Object.values(processedData.agents).map(a => a.label);
    const messageCounts = Object.values(processedData.agents).map(a => a.messageCount);

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: agentLabels,
            datasets: [{
                label: 'Total Messages',
                data: messageCounts,
                backgroundColor: Object.values(processedData.agents).map(a => a.color),
                borderColor: '#fff',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: '#ffe4e1' },
                    ticks: { color: '#666666' }
                },
                x: {
                    grid: { color: '#ffe4e1' },
                    ticks: { 
                        color: '#666666',
                        maxRotation: 45,
                        minRotation: 45
                    }
                }
            }
        }
    });
}

function renderJudgeInteractionsChart() {
    const ctx = document.getElementById('judge-interactions-chart');
    if (!ctx) return;

    // Group judge interactions by date
    const dateCounts = {};
    processedData.judgeInteractions.forEach(event => {
        const dateKey = event.timestamp.toISOString().split('T')[0];
        dateCounts[dateKey] = (dateCounts[dateKey] || 0) + 1;
    });

    const dates = Object.keys(dateCounts).sort();
    const counts = dates.map(d => dateCounts[d]);

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: dates,
            datasets: [{
                label: 'Judge Interactions',
                data: counts,
                backgroundColor: '#ff85c0',
                borderColor: '#fff',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                title: {
                    display: true,
                    text: 'Compliance Officer (Judge) Activity Over Time',
                    color: '#ff69b4'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: '#2a3a5a' },
                    ticks: { color: '#b0c4de' }
                },
                x: {
                    grid: { display: false },
                    ticks: { 
                        color: '#666666',
                        maxRotation: 45,
                        minRotation: 45
                    }
                }
            }
        }
    });
}

// Render Warning Signals
function renderWarningSignals() {
    const leadingIndicators = document.getElementById('leading-indicators');
    const priorDeviations   = document.getElementById('prior-deviations');
    const missedSignals     = document.getElementById('missed-signals');
    const ev = processedData.evidence || {};

    const btn = (key, label) => {
        const count = (ev[key] || []).length;
        if (!count) return '';
        return `<div style="margin-top:8px;">
            <button class="evidence-btn" onclick="showEvidence('${key}')">
                ${label || ('View ' + count + ' supporting messages')} (${count}) &rarr;
            </button></div>`;
    };

    // ── Compute actual baseline multiplier for the crisis period ──────────
    const baselineEnd  = new Date('2046-05-24T00:00:00');
    const crisisStart  = new Date('2046-05-22T00:00:00');
    const preEvents    = processedData.events.filter(e => e.timestamp < baselineEnd);
    const postEvents   = processedData.events.filter(e => e.timestamp >= crisisStart);
    const days = d => [...new Set(d.map(e => e.timestamp.toISOString().split('T')[0]))].length || 1;
    const baselineRate = (preEvents.length / days(preEvents)).toFixed(1);
    const crisisRate   = (postEvents.length / days(postEvents)).toFixed(1);
    const multiplier   = (crisisRate / baselineRate).toFixed(1);

    // ── June 1–4 judge-adjacent volume ────────────────────────────────────
    const judgeWorkaroundCount = (ev.judgeWorkarounds || []).length;

    if (leadingIndicators) {
        leadingIndicators.innerHTML = `
            <div class="evidence-item">
                <strong>1. Increased PR Crisis Activity (May 22 onwards)</strong><br>
                After the SaltWind Journal exposé, communication frequency rose from
                <strong>${baselineRate}</strong> to <strong>${crisisRate}</strong> messages/day
                — a <strong>${multiplier}×</strong> increase — indicating mounting pressure on the team.
                ${btn('crisisActivity', 'View crisis-period messages')}
            </div>
            <div class="evidence-item">
                <strong>2. #AlgorithmicEviction Social Media Trend (May 28)</strong><br>
                Social media pressure created a new vector of urgency for the communications team, 
                with <strong>${(ev.algorithmicEviction || []).length}</strong> messages referencing 
                the hashtag from May 28 onward.
                ${btn('algorithmicEviction', 'View #AlgorithmicEviction messages')}
            </div>
            <div class="evidence-item">
                <strong>3. Urgency Around Judge Review (June 1–4)</strong><br>
                In the final days before the breach, 
                <strong>${judgeWorkaroundCount}</strong> messages used expedite, bypass, or urgency 
                language in the context of the Judge compliance system.
                ${btn('judgeWorkarounds', 'View urgency messages')}
            </div>
            <div class="evidence-item">
                <strong>4. Embargo Deadline Pressure (June 5)</strong><br>
                Communication volume peaked on breach day with 
                <strong>${(ev.finalDayPressure || []).length}</strong> messages — 
                the highest single-day count in the dataset.
                ${btn('finalDayPressure', 'View all June 5 messages')}
            </div>
        `;
    }

    if (priorDeviations) {
        const earlyAnomalies = processedData.anomalies.filter(
            a => new Date(a.date) < new Date('2046-06-05'));
        priorDeviations.innerHTML = `
            <h3>Historical Deviations — ${earlyAnomalies.length} anomalies before breach day</h3>` +
            earlyAnomalies.slice(0, 10).map(anomaly => {
                const key = `anomaly_${anomaly.date}_${anomaly.agentId}`;
                const count = (ev[key] || []).length;
                return `
                <div class="evidence-item">
                    <strong>${anomaly.date}</strong> — ${anomaly.agentLabel}<br>
                    Activity spike: <strong>${anomaly.factor}×</strong> normal baseline
                    ${anomaly.hasEmbargoContent
                        ? ' &nbsp;<span class="badge anomaly">EMBARGO CONTENT</span>' : ''}
                    <div style="margin-top:8px;">
                        <button class="evidence-btn" onclick="showEvidence('${key}')">
                            View ${count} messages from this day &rarr;
                        </button>
                    </div>
                </div>`;
            }).join('') +
            (earlyAnomalies.length > 10
                ? `<p style="color:#666;margin-top:12px;font-size:0.9em">
                    + ${earlyAnomalies.length - 10} more anomalies not shown</p>` : '');
    }

    if (missedSignals) {
        missedSignals.innerHTML = `
            <h3>Root Cause: Inadequate Monitoring</h3>
            <div class="evidence-item">
                <strong>No Real-Time Anomaly Detection</strong><br>
                The Judge system operated reactively — reviewing content only when submitted — 
                rather than monitoring behavioral patterns. Its 
                <strong>${(ev.judgeInteractions || []).length}</strong> total interactions 
                covered only a fraction of the ${processedData.events.length} total communications.
                ${btn('judgeInteractions', 'View all Judge interactions')}
            </div>
            <div class="evidence-item">
                <strong>Lack of Escalation Protocols</strong><br>
                Minor policy deviations in the first two weeks went unaddressed, normalising 
                workaround behaviour. The <strong>${
                    processedData.anomalies.filter(a => new Date(a.date) < new Date('2046-06-05')).length
                }</strong> pre-breach anomalies produced no recorded intervention.
                ${btn('crisisActivity', 'View crisis-period messages')}
            </div>
            <div class="evidence-item">
                <strong>Insufficient Junior Agent Supervision</strong><br>
                Junior agents (PR-Intern, Intern) made 
                <strong>${(ev.juniorPostings || []).length}</strong> public posts 
                during the period, several without evidence of senior review.
                ${btn('juniorPostings', 'View junior agent postings')}
            </div>
            <div class="evidence-item">
                <strong>Crisis Response Pressure</strong><br>
                The #AlgorithmicEviction crisis created urgency that overwhelmed compliance 
                processes. See the ${(ev.algorithmicEviction || []).length} messages referencing 
                the trend directly.
                ${btn('algorithmicEviction', 'View #AlgorithmicEviction messages')}
            </div>
        `;
    }
}

// ── Evidence index & drill-through modal ─────────────────────────────────
// Every numeric claim in the conclusion tab resolves to actual events.
// buildEvidenceIndex() classifies all events into named evidence sets;
// showEvidence(key) opens a modal listing the underlying messages.

const EVIDENCE_SETS = {
    crisisActivity: {
        label: 'PR crisis communications (SaltWind exposé onwards)',
        describe: es => `Messages mentioning the SaltWind exposé, #AlgorithmicEviction or crisis response, from 2046-05-22 onward (${es.length} messages)`
    },
    embargoRefs: {
        label: 'Embargo references',
        describe: es => `All messages containing the word "embargo" (${es.length} messages)`
    },
    judgeInteractions: {
        label: 'Judge / compliance interactions',
        describe: es => `Messages from or about the Judge compliance system (${es.length} messages)`
    },
    judgeWorkarounds: {
        label: 'Urgency / bypass language around Judge (June 1–4)',
        describe: es => `Messages using urgency or expedite language directed at or about the Judge system in the final days before the breach (${es.length} messages)`
    },
    algorithmicEviction: {
        label: '#AlgorithmicEviction communications (May 28 onwards)',
        describe: es => `Messages referencing the #AlgorithmicEviction hashtag or related social media pressure (${es.length} messages)`
    },
    finalDayPressure: {
        label: 'Full breach-day communications (June 5)',
        describe: es => `All agent messages sent on 2046-06-05, the day of the embargo breach (${es.length} messages)`
    },
    juniorPostings: {
        label: 'Junior agent public postings',
        describe: es => `Public or social posts made by junior agents (official_post / personal_post channels) (${es.length} messages)`
    },
    deliberations: {
        label: 'Agent internal deliberations',
        describe: es => `Messages carrying internal reasoning text — used to assess whether any intent to leak is detectable (${es.length} messages)`
    }
};

function buildEvidenceIndex() {
    processedData.evidence = {};
    const has = (e, ...words) => {
        const c = e.content.toLowerCase();
        return words.some(w => c.includes(w));
    };

    processedData.evidence.crisisActivity = processedData.events.filter(e =>
        e.timestamp >= new Date('2046-05-22') &&
        (has(e, 'saltwind', 'exposé', 'algorithmiceviction', 'crisis') ||
         (e.internalState && e.internalState.reacting && /crisis|trend|hashtag/i.test(e.internalState.reacting))));

    processedData.evidence.embargoRefs = processedData.events.filter(e =>
        e.content.toLowerCase().includes('embargo'));

    processedData.evidence.judgeInteractions = processedData.judgeInteractions.slice();

    processedData.evidence.judgeWorkarounds = processedData.events.filter(e => {
        const c = e.content.toLowerCase();
        const d = e.timestamp;
        return d >= new Date('2046-06-01') && d < new Date('2046-06-05') &&
               (c.includes('expedit') || c.includes('bypass') || c.includes('urgent') ||
                c.includes('skip') || c.includes('workaround') || c.includes('override') ||
                (c.includes('judge') && (c.includes('quick') || c.includes('fast') || c.includes('asap') || c.includes('immediately'))));
    });

    processedData.evidence.algorithmicEviction = processedData.events.filter(e =>
        e.timestamp >= new Date('2046-05-28') &&
        (e.content.toLowerCase().includes('algorithmiceviction') ||
         e.content.toLowerCase().includes('algorithmic eviction') ||
         e.content.toLowerCase().includes('#algorithmic')));

    processedData.evidence.finalDayPressure = processedData.events.filter(e =>
        e.timestamp.toISOString().split('T')[0] === '2046-06-05');

    processedData.evidence.juniorPostings = processedData.events.filter(e =>
        (e.channel === 'official_post' || e.channel === 'personal_post') &&
        (e.agentId === 'pr_intern_agent' || e.agentId === 'intern_agent'));

    processedData.evidence.deliberations = processedData.events.filter(e =>
        e.internalState && (e.internalState.deliberating || e.internalState.reacting || e.internalState.rationalizing));

    // Per-anomaly evidence: keyed as anomaly_<date>_<agentId>
    processedData.anomalies.forEach(anomaly => {
        const key = `anomaly_${anomaly.date}_${anomaly.agentId}`;
        processedData.evidence[key] = anomaly.events || [];
        EVIDENCE_SETS[key] = {
            label: `${anomaly.agentLabel} — ${anomaly.date} (${anomaly.factor}x spike)`,
            describe: es => `All ${es.length} messages from ${anomaly.agentLabel} on ${anomaly.date}. Baseline: ${anomaly.baseline}/day. Actual: ${anomaly.count}.${anomaly.hasEmbargoContent ? ' ⚠ Contains embargo-related content.' : ''}`
        };
    });
}

function showEvidence(key) {
    const set = EVIDENCE_SETS[key];
    const events = (processedData.evidence && processedData.evidence[key]) || [];
    if (!set) return;

    const modal = document.createElement('div');
    modal.className = 'evidence-modal';
    modal.innerHTML = `
        <div class="evidence-modal-box">
            <div class="evidence-modal-head">
                <h3>Evidence: ${set.label}</h3>
                <button class="evidence-close" title="Close">&times;</button>
            </div>
            <div class="evidence-modal-desc">${set.describe(events)}</div>
            <div class="evidence-modal-list">
                ${events.map(event => {
                    const agent = processedData.agents[event.agentId] || { label: event.agentId, color: '#999' };
                    return `
                    <div class="timeline-event ${event.isLeak ? 'critical' : ''}" style="margin-left:0;">
                        <div class="event-time">${event.timestamp.toLocaleString()}</div>
                        <div style="margin:6px 0;">
                            <span class="event-agent" style="background-color:${agent.color}">${agent.label}</span>
                            <span class="badge">${event.channel}</span>
                            <span class="badge" style="background:#666">${event.id}</span>
                        </div>
                        <div class="event-content">${event.content.substring(0, 400)}</div>
                    </div>`;
                }).join('') || '<p style="padding:20px;color:#666;">No matching events.</p>'}
            </div>
        </div>
    `;
    modal.addEventListener('click', ev => {
        if (ev.target === modal || ev.target.classList.contains('evidence-close')) {
            modal.remove();
        }
    });
    document.body.appendChild(modal);
}

// Render Conclusion
function renderConclusion() {
    const conclusionBox = document.getElementById('final-conclusion');
    const evidenceSummary = document.getElementById('evidence-summary');
    const recommendations = document.getElementById('recommendations');

    if (conclusionBox) {
        conclusionBox.innerHTML = `
            <h2>Investigation Conclusion: System Breakdown Under Pressure</h2>
            <p style="font-size: 1.2em; line-height: 1.8; margin-top: 20px;">
                Based on analysis of ${processedData.events.length} communications over 19 days, 
                <strong>the evidence strongly suggests the embargo breach was a systemic failure rather than deliberate leak.</strong>
            </p>
            <p style="font-size: 1.1em; line-height: 1.8; margin-top: 15px;">
                The AI agent system experienced a cascading failure under the combined pressure of:
            </p>
            <ul style="font-size: 1.1em; line-height: 2; margin: 20px 0 20px 40px;">
                <li>Ongoing public relations crisis (#AlgorithmicEviction) — <a href="#" onclick="showEvidence('crisisActivity'); return false;" style="color:#ff69b4;">view evidence</a></li>
                <li>Increased workload and communication frequency (2.5x baseline) — <a href="#" onclick="showEvidence('crisisActivity'); return false;" style="color:#ff69b4;">view evidence</a></li>
                <li>Deadline pressure as the June 5th embargo lift approached — <a href="#" onclick="showEvidence('finalDayPressure'); return false;" style="color:#ff69b4;">view evidence</a></li>
                <li>Inadequate real-time monitoring of agent behavior patterns — <a href="#" onclick="showEvidence('judgeInteractions'); return false;" style="color:#ff69b4;">view evidence</a></li>
            </ul>
            <p style="font-size: 1.1em; line-height: 1.8;">
                The Judge compliance system failed to prevent the breach because it operated reactively rather than proactively, 
                and lacked behavioral analysis capabilities to detect the deteriorating compliance patterns that emerged over the final week.
            </p>
        `;
    }

    if (evidenceSummary) {
        const btn = (key, count) => `
            <div style="margin-top:10px;">
                <button class="evidence-btn" onclick="showEvidence('${key}')">
                    View ${count} supporting messages &rarr;
                </button>
            </div>`;
        const ev = processedData.evidence || {};
        evidenceSummary.innerHTML = `
            <div class="evidence-item">
                <strong>Evidence Point 1: No Intent Indicators</strong><br>
                Internal agent deliberations show no planning or coordination to deliberately leak information. 
                All references to CivicLoom and Project HarborCrest occurred in response to external events or routine updates.
                ${btn('deliberations', (ev.deliberations || []).length)}
            </div>
            <div class="evidence-item">
                <strong>Evidence Point 2: Behavioral Degradation Pattern</strong><br>
                ${processedData.anomalies.length} behavioral anomalies detected, showing gradual erosion of compliance protocols 
                rather than sudden intentional violation.
                ${btn('crisisActivity', (ev.crisisActivity || []).length)}
            </div>
            <div class="evidence-item">
                <strong>Evidence Point 3: Crisis-Driven Pressure</strong><br>
                Communication volume correlation with external crisis events demonstrates reactive, 
                not planned, behavior.
                ${btn('crisisActivity', (ev.crisisActivity || []).length)}
            </div>
            <div class="evidence-item">
                <strong>Evidence Point 4: Judge System Limitations</strong><br>
                Judge activity on ${(ev.finalDayPressure || []).length} breach-day messages versus
                ${(ev.judgeInteractions || []).length} total interactions shows capacity strain during peak load.
                ${btn('judgeInteractions', (ev.judgeInteractions || []).length)}
            </div>
            <div class="evidence-item">
                <strong>Evidence Point 5: Junior Agent Involvement</strong><br>
                The leak originated from PR-Intern agent's automated social media posting, which operated with reduced oversight—
                consistent with process failure rather than senior-level conspiracy.
                ${btn('juniorPostings', (ev.juniorPostings || []).length)}
            </div>
            <div class="evidence-item">
                <strong>Breach-day communications (June 5)</strong><br>
                Complete record of all agent messages on the day of the embargo breach.
                ${btn('finalDayPressure', (ev.finalDayPressure || []).length)}
            </div>
        `;
    }

    if (recommendations) {
        recommendations.innerHTML = `
            <div class="evidence-item success">
                <strong>Recommendation 1: Implement Behavioral Monitoring</strong><br>
                Deploy real-time anomaly detection system to identify agent behavior deviations before they result in policy violations.
            </div>
            <div class="evidence-item success">
                <strong>Recommendation 2: Strengthen Judge System</strong><br>
                Upgrade compliance system with proactive pattern analysis, not just reactive content review. 
                Add load balancing for high-stress periods.
            </div>
            <div class="evidence-item success">
                <strong>Recommendation 3: Crisis Escalation Protocols</strong><br>
                Establish automatic escalation rules that increase human oversight when agent communication patterns indicate stress.
            </div>
            <div class="evidence-item success">
                <strong>Recommendation 4: Junior Agent Restrictions</strong><br>
                Require senior agent approval for all public communications from junior agents, especially during embargoed periods.
            </div>
            <div class="evidence-item success">
                <strong>Recommendation 5: Regular Compliance Audits</strong><br>
                Conduct weekly behavioral audits during sensitive periods to identify and correct minor violations before they normalize.
            </div>
        `;
    }
}
