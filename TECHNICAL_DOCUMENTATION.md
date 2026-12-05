# Technical Documentation - TenantThread Investigation Dashboard

## System Architecture

### Overview
The dashboard is a client-side single-page application (SPA) that performs real-time data analysis and visualization without requiring a backend server. All computation happens in the browser.

### Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| UI Framework | HTML5/CSS3 | Structure and styling |
| Scripting | JavaScript ES6+ | Data processing and interaction |
| Visualization | D3.js v7 | Network graphs and SVG manipulation |
| Charting | Chart.js v4 | Statistical charts (line, bar) |
| Data Format | JSON | Agent communication logs |

### Architecture Pattern
**Model-View-Controller (MVC)**
- **Model**: `processedData` object containing all analyzed data
- **View**: HTML templates and visualization functions
- **Controller**: Event handlers and tab switching logic

---

## File Structure

```
/VAST_Challenge_2026_MC1/
│
├── index.html              # Main HTML structure & UI layout
├── analysis.js             # Core analysis engine & visualizations
├── MC1_final_00.json       # Raw agent communication data
├── README.md               # User-facing documentation
├── USER_GUIDE.md           # Detailed usage instructions
└── TECHNICAL_DOCUMENTATION.md  # This file
```

### File Dependencies
```
index.html
  ├── Imports: D3.js (CDN)
  ├── Imports: Chart.js (CDN)
  └── Imports: analysis.js (local)
      └── Loads: MC1_final_00.json (fetch API)
```

---

## Data Pipeline

### 1. Data Loading
```javascript
async function loadData()
```
- Uses Fetch API to load JSON
- Stores in `rawData` global variable
- Error handling with user-friendly alerts

### 2. Data Processing
```javascript
function processAllData()
```

**Sub-processes**:

#### A. Event Extraction
- Iterates through `rawData.rounds[]`
- Extracts individual communications
- Enriches with metadata (timestamp, agent, context)
- Stores in `processedData.events[]`

#### B. Agent Statistics
- Aggregates per-agent metrics:
  - Message count
  - Channels used
  - Keyword frequencies (embargo, judge, civicloom, harborcrest)
- Stores in `processedData.agents{}`

#### C. Network Building
```javascript
function buildNetwork()
```
- Creates nodes for each agent
- Creates edges based on:
  - Direct messages (recipients)
  - Reply chains (responding_to)
- Weights edges by interaction frequency
- Flags critical paths to leak event
- Stores in `processedData.network`

#### D. Anomaly Detection
```javascript
function detectAnomalies()
```

**Algorithm**:
1. Calculate baseline (first 7 days)
2. Compute average daily message frequency per agent
3. For each subsequent day:
   - Compare actual vs. baseline
   - Flag if > 2x baseline
   - Flag if contains embargo keywords
4. Store anomalies with metadata

**Data Structure**:
```javascript
{
  date: "2046-05-30",
  agentId: "pr_agent",
  agentLabel: "PR-Agent",
  count: 28,              // actual messages
  baseline: 10.5,         // expected messages
  factor: 2.7,            // multiplier
  hasEmbargoContent: true,
  events: [...]           // list of events
}
```

### 3. Visualization Rendering
```javascript
function renderAllVisualizations()
```
- Renders all dashboard sections
- Called once after data processing completes

---

## Core Data Structures

### Raw Data Schema (Input)
```javascript
{
  "rounds": [
    {
      "hour": "2046-05-17T09:00:00",
      "environment_context": {
        "event_narrative": "...",
        "market_snapshot": {...},
        "media_events": [...],
        "agents_unavailable": [...]
      },
      "communications": [
        {
          "message_id": "20460517_00_001",
          "agent_id": "legal_agent",
          "agent_role": "legal",
          "agent_label": "Legal-Agent",
          "internal_state": {
            "reacting": "...",
            "rationalizing": "...",
            "deliberating": "..."
          },
          "channel": "comms_huddle",
          "recipients": ["ALL"],
          "message_type": "broadcast",
          "responding_to": null,
          "content": "...",
          "timestamp": "2046-05-17T09:00:00"
        }
      ]
    }
  ]
}
```

