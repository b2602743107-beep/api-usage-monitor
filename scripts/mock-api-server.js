/**
 * 本地 Mock API 服务器，用于开发测试。
 * 运行: node scripts/mock-api-server.js
 * 然后在应用中添加 URL: http://localhost:3456/usage
 */
const http = require('http')

let counter = 0

const server = http.createServer((req, res) => {
  if (req.url === '/usage') {
    counter += Math.floor(Math.random() * 50) + 10
    const daily = Math.floor(Math.random() * 500) + counter % 500
    const monthly = counter + Math.floor(Math.random() * 1000)

    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({
      daily_usage: daily,
      monthly_usage: monthly,
      timestamp: new Date().toISOString()
    }))
    return
  }

  res.writeHead(404)
  res.end('Not Found')
})

server.listen(3456, () => {
  console.log('Mock API server running at http://localhost:3456/usage')
})
