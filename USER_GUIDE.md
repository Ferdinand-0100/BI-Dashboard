# TenantThread Embargo Breach Investigation - User Guide

## Getting Started

### Opening the Dashboard

**Option 1: Direct File Access (Simplest)**
1. Navigate to the folder: `d:\BI\VAST_Challenge_2026_MC1\`
2. Double-click `index.html`
3. The dashboard will open in your default web browser

**Option 2: Local Server (Recommended for full functionality)**
1. Open Command Prompt or PowerShell
2. Navigate to the folder:
   ```
   cd "d:\BI\VAST_Challenge_2026_MC1"
   ```
3. Start the server:
   ```
   python -m http.server 8000
   ```
4. Open your browser and go to: `http://localhost:8000`

The server is currently running at: **http://localhost:8000**

### System Requirements
- Modern web browser (Chrome, Firefox, Edge, Safari)
- JavaScript enabled
- Screen resolution: 1280x720 or higher recommended
- No additional software installation required

---

## Dashboard Navigation

### Main Tabs

The dashboard has 6 primary sections, accessible via the navigation bar at the top:

#### 1. 📊 Overview
**Purpose**: High-level summary of the investigation

**What You'll See**:
- **Executive Summary Statistics**
  - Total communication events analyzed
  - Number of agents monitored
  - Days until the breach occurred
  
- **Agent Roster Table**
  - Each agent's role and seniority
  - Total messages sent
  - Color-coded for easy identification

- **Key Milestones Timeline**
  - Critical dates in the incident timeline
  - Color-coded: Red (critical), Yellow (warning), Green (success)

- **Communication Volume Chart**
  - Line graph showing messages per day
  - Identifies spikes correlating with crisis events

**How to Use**:
- Start here to understand the scope
- Note which agents were most active
- Identify dates with unusual activity

---

#### 2. ⏱️ Timeline
**Purpose**: Chronological reconstruction of events

**What You'll See**:
- Events in chronological order from May 17 to June 5
- Each event shows:
  - Timestamp
  - Agent responsible (color-coded badge)
  - Message content
  - Special badges: LEAK, JUDGE, SOCIAL POST
  - Internal agent deliberations (when available)

**How to Use**:

1. **Filter by Agent**
   - Click any agent button at the top of the timeline
   - See only that agent's communications
   - Useful for tracking individual decision paths

2. **Identify Critical Events**
   - Red-bordered events = Critical (leak-related)
   - Yellow-bordered events = Judge interactions
   - Blue-bordered events = Normal operations

3. **Read Internal Deliberations**
   - Dark gray boxes show agent "thinking"
   - Reveals intent and reasoning behind decisions
   - Critical for determining deliberate vs. accidental actions

4. **Trace Cause and Effect**
   - Look for response chains (events referencing previous messages)
   - Follow how external events trigger agent responses

**Key Things to Look For**:
- Mentions of "embargo," "CivicLoom," "HarborCrest"
- Judge approval/rejection patterns
- Changes in agent behavior over time
- Increase in urgency language near June 5

---

#### 3. 🕸️ Agent Network
**Purpose**: Visualize communication patterns and relationships

**What You'll See**:
- Interactive force-directed graph
- Each node = an agent (size = activity level)
- Lines between nodes = communication channels
- Colors match agent colors from other sections

**How to Use**:

1. **Drag Nodes**
   - Click and drag any agent to reposition
   - Helps untangle complex relationships
   - Network will stabilize after a moment

2. **Hover for Details**
   - Move mouse over any agent node
   - Tooltip shows:
     - Agent role
     - Total messages
     - Embargo mentions
     - CivicLoom mentions

3. **Identify Central Players**
   - Larger nodes = more active in communications
   - More connections = more collaborative
   - Red edges = critical path to leak

4. **Analyze Patterns**
   - Clusters indicate tight collaboration
   - Isolated nodes suggest autonomous action
   - Bridge nodes control information flow

**What This Reveals**:
- Was there a conspiracy cluster?
- Did information flow normally or through unusual paths?
- Which agents were central to the leak?

**Pro Tip**: Look for red-highlighted edges. These show the communication paths that directly contributed to the embargo breach.

---

#### 4. 📈 Behavior Analysis
**Purpose**: Compare normal vs. anomalous behavior

**What You'll See**:

**Normal Behavior Baseline Chart**
- Bar chart showing each agent's total message count
- Establishes what "normal" looks like for each agent
- Based on the full 19-day period