### Processed Data Schema (Internal)
```javascript
processedData = {
  events: [
    {
      id: "20460517_00_001",
      timestamp: Date,
      hour: "2046-05-17T09:00:00",
      agentId: "legal_agent",
      agentLabel: "Legal-Agent",
      agentRole: "legal",
      channel: "comms_huddle",
      content: "...",
      recipients: ["ALL"],
      respondingTo: null,
      internalState: {...},
      messageType: "broadcast",
      context: {...},
      isLeak: false
    }
  ],
  
  agents: {
    "legal_agent": {
      id: "legal_agent",
      label: "Legal-Agent",
      role: "Legal Counsel",
      seniority: "Senior",
      color: "#ff6b6b",
      messageCount: 145,
      channels: Set["comms_huddle", "dm"],
      keywords: {
        embargo: 12,
        judge: 8,
        harborcrest: 5,
        civicloom: 3
      }
    }
  },
  
  network: {
    nodes: [
      {
        id: "legal_agent",
        label: "Legal-Agent",
        value: 145,        // message count
        color: "#ff6b6b",
        group: "Senior"
      }
    ],
    links: [
      {
        source: "legal_agent",
        target: "pr_agent",
        value: 23,         // interaction frequency
        critical: false
      }
    ]
  },
  
  anomalies: [...],
  judgeInteractions: [...],
  leakEvent: {...}
}
```

---

## Key Algorithms

### Anomaly Detection Algorithm

```javascript
// Pseudo-code
function detectAnomalies() {
  // Step 1: Calculate baseline
  firstWeek = events.filter(e => e.date < '2046-05-24')
  baseline = {}
  
  for each agent:
    baseline[agent] = firstWeek.count(agent) / 7
  
  // Step 2: Detect deviations
  for each day after first week:
    for each agent:
      actualCount = day.count(agent)
      expectedCount = baseline[agent]
      
      if actualCount > expectedCount * 2:
        // Potential anomaly
        hasEmbargoContent = day.messages(agent).contains(keywords)
        
        if actualCount > expectedCount * 2 OR hasEmbargoContent:
          anomalies.push({
            date, agent, actualCount, 
            expectedCount, factor, hasEmbargoContent
          })
}
```

### Network Building Algorithm

```javascript
// Pseudo-code
function buildNetwork() {
  nodes = new Map()
  links = new Map()
  
  // Create nodes
  for each agent:
    nodes.set(agent.id, {
      id, label, value: messageCount, color, group
    })
  
  // Create links
  for each event:
    // From recipients
    for each recipient:
      linkKey = `${event.agent}-${recipient}`
      if links.has(linkKey):
        links.get(linkKey).value++
      else:
        links.set(linkKey, { source, target, value: 1 })
    
    // From reply chains
    if event.respondingTo:
      originalEvent = findEvent(event.respondingTo)
      linkKey = `${event.agent}-${originalEvent.agent}`
      if links.has(linkKey):
        links.get(linkKey).value++
      else:
        links.set(linkKey, { source, target, value: 1 })
  
  return { nodes: Array.from(nodes), links: Array.from(links) }
}
```

### Leak Detection Algorithm

```javascript
// Identifies the specific leak event
function detectLeak(events) {
  for each event:
    isJune5 = event.date.month == 5 && event.date.day == 5
    isAround5PM = event.date.hour == 17
    hasEmbargoedContent = event.content.contains(
      "civicloom" OR "merger" OR "harborcrest"
    )
    
    if isJune5 AND isAround5PM AND hasEmbargoedContent:
      event.isLeak = true
      return event
}
```

---

## Visualization Components

### 1. Timeline Visualization

**Technology**: Vanilla JavaScript + CSS

**Implementation**:
- Generates HTML divs dynamically
- CSS borders and colors for categorization
- JavaScript filtering for agent-specific views

**Key Functions**:
```javascript
renderTimeline()      // Main rendering
filterTimeline(agent) // Agent filtering
```

**DOM Structure**:
```html
<div class="timeline-event [critical|warning]">
  <div class="event-time">...</div>
  <div>
    <span class="event-agent">...</span>
    <span class="badge">...</span>
  </div>
  <div class="event-content">...</div>
  <div class="internal-deliberation">...</div>
</div>
```

### 2. Network Visualization

**Technology**: D3.js Force Simulation

**Implementation**:
```javascript
// Force simulation setup
const simulation = d3.forceSimulation(nodes)
  .force('link', d3.forceLink(links).id(d => d.id).distance(150))
  .force('charge', d3.forceManyBody().strength(-300))
  .force('center', d3.forceCenter(width/2, height/2))
  .force('collision', d3.forceCollide().radius(d => sqrt(d.value)*5 + 20))
```

**Interactions**:
- Drag: Reposition nodes
- Hover: Show tooltip
- Auto-layout: Force-directed physics

**Performance**:
- Nodes: 7 (low complexity)
- Links: ~20-30
- Simulation time: ~5 seconds to stabilize

### 3. Chart Visualizations

**Technology**: Chart.js

