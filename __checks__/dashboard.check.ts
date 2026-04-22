import { ApiCheck, AssertionBuilder } from 'checkly/constructs'

new ApiCheck('nixtla-dashboard-auth', {
  name: 'Nixtla Dashboard Auth Gate',
  alertChannels: [],
  degradedResponseTime: 10000,
  maxResponseTime: 20000,
  request: {
    url: 'https://www.nixtla.io/dashboard/api-keys',
    method: 'GET',
    followRedirects: true,
    skipSSL: false,
    assertions: [
      AssertionBuilder.statusCode().equals(200),
    ],
  },
  runParallel: false,
})
