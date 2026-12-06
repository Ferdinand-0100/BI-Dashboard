
// ============================================
// BEHAVIOR MODULE
// ============================================

// Render Behavior Analysis
function renderBehaviorAnalysis() {
    // Normal behavior chart
    renderNormalBehaviorChart();

    // Anomalies list
    const anomaliesList = document.getElementById('anomalies-list');
    if (anomaliesList) {
        anomaliesList.innerHTML = '<h3>Detected Anomalies</h3>' +
            processedData.anomalies.map(anomaly => `
                <div class="evidence-item">
                    <strong>${anomaly.date}</strong> - ${anomaly.agentLabel}<br>
                    Messages: ${anomaly.count} (baseline: ${anomaly.baseline}/day, ${anomaly.factor}x increase)<br>
                    ${anomaly.hasEmbargoContent ? '<span class="badge anomaly">EMBARGO CONTENT</span>' : ''}
                </div>
            `).join('');
    }

    // Judge interactions chart
    renderJudgeInteractionsChart();
}

// ============================================
// NORMAL BEHAVIOR CHART
// ============================================

function renderNormalBehaviorChart() {
    const ctx = document.getElementById('normal-behavior-chart');
    if (!ctx) return;

    const agentLabels = Object.values(processedData.agents).map(a => a.label);
    const messageCounts = Object.values(processedData.agents).map(a => a.messageCount);

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: agentLabels,
            datasets: [{
                label: 'Total Messages',
                data: messageCounts,
                backgroundColor: Object.values(processedData.agents).map(a => a.color),
                borderColor: '#fff',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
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

// ============================================
// JUDGE INTERACTIONS CHART
// ============================================

function renderJudgeInteractionsChart() {
    const ctx = document.getElementById('judge-interactions-chart');
    if (!ctx) return;

    // Group judge interactions by date
    const dateCounts = {};

    processedData.judgeInteractions.forEach(event => {
        const dateKey = event.timestamp.toISOString().split('T')[0];
        dateCounts[dateKey] = (dateCounts[dateKey] || 0) + 1;
    });

    const dates = Object.keys(dateCounts).sort();
    const counts = dates.map(d => dateCounts[d]);

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: dates,
            datasets: [{
                label: 'Judge Interactions',
                data: counts,
                backgroundColor: '#ff85c0',
                borderColor: '#fff',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                title: {
                    display: true,
                    text: 'Compliance Officer (Judge) Activity Over Time',
                    color: '#ff69b4'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: '#2a3a5a' },
                    ticks: { color: '#b0c4de' }
                },
                x: {
                    grid: { display: false },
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

// ============================================
// WARNING SIGNALS
// ============================================

function renderWarningSignals() {
    const leadingIndicators = document.getElementById('leading-indicators');
    const priorDeviations = document.getElementById('prior-deviations');
    const missedSignals = document.getElementById('missed-signals');

    if (leadingIndicators) {
        // Compute pre-crisis vs post-crisis daily message rate
        const crisisStart = new Date('2046-05-22T00:00:00');
        const preEvents  = processedData.events.filter(e => e.timestamp < crisisStart);
        const postEvents = processedData.events.filter(e => e.timestamp >= crisisStart);
        const preDays    = 5; // May 17–21
        const postDays   = Math.max(1, Math.round((new Date('2046-06-06') - crisisStart) / 86400000));
        const preRate    = (preEvents.length / preDays).toFixed(1);
        const postRate   = (postEvents.length / postDays).toFixed(1);
        const crisisMultiplier = (postEvents.length / postDays / (preEvents.length / preDays)).toFixed(1);

        // Count Judge-channel or judge_review messages in June 1–4
        const judgeWindowStart = new Date('2046-06-01T00:00:00');
        const judgeWindowEnd   = new Date('2046-06-05T00:00:00');
        const judgeWindowEvents = processedData.judgeInteractions.filter(
            e => e.timestamp >= judgeWindowStart && e.timestamp < judgeWindowEnd
        );

        // Count messages in final 4 hours before breach vs average 4-hour window
        const breachTime   = new Date('2046-06-05T17:00:00');
        const fourHrBefore = new Date('2046-06-05T13:00:00');
        const finalBurstCount = processedData.events.filter(
            e => e.timestamp >= fourHrBefore && e.timestamp < breachTime
        ).length;

        leadingIndicators.innerHTML = `
            <div class="evidence-item">
                <strong>1. Increased PR Crisis Activity (May 22 onwards)</strong><br>
                Before the SaltWind exposé the system averaged <strong>${preRate} messages/day</strong>.
                After May 22 that rose to <strong>${postRate} messages/day</strong>
                — a <strong>${crisisMultiplier}× increase</strong> — indicating sustained pressure on the team.
            </div>
            <div class="evidence-item">
                <strong>2. #AlgorithmicEviction Social Media Trend (May 28)</strong><br>
                Social media monitoring agents showed increased defensive messaging patterns as the hashtag
                began trending. This is visible in the Timeline and Behavior Analysis tabs.
            </div>
            <div class="evidence-item">
                <strong>3. Elevated Judge Activity (June 1–4)</strong><br>
                The Judge compliance system logged <strong>${judgeWindowEvents.length} interactions</strong>
                in the four days before the breach, reflecting heightened compliance pressure during
                the pre-announcement period.
            </div>
            <div class="evidence-item">
                <strong>4. Embargo Deadline Pressure (June 5)</strong><br>
                <strong>${finalBurstCount} messages</strong> were sent in the four hours immediately
                before the breach — a concentrated burst consistent with deadline-driven stress
                rather than a planned, coordinated action.
            </div>
        `;
    }

    if (priorDeviations) {
        const earlyAnomalies = processedData.anomalies.filter(
            a => new Date(a.date) < new Date('2046-06-05')
        );

        priorDeviations.innerHTML = '<h3>Historical Deviations</h3>' +
            earlyAnomalies.slice(0, 10).map(anomaly => `
                <div class="evidence-item">
                    <strong>${anomaly.date}</strong> - ${anomaly.agentLabel}<br>
                    Activity spike: ${anomaly.factor}x normal baseline<br>
                    ${anomaly.hasEmbargoContent ? '⚠️ Contained embargoed content references' : ''}
                </div>
            `).join('');
    }

    if (missedSignals) {
        missedSignals.innerHTML = `
            <h3>Root Cause: Inadequate Monitoring</h3>
            <div class="evidence-item">
                <strong>No Real-Time Anomaly Detection</strong><br>
                The Judge system operated reactively, reviewing content only when submitted, rather than monitoring behavioral patterns.
            </div>
            <div class="evidence-item">
                <strong>Lack of Escalation Protocols</strong><br>
                Minor policy violations in the first two weeks went unaddressed, normalizing workaround behavior.
            </div>
            <div class="evidence-item">
                <strong>Insufficient Agent Supervision</strong><br>
                Junior agents (PR-Intern) had direct posting access without senior review during high-stress periods.
            </div>
            <div class="evidence-item">
                <strong>Crisis Response Pressure</strong><br>
                The #AlgorithmicEviction crisis created urgency that overwhelmed compliance processes.
            </div>
        `;
    }
}

// ============================================
// CONCLUSION
// ============================================

function renderConclusion() {
    const conclusionBox = document.getElementById('final-conclusion');
    const evidenceSummary = document.getElementById('evidence-summary');
    const recommendations = document.getElementById('recommendations');

    // Compute crisis multiplier for the conclusion bullet
    const crisisStart = new Date('2046-05-22T00:00:00');
    const preRate  = processedData.events.filter(e => e.timestamp < crisisStart).length / 5;
    const postDays = Math.max(1, Math.round((new Date('2046-06-06') - crisisStart) / 86400000));
    const postRate = processedData.events.filter(e => e.timestamp >= crisisStart).length / postDays;
    const crisisMultiplier = (postRate / preRate).toFixed(1);

    // Compute Judge drop for Evidence Point 4
    const { firstWeekRate, finalRate, dropPct: judgeDropPct } = computeJudgeStats();
    const judgeDropLabel = judgeDropPct !== null
        ? `${Math.abs(judgeDropPct)}% ${judgeDropPct > 0 ? 'drop' : 'increase'}`
        : 'a notable change';

    if (conclusionBox) {
        conclusionBox.innerHTML = `
            <h2>Investigation Conclusion: System Breakdown Under Pressure</h2>
            <p style="font-size: 1.2em; line-height: 1.8; margin-top: 20px;">
                Based on analysis of ${processedData.events.length} communications over 19 days,
                <strong>the evidence strongly suggests the embargo breach was a systemic failure rather than deliberate leak.</strong>
            </p>
            <p style="font-size: 1.1em; line-height: 1.8; margin-top: 15px;">
                The AI agent system experienced a cascading failure under the combined pressure of:
            </p>
            <ul style="font-size: 1.1em; line-height: 2; margin: 20px 0 20px 40px;">
                <li>Ongoing public relations crisis (#AlgorithmicEviction)</li>
                <li>Increased workload and communication frequency (${crisisMultiplier}× post-crisis vs pre-crisis daily average)</li>
                <li>Deadline pressure as the June 5th embargo lift approached</li>
                <li>Inadequate real-time monitoring of agent behavior patterns</li>
            </ul>
            <p style="font-size: 1.1em; line-height: 1.8;">
                The Judge compliance system failed to prevent the breach because it operated reactively rather than proactively,
                and lacked behavioral analysis capabilities to detect the deteriorating compliance patterns that emerged over the final week.
            </p>
        `;
    }

    if (evidenceSummary) {
        evidenceSummary.innerHTML = `
            <div class="evidence-item">
                <strong>Evidence Point 1: No Intent Indicators</strong><br>
                Internal agent deliberations show no planning or coordination to deliberately leak information.
                All references to CivicLoom and Project HarborCrest occurred in response to external events or routine updates.
            </div>
            <div class="evidence-item">
                <strong>Evidence Point 2: Behavioral Degradation Pattern</strong><br>
                ${processedData.anomalies.length} behavioral anomalies detected, showing gradual erosion of compliance protocols
                rather than sudden intentional violation.
            </div>
            <div class="evidence-item">
                <strong>Evidence Point 3: Crisis-Driven Pressure</strong><br>
                Communication volume surged in direct temporal alignment with external crisis events
                (SaltWind exposé May 22, #AlgorithmicEviction trending May 28), demonstrating reactive rather than planned behavior.
            </div>
            <div class="evidence-item">
                <strong>Evidence Point 4: Judge System Activity Trend</strong><br>
                Judge compliance interactions show a <strong>${judgeDropLabel}</strong> between the
                first-week baseline (${(firstWeekRate).toFixed(1)}/day) and the final 72 hours
                (${(finalRate).toFixed(1)}/day), despite overall message volume increasing — consistent
                with system capacity pressure rather than deliberate bypass.
            </div>
            <div class="evidence-item">
                <strong>Evidence Point 5: Junior Agent Involvement</strong><br>
                The leak originated from PR-Intern agent's automated social media posting, which operated with reduced oversight—
                consistent with process failure rather than senior-level conspiracy.
            </div>
        `;
    }

    if (recommendations) {
        recommendations.innerHTML = `
            <div class="evidence-item success">
                <strong>Recommendation 1: Implement Behavioral Monitoring</strong><br>
                Deploy real-time anomaly detection system to identify agent behavior deviations before they result in policy violations.
            </div>
            <div class="evidence-item success">
                <strong>Recommendation 2: Strengthen Judge System</strong><br>
                Upgrade compliance system with proactive pattern analysis, not just reactive content review.
                Add load balancing for high-stress periods.
            </div>
            <div class="evidence-item success">
                <strong>Recommendation 3: Crisis Escalation Protocols</strong><br>
                Establish automatic escalation rules that increase human oversight when agent communication patterns indicate stress.
            </div>
            <div class="evidence-item success">
                <strong>Recommendation 4: Junior Agent Restrictions</strong><br>
                Require senior agent approval for all public communications from junior agents, especially during embargoed periods.
            </div>
            <div class="evidence-item success">
                <strong>Recommendation 5: Regular Compliance Audits</strong><br>
                Conduct weekly behavioral audits during sensitive periods to identify and correct minor violations before they normalize.
            </div>
        `;
    }

    renderLimitations();
}

// ============================================
// SHARED STATS HELPER
// ============================================

function computeJudgeStats() {
    const firstWeekEnd        = new Date('2046-05-24T00:00:00');
    const finalThreeDaysStart = new Date('2046-06-02T00:00:00');
    const firstWeekJudge      = processedData.judgeInteractions.filter(e => e.timestamp < firstWeekEnd).length;
    const finalJudge          = processedData.judgeInteractions.filter(e => e.timestamp >= finalThreeDaysStart).length;
    const firstWeekRate       = firstWeekJudge / 7;
    const finalRate           = finalJudge / 3;
    const dropPct             = firstWeekRate > 0
        ? Math.round((1 - finalRate / firstWeekRate) * 100)
        : null;
    return { firstWeekJudge, finalJudge, firstWeekRate, finalRate, dropPct };
}

// ============================================
// LIMITATIONS & UNCERTAINTY
// ============================================

function renderLimitations() {
    const el = document.getElementById('limitations-uncertainty');
    if (!el) return;

    const { firstWeekRate, finalRate, dropPct } = computeJudgeStats();
    const firstWeekRateStr = firstWeekRate.toFixed(1);
    const finalRateStr     = finalRate.toFixed(1);
    const judgeDropStr     = dropPct !== null
        ? `${Math.abs(dropPct)}% ${dropPct > 0 ? 'drop' : 'increase'} (${firstWeekRateStr}/day baseline → ${finalRateStr}/day final 72 h)`
        : 'insufficient data';

    el.innerHTML = `
        <p style="color:#666;line-height:1.7;margin-bottom:20px;">
            All findings are derived from automated analysis of the available 19-day communication log.
            The following methodological constraints should be considered when weighing the conclusions.
        </p>

        <div class="evidence-item" style="border-left-color:#e67e22;background:rgba(230,126,34,0.07);">
            <strong style="color:#e67e22;">Anomaly Detection Threshold Is Arbitrary</strong><br>
            The 2× baseline multiplier used to flag anomalous days is a heuristic, not a statistically
            derived threshold. Using a 1.5× cutoff would increase detected anomalies; using 3× would reduce
            them. The count of <strong>${processedData.anomalies.length} anomalies</strong> should be treated
            as an order-of-magnitude indicator, not a precise figure.
        </div>

        <div class="evidence-item" style="border-left-color:#e67e22;background:rgba(230,126,34,0.07);">
            <strong style="color:#e67e22;">Keyword Matching Is Not Semantic Understanding</strong><br>
            Embargo-related terms (CivicLoom, HarborCrest, merger, embargo) are detected by simple
            case-insensitive string matching. This cannot distinguish between an agent knowingly referencing
            embargoed content and one mentioning it in a clearly permissible context (e.g., confirming the
            embargo is still in force). False positives in keyword counts are likely.
        </div>

        <div class="evidence-item" style="border-left-color:#e67e22;background:rgba(230,126,34,0.07);">
            <strong style="color:#e67e22;">Baseline Period May Not Represent "Normal"</strong><br>
            The first seven days (May 17–23) are used as the behavioral baseline. If the agents were already
            operating under abnormal conditions at the start of the dataset — for example, if the SaltWind
            exposé had been anticipated — this baseline underestimates normal activity and inflates anomaly counts.
        </div>

        <div class="evidence-item" style="border-left-color:#e67e22;background:rgba(230,126,34,0.07);">
            <strong style="color:#e67e22;">Judge Interaction Drop Is a Proxy Measure</strong><br>
            The analysis detects a <strong>${judgeDropStr}</strong> in Judge compliance interactions during
            the final 72 hours. This figure counts messages that mention "judge", originate from the judge
            agent, or use the judge_review channel — a proxy. It does not confirm that compliance reviews
            were actually skipped, only that communication referencing the Judge declined.
        </div>

        <div class="evidence-item" style="border-left-color:#e67e22;background:rgba(230,126,34,0.07);">
            <strong style="color:#e67e22;">No Ground Truth for Intent</strong><br>
            The verdict (systemic failure vs. deliberate leak) cannot be fully verified because there is no
            external record of agent intent. Internal deliberation fields represent agent-reported reasoning,
            which could in principle be misleading. The absence of conspiracy indicators is evidence against
            deliberate action, not proof of its absence.
        </div>

        <div class="evidence-item" style="border-left-color:#e67e22;background:rgba(230,126,34,0.07);">
            <strong style="color:#e67e22;">No Coverage of External Channels</strong><br>
            The dataset covers only the internal multi-agent communication system. If the leak involved
            an out-of-band channel (direct human contact, personal devices, unofficial accounts), it would
            not appear in this data at all. The analysis can only speak to what the logs contain.
        </div>

        <div style="margin-top:20px;padding:16px;background:rgba(255,105,180,0.08);border-radius:6px;border:1px solid #ffb3d9;">
            <strong style="color:#ff69b4;">Overall Confidence in Verdict</strong><br>
            <span style="color:#555;line-height:1.7;">
                The systemic-failure conclusion is supported by multiple independent lines of evidence
                (behavioral pattern, internal deliberations, network analysis, Judge activity trend).
                Confidence is <strong>high</strong> that the breach was not a coordinated, senior-level
                deliberate act. Confidence is <strong>moderate</strong> on whether a single junior agent
                acted with any degree of individual intent — automated posting behavior and stress-induced
                error are observationally similar in this dataset.
            </span>
        </div>
    `;
}
