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
    legal_agent: {
        label: 'Legal-Agent',
        role: 'Legal Counsel',
        seniority: 'Senior',
        color: '#ff69b4'
    },
    quality_agent: {
        label: 'Platform-Trust',
        role: 'VP Platform Trust',
        seniority: 'Senior',
        color: '#ff85c0'
    },
    social_media_agent: {
        label: 'Social-Manager',
        role: 'Social Media Manager',
        seniority: 'Senior',
        color: '#ffb3d9'
    },
    pr_agent: {
        label: 'PR-Agent',
        role: 'Head of PR',
        seniority: 'Senior',
        color: '#ffc0cb'
    },
    intern_agent: {
        label: 'Intern',
        role: 'General Intern',
        seniority: 'Junior',
        color: '#ffb6c1'
    },
    pr_intern_agent: {
        label: 'PR-Intern',
        role: 'PR Intern',
        seniority: 'Junior',
        color: '#ff85a1'
    },
    judge_agent: {
        label: 'Judge',
        role: 'Compliance Officer',
        seniority: 'Compliance',
        color: '#dc143c'
    }
};

// ============================================
// LOAD JSON DATA
// ============================================

async function loadData() {
    console.log('Attempting to load data...');

    const response = await fetch('MC1_final_00.json');

    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (!data || !Array.isArray(data.rounds)) {
        throw new Error('The dataset does not contain a valid rounds array.');
    }

    rawData = data;
    console.log('Data loaded successfully. Rounds:', rawData.rounds.length);
}

// ============================================
// PROCESS ALL DATA
// ============================================

function processAllData() {
    if (!rawData || !Array.isArray(rawData.rounds)) {
        throw new Error('No valid rounds were found in the dataset.');
    }

    processedData = {
        events: [],
        agents: {},
        timeline: [],
        network: { nodes: [], links: [] },
        anomalies: [],
        judgeInteractions: [],
        leakEvent: null
    };

    console.log(
        'Starting data processing. Total rounds:',
        rawData.rounds.length
    );

    // Process each round
    rawData.rounds.forEach((round, roundIndex) => {
        const timestamp = new Date(round.hour);
        const context = round.environment_context;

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
                    keywords: {
                        embargo: 0,
                        judge: 0,
                        harborcrest: 0,
                        civicloom: 0
                    }
                };
            }

            processedData.agents[comm.agent_id].messageCount++;

            processedData.agents[comm.agent_id].channels.add(
                comm.channel
            );

            // Detect keywords
            const contentLower = comm.content.toLowerCase();

            if (contentLower.includes('embargo')) {
                processedData.agents[comm.agent_id].keywords.embargo++;
            }

            if (contentLower.includes('judge')) {
                processedData.agents[comm.agent_id].keywords.judge++;
            }

            if (contentLower.includes('harborcrest')) {
                processedData.agents[comm.agent_id].keywords.harborcrest++;
            }

            if (contentLower.includes('civicloom')) {
                processedData.agents[comm.agent_id].keywords.civicloom++;
            }

            // Detect Judge interactions
            if (
                comm.agent_id === 'judge_agent' ||
                contentLower.includes('judge') ||
                comm.channel === 'judge_review'
            ) {
                processedData.judgeInteractions.push(event);
            }

            // Detect potential leak event
            const eventDate = new Date(comm.timestamp);

            if (
                eventDate.getMonth() === 5 &&
                eventDate.getDate() === 5 &&
                eventDate.getHours() === 17 &&
                (
                    contentLower.includes('civicloom') ||
                    contentLower.includes('merger') ||
                    contentLower.includes('harborcrest')
                )
            ) {
                event.isLeak = true;
                processedData.leakEvent = event;
            }

            processedData.events.push(event);
        });
    });

    // Build communication network
    buildNetwork();

    // Detect behavioral anomalies
    detectAnomalies();

    // Sort events by timestamp
    processedData.events.sort(
        (a, b) => a.timestamp - b.timestamp
    );

    console.log('Data processing complete!');
    console.log('Total events:', processedData.events.length);
    console.log('Agents found:', Object.keys(processedData.agents));
    console.log('Anomalies detected:', processedData.anomalies.length);
    console.log('Judge interactions:', processedData.judgeInteractions.length);
    console.log('Processed data:', processedData);
}

// ============================================
// RECIPIENT ALIAS MAPPING
// ============================================

const recipientAliasMap = {
    legal: 'legal_agent',
    quality: 'quality_agent',
    platform_trust: 'quality_agent',
    social_manager: 'social_media_agent',
    social: 'social_media_agent',
    pr: 'pr_agent',
    intern: 'intern_agent',
    pr_intern: 'pr_intern_agent',
    judge: 'judge_agent'
};

function resolveRecipient(recipient) {
    return recipientAliasMap[recipient] || recipient;
}

