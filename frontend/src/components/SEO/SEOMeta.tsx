import { useEffect } from 'react';

interface SEOMetaProps {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  type?: 'website' | 'article' | 'event' | 'profile';
  keywords?: string[];
  author?: string;
  publishedTime?: string;
  modifiedTime?: string;
  // Event specific
  eventStartDate?: string;
  eventEndDate?: string;
  eventLocation?: string;
  eventPrice?: number;
  eventCurrency?: string;
  // Twitter specific
  twitterCard?: 'summary' | 'summary_large_image';
  twitterSite?: string;
  twitterCreator?: string;
}

const SEOMeta: React.FC<SEOMetaProps> = ({
  title = 'Vento - Discover Amazing Events',
  description = 'Find and book the best events in your city. From concerts to conferences, discover experiences that matter.',
  image = '/og-image.jpg',
  url = typeof window !== 'undefined' ? window.location.href : '',
  type = 'website',
  keywords = ['events', 'tickets', 'concerts', 'Ventoals', 'conferences', 'India'],
  author = 'Vento',
  publishedTime,
  modifiedTime,
  eventStartDate,
  eventEndDate,
  eventLocation,
  eventPrice,
  eventCurrency = 'INR',
  twitterCard = 'summary_large_image',
  twitterSite = '@Ventoin',
  twitterCreator
}) => {
  const fullTitle = title.includes('Vento') ? title : `${title} | Vento`;
  const fullImageUrl = image.startsWith('http') ? image : `${window.location.origin}${image}`;

  useEffect(() => {
    // Update document title
    document.title = fullTitle;

    // Helper to update or create meta tag
    const updateMetaTag = (property: string, content: string, isName = false) => {
      const attribute = isName ? 'name' : 'property';
      let meta = document.querySelector(`meta[${attribute}="${property}"]`) as HTMLMetaElement;
      
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute(attribute, property);
        document.head.appendChild(meta);
      }
      
      meta.content = content;
    };

    // Helper to update or create link tag
    const updateLinkTag = (rel: string, href: string) => {
      let link = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement;
      
      if (!link) {
        link = document.createElement('link');
        link.rel = rel;
        document.head.appendChild(link);
      }
      
      link.href = href;
    };

    // Basic meta tags
    updateMetaTag('description', description, true);
    updateMetaTag('keywords', keywords.join(', '), true);
    updateMetaTag('author', author, true);
    updateMetaTag('robots', 'index, follow', true);

    // Open Graph tags
    updateMetaTag('og:title', fullTitle);
    updateMetaTag('og:description', description);
    updateMetaTag('og:image', fullImageUrl);
    updateMetaTag('og:url', url);
    updateMetaTag('og:type', type);
    updateMetaTag('og:site_name', 'Vento');
    updateMetaTag('og:locale', 'en_IN');

    // Twitter Card tags
    updateMetaTag('twitter:card', twitterCard, true);
    updateMetaTag('twitter:title', fullTitle, true);
    updateMetaTag('twitter:description', description, true);
    updateMetaTag('twitter:image', fullImageUrl, true);
    if (twitterSite) updateMetaTag('twitter:site', twitterSite, true);
    if (twitterCreator) updateMetaTag('twitter:creator', twitterCreator, true);

    // Article specific
    if (type === 'article') {
      if (publishedTime) updateMetaTag('article:published_time', publishedTime);
      if (modifiedTime) updateMetaTag('article:modified_time', modifiedTime);
      updateMetaTag('article:author', author);
    }

    // Event specific (schema.org compatible)
    if (type === 'event' && eventStartDate) {
      updateMetaTag('event:start_time', eventStartDate);
      if (eventEndDate) updateMetaTag('event:end_time', eventEndDate);
      if (eventLocation) updateMetaTag('event:location', eventLocation);
    }

    // Canonical URL
    updateLinkTag('canonical', url);

    // Add JSON-LD structured data for events
    if (type === 'event' && eventStartDate) {
      const existingScript = document.querySelector('script[type="application/ld+json"]');
      if (existingScript) {
        existingScript.remove();
      }

      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.text = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Event',
        name: title,
        description: description,
        image: fullImageUrl,
        startDate: eventStartDate,
        endDate: eventEndDate || eventStartDate,
        location: eventLocation ? {
          '@type': 'Place',
          name: eventLocation,
          address: {
            '@type': 'PostalAddress',
            addressLocality: eventLocation
          }
        } : undefined,
        offers: eventPrice !== undefined ? {
          '@type': 'Offer',
          price: eventPrice,
          priceCurrency: eventCurrency,
          availability: 'https://schema.org/InStock',
          url: url
        } : undefined,
        organizer: {
          '@type': 'Organization',
          name: 'Vento',
          url: window.location.origin
        }
      });
      document.head.appendChild(script);
    }

    // Cleanup
    return () => {
      // Remove JSON-LD on unmount
      const script = document.querySelector('script[type="application/ld+json"]');
      if (script) {
        script.remove();
      }
    };
  }, [
    fullTitle, description, fullImageUrl, url, type, keywords, author,
    publishedTime, modifiedTime, eventStartDate, eventEndDate, eventLocation,
    eventPrice, eventCurrency, twitterCard, twitterSite, twitterCreator
  ]);

  return null; // This component doesn't render anything visible
};

// Preset components for common pages
export const HomePageMeta: React.FC = () => (
  <SEOMeta
    title="Vento - Discover Amazing Events Near You"
    description="Your gateway to unforgettable experiences. Find concerts, conferences, workshops, and more in your city. Book tickets instantly with Vento."
    keywords={['events', 'tickets', 'concerts', 'Ventoals', 'conferences', 'workshops', 'India', 'book tickets', 'event discovery']}
    type="website"
  />
);

export const EventsPageMeta: React.FC = () => (
  <SEOMeta
    title="Browse All Events"
    description="Explore our curated collection of events - from music concerts to tech conferences. Filter by category, date, and location."
    keywords={['browse events', 'upcoming events', 'events near me', 'concerts', 'Ventoals', 'workshops']}
    type="website"
  />
);

interface EventDetailMetaProps {
  event: {
    title: string;
    description?: string;
    image_url?: string;
    date: string;
    time?: string;
    venue?: string;
    city?: string;
    price?: number;
  };
}

export const EventDetailMeta: React.FC<EventDetailMetaProps> = ({ event }) => {
  const eventDateTime = event.time 
    ? `${event.date}T${event.time}` 
    : event.date;

  return (
    <SEOMeta
      title={event.title}
      description={event.description?.slice(0, 160) || `Join us for ${event.title}. Book your tickets now on Vento.`}
      image={event.image_url || '/og-image.jpg'}
      type="event"
      eventStartDate={eventDateTime}
      eventLocation={event.venue || event.city}
      eventPrice={event.price || 0}
      eventCurrency="INR"
      keywords={[event.title, 'event', 'tickets', event.venue || '', event.city || ''].filter(Boolean)}
    />
  );
};

export default SEOMeta;

