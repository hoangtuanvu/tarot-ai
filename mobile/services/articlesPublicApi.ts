import { articlesApi, type ArticleListResponse, type ArticleSummary } from './api';

export type MobileArticleSummary = ArticleSummary;
export type MobileArticleListResponse = ArticleListResponse;

export async function listArticles(params?: {
  lang?: 'vi' | 'en';
  category?: string;
  featured?: boolean;
  limit?: number;
  offset?: number;
}): Promise<MobileArticleListResponse> {
  return articlesApi.list(params);
}

export async function getArticleBySlug(slug: string, lang: 'vi' | 'en' = 'vi'): Promise<MobileArticleSummary> {
  return articlesApi.detail(slug, lang);
}

export async function listArticleCategories(): Promise<string[]> {
  return articlesApi.categories();
}
