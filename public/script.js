let allDevices = [];
let statusChart;
let serviceChart;

document.addEventListener('DOMContentLoaded', () => {
  // Initialize Status Pie Chart
  const statusCtx = document.getElementById('statusChart').getContext('2d');
  statusChart = new Chart(statusCtx, {
    type: 'pie',
    data: {
      labels: ['Active', 'Idle'],
      datasets: [{
        data: [0, 0],
        backgroundColor: ['#00ff00', '#ff0000']
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });

  // Initialize Service Bar Chart
  const serviceCtx = document.getElementById('serviceChart').getContext('2d');
  serviceChart = new Chart(serviceCtx, {
    type: 'bar',
    data: {
      labels: ['HTTP', 'HTTPS', 'SSH', 'FTP', 'RDP', 'SMB', 'MySQL', 'HTTP-Alt'],
      datasets: [{
        label: 'Number of Devices',
        data: [0, 0, 0, 0, 0, 0, 0, 0],
        backgroundColor: [
          '#ff6384', '#36a2eb', '#ffce56', '#4bc0c0', 
          '#9966ff', '#ff9f40', '#c9cbcf', '#7bc043'
        ]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          title: { display: true, text: 'Devices', color: '#cccccc' },
          ticks: { color: '#cccccc', stepSize: 1 }
        },
        x: {
          title: { display: true, text: 'Services', color: '#cccccc' },
          ticks: { color: '#cccccc' }
        }
      },
      plugins: {
        legend: { labels: { color: '#cccccc' } }
      }
    }
  });

  const serviceIcons = {
    'HTTP': 'fas fa-globe',
    'HTTPS': 'fas fa-lock',
    'SSH': 'fas fa-terminal',
    'FTP': 'fas fa-file-upload',
    'RDP': 'fas fa-desktop',
    'SMB': 'fas fa-folder',
    'MySQL': 'fas fa-database',
    'HTTP-Alt': 'fas fa-globe'
  };

  window.scanNetwork = function() {
    const button = document.getElementById('scanButton');
    const spinner = document.getElementById('spinner');
    const tbody = document.getElementById('deviceBody');
    const errorDiv = document.createElement('div');
    errorDiv.id = 'errorMessage';
    errorDiv.style.color = 'red';
    errorDiv.style.margin = '10px auto';
    errorDiv.style.textAlign = 'center';
    
    button.textContent = 'Scanning...';
    button.disabled = true;
    spinner.classList.remove('hidden');
    tbody.innerHTML = '';
    allDevices = [];
    updateChart();
    updateSummary();
    document.getElementById('errorMessage')?.remove();

    const source = new EventSource('/scan');

    source.onmessage = (event) => {
      const device = JSON.parse(event.data);
      allDevices.push(device);
      addRowToTable(device);
      updateChart();
      updateSummary();
    };

    source.onerror = () => {
      console.error('SSE error occurred');
      source.close();
      button.textContent = 'Scan Network';
      button.disabled = false;
      spinner.classList.add('hidden');
      errorDiv.textContent = 'Scan failed. Check server or network connectivity.';
      document.querySelector('main').prepend(errorDiv);
    };

    source.onopen = () => {
      console.log('Scan started...');
    };
  };

  window.filterTable = function() {
    const activeFilter = document.getElementById('activeFilter').checked;
    const searchTerm = document.getElementById('searchBar').value.toLowerCase();
    const tbody = document.getElementById('deviceBody');
    
    tbody.innerHTML = '';
    const devicesToShow = allDevices.filter(device => {
      const matchesActive = !activeFilter || device.status === 'Active';
      const matchesSearch = (
        device.ip.toLowerCase().includes(searchTerm) ||
        device.status.toLowerCase().includes(searchTerm) ||
        device.services.join(', ').toLowerCase().includes(searchTerm) ||
        device.location.toLowerCase().includes(searchTerm) ||
        device.name.toLowerCase().includes(searchTerm) ||
        device.serial.toLowerCase().includes(searchTerm)
      );
      return matchesActive && matchesSearch;
    });

    devicesToShow.forEach(device => addRowToTable(device));
  };

  function addRowToTable(device) {
    const activeFilter = document.getElementById('activeFilter').checked;
    const searchTerm = document.getElementById('searchBar').value.toLowerCase();
    const tbody = document.getElementById('deviceBody');
    
    const matchesActive = !activeFilter || device.status === 'Active';
    const matchesSearch = (
      device.ip.toLowerCase().includes(searchTerm) ||
      device.status.toLowerCase().includes(searchTerm) ||
      device.services.join(', ').toLowerCase().includes(searchTerm) ||
      device.location.toLowerCase().includes(searchTerm) ||
      device.name.toLowerCase().includes(searchTerm) ||
      device.serial.toLowerCase().includes(searchTerm)
    );

    if (matchesActive && matchesSearch) {
      const servicesHtml = device.services.map(service => `
        <span><i class="${serviceIcons[service] || 'fas fa-question'}"></i> ${service}</span>
      `).join(', ');
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${device.ip}</td>
        <td class="status-${device.status.toLowerCase()}">${device.status}</td>
        <td>${device.location}</td>
        <td>${device.name}</td>
        <td>${device.serial}</td>
        <td>${servicesHtml || 'None'}</td>
      `;
      tbody.appendChild(row);
    }
  }

  function updateChart() {
    // Update Status Pie Chart
    const active = allDevices.filter(device => device.status === 'Active').length;
    const idle = allDevices.filter(device => device.status === 'Idle').length;
    statusChart.data.datasets[0].data = [active, idle];
    statusChart.update();

    // Update Service Bar Chart
    const serviceCounts = {
      'HTTP': 0, 'HTTPS': 0, 'SSH': 0, 'FTP': 0, 
      'RDP': 0, 'SMB': 0, 'MySQL': 0, 'HTTP-Alt': 0
    };
    allDevices.forEach(device => {
      if (device.status === 'Active') {
        device.services.forEach(service => {
          if (serviceCounts[service] !== undefined) {
            serviceCounts[service]++;
          }
        });
      }
    });
    serviceChart.data.datasets[0].data = Object.values(serviceCounts);
    serviceChart.update();
  }

  function updateSummary() {
    const total = allDevices.length;
    const active = allDevices.filter(device => device.status === 'Active').length;
    const idle = allDevices.filter(device => device.status === 'Idle').length;
    document.getElementById('totalDevices').textContent = total;
    document.getElementById('activeDevices').textContent = active;
    document.getElementById('idleDevices').textContent = idle;
  }
});