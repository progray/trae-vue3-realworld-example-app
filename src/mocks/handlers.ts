import { http, HttpResponse } from 'msw'
import type { Article, Comment, Profile, User } from 'src/services/api'

const mockUser: User = {
  email: 'plumrx@example.com',
  token: 'fake_token',
  username: 'plumrx',
  bio: 'aaa22',
  image: 'https://api.realworld.show/images/demo-avatar.png',
}

const mockArticles: Article[] = [
  {
    title: 'Article title',
    slug: 'article-title',
    body: '# Article body\n\nThis is **Strong** text',
    createdAt: '2020-11-01T14:59:39.404Z',
    updatedAt: '2020-11-01T14:59:39.404Z',
    tagList: ['foo', 'bar'],
    description: 'this is descripion',
    author: {
      username: 'plumrx',
      bio: '',
      image: 'https://api.realworld.show/images/demo-avatar.png',
      following: false,
    },
    favorited: false,
    favoritesCount: 0,
  },
  {
    title: 'abc123',
    slug: 'aaaaaaaaaassssssss-344qc2',
    body: 'saaaaaaaaaaassssss',
    createdAt: '2020-10-26T12:56:58.876Z',
    updatedAt: '2020-10-26T12:56:58.876Z',
    tagList: [],
    description: 'aaaaaaaaaaassssssssss',
    author: {
      username: 'maili',
      bio: '',
      image: 'https://static.realworld.io/images/smiley-cyrus.jpg',
      following: false,
    },
    favorited: false,
    favoritesCount: 1,
  },
]

const mockTags = [
  'HuManIty',
  'Gandhi',
  'HITLER',
  'SIDA',
  'BlackLivesMatter',
  'test',
  'dragons',
  'butt',
]

const mockComments: Comment[] = [
  {
    id: 5,
    createdAt: '2021-11-24T12:11:08.480Z',
    updatedAt: '2021-11-24T12:11:08.480Z',
    body: 'If someone else has started working on an implementation, consider jumping in and helping them! by contacting the author.',
    author: {
      username: 'Gerome',
      bio: '',
      image: 'https://api.realworld.show/images/demo-avatar.png',
      following: false,
    },
  },
]

let currentUser: User | null = null
const favoritedArticles = new Set<string>()
const followingUsers = new Set<string>()

