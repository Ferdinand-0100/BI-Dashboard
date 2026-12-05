
// ============================================
// TIMELINE MODULE
// ============================================

function renderTimeline() {
    const container = document.getElementById('timeline-container');

    if (!container) return;

    container.classList.remove('loading');

    // Get unique agents
    const agents = Object.keys(processedData.agents);

    // Render agent filters
    const filterContainer = document.getElementById('timeline-filters');

    filterContainer.innerHTML = `
        <button class="filter-btn active" data-agent="all">
            All Agents
        </button>
        ${agents.map(agentId => `
            <button class="filter-btn" data-agent="${agentId}">
                ${processedData.agents[agentId].label}
            </button>
        `).join('')}
    `;

    // Add filter event listeners
    filterContainer.querySelectorAll('.filter-btn').forEach(button => {
        button.addEventListener('click', () => {
            const agentId = button.dataset.agent;

            // Synchronize with cross-filter
            if (typeof setCrossFilter === 'function') {
                setCrossFilter(agentId === 'all' ? null : agentId);
            } else {
                filterTimeline(agentId);
            }
        });
    });

    // Restore current filter
    filterTimeline(selectedAgentId || 'all');
}

// ============================================
// FILTER TIMELINE
// ============================================

function filterTimeline(agentId) {
    const container = document.getElementById('timeline-container');

    if (!container) return;

    // Update active filter button
    document.querySelectorAll('#timeline-filters .filter-btn')
        .forEach(button => {
            button.classList.toggle(
                'active',
                button.dataset.agent === agentId
            );
        });

    // Filter by selected agent
    let events = processedData.events;

    if (agentId !== 'all') {
        events = events.filter(event => event.agentId === agentId);
    }

    // Keep only important events
    events = events.filter(event => {
        const content = event.content.toLowerCase();

        return (
            event.isLeak ||
            content.includes('embargo') ||
            content.includes('judge') ||
            content.includes('civicloom') ||
            content.includes('harborcrest') ||
            content.includes('merger') ||
            event.agentId === 'judge_agent' ||
            event.channel === 'flex_post'
        );
    });

    // Handle empty results
    if (events.length === 0) {
        container.innerHTML = `
            <p style="text-align:center; padding:30px; color:#666;">
                No events found for this agent.
            </p>
        `;
        return;
    }

    // Render timeline events
    container.innerHTML = events.map(event => {
        const agent = processedData.agents[event.agentId];

        const agentColor = agent ? agent.color : '#888';
        const agentLabel = event.agentLabel || event.agentId;

        const isJudge = event.agentId === 'judge_agent';
        const isSocialPost = event.channel === 'flex_post';

        const deliberation =
            event.raw?.internalState?.deliberating ||
            event.internalState?.deliberating;

        return `
            <div class="timeline-event ${
                event.isLeak ? 'critical' : ''
            }">

                <div class="event-time">
                    ${event.timestamp.toLocaleString()}
                </div>

                <div style="margin-top:8px;">

                    <span class="event-agent"
                        style="color:${agentColor};">
                        ${agentLabel}
                    </span>

                    ${event.isLeak
                        ? '<span class="badge leak">LEAK EVENT</span>'
                        : ''
                    }

                    ${isJudge
                        ? '<span class="badge anomaly">JUDGE</span>'
                        : ''
                    }

                    ${isSocialPost
                        ? '<span class="badge anomaly">SOCIAL POST</span>'
                        : ''
                    }

                </div>

                <div class="event-content">
                    ${event.content}
                </div>

                ${deliberation ? `
                    <div style="
                        margin-top:10px;
                        padding:10px;
                        background:rgba(0,0,0,0.04);
                        border-radius:6px;
                        font-size:0.9em;
                    ">
                        <strong>Internal Deliberation:</strong>
                        <p>${String(deliberation).substring(0, 200)}...</p>
                    </div>
                ` : ''}

                <div style="
                    margin-top:10px;
                    font-size:0.85em;
                    color:#888;
                ">
                    Channel: ${event.channel || 'N/A'}
                </div>

            </div>
        `;
    }).join('');
}