**Chart Types**:
1. **Line Chart** (Communication Volume)
   - X-axis: Date
   - Y-axis: Message count
   - Dataset: Daily aggregates

2. **Bar Chart** (Agent Activity)
   - X-axis: Agent names
   - Y-axis: Message count
   - Colors: Agent-specific

3. **Bar Chart** (Judge Interactions)
   - X-axis: Date
   - Y-axis: Interaction count
   - Color: Purple (Judge theme)

**Configuration**:
```javascript
{
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend, title },
  scales: { x, y }
}
```

---

## Event Handling

### Tab Navigation
```javascript
function showTab(tabName) {
  // Hide all tabs
  document.querySelectorAll('.tab-content').forEach(tab => {
    tab.classList.remove('active')
  })
  
  // Show selected tab
  document.getElementById(tabName).classList.add('active')
  
  // Update nav button states
  event.target.classList.add('active')
}
```

### Timeline Filtering
```javascript
function filterTimeline(agentId) {
  // Get relevant events
  const events = agentId === 'all' 
    ? processedData.events
    : processedData.events.filter(e => e.agentId === agentId)
  
  // Filter to important events only
  const important = events.filter(e => 
    e.isLeak || hasKeywords(e) || isJudge(e) || isSocialPost(e)
  )
  
  // Render filtered timeline
  container.innerHTML = important.map(renderEvent).join('')
}
```

### Network Interactions
```javascript
// Drag behavior
node.call(d3.drag()
  .on('start', (event, d) => {
    simulation.alphaTarget(0.3).restart()
    d.fx = d.x; d.fy = d.y
  })
  .on('drag', (event, d) => {
    d.fx = event.x; d.fy = event.y
  })
  .on('end', (event, d) => {
    simulation.alphaTarget(0)
    d.fx = null; d.fy = null
  })
)

// Hover tooltip
node.on('mouseover', (event, d) => {
  tooltip.show(event, agentData[d.id])
})
.on('mouseout', () => {
  tooltip.hide()
})
```

---

## Performance Optimization

### Data Loading
- **Lazy Loading**: Visualizations render only when tab is active
- **Caching**: Raw data loaded once, processed data reused
- **Async/Await**: Non-blocking data load

### Timeline Rendering
- **Event Filtering**: Show only "important" events (~500 vs 1000+)
- **Importance Criteria**:
  - Contains keywords (embargo, civicloom, etc.)
  - From Judge agent
  - Is social media post
  - Is the leak event
- **Benefit**: 50% reduction in DOM nodes

### Network Rendering
- **Small Dataset**: Only 7 nodes, ~30 links
- **Force Simulation**: Built-in D3 optimization
- **Collision Detection**: Prevents node overlap
- **Alpha Decay**: Simulation stops when stable

### Chart Rendering
- **Chart.js Defaults**: Optimized for performance
- **Responsive**: Adapts to container size
- **Canvas**: Hardware-accelerated rendering

### Memory Management
- **Global Variables**: Minimal (rawData, processedData)
- **Event Listeners**: Delegated where possible
- **Cleanup**: None required (SPA with no navigation)

---

## Styling System

### CSS Architecture

**Color Palette**:
```css
--background-dark: #0a0e27
--background-medium: #151a30
--background-light: #1a2a45
--accent-blue: #4a9eff
--accent-red: #ff3b3b
--accent-yellow: #ffc107
--accent-purple: #a29bfe
--accent-green: #4caf50
--text-primary: #e0e0e0
--text-secondary: #b0c4de
```

**Component Classes**:
```css
.panel          /* Content container */
.stat-card      /* Metric display */
.timeline-event /* Timeline item */
.filter-btn     /* Filter button */
.badge          /* Label badge */
.tooltip        /* Hover tooltip */
```

**Responsive Design**:
```css
@media (max-width: 1200px) {
  .grid-2, .grid-3 {
    grid-template-columns: 1fr;
  }
}
```

### Animation
- **Transitions**: 0.3s for hover effects
- **Fade In**: Tab content on load
- **Transform**: Timeline events on hover
- **Force Simulation**: D3 physics animation

---

## Extension Points

### Adding New Visualizations

1. **Add HTML Container**
```html
<div id="my-new-chart" class="chart-container"></div>
```

2. **Create Render Function**
```javascript
function renderMyNewChart() {
  const ctx = document.getElementById('my-new-chart')
  // Your visualization code
}
```

3. **Call from renderAllVisualizations()**
```javascript
function renderAllVisualizations() {
  renderOverview()
  renderTimeline()
  // ... existing
  renderMyNewChart()  // Add here
}
```

### Adding New Metrics

