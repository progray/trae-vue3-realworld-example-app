import fs from 'node:fs'
import https from 'node:https'

const url = 'https://vue3-realworld-example-app-mutoe.vercel.app/main.css'
const file = fs.createWriteStream('public/main.css')

https.get(url, response => {
  console.log('Status Code:', response.statusCode)
  if (response.statusCode === 302 || response.statusCode === 301) {
    console.log('Redirecting to:', response.headers.location)
    // 递归处理重定向
    https.get(response.headers.location, res => {
      res.pipe(file)
    })
  }
  else {
    response.pipe(file)
  }

  file.on('finish', () => {
    file.close()
    console.log('Download Completed')
  })
}).on('error', err => {
  console.error(`Error: ${err.message}`)
})