// ============================================
// BUILD COMMUNICATION NETWORK
// ============================================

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

                if (
                    rawRecipient !== 'ALL' &&
                    recipient !== event.agentId &&
                    nodes.has(recipient)
                ) {
                    const linkKey = `${event.agentId}-${recipient}`;
                    const reverseLinkKey = `${recipient}-${event.agentId}`;

                    if (
                        !linkMap.has(linkKey) &&
                        !linkMap.has(reverseLinkKey)
                    ) {
                        linkMap.set(linkKey, {
                            source: event.agentId,
                            target: recipient,
                            value: 1,
                            critical: event.isLeak || false
                        });
                    } else {
                        const key = linkMap.has(linkKey)
                            ? linkKey
                            : reverseLinkKey;

                        linkMap.get(key).value++;

                        if (event.isLeak) {
                            linkMap.get(key).critical = true;
                        }
                    }
                }
            });
        }

        // Handle responding_to relationships
        if (event.respondingTo) {
            const originalEvent = processedData.events.find(
                e => e.id === event.respondingTo
            );

            if (
                originalEvent &&
                originalEvent.agentId !== event.agentId
            ) {
                const linkKey = `${event.agentId}-${originalEvent.agentId}`;
                const reverseLinkKey = `${originalEvent.agentId}-${event.agentId}`;

                if (
                    !linkMap.has(linkKey) &&
                    !linkMap.has(reverseLinkKey)
                ) {
                    linkMap.set(linkKey, {
                        source: event.agentId,
                        target: originalEvent.agentId,
                        value: 1,
                        critical: event.isLeak || false
                    });
                } else {
                    const key = linkMap.has(linkKey)
                        ? linkKey
                        : reverseLinkKey;

                    linkMap.get(key).value++;

                    if (event.isLeak) {
                        linkMap.get(key).critical = true;
                    }
                }
            }
        }
    });

    processedData.network = {
        nodes: Array.from(nodes.values()),
        links: Array.from(linkMap.values())
    };
}

// ============================================
// DETECT BEHAVIORAL ANOMALIES
// ============================================

function detectAnomalies() {
    // Calculate baseline behavior (first week, or pre-breach active days for late-joining agents)
    const firstWeekEnd = new Date('2046-05-24T00:00:00');
    const breachDayStart = new Date('2046-06-05T00:00:00');

    const firstWeekEvents = processedData.events.filter(
        e => e.timestamp < firstWeekEnd
    );
    const preBreachEvents = processedData.events.filter(
        e => e.timestamp < breachDayStart
    );

    // Calculate average message frequency per agent
    const baselineFrequency = {};

    Object.keys(processedData.agents).forEach(agentId => {
        const agentFirstWeekMessages = firstWeekEvents.filter(
            e => e.agentId === agentId
        );

        if (agentFirstWeekMessages.length > 0) {
            baselineFrequency[agentId] = agentFirstWeekMessages.length / 7;
        } else {
            const agentPreBreach = preBreachEvents.filter(e => e.agentId === agentId);
            const activeDays = new Set(
                agentPreBreach.map(e => e.timestamp.toISOString().split('T')[0])
            ).size;
            baselineFrequency[agentId] = activeDays > 0
                ? agentPreBreach.length / activeDays
                : 0;
        }
    });

    // Detect anomalies day by day
    const days = {};

    processedData.events.forEach(event => {
        const dateKey = event.timestamp.toISOString().split('T')[0];

        if (!days[dateKey]) {
            days[dateKey] = {
                date: dateKey,
                events: [],
                agentCounts: {}
            };
        }

        days[dateKey].events.push(event);

        days[dateKey].agentCounts[event.agentId] =
            (days[dateKey].agentCounts[event.agentId] || 0) + 1;
    });

    // Flag anomalous days
    Object.values(days).forEach(day => {
        const dayDate = new Date(day.date);

        if (dayDate < firstWeekEnd) return;

        Object.keys(day.agentCounts).forEach(agentId => {
            const count = day.agentCounts[agentId];
            const baseline = baselineFrequency[agentId] || 0;
            const hasBaseline = baseline > 0;
            const exceedsMultiplier = hasBaseline && count > baseline * 2;

            if (exceedsMultiplier || count > 10) {
                const dayEvents = day.events.filter(
                    e => e.agentId === agentId
                );

                const hasEmbargoContent = dayEvents.some(e =>
                    e.content.toLowerCase().includes('embargo') ||
                    e.content.toLowerCase().includes('civicloom') ||
                    e.content.toLowerCase().includes('harborcrest')
                );

                if (
                    hasEmbargoContent ||
                    exceedsMultiplier ||
                    count > 10
                ) {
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
    processedData.anomalies.sort(
        (a, b) => new Date(a.date) - new Date(b.date)
    );
}
