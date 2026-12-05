
// ============================================
// OVERVIEW MODULE
// ============================================

function renderOverview() {
    // Update total events
    document.getElementById('total-events').textContent =
        processedData.events.length.toLocaleString();

    // Render agent table
    const tbody = document.getElementById('agent-tbody');
    tbody.innerHTML = '';

    Object.entries(processedData.agents).forEach(([agentId, agent]) => {
        const row = tbody.insertRow();

        // Agent identifier for cross-filtering
        row.setAttribute('data-agent', agentId);

        row.innerHTML = `
            <td>
                <span style="color: ${agent.color}">●</span>
                ${agent.label}
            </td>
            <td>${agent.role}</td>
            <td>${agent.seniority}</td>
            <td><strong>${agent.messageCount}</strong></td>
        `;
    });

    // Render key milestones
    const milestonesContainer =
        document.getElementById('key-milestones');

    const milestones = [
        {
            date: '2046-05-17',
            title: 'Q2 Planning Kickoff',
            description: 'AG inquiries flagged',
            type: 'warning'
        },
        {
            date: '2046-05-22',
            title: 'SaltWind Journal exposé begins',
            description: 'Public relations crisis emerges',
            type: 'critical'
        },
        {
            date: '2046-05-28',
            title: '#AlgorithmicEviction trending on social media',
            description: 'Social media crisis escalates',
            type: 'critical'
        },
        {
            date: '2046-06-02',
            title: 'Project HarborCrest merger finalized',
            description: 'Merger milestone reached',
            type: 'success'
        },
        {
            date: '2046-06-05',
            title: 'Embargo breach at 5:00 PM',
            description: 'Critical embargo incident',
            type: 'critical'
        }
    ];

    milestonesContainer.innerHTML = milestones.map(milestone => `
        <div class="evidence-item ${milestone.type}">
            <strong>${milestone.date}</strong>
            <p>${milestone.title}</p>
            <p>${milestone.description}</p>
        </div>
    `).join('');

    // Render communication volume chart
    renderVolumeChart();

    // Restore selected agent highlight if a filter is active
    if (typeof selectedAgentId !== 'undefined' && selectedAgentId) {
        setCrossFilter(selectedAgentId);
    }
}

// ============================================
// COMMUNICATION VOLUME CHART
// ============================================

function renderVolumeChart() {
    const canvas = document.getElementById('volume-chart');

    if (!canvas) return;

    // Group events by date
    const dailyCounts = {};

    processedData.events.forEach(event => {
        const date = event.timestamp.toISOString().split('T')[0];

        dailyCounts[date] = (dailyCounts[date] || 0) + 1;
    });

    const labels = Object.keys(dailyCounts).sort();
    const data = labels.map(date => dailyCounts[date]);

    // Destroy existing chart before creating a new one
    if (window.volumeChart) {
        window.volumeChart.destroy();
    }

    window.volumeChart = new Chart(canvas, {
        type: 'line',

        data: {
            labels: labels,
            datasets: [{
                label: 'Messages per Day',
                data: data,
                borderColor: '#ff69b4',
                backgroundColor: 'rgba(255, 105, 180, 0.15)',
                borderWidth: 3,
                fill: true,
                tension: 0.3
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                }
            },

            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Number of Messages'
                    }
                },

                x: {
                    title: {
                        display: true,
                        text: 'Date'
                    }
                }
            }
        }
    });
}
