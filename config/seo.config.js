import fs from 'fs'
import path from 'path'
import axios from 'axios'
import { api, url } from '../resources/api'

const responseArray = (response, label) => {
  if (response && Array.isArray(response.data)) {
    return response.data
  }

  console.warn(`${label}: expected array response`)
  return []
}

const totalPages = (response) => {
  const pages = Number(response && response.headers && response.headers['x-wp-totalpages'])
  return Number.isFinite(pages) ? pages : 0
}

const getLocalContent = (fileName) => {
  const contentFile = path.join(process.cwd(), 'data', fileName)
  if (!fs.existsSync(contentFile)) {
    return []
  }

  try {
    return JSON.parse(fs.readFileSync(contentFile, 'utf8'))
  } catch (e) {
    console.warn(`SITEMAP LOCAL ${fileName}: ` + e)
    return []
  }
}

// Indexable routes that have a page component but no data/pages.json entry.
// Kept in step with EXTRA_PAGE_ROUTES in scripts/generate-seo-files.js.
const extraPageRoutes = ['/accessibility', '/privacy-policy']

// Noindexed utility and paid-traffic landing pages that must stay out of the
// sitemap. Kept in step with EXCLUDED_ROUTES in scripts/generate-seo-files.js.
// The drone cleaning page is noindexed while that service is paused.
const excludedPageRoutes = ['/thank-you', '/404', '/marketing', '/commercial-drone-cleaning-boston-west-newton-ma']

const getLocalPageRoutes = () => {
  const pages = getLocalContent('pages.json')
  const pagesData = pages.pages || pages
  const locationPages = getLocalContent('location-pages.json')
  const locationPagesData = locationPages.pages || locationPages
  const areasPage = getLocalContent('areas-we-serve.json')
  const pageNames = [...Object.keys(pagesData), ...Object.keys(locationPagesData)]

  if (areasPage.title) {
    pageNames.push(areasPage.title)
  }

  const routes = pageNames.map((pageName) => {
    if (pageName === 'Home') {
      return '/'
    }

    return '/' + pageName.toLowerCase().replace(/\s+/g, '-')
  })

  return [...routes, ...extraPageRoutes].filter(route => !excludedPageRoutes.includes(route))
}

const lastmodOf = item => (item && item.modified) || (item && item.date) || undefined

const getContentRoutes = (content, basePath) => content.map(item => ({
  url: `/${basePath}/` + item.slug,
  lastmod: lastmodOf(item),
  changefreq: 'monthly',
  priority: 0.7
}))

export const siteMap = {
  path: '/sitemap.xml',
  hostname: url,
  gzip: true,
  sitemaps: [
    {
      path: '/sitemap-pages.xml',
      defaults: {
        changefreq: 'daily',
        priority: 0.9
      },
      exclude: ['/**'],
      routes: () => getLocalPageRoutes().map(route => ({
        url: route,
        priority: route === '/' ? 1 : 0.9
      }))
    },
    {
      path: '/blog/sitemap-blog.xml',
      defaults: {
        changefreq: 'monthly',
        priority: 0.7
      },
      exclude: ['/**'],
      routes: async () => {
        const localPosts = getLocalContent('posts.json')
        if (localPosts.length) {
          return getContentRoutes(localPosts, 'blog')
        }

        try {
          // Get All Blog Posts
          const response = await axios.get(`${api}/wp/v2/posts?per_page=100`)
          const dataPages = totalPages(response)
          const routes = []
          let blogArray = responseArray(response, 'SITEMAP BLOG API')
          for (let i = 2; i <= dataPages; i++) {
            const nextPage = await axios.get(
              `${api}/wp/v2/posts?per_page=100&page=${i}`
            )
            blogArray = [...blogArray, ...responseArray(nextPage, 'SITEMAP BLOG API')]
          }
          blogArray.forEach((post) => {
            routes.push({ url: '/blog/' + post.slug, lastmod: lastmodOf(post) })
          })
          return routes
        } catch (e) {
          // Only reached when data/posts.json is empty (ticket 102940).
          throw new Error('SITEMAP BLOG API: no local posts and the WordPress fallback failed: ' + e.message)
        }
      }
    },
    {
      path: '/service-guides/sitemap-service-guides.xml',
      defaults: {
        changefreq: 'monthly',
        priority: 0.7
      },
      exclude: ['/**'],
      routes: () => {
        const guides = getLocalContent('service-guides.json')
        return getContentRoutes(guides, 'service-guides')
      }
    }
  ]
}

export const setRobots = {
  UserAgent: '*',
  Disallow: '',
  Sitemap: url + 'sitemap.xml'
}
