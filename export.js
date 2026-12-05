
function getExportData() {
    if (typeof processedData === 'undefined' || !processedData.events) {
        throw new Error('Investigation data has not been loaded yet.');
    }

    const getText = id => {
        const element = document.getElementById(id);
        return element ? element.innerText.trim() : '';
    };

    const getItems = id => {
        const element = document.getElementById(id);
        if (!element) return [];

        return Array.from(element.querySelectorAll('.evidence-item'))
            .map(item => item.innerText.trim())
            .filter(Boolean);
    };

    return {
        title: 'TenantThread Embargo Breach Investigation',
        subtitle: 'Project HarborCrest Merger - June 5, 2046',
        conclusion: getText('final-conclusion'),
        evidence: getItems('evidence-summary'),
        recommendations: getItems('recommendations'),
        events: processedData.events || [],
        agents: processedData.agents || {},
        anomalies: processedData.anomalies || [],
        judgeInteractions: processedData.judgeInteractions || []
    };
}

function loadPDFLibrary() {
    return new Promise((resolve, reject) => {
        if (window.jspdf && window.jspdf.jsPDF) {
            resolve(window.jspdf.jsPDF);
            return;
        }

        const sources = [
            'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.2/jspdf.umd.min.js',
            'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js'
        ];

        let index = 0;

        function tryNextSource() {
            if (window.jspdf && window.jspdf.jsPDF) {
                resolve(window.jspdf.jsPDF);
                return;
            }

            if (index >= sources.length) {
                reject(new Error('Unable to load PDF library.'));
                return;
            }

            const script = document.createElement('script');
            script.src = sources[index++];

            script.onload = () => {
                if (window.jspdf && window.jspdf.jsPDF) {
                    resolve(window.jspdf.jsPDF);
                } else {
                    tryNextSource();
                }
            };

            script.onerror = tryNextSource;
            document.head.appendChild(script);
        }

        tryNextSource();
    });
}

