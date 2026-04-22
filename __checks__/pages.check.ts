import { ApiCheck, AssertionBuilder } from 'checkly/constructs'

const pages = [
  { id: 'homepage', path: '/', name: 'Homepage' },
  { id: 'blog', path: '/blog', name: 'Blog' },
  { id: 'company', path: '/company', name: 'Company' },
  { id: 'success-stories', path: '/success-stories', name: 'Success Stories' },
  { id: 'industries', path: '/industries', name: 'Industries' },
  { id: 'book-a-call', path: '/book-a-call', name: 'Book a Call' },
]

for (const page of pages) {
  new ApiCheck(`nixtla-page-${page.id}`, {
    name: `Nixtla ${page.name} Page`,
    alertChannels: [],
    degradedResponseTime: 10000,
    maxResponseTime: 20000,
    request: {
      url: `https://www.nixtla.io${page.path}`,
      method: 'GET',
      followRedirects: true,
      skipSSL: false,
      assertions: [
        AssertionBuilder.statusCode().equals(200),
      ],
    },
    runParallel: false,
  })
}
