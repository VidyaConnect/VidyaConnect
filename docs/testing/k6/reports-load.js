import http from 'k6/http'
import { check, sleep } from 'k6'

export const options = {
  stages: [
    { duration: '20s', target: 5 },
    { duration: '40s', target: 10 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1500'],
  },
}

const REPORT = __ENV.REPORT_API_URL || 'http://localhost:3008'
const ANN = __ENV.ANNOUNCEMENT_API_URL || 'http://localhost:3002'

export default function () {
  const headers = { Authorization: `Bearer ${__ENV.TOKEN}` }

  const att = http.get(`${REPORT}/reports/school-admin/attendance?days=30`, { headers })
  check(att, { 'attendance 200': (r) => r.status === 200 })

  const ann = http.get(`${ANN}/api/announcements`, { headers })
  check(ann, { 'announcements 200': (r) => r.status === 200 })

  sleep(1)
}
