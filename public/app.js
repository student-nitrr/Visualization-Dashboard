// State management
let filterState = {
    end_year: '',
    topic: '',
    sector: '',
    region: '',
    pestle: '',
    source: '',
    country: ''
};

// UI Elements
let selectEndYear, selectTopic, selectSector, selectRegion, selectPestle, selectSource, selectCountry, btnReset;
let statTotal, statIntensity, statLikelihood, statRelevance;

function initElements() {
    selectEndYear = document.getElementById('filter-endyear');
    selectTopic = document.getElementById('filter-topic');
    selectSector = document.getElementById('filter-sector');
    selectRegion = document.getElementById('filter-region');
    selectPestle = document.getElementById('filter-pestle');
    selectSource = document.getElementById('filter-source');
    selectCountry = document.getElementById('filter-country');
    btnReset = document.getElementById('btn-reset');

    statTotal = document.getElementById('stat-total');
    statIntensity = document.getElementById('stat-intensity');
    statLikelihood = document.getElementById('stat-likelihood');
    statRelevance = document.getElementById('stat-relevance');
}

// Setup event listeners
function init() {
    initElements();
    fetchFilters();
    fetchData();

    // Add change listeners
    const filters = [
        { el: selectEndYear, key: 'end_year' },
        { el: selectTopic, key: 'topic' },
        { el: selectSector, key: 'sector' },
        { el: selectRegion, key: 'region' },
        { el: selectPestle, key: 'pestle' },
        { el: selectSource, key: 'source' },
        { el: selectCountry, key: 'country' }
    ];

    filters.forEach(filter => {
        filter.el.addEventListener('change', (e) => {
            filterState[filter.key] = e.target.value;
            fetchData();
        });
    });

    btnReset.addEventListener('click', () => {
        filters.forEach(filter => {
            filter.el.value = '';
            filterState[filter.key] = '';
        });
        fetchData();
    });
}

// Fetch filters values from API and populate selects
async function fetchFilters() {
    try {
        const res = await fetch('/api/filters');
        const filters = await res.json();

        populateSelect(selectEndYear, filters.end_years, 'All Years');
        populateSelect(selectTopic, filters.topics, 'All Topics');
        populateSelect(selectSector, filters.sectors, 'All Sectors');
        populateSelect(selectRegion, filters.regions, 'All Regions');
        populateSelect(selectPestle, filters.pestles, 'All PESTLE');
        populateSelect(selectSource, filters.sources, 'All Sources');
        populateSelect(selectCountry, filters.countries, 'All Countries');
    } catch (err) {
        console.error('Error fetching filters:', err);
    }
}

function populateSelect(selectEl, values, defaultText) {
    selectEl.innerHTML = `<option value="">${defaultText}</option>`;
    values.forEach(val => {
        if (val !== undefined && val !== null && val !== '') {
            const opt = document.createElement('option');
            opt.value = val;
            opt.textContent = val;
            selectEl.appendChild(opt);
        }
    });
}

// Fetch filtered data from API
async function fetchData() {
    try {
        // Construct query string
        const params = new URLSearchParams();
        for (const key in filterState) {
            if (filterState[key]) {
                params.append(key, filterState[key]);
            }
        }

        const res = await fetch(`/api/data?${params.toString()}`);
        const data = await res.json();

        updateStats(data);
        renderCharts(data);
    } catch (err) {
        console.error('Error fetching data:', err);
    }
}

// Calculate and update top stats cards
function updateStats(data) {
    const total = data.length;
    statTotal.textContent = total.toLocaleString();

    if (total === 0) {
        statIntensity.textContent = '0';
        statLikelihood.textContent = '0';
        statRelevance.textContent = '0';
        return;
    }

    const avgIntensity = data.reduce((acc, curr) => acc + (curr.intensity || 0), 0) / total;
    const avgLikelihood = data.reduce((acc, curr) => acc + (curr.likelihood || 0), 0) / total;
    const avgRelevance = data.reduce((acc, curr) => acc + (curr.relevance || 0), 0) / total;

    statIntensity.textContent = avgIntensity.toFixed(1);
    statLikelihood.textContent = avgLikelihood.toFixed(1);
    statRelevance.textContent = avgRelevance.toFixed(1);
}

