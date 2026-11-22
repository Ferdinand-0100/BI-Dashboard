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

