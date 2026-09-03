import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { apiClient } from '../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

interface DashboardArticle {
  is_published: boolean;
  is_featured: boolean;
}

export function AdminDashboard({ onNavigate }: { onNavigate: (screen: string, params?: any) => void }) {
  const { t } = useTranslation('adminArticles');
  const [items, setItems] = useState<DashboardArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiClient.adminListArticles().then((data: DashboardArticle[]) => {
      if (!cancelled) {
        setItems(Array.isArray(data) ? data : []);
        setLoading(false);
      }
    }).catch(() => {
      // Bug fix: a fetch error (401/500/network) was silently swallowed and
      // looked identical to "zero articles". Surface it instead.
      if (!cancelled) {
        setError(t('messages.loadError'));
        setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [t]);

  const total = items.length;
  const published = items.filter((a) => a.is_published).length;
  const draft = total - published;
  const featured = items.filter((a) => a.is_featured).length;

  const stats: Array<{ key: string; label: string; value: number }> = [
    { key: 'total', label: t('dashboard.stats.total'), value: total },
    { key: 'published', label: t('dashboard.stats.published'), value: published },
    { key: 'draft', label: t('dashboard.stats.draft'), value: draft },
    { key: 'featured', label: t('dashboard.stats.featured'), value: featured },
  ];

  return (
    <div>
      <h1 className="text-2xl font-semibold text-foreground">{t('dashboard.title')}</h1>
      <p className="text-muted-foreground mt-1">{t('dashboard.subtitle')}</p>

      {error ? <p className="mt-4 text-sm" role="alert" style={{ color: '#C41E3A' }}>{error}</p> : null}

      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Card
            key={s.key}
            className="cursor-pointer"
            onClick={() => onNavigate('admin-articles')}
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{s.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold text-foreground">{loading ? '—' : s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export default AdminDashboard;
