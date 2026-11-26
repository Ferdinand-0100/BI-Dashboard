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
               e.channel === 'flex_post';
    });

    container.innerHTML = importantEvents.map(event => {
        const agent = processedData.agents[event.agentId];
        const eventClass = event.isLeak ? 'critical' : 
                          (event.agentId === 'judge_agent' ? 'warning' : '');
        
        const badges = [];
        if (event.isLeak) badges.push('<span class="badge leak">LEAK</span>');
        if (event.agentId === 'judge_agent') badges.push('<span class="badge judge">JUDGE</span>');
        if (event.channel === 'flex_post') badges.push('<span class="badge" style="background:#e91e63">SOCIAL POST</span>');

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

// Render Network
function renderNetwork() {
    const container = document.getElementById('network-container');
    if (!container) return;
    const width = container.clientWidth || 900;
    const height = container.clientHeight || 700;

    d3.select(container).selectAll('*').remove();
    const svg = d3.select(container).append('svg')
        .attr('width', width).attr('height', height);
    const g = svg.append('g');

    const nodes = processedData.network.nodes.map(n => Object.assign({}, n));
    const links = processedData.network.links.map(l => Object.assign({}, l));

    const simulation = d3.forceSimulation(nodes)
        .force('link', d3.forceLink(links).id(d => d.id).distance(180))
        .force('charge', d3.forceManyBody().strength(-500))
        .force('center', d3.forceCenter(width / 2, height / 2))
        .force('collision', d3.forceCollide().radius(30));

    const link = g.append('g').selectAll('line').data(links).join('line')
        .attr('stroke', d => d.critical ? '#dc143c' : '#ff69b4')
        .attr('stroke-opacity', 0.45)
        .attr('stroke-width', d => Math.sqrt(d.value) * 1.5);

    const node = g.append('g').selectAll('g').data(nodes).join('g');
    node.append('circle')
        .attr('r', d => Math.sqrt(d.value) * 2 + 12)
        .attr('fill', d => d.color)
        .attr('stroke', '#fff').attr('stroke-width', 2);
    node.append('text')
        .text(d => d.label)
        .attr('x', 0).attr('y', d => Math.sqrt(d.value) * 2 + 28)
        .attr('text-anchor', 'middle')
        .attr('font-size', '11px');

    simulation.on('tick', () => {
        link.attr('x1', d => d.source.x).attr('y1', d => d.source.y)
            .attr('x2', d => d.target.x).attr('y2', d => d.target.y);
        node.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    node.call(d3.drag()
        .on('start', (ev, d) => { if (!ev.active) simulation.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
        .on('drag', (ev, d) => { d.fx = ev.x; d.fy = ev.y; })
        .on('end', (ev, d) => { if (!ev.active) simulation.alphaTarget(0); d.fx = null; d.fy = null; }));
}
