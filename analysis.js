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

