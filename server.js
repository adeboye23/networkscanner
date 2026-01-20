const express = require('express');
const ping = require('ping');
const portScanner = require('node-port-scanner');
const app = express();
const port = 3000;

app.use(express.static('public'));

async function scanNetwork(res) {
  const networks = ['192.168.10', '192.168.20', '192.168.40'];
  const portsToScan = {
    80: 'HTTP',
    443: 'HTTPS',
    22: 'SSH',
    21: 'FTP',
    3389: 'RDP',
    445: 'SMB',
    3306: 'MySQL',
    8080: 'HTTP-Alt'
  };
  
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  
  console.log('Scanning networks...');
  try {
    for (const network of networks) {
      console.log(`Scanning subnet: ${network}.x`);
      for (let i = 1; i <= 254; i++) {
        const ip = `${network}.${i}`;
        console.log(`Pinging ${ip}...`);
        let pingResult;
        try {
          pingResult = await ping.promise.probe(ip, { timeout: 1 });
        } catch (error) {
          console.error(`Ping failed for ${ip}:`, error.message);
          pingResult = { alive: false };
        }
        let device = {
          ip: ip,
          status: pingResult.alive ? 'Active' : 'Idle',
          name: 'N/A',
          location: 'N/A',
          serial: 'N/A',
          services: []
        };

        if (pingResult.alive) {
          console.log(`Scanning ports for ${ip}...`);
          try {
            const scanResult = await portScanner(ip, Object.keys(portsToScan).map(Number), { timeout: 2000 });
            device.services = scanResult.ports.open.map(port => portsToScan[port] || `Port ${port}`);
          } catch (error) {
            console.error(`Port scan failed for ${ip}:`, error.message);
          }
        }

        console.log(`Sending device:`, device);
        res.write(`data: ${JSON.stringify(device)}\n\n`);
      }
    }
    console.log('Scan complete.');
    res.end();
  } catch (error) {
    console.error('Scan error:', error.message);
    res.status(500).end();
  }
}

app.get('/scan', (req, res) => {
  scanNetwork(res);
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});