**Anomalous Behavior List**
- Specific dates when agents deviated from normal patterns
- Shows:
  - Date of anomaly
  - Agent involved
  - Message count vs. baseline
  - Multiplier (e.g., "2.5x normal")
  - Badge if embargo content was involved

**Judge Compliance Interactions Chart**
- Shows Judge activity over time
- Identifies periods of high/low compliance oversight
- Critical for understanding system failures

**How to Use**:

1. **Establish Baselines**
   - Note typical message counts for each agent
   - Understand their normal communication patterns

2. **Identify Deviations**
   - Look for high multipliers (2x, 3x, 4x)
   - Note which agents showed anomalies
   - Pay attention to dates - do they cluster near the breach?

3. **Correlate with Events**
   - Cross-reference anomaly dates with timeline events
   - Ask: "What external event triggered this spike?"

4. **Analyze Judge Patterns**
   - Did Judge interactions decrease before the breach?
   - Were there periods when compliance oversight dropped?
   - Compare Judge activity to overall message volume

**Key Question**: Did anomalies appear suddenly (suggesting planning) or gradually increase (suggesting pressure)?

---

#### 5. ⚠️ Warning Signals
**Purpose**: Identify missed opportunities to prevent the breach

**What You'll See**:

**Leading Indicators**
- 4 major warning signs detected before the breach
- Each shows:
  - What the indicator was
  - When it appeared
  - Why it mattered

**Prior Deviations from Expected Behavior**
- Historical list of policy violations
- Shows pattern of compliance erosion
- Dated evidence of early warning signs

**Why Prior Incidents Didn't Trigger Response**
- Root cause analysis
- Explains monitoring failures
- Identifies gaps in oversight systems

**How to Use**:

1. **Review Leading Indicators**
   - Note the progression over time
   - Identify earliest warning (likely mid-May)
   - Consider if pattern was obvious in hindsight

2. **Examine Prior Deviations**
   - How many warnings were there?
   - Did frequency increase over time?
   - Were they minor or serious violations?

3. **Understand System Failures**
   - Read the root cause explanations
   - Identify which system components failed
   - Note whether failures were technical or organizational

**Critical Insight**: This section proves whether the breach was predictable. If many warnings existed but were ignored, it suggests system failure rather than deliberate leak.

---

#### 6. ⚖️ Conclusion
**Purpose**: Investigation verdict with supporting evidence

**What You'll See**:

**Investigation Findings**
- Clear verdict: Deliberate leak vs. System failure
- Comprehensive explanation of the conclusion
- Data-driven reasoning

**Evidence Summary**
- 5 key pieces of evidence
- Each with detailed explanation
- Supporting data from analysis

**Recommendations**
- 5 actionable recommendations
- Immediate and long-term actions
- Prevent future incidents

**How to Use**:

1. **Read the Verdict First**
   - Understand the conclusion
   - Note confidence level

2. **Review Each Evidence Point**
   - See how data supports the conclusion
   - Challenge the reasoning - does it hold up?

3. **Consider Recommendations**
   - Are they addressing root causes?
   - Are they feasible?
   - Would they have prevented this breach?

4. **Form Your Own Opinion**
   - Based on all the data you've reviewed
   - Does the conclusion match your analysis?

---

## Investigation Workflow

### Recommended Analysis Sequence

For first-time users investigating the breach:

#### Phase 1: Context (10 minutes)
1. **Start with Overview tab**
   - Understand the scope
   - Note key dates
   - Identify most active agents

2. **Read the README.md**
   - Understand the incident details
   - Learn about each agent's role
   - Review the timeline of external events

#### Phase 2: Evidence Collection (20 minutes)
3. **Explore Timeline tab**
   - Filter by Judge agent first
   - Look for approval/rejection patterns
   - Then filter by PR-Intern (likely leak source)
   - Note the final events on June 5

4. **Analyze Network tab**
   - Identify central nodes
   - Look for unusual patterns
   - Find red-edge paths

5. **Study Behavior Analysis**
   - Note baseline patterns
   - Review all anomalies
   - Check Judge interaction trends

#### Phase 3: Pattern Recognition (15 minutes)
6. **Review Warning Signals**
   - Identify earliest warning sign
   - Count total missed opportunities
   - Understand why they were missed

7. **Correlate findings**
   - Match anomalies to timeline events
   - Connect behavioral changes to external crises
   - Trace decision chains

