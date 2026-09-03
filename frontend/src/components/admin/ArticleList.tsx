import { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { apiClient, extractErrorMessage, resolveAssetUrl } from '../../services/api';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

export interface AdminArticle {
  id: number;
  slug: string;
  category: string;
  cover_image_url: string;
  title_vi: string;
  title_en: string;
  excerpt_vi: string;
  excerpt_en: string;
  content_vi: string;
  content_en: string;
  read_time_minutes: string;
  is_featured: boolean;
  is_published: boolean;
}

export function ArticleList({ onNavigate }: { onNavigate: (screen: string, params?: any) => void }) {
  const { t } = useTranslation('adminArticles');
  const [items, setItems] = useState<AdminArticle[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [listFilter, setListFilter] = useState<'all' | 'published' | 'draft' | 'featured'>('all');

  const loadArticles = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.adminListArticles();
      setItems(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(extractErrorMessage(err, t('messages.loadError')));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadArticles(); }, []);

  const filteredItems = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();
    return items.filter((item) => {
      if (listFilter === 'published' && !item.is_published) return false;
      if (listFilter === 'draft' && item.is_published) return false;
      if (listFilter === 'featured' && !item.is_featured) return false;
      if (!keyword) return true;
      return `${item.title_vi} ${item.title_en} ${item.slug}`.toLowerCase().includes(keyword);
    });
  }, [listFilter, items, searchText]);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">{t('list.title')}</h1>
          <p className="text-sm text-muted-foreground">{t('list.results', { count: filteredItems.length })}</p>
        </div>
        <Button onClick={() => onNavigate('admin-articles-new')}>
          <Plus size={14} className="mr-1.5" /> {t('list.new')}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <Input
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder={t('list.searchPlaceholder')}
          className="max-w-xs"
        />
        <div className="flex gap-1">
          {(['all', 'published', 'draft', 'featured'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setListFilter(f)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${listFilter === f ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
            >
              {t(`list.filter.${f}`)}
            </button>
          ))}
        </div>
      </div>

      {error ? <p className="text-sm mb-3" role="alert" style={{ color: '#C41E3A' }}>{error}</p> : null}
      {loading ? <p className="text-sm text-muted-foreground">{t('list.loading')}</p> : null}
      {!loading && filteredItems.length === 0 ? <p className="text-sm text-muted-foreground">{t('list.empty')}</p> : null}

      {!loading && filteredItems.length > 0 ? (
        <div className="rounded-lg border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('form.titleVi')}</TableHead>
                <TableHead>{t('form.slug')}</TableHead>
                <TableHead>{t('form.category')}</TableHead>
                <TableHead>{t('list.filter.published')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.map((item) => (
                <TableRow
                  key={item.id}
                  className="cursor-pointer"
                  onClick={() => onNavigate('admin-articles-edit', { id: item.id })}
                  aria-label={`${t('list.select')}: ${item.title_vi}`}
                >
                  <TableCell className="flex items-center gap-3">
                    {item.cover_image_url ? (
                      <img src={resolveAssetUrl(item.cover_image_url)} alt="" aria-hidden className="rounded-md object-cover" style={{ width: 40, height: 30 }} />
                    ) : (
                      <div className="rounded-md flex items-center justify-center text-xs bg-muted text-muted-foreground" style={{ width: 40, height: 30 }}>
                        {item.category?.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <span className="font-medium text-foreground">{item.title_vi}</span>
                    {item.is_featured ? <Badge variant="secondary">★</Badge> : null}
                  </TableCell>
                  <TableCell className="text-muted-foreground">/{item.slug}</TableCell>
                  <TableCell className="text-muted-foreground">{item.category}</TableCell>
                  <TableCell>
                    <Badge variant={item.is_published ? 'default' : 'outline'}>
                      {item.is_published ? t('list.published') : t('list.draft')}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}
    </div>
  );
}

export default ArticleList;
