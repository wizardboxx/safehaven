// Global Chart State
let activeTimeframe = '1D';

const historicalChartDataset = {
    '1D': { labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '24:00'], points: [150, 130, 95, 110, 75, 85, 45] },
    '1W': { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], points: [140, 120, 85, 95, 60, 70, 35] },
    '1M': { labels: ['W1', 'W2', 'W3', 'W4'], points: [160, 110, 90, 40] },
    '1Y': { labels: ['Q1', 'Q2', 'Q3', 'Q4'], points: [170, 135, 70, 50] }
};

// --- DATA INJECTION ENGINE ---

// Updates your stat cards using data objects loaded from sales.json
function updateDashboardUI(userData) {
  const amountElem = document.getElementById("Tamount");
  const interestElem = document.getElementById("Tintrest");
  const investElem = document.getElementById("Tinvest");

  // Injects values exactly as named inside your sales.json profile object
  if (amountElem) amountElem.innerText = "$" + (userData.Tamount || "0.00");
  if (interestElem) interestElem.innerText = "$" + (userData.Tintrest || "0.00");
  if (investElem) investElem.innerText = userData.Tinvest || "0";
}

// --- CHART ENGINE FUNCTIONS ---

function switchLiveTimeframe(selectedKey) {
    const tabs = document.querySelectorAll('.chart-tab');
    tabs.forEach(tab => { tab.innerText === selectedKey ? tab.classList.add('active') : tab.classList.remove('active'); });
    activeTimeframe = selectedKey;
    renderChartDataset(historicalChartDataset[selectedKey]);
}

function renderChartDataset(dataObject) {
    const chartLine = document.getElementById('liveChartLine');
    if (!chartLine) return; // Safely skip chart calculation if graphic nodes are missing

    const totalPointsCount = dataObject.points.length;
    const startX = 50; const endX = 650;
    const horizontalDistanceGap = (endX - startX) / (totalPointsCount - 1);
    let calculatedCoordinatePoints = [];
    let svgCirclesElementsMarkup = '';

    dataObject.points.forEach((yValue, itemIndex) => {
        const xPos = startX + (itemIndex * horizontalDistanceGap);
        calculatedCoordinatePoints.push(`${xPos},${yValue}`);
        svgCirclesElementsMarkup += `<circle cx="${xPos}" cy="${yValue}" r="5" fill="#b87333" style="transition: all 0.3s ease;"></circle>`;
    });

    const linesStringCoordinates = calculatedCoordinatePoints.join(' ');
    chartLine.setAttribute('points', linesStringCoordinates);
    
    const chartArea = document.getElementById('liveChartArea');
    if (chartArea) chartArea.setAttribute('points', `${startX},200 ${linesStringCoordinates} ${endX},200`);
    
    const chartCircles = document.getElementById('liveChartCircles');
    if (chartCircles) chartCircles.innerHTML = svgCirclesElementsMarkup;

    const chartLabels = document.getElementById('liveChartLabels');
    if (chartLabels) {
        let textLabelsMarkup = '';
        dataObject.labels.forEach(labelText => { textLabelsMarkup += `<span>${labelText}</span>`; });
        chartLabels.innerHTML = textLabelsMarkup;
    }
}

// Chart pricing tick simulation loop
setInterval(() => {
    const chartLine = document.getElementById('liveChartLine');
    if (!chartLine) return; 

    const targetedDataset = historicalChartDataset[activeTimeframe];
    const trackingLastPointIndex = targetedDataset.points.length - 1;
    const randomMarketFlux = (Math.random() - 0.5) * 24;
    
    let modifiedLatestYCoordinate = targetedDataset.points[trackingLastPointIndex] + randomMarketFlux;
    if (modifiedLatestYCoordinate < 20) modifiedLatestYCoordinate = 20;
    if (modifiedLatestYCoordinate > 180) modifiedLatestYCoordinate = 180;
    
    targetedDataset.points[trackingLastPointIndex] = modifiedLatestYCoordinate;
    renderChartDataset(targetedDataset);
}, 3000);

// --- INITIALIZATION RUNTIME ENGINE ---

document.addEventListener("DOMContentLoaded", async () => {
  // 1. Authenticate user profile state session parameters via auth-check framework
  const userProfile = await checkSessionAndLoadProfile();
  
  if (userProfile) {
    // 2. Injects user balance details straight into your UI metrics nodes
    updateDashboardUI(userProfile);
    
    // 3. Initialize visual layout graph metrics mapping data coordinates
    renderChartDataset(historicalChartDataset[activeTimeframe]);
  }
});
