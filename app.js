
// GLOBAL CROSS-FILTER STATE
let selectedAgentId = null;
let networkRendered = false;
// Mengatur filter antarvisualisasi
function setCrossFilter(agentId) {
    selectedAgentId = agentId;

    // Filter Timeline
    if (typeof filterTimeline === 'function') {
        filterTimeline(agentId || 'all');
    }

    // Highlight baris agen di Overview
    document.querySelectorAll('#agent-tbody tr').forEach(row => {
        const isSelected = agentId &&
            row.getAttribute('data-agent') === agentId;

        row.classList.toggle('cross-filter-active', !!isSelected);
    });
}

// Menghapus filter
function clearCrossFilter() {
    setCrossFilter(null);
}

// INITIALIZATION
document.addEventListener('DOMContentLoaded', async () => {
    await loadData();
    processAllData();
    renderAllVisualizations();
});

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
        } catch (error) {
            console.error(`Error rendering ${name}:`, error);
        }
    });
}

// TAB NAVIGATION
function showTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });

    document.querySelectorAll('.nav-tab').forEach(btn => {
        btn.classList.remove('active');
    });

    document.getElementById(tabName).classList.add('active');

    if (typeof event !== 'undefined' && event.currentTarget) {
        event.currentTarget.classList.add('active');
    }

    // Render Network only once
    if (tabName === 'network' && !networkRendered) {
        renderNetwork();
        networkRendered = true;
    }
}