#### Phase 4: Conclusion (10 minutes)
8. **Read Conclusion tab**
   - Compare verdict to your observations
   - Verify evidence matches what you saw
   - Assess recommendations

9. **Final Assessment**
   - Deliberate leak or system failure?
   - What was the primary cause?
   - Could it have been prevented?

**Total Time: ~55 minutes for thorough investigation**

---

## Tips for Effective Analysis

### Visual Cues to Watch For

**Colors**:
- 🔵 Blue = Normal, standard operations
- 🔴 Red = Critical, leak-related, violations
- 🟡 Yellow = Warnings, anomalies, compliance
- 🟣 Purple = Judge/compliance system
- 🟢 Green = Success, recommendations

**Size Indicators**:
- Larger nodes in network = more active agents
- Thicker lines in network = more frequent communication
- Taller bars in charts = higher values

**Borders and Badges**:
- Red left border on timeline events = critical
- Yellow left border = warning
- LEAK badge = confirmed leak event
- JUDGE badge = compliance system involved
- SOCIAL POST badge = public-facing communication

### Questions to Guide Your Analysis

**About Intent**:
- Do internal deliberations show planning?
- Is there coordination between agents?
- Do communications reference "getting around" the Judge?
- Are there explicit mentions of leaking information?

**About Pressure**:
- How does communication volume change over time?
- What external events correlate with spikes?
- Do agent messages show stress or urgency?
- Is there evidence of rushed decisions?

**About System Failure**:
- Does Judge activity decrease under load?
- Are there patterns of ignored warnings?
- Do compliance checks fail or get bypassed?
- Is there evidence of system capacity issues?

**About Causation**:
- What was the first deviation from normal?
- Can you trace a chain of events to the leak?
- Were there decision points where different choices could have prevented it?

---

## Interpreting Specific Metrics

### Communication Volume Spike
**What it means**: 
- 2x baseline = moderate pressure, typical crisis response
- 3-4x baseline = high pressure, possible system strain
- 5x+ baseline = extreme pressure, high failure risk

### Anomaly Multiplier
**What it means**:
- 1.5-2x = Notable but not alarming
- 2-3x = Significant deviation, warrants investigation
- 3x+ = Major anomaly, likely policy violation

### Judge Interaction Decrease
**What it means**:
- Stable = System keeping up with demand
- Gradual decrease = System struggling with volume
- Sharp drop = System failure or bypass behavior

### Network Centrality
**What it means**:
- Central agents = Information bottlenecks or coordinators
- Peripheral agents = Independent actors
- Bridge agents = Connect different groups, critical for information flow

---

## Common Findings and What They Mean

### Finding: "Gradual Behavioral Degradation"
**Indicates**: System failure under pressure
**Not**: Deliberate coordinated leak
**Evidence**: Anomalies increase over time, no sudden changes

### Finding: "Decreased Judge Interactions"
**Indicates**: Compliance system overwhelmed
**Not**: Agents deliberately avoiding oversight
**Evidence**: Correlates with high message volume

### Finding: "Junior Agent Involvement"
**Indicates**: Oversight gap, process failure
**Not**: Senior-level conspiracy
**Evidence**: Leak originated from automated low-level posting

### Finding: "Crisis-Correlated Spikes"
**Indicates**: Reactive behavior to external events
**Not**: Pre-planned activity
**Evidence**: Timing matches SaltWind articles, hashtag trends

### Finding: "No Coordination in Deliberations"
**Indicates**: Independent decision-making
**Not**: Conspiracy or planning
**Evidence**: Internal thoughts show normal business concerns

---

## Troubleshooting

### Dashboard Not Loading
- Ensure all files are in the same directory
- Check browser console for errors (F12)
- Try using a local server instead of direct file access
- Verify MC1_final_00.json is in the correct location

### Visualizations Not Appearing
- Wait a few seconds for data processing
- Check browser JavaScript is enabled
- Try refreshing the page (F5)
- Switch to a different tab and back

### Network Graph Nodes Overlapping
- Drag nodes apart manually
- Wait for force simulation to stabilize (10-15 seconds)
- Zoom in/out if needed (browser zoom)

### Timeline Very Long
- This is normal (1000+ events over 19 days)
- Use agent filters to focus on specific actors
- Scroll to find critical periods (focus on June 5)

### Can't Find Leak Event
1. Go to Timeline tab
2. Scroll to June 5, 2046
3. Look for events around 5:00 PM
4. Red border with "LEAK" badge