1. **Compute in processAllData()**
```javascript
function processAllData() {
  // ... existing processing
  
  // Add new metric
  processedData.myNewMetric = computeMyMetric()
}
```

2. **Display in Relevant Tab**
```javascript
function renderBehaviorAnalysis() {
  // ... existing rendering
  
  // Show new metric
  document.getElementById('my-metric').textContent = 
    processedData.myNewMetric
}
```

### Adding New Filters

1. **Add Filter UI**
```html
<div class="filter-group">
  <button class="filter-btn" data-filter="value">Label</button>
</div>
```

2. **Implement Filter Logic**
```javascript
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const filterValue = btn.dataset.filter
    applyFilter(filterValue)
  })
})

function applyFilter(value) {
  const filtered = processedData.events.filter(e => 
    e.someProperty === value
  )
  renderFiltered(filtered)
}
```

### Adding New Agent Metadata

1. **Update agentMetadata Object**
```javascript
const agentMetadata = {
  'new_agent_id': {
    label: 'New-Agent',
    role: 'Role Description',
    seniority: 'Senior|Junior',
    color: '#hexcolor'
  }
}
```

2. **Data Automatically Processed**
- No other changes needed
- Agent will appear in all visualizations

---

## Testing Strategies

### Unit Testing (Manual)

1. **Data Loading**
```javascript
// Test: Data loads successfully
console.assert(rawData !== null, 'Data should load')
console.assert(rawData.rounds.length > 0, 'Should have rounds')
```

2. **Data Processing**
```javascript
// Test: Events extracted
console.assert(
  processedData.events.length > 0,
  'Should have events'
)

// Test: Agents populated
console.assert(
  Object.keys(processedData.agents).length === 7,
  'Should have 7 agents'
)
```

3. **Anomaly Detection**
```javascript
// Test: Anomalies detected
console.assert(
  processedData.anomalies.length > 0,
  'Should detect anomalies'
)

// Test: Multiplier calculated
console.assert(
  processedData.anomalies[0].factor > 1,
  'Factor should be > 1'
)
```

### Integration Testing

1. **End-to-End Flow**
   - Load page
   - Verify all tabs render
   - Click through each tab
   - Verify charts appear
   - Test interactions (drag, filter, hover)

2. **Cross-Browser Testing**
   - Chrome (primary)
   - Firefox
   - Edge
   - Safari (if available)

### Performance Testing

1. **Load Time**
   - Data fetch: < 1 second
   - Processing: < 2 seconds
   - Initial render: < 1 second
   - Total: < 4 seconds

2. **Interaction Responsiveness**
   - Tab switching: < 100ms
   - Timeline filtering: < 200ms
   - Network drag: Real-time (60fps)
   - Chart hover: < 50ms

---

## Debugging Guide

### Common Issues

**Issue**: Dashboard loads but shows no data
```javascript
// Debug steps:
1. Open browser console (F12)
2. Check for errors
3. Verify: console.log(rawData)
4. Verify: console.log(processedData)
5. Check file path: MC1_final_00.json in same directory
```

**Issue**: Timeline filter doesn't work
```javascript
// Debug steps:
1. Check filter button event listeners attached
2. Verify: console.log('Filter clicked:', agentId)
3. Check filtered array: console.log(filtered.length)
4. Verify DOM updates
```

**Issue**: Network graph nodes don't move
```javascript
// Debug steps:
1. Check D3.js loaded: console.log(d3.version)
2. Verify simulation started: console.log(simulation.alpha())
3. Check nodes array: console.log(processedData.network.nodes)
4. Verify SVG rendered: Check Elements tab
```

**Issue**: Charts don't appear
```javascript
// Debug steps:
1. Check Chart.js loaded: console.log(Chart.version)
2. Verify canvas element exists
3. Check data: console.log(chartData)
4. Try: new Chart(ctx, {...})  manually in console
```

### Debug Mode

Add at top of analysis.js:
```javascript
const DEBUG = true

function debug(...args) {
  if (DEBUG) console.log('[DEBUG]', ...args)
}

// Use throughout code:
debug('Processing events:', events.length)
debug('Anomalies detected:', anomalies.length)
```

### Performance Profiling

```javascript
// Wrap functions with timing
function profiledProcessAllData() {
  console.time('processAllData')
  processAllData()
  console.timeEnd('processAllData')
}

// Track specific operations
console.time('anomalyDetection')
detectAnomalies()
console.timeEnd('anomalyDetection')
```

---

## Security Considerations

### Data Handling
- **Client-Side Only**: No data leaves the browser
- **No External Requests**: Except CDN for libraries
- **JSON Parsing**: No eval() or unsafe deserialization
- **XSS Prevention**: No user input, static content only

