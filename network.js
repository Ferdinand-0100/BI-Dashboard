
// ============================================
// NETWORK MODULE
// ============================================

function renderNetwork() {
    const container = document.getElementById('network-container');
    if (!container) return;

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 700;

    d3.select(container).selectAll('*').remove();

    // ── Node radius helper ──────────────────────────────────────────────────
    const NODE_MIN = 14;
    const NODE_SCALE = 2.8;

    function nodeR(d) {
        return Math.sqrt(d.value) * NODE_SCALE + NODE_MIN;
    }

    const radiusById = {};

    processedData.network.nodes.forEach(n => {
        radiusById[n.id] = nodeR(n);
    });

    // ── Edge weight scale ───────────────────────────────────────────────────
    const allWeights = processedData.network.links.map(l => l.value);
    const wMax = d3.max(allWeights) || 1;

    const strokeW = d3.scaleSqrt()
        .domain([1, wMax])
        .range([1.2, 8])
        .clamp(true);

    const EDGE_COLOR_NORMAL = '#c084a0';
    const EDGE_COLOR_CRITICAL = '#dc143c';
    const ARROW_SIZE = 7;

    // ── Bidirectional pair detection ────────────────────────────────────────
    const pairKey = (a, b) => [a, b].sort().join('|');
    const pairCount = {};

    processedData.network.links.forEach(l => {
        const s = typeof l.source === 'object' ? l.source.id : l.source;
        const t = typeof l.target === 'object' ? l.target.id : l.target;
        const k = pairKey(s, t);

        pairCount[k] = (pairCount[k] || 0) + 1;
    });

    const pairSeen = {};

    processedData.network.links.forEach(l => {
        const s = typeof l.source === 'object' ? l.source.id : l.source;
        const t = typeof l.target === 'object' ? l.target.id : l.target;
        const k = pairKey(s, t);

        pairSeen[k] = (pairSeen[k] || 0) + 1;

        l._curveDir = pairCount[k] > 1
            ? (pairSeen[k] === 1 ? 1 : -1)
            : 0;
    });

    // ── Controls ────────────────────────────────────────────────────────────
    const controls = d3.select(container).append('div')
        .style('position', 'absolute')
        .style('top', '12px')
        .style('left', '12px')
        .style('z-index', '10')
        .style('display', 'flex')
        .style('gap', '8px');

    function btnStyle(sel) {
        return sel
            .style('padding', '6px 14px')
            .style('background', '#fff0f5')
            .style('border', '1px solid #ffb3d9')
            .style('border-radius', '6px')
            .style('cursor', 'pointer')
            .style('font-size', '0.85em')
            .style('color', '#ff69b4');
    }

    btnStyle(controls.append('button').text('Fit View'))
        .on('click', fitView);

    // Reset Focus also clears cross-filter
    btnStyle(controls.append('button').text('Reset Focus'))
        .on('click', () => {
            clearFocus();
            clearCrossFilter();
            sidebar.style('display', 'none');
        });

    btnStyle(controls.append('button').text('Reheat'))
        .on('click', () => simulation.alpha(0.5).restart());

    // ── Legend ──────────────────────────────────────────────────────────────
    const legend = d3.select(container).append('div')
        .style('position', 'absolute')
        .style('bottom', '14px')
        .style('left', '14px')
        .style('background', 'rgba(255,255,255,0.92)')
        .style('border', '1px solid #ffb3d9')
        .style('border-radius', '8px')
        .style('padding', '10px 14px')
        .style('font-size', '0.8em')
        .style('color', '#555')
        .style('z-index', '10')
        .style('line-height', '1.9');

    legend.html(`
        <div style="font-weight:600;color:#ff69b4;margin-bottom:4px">Legend</div>
        <div>
            <svg width="36" height="10">
                <line x1="0" y1="5" x2="36" y2="5"
                    stroke="${EDGE_COLOR_NORMAL}" stroke-width="2"/>
            </svg>
            Normal communication
        </div>
        <div>
            <svg width="36" height="10">
                <line x1="0" y1="5" x2="36" y2="5"
                    stroke="${EDGE_COLOR_CRITICAL}" stroke-width="3"/>
            </svg>
            Critical / breach-linked
        </div>
        <div>
            <svg width="36" height="10">
                <line x1="0" y1="5" x2="28" y2="5"
                    stroke="${EDGE_COLOR_NORMAL}" stroke-width="6"/>
            </svg>
            Thicker = more messages
        </div>
        <div style="margin-top:4px">
            &#9679; Node size &amp; number = messages sent
        </div>
    `);

    // ── Sidebar ─────────────────────────────────────────────────────────────
    const sidebar = d3.select(container).append('div')
        .style('position', 'absolute')
        .style('top', '0')
        .style('right', '0')
        .style('width', '220px')
        .style('height', '100%')
        .style('background', 'rgba(255,240,245,0.97)')
        .style('border-left', '1px solid #ffb3d9')
        .style('padding', '20px 15px')
        .style('font-size', '0.88em')
        .style('color', '#333')
        .style('overflow-y', 'auto')
        .style('display', 'none')
        .style('border-radius', '0 8px 8px 0');

    sidebar.append('div').attr('id', 'sidebar-content');

    // ── SVG ─────────────────────────────────────────────────────────────────
    const svg = d3.select(container).append('svg')
        .attr('width', width)
        .attr('height', height)
        .style('cursor', 'grab');

    const zoom = d3.zoom()
        .scaleExtent([0.2, 5])
        .on('zoom', ev => g.attr('transform', ev.transform));

    svg.call(zoom);

    // Background click resets focus and cross-filter
    svg.append('rect')
        .attr('width', width)
        .attr('height', height)
        .attr('fill', 'transparent')
        .on('click', () => {
            clearFocus();
            clearCrossFilter();
            sidebar.style('display', 'none');
        });

    const g = svg.append('g');

    // ── Simulation ──────────────────────────────────────────────────────────
    const simulation = d3.forceSimulation(processedData.network.nodes)
        .force(
            'link',
            d3.forceLink(processedData.network.links)
                .id(d => d.id)
                .distance(200)
        )
        .force('charge', d3.forceManyBody().strength(-600))
        .force('center', d3.forceCenter(width / 2, height / 2))
        .force(
            'collision',
            d3.forceCollide().radius(d => nodeR(d) + 20)
        );

    // ── Edges ───────────────────────────────────────────────────────────────
    const link = g.append('g')
        .selectAll('path')
        .data(processedData.network.links)
        .join('path')
        .attr('fill', 'none')
        .attr('stroke', d =>
            d.critical ? EDGE_COLOR_CRITICAL : EDGE_COLOR_NORMAL
        )
        .attr('stroke-opacity', d => d.critical ? 0.85 : 0.55)
        .attr('stroke-width', d => strokeW(d.value));

    // ── Edge weight labels ──────────────────────────────────────────────────
    const linkLabel = g.append('g')
        .selectAll('text')
        .data(processedData.network.links)
        .join('text')
        .text(d => d.value)
        .attr('font-size', '11px')
        .attr('font-weight', '600')
        .attr('fill', '#333')
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .style('paint-order', 'stroke')
        .style('stroke', 'white')
        .style('stroke-width', '3px')
        .style('stroke-linejoin', 'round')
        .style('pointer-events', 'none');

    // ── Arrowhead triangles ─────────────────────────────────────────────────
    const arrowGroup = g.append('g').attr('class', 'arrows');

    // ── Nodes ───────────────────────────────────────────────────────────────
    const node = g.append('g')
        .selectAll('g')
        .data(processedData.network.nodes)
        .join('g')
        .attr('class', 'node')
        .style('cursor', 'pointer')
        .call(
            d3.drag()
                .on('start', dragstarted)
                .on('drag', dragged)
                .on('end', dragended)
        );

    node.append('circle')
        .attr('class', 'node-ring')
        .attr('r', d => nodeR(d) + 7)
        .attr('fill', 'none')
        .attr('stroke', d => d.color)
        .attr('stroke-width', 3)
        .attr('stroke-opacity', 0);

    node.append('circle')
        .attr('class', 'node-circle')
        .attr('r', d => nodeR(d))
        .attr('fill', d => d.color)
        .attr('stroke', '#fff')
        .attr('stroke-width', 2.5);

    // Message count inside circle
    node.append('text')
        .text(d => d.value)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('fill', '#fff')
        .attr('font-size', '12px')
        .attr('font-weight', 'bold')
        .style('pointer-events', 'none');

    // Label below node
    node.append('text')
        .text(d => d.label)
        .attr('x', 0)
        .attr('y', d => nodeR(d) + 16)
        .attr('text-anchor', 'middle')
        .attr('fill', '#222')
        .attr('font-size', '12px')
        .attr('font-weight', 'bold')
        .style('paint-order', 'stroke')
        .style('stroke', 'white')
        .style('stroke-width', '4px')
        .style('stroke-linejoin', 'round')
        .style('pointer-events', 'none');

    // ── Tooltip ─────────────────────────────────────────────────────────────
    const tooltip = d3.select('#tooltip');

    node
        .on('mouseover', (ev, d) => {
            const a = processedData.agents[d.id];

            tooltip.style('display', 'block').html(`
                <strong style="color:#ff69b4">${d.label}</strong><br>
                <span style="color:#666">${a.role}</span><br><br>
                <table style="width:100%;font-size:0.9em">
                    <tr>
                        <td>Messages</td>
                        <td><strong>${a.messageCount}</strong></td>
                    </tr>
                    <tr>
                        <td>Embargo refs</td>
                        <td><strong>${a.keywords.embargo}</strong></td>
                    </tr>
                    <tr>
                        <td>CivicLoom refs</td>
                        <td><strong>${a.keywords.civicloom}</strong></td>
                    </tr>
                    <tr>
                        <td>HarborCrest refs</td>
                        <td><strong>${a.keywords.harborcrest}</strong></td>
                    </tr>
                </table>
                <div style="margin-top:8px;font-size:0.8em;color:#ff69b4">
                    Click for details
                </div>
            `)
            .style('left', (ev.pageX + 14) + 'px')
            .style('top', (ev.pageY - 14) + 'px');
        })
        .on('mousemove', ev => {
            tooltip
                .style('left', (ev.pageX + 14) + 'px')
                .style('top', (ev.pageY - 14) + 'px');
        })
        .on('mouseout', () => {
            tooltip.style('display', 'none');
        })
        .on('click', (ev, d) => {
            ev.stopPropagation();

            focusNode(d);
            showSidebar(d);

            // Cross-filter Network -> Timeline and Overview
            setCrossFilter(d.id);
        });

    // ── Focus / highlight ───────────────────────────────────────────────────
    function focusNode(d) {
        const connected = new Set([d.id]);

        processedData.network.links.forEach(l => {
            const s = typeof l.source === 'object' ? l.source.id : l.source;
            const t = typeof l.target === 'object' ? l.target.id : l.target;

            if (s === d.id) connected.add(t);
            if (t === d.id) connected.add(s);
        });

        node.select('.node-circle')
            .transition()
            .duration(250)
            .attr('opacity', n => connected.has(n.id) ? 1 : 0.1);

        node.select('.node-ring')
            .transition()
            .duration(250)
            .attr('stroke-opacity', n => n.id === d.id ? 0.7 : 0);

        node.selectAll('text')
            .transition()
            .duration(250)
            .attr('opacity', n => connected.has(n.id) ? 1 : 0.1);

        link.transition()
            .duration(250)
            .attr('stroke-opacity', l => {
                const s = typeof l.source === 'object' ? l.source.id : l.source;
                const t = typeof l.target === 'object' ? l.target.id : l.target;

                return (s === d.id || t === d.id) ? 0.95 : 0.04;
            });

        linkLabel.transition()
            .duration(250)
            .attr('opacity', l => {
                const s = typeof l.source === 'object' ? l.source.id : l.source;
                const t = typeof l.target === 'object' ? l.target.id : l.target;

                return (s === d.id || t === d.id) ? 1 : 0;
            });
    }

    function clearFocus() {
        node.select('.node-circle')
            .transition()
            .duration(250)
            .attr('opacity', 1);

        node.select('.node-ring')
            .transition()
            .duration(250)
            .attr('stroke-opacity', 0);

        node.selectAll('text')
            .transition()
            .duration(250)
            .attr('opacity', 1);

        link.transition()
            .duration(250)
            .attr('stroke-opacity', d => d.critical ? 0.85 : 0.55);

        linkLabel.transition()
            .duration(250)
            .attr('opacity', 1);
    }

    // ── Sidebar ─────────────────────────────────────────────────────────────
    function showSidebar(d) {
        const a = processedData.agents[d.id];

        const connLinks = processedData.network.links.filter(l => {
            const s = typeof l.source === 'object' ? l.source.id : l.source;
            const t = typeof l.target === 'object' ? l.target.id : l.target;

            return s === d.id || t === d.id;
        });

        const totalEx = connLinks.reduce((sum, l) => sum + l.value, 0);
        const kw = a.keywords;
        const kwMax = Math.max(...Object.values(kw), 1);

        const kwBars = Object.entries(kw).map(([k, v]) => `
            <div style="margin:5px 0">
                <div style="
                    display:flex;
                    justify-content:space-between;
                    font-size:0.85em
                ">
                    <span>${k}</span>
                    <span>${v}</span>
                </div>
                <div style="
                    background:#ffe4e1;
                    border-radius:3px;
                    height:6px
                ">
                    <div style="
                        background:${d.color};
                        width:${(v / kwMax * 100).toFixed(0)}%;
                        height:6px;
                        border-radius:3px
                    "></div>
                </div>
            </div>
        `).join('');

        document.getElementById('sidebar-content').innerHTML = `
            <div style="margin-bottom:12px">
                <div style="
                    font-size:1.1em;
                    font-weight:bold;
                    color:${d.color}
                ">
                    ${d.label}
                </div>
                <div style="color:#888;font-size:0.85em">
                    ${a.role}
                </div>
                <div style="
                    display:inline-block;
                    background:${d.color};
                    color:#fff;
                    padding:2px 8px;
                    border-radius:10px;
                    font-size:0.75em;
                    margin-top:4px
                ">
                    ${a.seniority}
                </div>
            </div>

            <hr style="border-color:#ffb3d9;margin:10px 0">

            <div style="margin-bottom:12px">
                <div style="
                    font-size:0.8em;
                    color:#999;
                    text-transform:uppercase;
                    letter-spacing:1px
                ">
                    Activity
                </div>

                <div style="margin-top:6px">
                    <div style="
                        display:flex;
                        justify-content:space-between
                    ">
                        <span>Total messages</span>
                        <strong>${a.messageCount}</strong>
                    </div>

                    <div style="
                        display:flex;
                        justify-content:space-between;
                        margin-top:4px
                    ">
                        <span>Connections</span>
                        <strong>${connLinks.length}</strong>
                    </div>

                    <div style="
                        display:flex;
                        justify-content:space-between;
                        margin-top:4px
                    ">
                        <span>Msgs exchanged</span>
                        <strong>${totalEx}</strong>
                    </div>
                </div>
            </div>

            <hr style="border-color:#ffb3d9;margin:10px 0">

            <div>
                <div style="
                    font-size:0.8em;
                    color:#999;
                    text-transform:uppercase;
                    letter-spacing:1px;
                    margin-bottom:8px
                ">
                    Keyword Frequency
                </div>
                ${kwBars}
            </div>

            <hr style="border-color:#ffb3d9;margin:10px 0">

            <div style="font-size:0.8em;color:#999">
                Click background to close
            </div>
        `;

        sidebar.style('display', 'block');
    }

    // ── Path geometry ───────────────────────────────────────────────────────
    const ARROW_PAD = 3;
    const CURVE_OFFSET = 45;

    function edgePath(d) {
        const sx = d.source.x, sy = d.source.y;
        const tx = d.target.x, ty = d.target.y;

        const tgtId = typeof d.target === 'object' ? d.target.id : d.target;
        const srcId = typeof d.source === 'object' ? d.source.id : d.source;

        const rTgt = (radiusById[tgtId] || NODE_MIN) + ARROW_PAD;
        const rSrc = radiusById[srcId] || NODE_MIN;

        const dx = tx - sx, dy = ty - sy;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;

        const ux = dx / dist;
        const uy = dy / dist;

        const ox = sx + ux * rSrc;
        const oy = sy + uy * rSrc;

        if (d._curveDir === 0) {
            const ex = tx - ux * rTgt;
            const ey = ty - uy * rTgt;

            return `M${ox},${oy} L${ex},${ey}`;
        }

        const mx = (sx + tx) / 2;
        const my = (sy + ty) / 2;

        const perp = [-uy, ux];
        const offset = d._curveDir * CURVE_OFFSET;

        const cpx = mx + perp[0] * offset;
        const cpy = my + perp[1] * offset;

        const dex = tx - cpx;
        const dey = ty - cpy;
        const dl = Math.sqrt(dex * dex + dey * dey) || 1;

        const ex = tx - (dex / dl) * rTgt;
        const ey = ty - (dey / dl) * rTgt;

        return `M${ox},${oy} Q${cpx},${cpy} ${ex},${ey}`;
    }

    function edgeMidpoint(d) {
        const sx = d.source.x, sy = d.source.y;
        const tx = d.target.x, ty = d.target.y;

        if (d._curveDir === 0) {
            return [(sx + tx) / 2, (sy + ty) / 2];
        }

        const mx = (sx + tx) / 2;
        const my = (sy + ty) / 2;

        const dx = tx - sx, dy = ty - sy;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;

        const perp = [-dy / dist, dx / dist];

        return [
            mx + perp[0] * d._curveDir * CURVE_OFFSET * 0.5,
            my + perp[1] * d._curveDir * CURVE_OFFSET * 0.5
        ];
    }

    // ── Arrowhead group ─────────────────────────────────────────────────────
    const ARROW_HEAD_SIZE = 8;

    const arrowPaths = g.append('g')
        .attr('class', 'arrowheads')
        .style('pointer-events', 'none');

    function updateArrows() {
        const arrows = arrowPaths.selectAll('path')
            .data(processedData.network.links);

        arrows.join('path')
            .attr('fill', d =>
                d.critical ? EDGE_COLOR_CRITICAL : EDGE_COLOR_NORMAL
            )
            .attr('fill-opacity', d => d.critical ? 0.9 : 0.65)
            .attr('d', d => {
                const sx = d.source.x, sy = d.source.y;
                const tx = d.target.x, ty = d.target.y;

                const tgtId = typeof d.target === 'object'
                    ? d.target.id
                    : d.target;

                const rTgt = (radiusById[tgtId] || NODE_MIN) + ARROW_PAD;

                let ux, uy;

                if (d._curveDir === 0) {
                    const dx = tx - sx, dy = ty - sy;
                    const dist = Math.sqrt(dx * dx + dy * dy) || 1;

                    ux = dx / dist;
                    uy = dy / dist;
                } else {
                    const mx = (sx + tx) / 2;
                    const my = (sy + ty) / 2;

                    const dx = tx - sx;
                    const dy = ty - sy;

                    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
                    const perp = [-dy / dist, dx / dist];

                    const offset = d._curveDir * CURVE_OFFSET;

                    const cpx = mx + perp[0] * offset;
                    const cpy = my + perp[1] * offset;

                    const dex = tx - cpx;
                    const dey = ty - cpy;

                    const dl = Math.sqrt(dex * dex + dey * dey) || 1;

                    ux = dex / dl;
                    uy = dey / dl;
                }

                const tipX = tx - ux * rTgt;
                const tipY = ty - uy * rTgt;

                const baseX = tipX - ux * ARROW_HEAD_SIZE * 1.6;
                const baseY = tipY - uy * ARROW_HEAD_SIZE * 1.6;

                const px = -uy * ARROW_HEAD_SIZE;
                const py = ux * ARROW_HEAD_SIZE;

                return `
                    M${tipX},${tipY}
                    L${baseX + px},${baseY + py}
                    L${baseX - px},${baseY - py}
                    Z
                `;
            });
    }

    // ── Tick ────────────────────────────────────────────────────────────────
    simulation.on('tick', () => {
        link.attr('d', edgePath);

        linkLabel.each(function(d) {
            const [mx, my] = edgeMidpoint(d);

            d3.select(this)
                .attr('x', mx)
                .attr('y', my);
        });

        node.attr('transform', d =>
            `translate(${d.x},${d.y})`
        );

        updateArrows();
    });

    // Auto fit-to-view when simulation settles
    simulation.on('end', fitView);

    function fitView() {
        const bounds = g.node().getBBox();

        if (!bounds.width || !bounds.height) return;

        const pad = 50;

        const scale = Math.min(
            (width - pad * 2) / bounds.width,
            (height - pad * 2) / bounds.height,
            1.5
        );

        const tx = (width - bounds.width * scale) / 2 - bounds.x * scale;
        const ty = (height - bounds.height * scale) / 2 - bounds.y * scale;

        svg.transition()
            .duration(600)
            .call(
                zoom.transform,
                d3.zoomIdentity.translate(tx, ty).scale(scale)
            );
    }

    // ── Drag ────────────────────────────────────────────────────────────────
    function dragstarted(ev, d) {
        if (!ev.active) {
            simulation.alphaTarget(0.3).restart();
        }

        d.fx = d.x;
        d.fy = d.y;

        svg.style('cursor', 'grabbing');
    }

    function dragged(ev, d) {
        d.fx = ev.x;
        d.fy = ev.y;
    }

    function dragended(ev, d) {
        if (!ev.active) {
            simulation.alphaTarget(0);
        }

        d.fx = null;
        d.fy = null;

        svg.style('cursor', 'grab');
    }
}