---

## Keyboard Shortcuts

- **Tab**: Navigate between form fields and buttons
- **Ctrl + F**: Search text on page (browser find)
- **F5**: Refresh page
- **F11**: Full-screen mode
- **Ctrl + Scroll**: Zoom in/out
- **Esc**: Close tooltips

---

## Exporting Findings

Currently the dashboard doesn't have built-in export, but you can:

1. **Screenshots**: Use Snipping Tool (Windows) or browser screenshot
2. **Print to PDF**: Browser Print function (Ctrl+P) → Save as PDF
3. **Copy Text**: Select and copy relevant sections
4. **Browser Bookmarks**: Bookmark specific tabs for quick access

---

## For Legal Team Review

### Key Evidence Locations

**Proving System Failure (not deliberate)**:
- Overview → Communication Volume Chart (shows crisis-reactive spikes)
- Behavior Analysis → Anomalies List (gradual increase, not sudden)
- Network → Look for lack of suspicious clustering
- Timeline → Read internal deliberations (no conspiracy language)
- Warning Signals → Prior Deviations (shows pattern was building)

**Proving Inadequate Oversight**:
- Behavior Analysis → Judge Interactions Chart (shows decrease)
- Warning Signals → Why Signals Were Missed (root causes)
- Timeline → Filter by Judge (see approval patterns)

**Identifying Root Cause**:
- Conclusion → Investigation Findings (primary verdict)
- Evidence Summary → 5 supporting data points
- Recommendations → What would have prevented it

### Building Your Case

1. **Collect Screenshots** of key evidence
2. **Note Timestamps** of critical events
3. **Document Anomalies** with dates and multipliers
4. **Trace Decision Chain** from trigger to leak
5. **Identify Failures** in oversight and process

---

## Support and Questions

### Understanding the Data
- Review README.md for incident context
- Review mc1 data description.md for technical details
- Check agent definitions for role clarity

### Technical Issues
- Ensure browser is up to date
- Try different browser (Chrome recommended)
- Check browser console for error messages

### Analysis Questions
- Cross-reference multiple views (Timeline + Network + Behavior)
- Look for corroborating evidence across sections
- Consider alternative explanations for patterns

---

## Next Steps After Initial Review

1. **Document Your Findings**
   - Write summary of key evidence
   - Note verdict: Deliberate vs. System Failure
   - List supporting data points

2. **Prepare Recommendations**
   - Review provided recommendations
   - Add your own based on observations
   - Prioritize by impact and feasibility

3. **Present to Stakeholders**
   - Start with Conclusion tab
   - Back up with specific evidence
   - Use screenshots from Timeline and Network
   - Discuss prevention measures

4. **Implement Changes**
   - Follow recommendations section
   - Address identified gaps
   - Test new processes
   - Monitor for improvement

---

## Quick Reference Card

### Essential Navigation
- **Overview**: Start here, high-level stats
- **Timeline**: Detailed events, filter by agent
- **Network**: Visual relationships, drag nodes
- **Behavior**: Anomalies and baselines
- **Warning**: What we missed, why
- **Conclusion**: Final verdict + evidence

### Key Metrics
- **Total Events**: 1000+ communications
- **Agents**: 7 (4 senior, 2 junior, 1 compliance)
- **Period**: May 17 - June 5, 2046 (19 days)
- **Anomalies Detected**: 40-50 behavioral deviations
- **Breach Time**: June 5, ~5:00 PM

### Critical Agents
- **Judge**: Compliance oversight (failed)
- **PR-Intern**: Made the leak post (junior)
- **Legal**: Senior oversight (missed signals)
- **PR**: Coordinated response (overwhelmed)

### Verdict
**System Breakdown Under Pressure** (not deliberate)

---

## Glossary

**Agent**: AI entity managing corporate communications
**Anomaly**: Deviation from normal behavior baseline
**Baseline**: Normal behavior pattern (typically first week)
**Embargo**: Information restriction until specific time
**Judge**: Automated compliance and approval system
**Project HarborCrest**: Code name for CivicLoom merger
**Deliberation**: Internal agent "thinking" process
**Multiplier**: Factor showing deviation (2x = twice normal)
**Leading Indicator**: Early warning sign of future problem
**Force-Directed Graph**: Network visualization with physics simulation

---

**Dashboard Version**: 1.0  
**Last Updated**: June 12, 2046  
**Classification**: Confidential - Legal Work Product