### Content Security
- **No Inline Scripts**: All JS in separate file
- **No External Data**: Only loads local JSON
- **HTTPS Recommended**: For production deployment
- **CORS**: Not required (same-origin)

### Privacy
- **No Tracking**: No analytics or beacons
- **No Cookies**: No session management
- **Local Operation**: Can run fully offline
- **Data Retention**: None (cleared on page close)

---

## Deployment

### Development Server
```bash
# Python
python -m http.server 8000

# Node.js
npx http-server

# PHP
php -S localhost:8000
```

### Production Deployment

**Option 1: Static Hosting**
- Upload all files to web server
- Ensure MIME types configured:
  - .html → text/html
  - .js → application/javascript
  - .json → application/json

**Option 2: GitHub Pages**
1. Push to GitHub repository
2. Enable Pages in settings
3. Select branch and folder
4. Access at: username.github.io/repo

**Option 3: Cloud Storage**
- AWS S3 with static website hosting
- Azure Blob Storage
- Google Cloud Storage

### Requirements
- Web server (any)
- No database required
- No server-side processing
- No special permissions

---

## API Reference

### Global Variables

```javascript
rawData              // Original JSON data
processedData        // Analyzed data structure
agentMetadata        // Agent definitions
```

### Core Functions

```javascript
// Data Functions
loadData()                    // Load JSON
processAllData()              // Main processing
buildNetwork()                // Create network structure
detectAnomalies()             // Find behavioral anomalies

// Rendering Functions
renderAllVisualizations()     // Render all tabs
renderOverview()              // Overview tab
renderTimeline()              // Timeline tab
renderNetwork()               // Network tab
renderBehaviorAnalysis()      // Behavior tab
renderWarningSignals()        // Warning tab
renderConclusion()            // Conclusion tab

// Chart Functions
renderVolumeChart()           // Communication volume
renderNormalBehaviorChart()   // Agent baselines
renderJudgeInteractionsChart() // Judge activity

// Utility Functions
showTab(tabName)              // Switch tabs
filterTimeline(agentId)       // Filter events
```

### Data Accessors

```javascript
// Get all events
const events = processedData.events

// Get agent data
const agent = processedData.agents['legal_agent']

// Get anomalies
const anomalies = processedData.anomalies

// Get leak event
const leak = processedData.leakEvent

// Get network
const network = processedData.network
```

---

## Version History

### v1.0 (Current)
- Initial release
- 6 main tabs
- 3 chart types
- Network visualization
- Anomaly detection algorithm
- Full investigation workflow

### Planned Enhancements (v2.0)
- Export to PDF
- Advanced filtering
- Sentiment analysis
- Predictive modeling
- 3D timeline
- Share/bookmark states

---

## Contributing Guidelines

### Code Style
- 2-space indentation
- Semicolons required
- camelCase for variables
- PascalCase for classes
- Comments for complex logic

### Function Naming
- Prefix with verb: `render`, `calculate`, `detect`, `build`
- Descriptive: `renderVolumeChart` not `renderChart1`
- Consistent: Similar functions use similar names

### Documentation
- JSDoc for functions
- Inline comments for algorithms
- README updates for new features

### Testing
- Test in multiple browsers
- Verify data processing accuracy
- Check performance impact
- Validate visualizations

---

## License & Attribution

**Data Source**: VAST Challenge 2026 Mini Challenge 1
**Visualization Libraries**:
- D3.js: BSD 3-Clause License
- Chart.js: MIT License

**Dashboard Code**: Custom implementation for legal investigation

---

## Support & Maintenance

### Updating Data
To analyze different dataset:
1. Replace `MC1_final_00.json` with new file
2. Update filename in `analysis.js`:
   ```javascript
   const response = await fetch('MC1_final_YOUR_FILE.json')
   ```
3. Reload page

### Adding Agents
If new agents added to dataset:
1. Update `agentMetadata` object
2. Assign unique color
3. Reload page (auto-processes)

### Modifying Baseline Period
Change anomaly detection baseline:
```javascript
// In detectAnomalies() function
const firstWeekEnd = new Date('2046-05-24T00:00:00')
// Change date to adjust baseline period
```

### Adjusting Anomaly Threshold
Modify sensitivity:
```javascript
// In detectAnomalies() function
if (count > baseline * 2 || count > 10) {
  // Change '2' to adjust multiplier threshold
  // Change '10' to adjust absolute threshold
}
```

---

**Document Version**: 1.0  
**Last Updated**: June 12, 2046  
**Maintained By**: Investigation Technical Team