// Global Chart Styling Constants
const chartLayoutDefaults = {
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor: 'rgba(0,0,0,0)',
    font: {
        family: 'Inter, sans-serif',
        color: '#9ca3af'
    },
    margin: { t: 30, r: 20, b: 40, l: 50 },
    xaxis: {
        gridcolor: 'rgba(255, 255, 255, 0.05)',
        zerolinecolor: 'rgba(255, 255, 255, 0.1)',
        tickfont: { color: '#9ca3af' }
    },
    yaxis: {
        gridcolor: 'rgba(255, 255, 255, 0.05)',
        zerolinecolor: 'rgba(255, 255, 255, 0.1)',
        tickfont: { color: '#9ca3af' }
    }
};

// Main function to draw all charts
function renderCharts(data) {
    renderIntensityTimeline(data);
    renderSectorBreakdown(data);
    renderRelevancePestle(data);
    renderLikelihoodRegion(data);
    renderRelevanceLikelihood(data);
    renderTopSources(data);
}

function renderIntensityTimeline(data) {
    // Group by Sector and calculate Average Intensity and Likelihood
    const sectorStats = {};
    data.forEach(item => {
        const sector = item.sector || 'Unspecified';
        if (!sectorStats[sector]) {
            sectorStats[sector] = { totalIntensity: 0, totalLikelihood: 0, count: 0 };
        }
        sectorStats[sector].totalIntensity += (item.intensity || 0);
        sectorStats[sector].totalLikelihood += (item.likelihood || 0);
        sectorStats[sector].count++;
    });

    // Get top 12 sectors by record count to keep chart readable
    const sortedSectors = Object.entries(sectorStats)
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, 12);

    const xSectors = sortedSectors.map(s => s[0]);
    const yIntensity = sortedSectors.map(s => s[1].totalIntensity / s[1].count);
    const yLikelihood = sortedSectors.map(s => s[1].totalLikelihood / s[1].count);

    const trace1 = {
        x: xSectors,
        y: yIntensity,
        name: 'Avg Intensity',
        type: 'bar',
        marker: { color: '#00f2fe' }
    };

    const trace2 = {
        x: xSectors,
        y: yLikelihood,
        name: 'Avg Likelihood',
        type: 'bar',
        marker: { color: '#8b5cf6' }
    };

    const layout = {
        ...chartLayoutDefaults,
        barmode: 'group',
        legend: { font: { color: '#f3f4f6' } }
    };

    Plotly.newPlot('chart-intensity-timeline', [trace1, trace2], layout, { responsive: true, displayModeBar: false });
}

function renderSectorBreakdown(data) {
    const sectorCounts = {};
    data.forEach(item => {
        const sector = item.sector || 'Unspecified';
        sectorCounts[sector] = (sectorCounts[sector] || 0) + 1;
    });

    const sortedSectors = Object.entries(sectorCounts).sort((a, b) => b[1] - a[1]);
    const topSectors = sortedSectors.slice(0, 6);
    const othersCount = sortedSectors.slice(6).reduce((acc, curr) => acc + curr[1], 0);

    const labels = topSectors.map(s => s[0]);
    const values = topSectors.map(s => s[1]);
    if (othersCount > 0) {
        labels.push('Others');
        values.push(othersCount);
    }

    const trace = {
        values: values,
        labels: labels,
        type: 'pie',
        hole: 0.55,
        marker: {
            colors: ['#00f2fe', '#3b82f6', '#8b5cf6', '#ec4899', '#10b981', '#f59e0b', '#6b7280']
        },
        textinfo: 'percent',
        hoverinfo: 'label+value+percent'
    };

    const layout = {
        ...chartLayoutDefaults,
        showlegend: true,
        legend: {
            orientation: 'h',
            y: -0.1,
            font: { size: 10 }
        },
        margin: { t: 10, r: 10, b: 60, l: 10 }
    };

    Plotly.newPlot('chart-sector-breakdown', [trace], layout, { responsive: true, displayModeBar: false });
}

