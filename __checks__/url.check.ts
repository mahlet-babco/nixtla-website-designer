import { UrlAssertionBuilder, UrlMonitor } from 'checkly/constructs'

new UrlMonitor('nixtla-homepage-url', {
  name: 'Nixtla Homepage',
  activated: true,
  maxResponseTime: 10000,
  degradedResponseTime: 5000,
  request: {
    url: 'https://www.nixtla.io/',
    followRedirects: true,
    assertions: [
      UrlAssertionBuilder.statusCode().equals(200),
    ],
  },
})
