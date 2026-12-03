# TenantThread Embargo Breach Investigation

Dashboard analyzing AI agent communications (May 17 - June 5, 2046) to determine
whether the embargo breach on June 5 was a deliberate leak or a system failure.

## Tabs
- **Overview** - key stats, agent roles, communication volume
- **Timeline** - chronological event stream, filterable by agent
- **Agent Network** - D3 force-directed communication graph
- **Behavior Analysis** - baselines and anomaly detection
- **Warning Signals** - leading indicators and prior deviations
- **Conclusion** - evidence and recommendations
- **Dataset Explorer** - raw data browser, table view, search

## Data
`MC1_final_00.json` - 23 rounds, 912 messages, 7 agents, 6 channels.

## Run
Serve the folder over HTTP (e.g. `python -m http.server 8000`) and open
`index.html`.
