import { ApiCheck, AssertionBuilder } from 'checkly/constructs'

new ApiCheck('nixtla-api-status', {
  name: 'Nixtla API Status',
  alertChannels: [],
  degradedResponseTime: 10000,
  maxResponseTime: 20000,
  request: {
    url: 'https://www.nixtla.io/api/status',
    method: 'GET',
    followRedirects: true,
    skipSSL: false,
    assertions: [
      AssertionBuilder.statusCode().equals(200),
      AssertionBuilder.jsonBody('$.status.indicator').isNotNull(),
    ],
  },
  runParallel: false,
})