function renderRelevancePestle(data) {
    const pestleStats = {};
    data.forEach(item => {
        const pestle = item.pestle || 'Unspecified';
        if (!pestleStats[pestle]) {
            pestleStats[pestle] = { totalRelevance: 0, count: 0 };
        }
        pestleStats[pestle].totalRelevance += (item.relevance || 0);
        pestleStats[pestle].count++;
    });

    const yPestles = Object.keys(pestleStats);
    const xRelevance = yPestles.map(p => pestleStats[p].totalRelevance / pestleStats[p].count);

    const trace = {
        x: xRelevance,
        y: yPestles,
        type: 'bar',
        orientation: 'h',
        marker: {
            color: xRelevance,
            colorscale: [
                [0, '#8b5cf6'],
                [1, '#00f2fe']
            ]
        }
    };

    const layout = {
        ...chartLayoutDefaults,
        margin: { t: 10, r: 20, b: 40, l: 100 }
    };

    Plotly.newPlot('chart-relevance-pestle', [trace], layout, { responsive: true, displayModeBar: false });
}

function renderLikelihoodRegion(data) {
    const regionStats = {};
    data.forEach(item => {
        const region = item.region || 'Unspecified';
        if (!regionStats[region]) {
            regionStats[region] = { totalLikelihood: 0, count: 0 };
        }
        regionStats[region].totalLikelihood += (item.likelihood || 0);
        regionStats[region].count++;
    });

    const xRegions = Object.keys(regionStats);
    const yLikelihood = xRegions.map(r => regionStats[r].totalLikelihood / regionStats[r].count);

    const trace = {
        x: xRegions,
        y: yLikelihood,
        type: 'scatter',
        mode: 'lines+markers',
        line: { color: '#00f2fe', width: 3 },
        marker: { color: '#3b82f6', size: 8 }
    };

    const layout = {
        ...chartLayoutDefaults,
        margin: { t: 10, r: 20, b: 80, l: 50 },
        xaxis: {
            ...chartLayoutDefaults.xaxis,
            tickangle: 45
        }
    };

    Plotly.newPlot('chart-likelihood-region', [trace], layout, { responsive: true, displayModeBar: false });
}

function renderRelevanceLikelihood(data) {
    // Generate a scatter plot of relevance vs likelihood, size based on intensity
    const trace = {
        x: data.map(item => item.likelihood),
        y: data.map(item => item.relevance),
        text: data.map(item => `Sector: ${item.sector || 'N/A'}<br>Topic: ${item.topic || 'N/A'}`),
        mode: 'markers',
        marker: {
            size: data.map(item => Math.max(6, Math.min(25, (item.intensity || 0) * 2))),
            color: data.map(item => item.intensity || 0),
            colorscale: 'Viridis',
            showscale: false
        }
    };

    const layout = {
        ...chartLayoutDefaults,
        xaxis: { ...chartLayoutDefaults.xaxis, title: 'Likelihood' },
        yaxis: { ...chartLayoutDefaults.yaxis, title: 'Relevance' }
    };

    Plotly.newPlot('chart-relevance-likelihood', [trace], layout, { responsive: true, displayModeBar: false });
}

function renderTopSources(data) {
    const sourceCounts = {};
    data.forEach(item => {
        const source = item.source || 'Unspecified';
        sourceCounts[source] = (sourceCounts[source] || 0) + 1;
    });

    const sortedSources = Object.entries(sourceCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

    const xSources = sortedSources.map(s => s[0]);
    const yCounts = sortedSources.map(s => s[1]);

    const trace = {
        x: xSources,
        y: yCounts,
        type: 'bar',
        marker: { color: '#ec4899' }
    };

    const layout = {
        ...chartLayoutDefaults,
        xaxis: {
            ...chartLayoutDefaults.xaxis,
            tickangle: 45
        },
        margin: { t: 10, r: 20, b: 80, l: 50 }
    };

    Plotly.newPlot('chart-top-sources', [trace], layout, { responsive: true, displayModeBar: false });
}

document.addEventListener('DOMContentLoaded', init);
