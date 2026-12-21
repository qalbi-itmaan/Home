import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../lib/i18n';
import InscriptionModal from '../components/InscriptionModal';
import { getPublishedFormations, getCategoryLabel, pickLocalizedText, type Formation } from '../lib/firebase';
import { 
  GraduationCap, Clock, ArrowRight, Search, 
  User, Loader2, Calendar
} from 'lucide-react';

export default function FormationsPage() {
  const { t, lang } = useLanguage();
  const [formations, setFormations] = useState<Formation[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFormationForInscription, setSelectedFormationForInscription] = useState<Formation | null>(null);

  useEffect(() => {
    getPublishedFormations(true)
      .then((data) => setFormations(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const dynamicCategories = useMemo(() => {
    const catMap = new Map<string, { key: string; name: string }>();
    catMap.set('all', { key: 'all', name: t('formations.all') });

    formations.forEach(f => {
      if (!f.category) return;
      const label = getCategoryLabel(f.category, lang);
      const key = (typeof f.category === 'object'
        ? (f.category.fr || f.category.ar || f.category.en || '')
        : String(f.category)).toLowerCase().trim();

      if (key && !catMap.has(key)) {
        catMap.set(key, { key, name: label || key });
      }
    });

    return Array.from(catMap.values());
  }, [formations, lang, t]);

  const filteredFormations = formations.filter((f) => {
    const title = pickLocalizedText(f.name, lang);
    const desc = pickLocalizedText(f.description, lang);

    const catKey = pickLocalizedText(f.category, lang).toLowerCase().trim();

    const matchesCategory = activeCategory === 'all' || catKey === activeCategory;
    const matchesSearch = title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          desc.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  return (
    <div className="page-enter">
      {/* Inscription Modal */}
      <InscriptionModal 
        formation={selectedFormationForInscription} 
        onClose={() => setSelectedFormationForInscription(null)} 
      />

      {/* ===== HERO BANNER ===== */}
      <div className="page-header">
        <div className="container">
          <h1>
            <span className="gradient-text">{t('formations.title')}</span>
          </h1>
          <p>{t('formations.subtitle')}</p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '24px', flexWrap: 'wrap' }}>
            <div className="hero-tagline" style={{ margin: 0 }}>
              <GraduationCap size={16} /> +60 {t('stats.available_courses')}
            </div>
            <div className="hero-tagline" style={{ margin: 0, background: 'var(--bleu-clair)', color: 'var(--bleu)', borderColor: 'rgba(37, 99, 235, 0.2)' }}>
              <User size={16} /> {t('stats.experts_qual')}
            </div>
          </div>
        </div>
      </div>

      <section className="section">
        <div className="container">
          {/* ===== CATALOGUE TOOLBAR ===== */}
          <div className="catalogue-toolbar">
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
              <div className="search-input-wrapper">
                <Search size={18} className="search-icon" />
                <input 
                  type="text" 
                  placeholder={t('formations.search_placeholder')} 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="filter-pills-row">
              {dynamicCategories.map((cat) => (
                <button
                  key={cat.key}
                  className={`filter-pill ${activeCategory === cat.key ? 'active' : ''}`}
                  onClick={() => setActiveCategory(cat.key)}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* ===== COURSES GRID ===== */}
          <div style={{ marginBottom: '24px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            {filteredFormations.length} {t('formations.found_count')}
          </div>

          {loading ? (
            <div style={{ padding: '60px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <Loader2 size={36} style={{ animation: 'spin 1s linear infinite' }} />
              <p style={{ marginTop: '12px' }}>{t('formations.loading')}</p>
            </div>
          ) : filteredFormations.length === 0 ? (
            <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', borderRadius: '24px' }}>
              <GraduationCap size={48} style={{ opacity: 0.4, margin: '0 auto 12px' }} />
              <h3 style={{ marginBottom: '8px', color: 'var(--text-primary)' }}>
                {lang === 'ar'
                  ? 'لا توجد دورات مفتوحة للتسجيل حالياً'
                  : lang === 'en'
                  ? 'No courses with open sessions at the moment'
                  : 'Aucune session de formation ouverte actuellement'}
              </h3>
              <p style={{ maxWidth: '520px', margin: '0 auto' }}>
                {lang === 'ar'
                  ? 'سيتم عرض الدورات التدريبية هنا بمجرد فتح جلسة جديدة للتسجيل.'
                  : lang === 'en'
                  ? 'Courses will appear here as soon as a new session is opened for enrollment.'
                  : 'Les formations s\'afficheront ici dès qu\'une nouvelle session sera ouverte aux inscriptions.'}
              </p>
            </div>
          ) : (
            <div className="formations-grid">
              {filteredFormations.map((f) => {
                const title = pickLocalizedText(f.name, lang);
                const desc = pickLocalizedText(f.description, lang);
                
                const numPrice = typeof f.price === 'number' ? f.price : Number(f.price) || 0;
                const priceFormatted = `${numPrice.toLocaleString()} ${t('currency')}`;
                const numOldPrice = f.oldPrice ? Number(f.oldPrice) : 0;
                const hasPromo = (numOldPrice > numPrice) || Boolean(f.isPromoted);
                const discountPercent = (numOldPrice > numPrice) ? Math.round(((numOldPrice - numPrice) / numOldPrice) * 100) : 0;
                const oldPriceFormatted = numOldPrice > 0 ? `${numOldPrice.toLocaleString()} ${t('currency')}` : '';

                return (
                  <div className="formation-card" key={f.id}>
                    <div className="formation-card-image">
                      <img src={f.image || 'https://images.unsplash.com/photo-1536640712-4d4c36ff0e4e?auto=format&fit=crop&w=600&q=80'} alt={title} />
                      <span className="formation-badge-populaire">
                        {f.type === 'online' ? t('type.online') : f.type === 'hybrid' ? t('type.hybrid') : t('type.presentiel')}
                      </span>
                      {hasPromo && (
                        <span style={{
                          position: 'absolute',
                          top: '12px',
                          insetInlineStart: '12px',
                          background: 'linear-gradient(135deg, #ef4444 0%, #ec4899 100%)',
                          color: 'white',
                          padding: '4px 10px',
                          borderRadius: '10px',
                          fontWeight: 800,
                          fontSize: '0.75rem',
                          boxShadow: '0 4px 10px rgba(239,68,68,0.4)',
                          zIndex: 2
                        }}>
                          🔥 PROMO {discountPercent > 0 ? `-${discountPercent}%` : ''}
                        </span>
                      )}
                    </div>

                    <div className="formation-card-body">
                      <div className="formation-meta">
                        <span><Clock size={14} /> {f.duration}h</span>
                        <span>•</span>
                        <span>{f.level === 'beginner' ? t('level.beginner') : f.level === 'advanced' ? t('level.advanced') : t('level.intermediate')}</span>
                      </div>

                      <h3>{title}</h3>
                      <p className="formation-card-desc">
                        {desc}
                      </p>

                      {f.openSessions && f.openSessions.length > 0 && (() => {
                        const nextSession = f.openSessions[0];
                        const rem = nextSession.capacity && nextSession.capacity > 0
                          ? Math.max(0, nextSession.capacity - (nextSession.enrolled || 0))
                          : null;
                        const extraCount = f.openSessions.length - 1;
                        return (
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            flexWrap: 'wrap',
                            padding: '8px 10px',
                            marginBottom: '12px',
                            borderRadius: '10px',
                            background: rem === 0 ? 'rgba(239, 68, 68, 0.08)' : 'rgba(16, 185, 129, 0.08)',
                            border: `1px solid ${rem === 0 ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)'}`,
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                          }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                              <Calendar size={13} color={rem === 0 ? '#dc2626' : '#059669'} />
                              {nextSession.startDate}
                              {nextSession.schedule ? ` • ${nextSession.schedule}` : ''}
                              {extraCount > 0 ? ` (+${extraCount})` : ''}
                            </span>
                            {rem !== null && (
                              <span style={{ color: rem === 0 ? '#dc2626' : '#059669', fontWeight: 700 }}>
                                {rem === 0
                                  ? (lang === 'ar' ? 'مكتملة' : lang === 'en' ? 'Full' : 'Complet')
                                  : (lang === 'ar' ? `${rem} مقاعد` : lang === 'en' ? `${rem} left` : `${rem} place${rem > 1 ? 's' : ''}`)}
                              </span>
                            )}
                          </div>
                        );
                      })()}

                      <div className="formation-footer">
                        <div className="formation-footer-price-row">
                          <span className="formation-price-label">{t('price.fee_label')}</span>
                          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                            {hasPromo && numOldPrice > numPrice && (
                              <span style={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: '0.88rem', fontWeight: 600 }}>
                                {oldPriceFormatted}
                              </span>
                            )}
                            <span className="formation-price">{priceFormatted}</span>
                          </div>
                        </div>

                        <div className="formation-actions-grid">
                          <button 
                            className="btn btn-primary btn-sm"
                            style={{ width: '100%', justifyContent: 'center' }}
                            onClick={() => setSelectedFormationForInscription(f)}
                          >
                            {t('detail.enroll_now')}
                          </button>
                          <Link 
                            to={`/formations/${f.id}`} 
                            className="btn btn-secondary btn-sm"
                            style={{ width: '100%', justifyContent: 'center' }}
                          >
                            {t('formations.details')} <ArrowRight size={14} className="btn-arrow" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