export const handlers = [
  http.post('*/api/users/login', async ({ request }) => {
    const body = await request.json() as { user: { email: string, password: string } }
    currentUser = { ...mockUser, email: body.user.email }
    return HttpResponse.json({ user: currentUser })
  }),

  http.post('*/api/users', async ({ request }) => {
    const body = await request.json() as { user: { username: string, email: string, password: string } }
    currentUser = { ...mockUser, username: body.user.username, email: body.user.email }
    return HttpResponse.json({ user: currentUser })
  }),

  http.get('*/api/user', () => {
    if (!currentUser) {
      return new HttpResponse(null, { status: 401 })
    }
    return HttpResponse.json({ user: currentUser })
  }),

  http.put('*/api/user', async ({ request }) => {
    const body = await request.json() as { user: Partial<User> }
    currentUser = { ...currentUser, ...body.user } as User
    return HttpResponse.json({ user: currentUser })
  }),

  http.get('*/api/profiles/:username', ({ params }) => {
    const username = params.username as string
    const profile: Profile = {
      username,
      bio: '',
      image: 'https://api.realworld.show/images/demo-avatar.png',
      following: followingUsers.has(username),
    }
    return HttpResponse.json({ profile })
  }),

  http.post('*/api/profiles/:username/follow', ({ params }) => {
    const username = params.username as string
    followingUsers.add(username)
    const profile: Profile = {
      username,
      bio: '',
      image: 'https://api.realworld.show/images/demo-avatar.png',
      following: true,
    }
    return HttpResponse.json({ profile })
  }),

  http.delete('*/api/profiles/:username/follow', ({ params }) => {
    const username = params.username as string
    followingUsers.delete(username)
    const profile: Profile = {
      username,
      bio: '',
      image: 'https://api.realworld.show/images/demo-avatar.png',
      following: false,
    }
    return HttpResponse.json({ profile })
  }),

  http.get('*/api/articles/feed', ({ request }) => {
    const url = new URL(request.url)
    const limit = Number(url.searchParams.get('limit') || 10)
    const offset = Number(url.searchParams.get('offset') || 0)
    const articles = mockArticles.slice(offset, offset + limit).map(article => ({
      ...article,
      favorited: favoritedArticles.has(article.slug),
    }))
    return HttpResponse.json({
      articles,
      articlesCount: mockArticles.length,
    })
  }),

  http.get('*/api/articles', ({ request }) => {
    const url = new URL(request.url)
    const limit = Number(url.searchParams.get('limit') || 10)
    const offset = Number(url.searchParams.get('offset') || 0)
    const tag = url.searchParams.get('tag')
    const author = url.searchParams.get('author')
    const favorited = url.searchParams.get('favorited')

    let filteredArticles = [...mockArticles]

    if (tag) {
      filteredArticles = filteredArticles.filter(a => a.tagList.includes(tag))
    }
    if (author) {
      filteredArticles = filteredArticles.filter(a => a.author.username === author)
    }
    if (favorited) {
      filteredArticles = filteredArticles.filter(a => favoritedArticles.has(a.slug))
    }

    const articles = filteredArticles.slice(offset, offset + limit).map(article => ({
      ...article,
      favorited: favoritedArticles.has(article.slug),
    }))

    return HttpResponse.json({
      articles,
      articlesCount: filteredArticles.length,
    })
  }),

  http.post('*/api/articles', async ({ request }) => {
    const body = await request.json() as { article: { title: string, description: string, body: string, tagList?: string[] } }
    const newArticle: Article = {
      slug: body.article.title.toLowerCase().replaceAll(/\s+/g, '-'),
      title: body.article.title,
      description: body.article.description,
      body: body.article.body,
      tagList: body.article.tagList || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      favorited: false,
      favoritesCount: 0,
      author: currentUser
        ? {
            username: currentUser.username,
            bio: currentUser.bio,
            image: currentUser.image,
            following: false,
          }
        : {
            username: 'anonymous',
            bio: '',
            image: '',
            following: false,
          },
    }
    mockArticles.unshift(newArticle)
    return HttpResponse.json({ article: newArticle })
  }),

  http.get('*/api/articles/:slug', ({ params }) => {
    const slug = params.slug as string
    const article = mockArticles.find(a => a.slug === slug)
    if (!article) {
      return new HttpResponse(null, { status: 404 })
    }
    return HttpResponse.json({
      article: {
        ...article,
        favorited: favoritedArticles.has(article.slug),
      },
    })
  }),

  http.put('*/api/articles/:slug', async ({ params, request }) => {
    const slug = params.slug as string
    const body = await request.json() as { article: Partial<Article> }
    const articleIndex = mockArticles.findIndex(a => a.slug === slug)
    if (articleIndex === -1) {
      return new HttpResponse(null, { status: 404 })
    }
    mockArticles[articleIndex] = {
      ...mockArticles[articleIndex],
      ...body.article,
      updatedAt: new Date().toISOString(),
    }
    return HttpResponse.json({ article: mockArticles[articleIndex] })
  }),

  http.delete('*/api/articles/:slug', ({ params }) => {
    const slug = params.slug as string
    const articleIndex = mockArticles.findIndex(a => a.slug === slug)
    if (articleIndex === -1) {
      return new HttpResponse(null, { status: 404 })
    }
    mockArticles.splice(articleIndex, 1)
    return new HttpResponse(null, { status: 200 })
  }),

  http.get('*/api/articles/:slug/comments', () => {
    return HttpResponse.json({ comments: mockComments })
  }),

  http.post('*/api/articles/:slug/comments', async ({ request }) => {
    const body = await request.json() as { comment: { body: string } }
    const newComment: Comment = {
      id: Date.now(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      body: body.comment.body,
      author: currentUser
        ? {
            username: currentUser.username,
            bio: currentUser.bio,
            image: currentUser.image,
            following: false,
          }
        : {
            username: 'anonymous',
            bio: '',
            image: '',
            following: false,
          },
    }
    mockComments.unshift(newComment)
    return HttpResponse.json({ comment: newComment })
  }),

  http.delete('*/api/articles/:slug/comments/:id', ({ params }) => {
    const id = Number(params.id)
    const commentIndex = mockComments.findIndex(c => c.id === id)
    if (commentIndex === -1) {
      return new HttpResponse(null, { status: 404 })
    }
    mockComments.splice(commentIndex, 1)
    return new HttpResponse(null, { status: 200 })
  }),

  http.post('*/api/articles/:slug/favorite', ({ params }) => {
    const slug = params.slug as string
    favoritedArticles.add(slug)
    const article = mockArticles.find(a => a.slug === slug)
    if (!article) {
      return new HttpResponse(null, { status: 404 })
    }
    return HttpResponse.json({
      article: {
        ...article,
        favorited: true,
        favoritesCount: article.favoritesCount + 1,
      },
    })
  }),

  http.delete('*/api/articles/:slug/favorite', ({ params }) => {
    const slug = params.slug as string
    favoritedArticles.delete(slug)
    const article = mockArticles.find(a => a.slug === slug)
    if (!article) {
      return new HttpResponse(null, { status: 404 })
    }
    return HttpResponse.json({
      article: {
        ...article,
        favorited: false,
        favoritesCount: Math.max(0, article.favoritesCount - 1),
      },
    })
  }),

  http.get('*/api/tags', () => {
    return HttpResponse.json({ tags: mockTags })
  }),
]