async function exportFindingsPDF() {
    try {
        const JsPDF = await loadPDFLibrary();
        const findings = getExportData();
        const doc = new JsPDF();

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 18;
        const contentWidth = pageWidth - margin * 2;
        let y = 20;

        function checkPage(height) {
            if (y + height > pageHeight - 20) {
                doc.addPage();
                y = 20;
            }
        }

        function addHeading(text) {
            checkPage(14);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(14);
            doc.setTextColor(230, 70, 145);
            doc.text(text, margin, y);
            y += 9;
        }

        function addParagraph(text) {
            if (text === undefined || text === null || text === '') return;

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(10);
            doc.setTextColor(55, 55, 55);

            const lines = doc.splitTextToSize(
                String(text).replace(/\s+/g, ' '),
                contentWidth
            );

            lines.forEach(line => {
                checkPage(6);
                doc.text(line, margin, y);
                y += 5.5;
            });

            y += 3;
        }

        function addItems(items) {
            if (!items.length) {
                addParagraph('No information available.');
                return;
            }

            items.forEach((item, index) => {
                addParagraph(`${index + 1}. ${item}`);
            });
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(19);
        doc.setTextColor(230, 70, 145);
        doc.text('INVESTIGATION FINDINGS', margin, y);

        y += 11;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        doc.setTextColor(65, 65, 65);
        doc.text(findings.title, margin, y);

        y += 7;
        doc.setFontSize(10);
        doc.text(findings.subtitle, margin, y);

        y += 7;
        doc.text(
            `Report generated: ${new Date().toLocaleString()}`,
            margin,
            y
        );

        y += 12;

        addHeading('Investigation Statistics');
        addParagraph(`Total Communications: ${findings.events.length}`);
        addParagraph(`Agents Monitored: ${Object.keys(findings.agents).length}`);
        addParagraph(`Detected Anomalies: ${findings.anomalies.length}`);
        addParagraph(`Judge Interactions: ${findings.judgeInteractions.length}`);

        addHeading('Investigation Conclusion');
        addParagraph(findings.conclusion);

        addHeading('Evidence Summary');
        addItems(findings.evidence);

        addHeading('Recommendations');
        addItems(findings.recommendations);

        addHeading('Detected Behavioral Anomalies');

        if (findings.anomalies.length === 0) {
            addParagraph('No anomalies detected.');
        } else {
            findings.anomalies.forEach((anomaly, index) => {
                addParagraph(
                    `${index + 1}. Date: ${anomaly.date}\n` +
                    `Agent: ${anomaly.agentLabel}\n` +
                    `Messages: ${anomaly.count}\n` +
                    `Baseline: ${anomaly.baseline} messages/day\n` +
                    `Deviation: ${anomaly.factor}x\n` +
                    `Embargo-related content: ${anomaly.hasEmbargoContent ? 'Yes' : 'No'}`
                );
            });
        }

        const pageCount = doc.internal.getNumberOfPages();

        for (let page = 1; page <= pageCount; page++) {
            doc.setPage(page);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            doc.setTextColor(130, 130, 130);
            doc.text(
                `TenantThread Investigation Report | Page ${page} of ${pageCount}`,
                margin,
                pageHeight - 10
            );
        }

        doc.save('TenantThread_Investigation_Findings.pdf');

    } catch (error) {
        console.error('PDF export failed:', error);
        alert('Unable to export PDF. Please check your internet connection and try again.');
    }
}

function exportFindingsCSV() {
    try {
        const findings = getExportData();

        const rows = [
            [
                'Section',
                'Finding',
                'Details',
                'Date',
                'Agent',
                'Messages',
                'Baseline',
                'Deviation',
                'Embargo Related'
            ]
        ];

        const cleanText = value => {
            return String(value ?? '')
                .replace(/\r\n|\r|\n/g, ' | ')
                .replace(/\s{2,}/g, ' ')
                .trim();
        };

        rows.push([
            'Overview',
            'Total Communications',
            findings.events.length,
            '', '', '', '', '', ''
        ]);

        rows.push([
            'Overview',
            'Agents Monitored',
            Object.keys(findings.agents).length,
            '', '', '', '', '', ''
        ]);

        rows.push([
            'Overview',
            'Detected Anomalies',
            findings.anomalies.length,
            '', '', '', '', '', ''
        ]);

        rows.push([
            'Overview',
            'Judge Interactions',
            findings.judgeInteractions.length,
            '', '', '', '', '', ''
        ]);

        rows.push([
            'Conclusion',
            'Investigation Conclusion',
            cleanText(findings.conclusion),
            '', '', '', '', '', ''
        ]);

        findings.evidence.forEach((item, index) => {
            rows.push([
                'Evidence',
                `Evidence Point ${index + 1}`,
                cleanText(item),
                '', '', '', '', '', ''
            ]);
        });

        findings.recommendations.forEach((item, index) => {
            rows.push([
                'Recommendation',
                `Recommendation ${index + 1}`,
                cleanText(item),
                '', '', '', '', '', ''
            ]);
        });

        findings.anomalies.forEach(anomaly => {
            rows.push([
                'Behavioral Anomaly',
                'Agent Activity Deviation',
                anomaly.hasEmbargoContent
                    ? 'Embargo-related content detected'
                    : 'No embargo-related content detected',
                cleanText(anomaly.date),
                cleanText(anomaly.agentLabel),
                anomaly.count,
                anomaly.baseline,
                `${anomaly.factor}x`,
                anomaly.hasEmbargoContent ? 'Yes' : 'No'
            ]);
        });

        const csvContent = [
            'sep=,',
            ...rows.map(row =>
                row.map(value => {
                    const text = String(value ?? '').replace(/"/g, '""');
                    return `"${text}"`;
                }).join(',')
            )
        ].join('\r\n');

        const blob = new Blob(
            ['\uFEFF' + csvContent],
            { type: 'text/csv;charset=utf-8;' }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = 'TenantThread_Investigation_Findings.csv';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        setTimeout(() => URL.revokeObjectURL(url), 1000);

    } catch (error) {
        console.error('CSV export failed:', error);
        alert('Unable to export CSV. Please check the browser console for details.');
    }
}
