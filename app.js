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


function showTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });

    document.querySelectorAll('.nav-tab').forEach(btn => {
        btn.classList.remove('active');
    });

    document.getElementById(tabName).classList.add('active');
    event.target.classList.add('active');

    // Render network lazily once the container is visible
    if (tabName === 'network') {
        renderNetwork();
    }
}
