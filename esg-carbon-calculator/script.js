// Theme Toggle Logic
const toggleSwitch = document.querySelector('#checkbox');
const currentTheme = localStorage.getItem('theme');

if (currentTheme) {
    document.documentElement.setAttribute('data-theme', currentTheme);
    if (currentTheme === 'dark') {
        toggleSwitch.checked = true;
    }
} else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    document.documentElement.setAttribute('data-theme', 'dark');
    toggleSwitch.checked = true;
}

function switchTheme(e) {
    if (e.target.checked) {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
    } else {
        document.documentElement.setAttribute('data-theme', 'light');
        localStorage.setItem('theme', 'light');
    }
    updateChartTheme();
}

toggleSwitch.addEventListener('change', switchTheme, false);

// Emission Factors (Simplified approximations for demonstration)
const FACTORS = {
    fleet: 2.68, // kg CO2e per liter of fuel
    factory: 2.0,  // kg CO2e per m3 of natural gas
    electricity: 0.495, // kg CO2e per kWh
    water: 0.15, // kg CO2e per degree (m3) of water
    businessTravel: 0.15, // kg CO2e per km
    commute: 0.1 // kg CO2e per km
};

let emissionsChart = null;

document.getElementById('calculator-form').addEventListener('submit', function(e) {
    e.preventDefault();

    // Get input values
    const companyName = document.getElementById('companyName').value;
    const employees = parseInt(document.getElementById('employees').value) || 1;
    
    const fleet = parseFloat(document.getElementById('fleet').value) || 0;
    const factory = parseFloat(document.getElementById('factory').value) || 0;
    
    const electricity = parseFloat(document.getElementById('electricity').value) || 0;
    const water = parseFloat(document.getElementById('water').value) || 0;
    
    const businessTravel = parseFloat(document.getElementById('businessTravel').value) || 0;
    const commute = parseFloat(document.getElementById('commute').value) || 0;

    // Calculate emissions (in kg, then convert to tonnes)
    const scope1 = ((fleet * FACTORS.fleet) + (factory * FACTORS.factory)) / 1000;
    const scope2 = ((electricity * FACTORS.electricity) + (water * FACTORS.water)) / 1000;
    const scope3 = ((businessTravel * FACTORS.businessTravel) + (commute * FACTORS.commute)) / 1000;

    const totalEmissions = scope1 + scope2 + scope3;
    const perCapita = totalEmissions / employees;

    // Update UI
    document.getElementById('totalEmissions').innerText = totalEmissions.toFixed(2);
    document.getElementById('perCapitaEmissions').innerText = perCapita.toFixed(2);
    
    generateReport(companyName, employees, scope1, scope2, scope3, totalEmissions);
    drawChart(scope1, scope2, scope3);

    // Show results, hide form
    document.getElementById('calculator-form').classList.add('hidden');
    document.getElementById('results').classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

document.getElementById('resetBtn').addEventListener('click', function() {
    document.getElementById('calculator-form').classList.remove('hidden');
    document.getElementById('results').classList.add('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

function generateReport(company, employees, s1, s2, s3, total) {
    if (total === 0) {
        document.getElementById('reportText').innerHTML = `
            <h3>${company} - 簡易 ESG 碳排報告</h3>
            <p>您的碳排放量為 0，請確認是否輸入了正確的數據。</p>
        `;
        return;
    }

    const s1Percent = ((s1 / total) * 100).toFixed(1) || 0;
    const s2Percent = ((s2 / total) * 100).toFixed(1) || 0;
    const s3Percent = ((s3 / total) * 100).toFixed(1) || 0;

    let dominantScope = '範疇一';
    let maxScope = s1;
    if (s2 > maxScope) { dominantScope = '範疇二'; maxScope = s2; }
    if (s3 > maxScope) { dominantScope = '範疇三'; maxScope = s3; }

    const reportHtml = `
        <h3>${company} - 簡易 ESG 碳排報告</h3>
        <p>根據本次評估，貴公司（員工人數 ${employees} 人）每年的總碳排放量約為 <strong>${total.toFixed(2)} 噸 CO2e</strong>。</p>
        <p>在排放結構中，最大的排放源為 <strong>${dominantScope}</strong>，佔比達到 ${((maxScope/total)*100).toFixed(1)}%。建議未來的減碳策略優先針對此範疇進行資源配置與改善。</p>
        <ul>
            <li><strong>範疇一 (直接排放)</strong>: ${s1.toFixed(2)} 噸 (${s1Percent}%)</li>
            <li><strong>範疇二 (間接能源)</strong>: ${s2.toFixed(2)} 噸 (${s2Percent}%)</li>
            <li><strong>範疇三 (其他間接)</strong>: ${s3.toFixed(2)} 噸 (${s3Percent}%)</li>
        </ul>
        <p style="margin-top: 1rem; font-size: 0.9em; color: var(--text-secondary);">
            * 此報告為初步概算，僅供內部參考。實際碳盤查需遵循 ISO 14064 等國際標準規範。
        </p>
    `;
    document.getElementById('reportText').innerHTML = reportHtml;
}

function getChartColors() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#f9fafb' : '#1f2937';
    return { textColor };
}

function drawChart(s1, s2, s3) {
    const ctx = document.getElementById('emissionsChart').getContext('2d');
    const { textColor } = getChartColors();

    if (emissionsChart) {
        emissionsChart.destroy();
    }

    if (s1 === 0 && s2 === 0 && s3 === 0) {
        return;
    }

    Chart.defaults.color = textColor;

    emissionsChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['範疇一 (Scope 1)', '範疇二 (Scope 2)', '範疇三 (Scope 3)'],
            datasets: [{
                data: [s1, s2, s3],
                backgroundColor: [
                    '#f59e0b', // Amber
                    '#3b82f6', // Blue
                    '#10b981'  // Emerald Green
                ],
                borderWidth: 0,
                hoverOffset: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '60%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: textColor,
                        padding: 20,
                        usePointStyle: true,
                        font: {
                            family: "'Inter', sans-serif"
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            let label = context.label || '';
                            if (label) {
                                label += ': ';
                            }
                            if (context.parsed !== null) {
                                label += context.parsed.toFixed(2) + ' 噸';
                            }
                            return label;
                        }
                    }
                }
            }
        }
    });
}

function updateChartTheme() {
    if (emissionsChart) {
        const { textColor } = getChartColors();
        Chart.defaults.color = textColor;
        emissionsChart.options.plugins.legend.labels.color = textColor;
        emissionsChart.update();
    }
}
