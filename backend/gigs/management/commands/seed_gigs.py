import random
from datetime import timedelta
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.utils import timezone
from gigs.models import Gig
from orders.models import Order, OrderItem
from users.models import User

STUDIOS = ['PixelPeak Studio', 'Inkwell Collective', 'CodeCraft Labs', 'FrameForge Films', 'Lumen Works', 'Northwind Creative']
CATALOGUE = {
    'Design': ['Business Card Design', 'Social Media Post Pack', 'Flyer and Poster Design', 'Instagram Story Templates',
               'Packaging Label Design', 'Infographic Design', 'Book Cover Design', 'Minimal Logo Design',
               'Brand Identity Package', 'YouTube Thumbnail Set', 'Mascot Illustration', 'Website UI Mockup',
               'Mobile App UI Screens', 'Pitch Deck Design', 'Menu Card Design'],
    'Writing': ['Blog Article 1000 Words', 'SEO Product Descriptions', 'Website Copywriting', 'Newsletter Writing',
                'Press Release', 'LinkedIn Profile Rewrite', 'Resume and Cover Letter', 'Case Study Writing',
                'Email Sequence', 'Explainer Video Script', 'Ebook Ghostwriting', 'Technical Documentation',
                'Social Media Captions', 'Proofreading and Editing'],
    'Development': ['React Landing Page', 'Django REST API', 'WordPress Site Setup', 'Bug Fixing Sprint',
                    'Python Automation Script', 'Web Scraper', 'Portfolio Website', 'Shopify Store Setup',
                    'Flask Backend', 'SQL Database Design', 'Chrome Extension', 'React Native App', 'API Integration'],
    'Video': ['Explainer Video 60s', 'Reels Editing', 'YouTube Video Editing', 'Logo Animation', 'Product Promo Video',
              'Wedding Highlight Reel', 'Podcast Clip Editing', 'Motion Graphics Intro', 'Subtitles and Captions',
              'Screen Recording Tutorial', 'Whiteboard Animation', 'Testimonial Video Edit'],
}
FEATURED_IDS = {9, 11, 18, 20, 42, 50}
FIXED = {8: ('Minimal Logo Design', 2499, 3, 2, 'PixelPeak Studio', 4.6),
         9: ('Brand Identity Package', 14999, 7, 3, 'PixelPeak Studio', 4.8)}


class Command(BaseCommand):
    help = 'Create Priya (freelancer), Arjun (client) and 54 gigs. Safe to run twice.'

    def add_arguments(self, parser):
        parser.add_argument('--with-orders', action='store_true')

    def handle(self, *args, **opts):
        priya = User.objects.filter(username='Priya').first() or User.objects.create_user('Priya', password='secret123', user_type='freelancer')
        arjun = User.objects.filter(username='Arjun').first() or User.objects.create_user('Arjun', password='secret123', user_type='client')
        if not Gig.objects.exists():
            rng = random.Random(7)
            n = 0
            for category, titles in CATALOGUE.items():
                for title in titles:
                    n += 1
                    if n in FIXED:
                        title, price, days, revs, studio, rating = FIXED[n]
                    else:
                        price = rng.choice([799, 1499, 1999, 2999, 3999, 4999, 6999, 8999, 11999])
                        days, revs = rng.choice([2, 3, 5, 7, 10, 14]), rng.choice([1, 2, 3, 5])
                        studio = STUDIOS[(n + len(category)) % len(STUDIOS)]
                        rating = round(rng.uniform(4.6, 5.0) if n in FEATURED_IDS else rng.uniform(3.2, 4.9), 1)
                    Gig.objects.create(
                        id=n, title=title, studio=studio, delivery_days=days, revisions=revs, category=category,
                        price=Decimal(price), imageUrl=f'https://picsum.photos/seed/gig{n}/400/300', rating=rating,
                        total_reviews=rng.randint(8, 240), is_featured=n in FEATURED_IDS,
                        availability='Busy' if (n % 7 == 0 and n not in FEATURED_IDS) else 'Available',
                        description=f'{title} by {studio}. Delivered in {days} days with {revs} round(s) of revisions. '
                                    f'Send a short brief at checkout and the studio gets started.',
                        freelancer=priya)
        if opts['with_orders'] and not Order.objects.exists():
            rng = random.Random(11)
            gigs = list(Gig.objects.filter(freelancer=priya, availability='Available'))
            for ago in [0, 1, 1, 2, 4, 6]:
                picks = rng.sample(gigs, rng.randint(1, 3))
                rows = [(g, rng.randint(1, 2)) for g in picks]
                o = Order.objects.create(
                    user=arjun, payment_method='COD', brief='Seeded demo order.', total_price=sum(g.price * q for g, q in rows),
                    address={'full_name': 'Arjun K', 'phone': '9123456780', 'address': '4 Lake View Road',
                             'city': 'Hyderabad', 'state': 'Telangana', 'pincode': '500081'})
                for g, q in rows:
                    OrderItem.objects.create(order=o, gig=g, freelancer=priya, title=g.title, studio=g.studio,
                                             delivery_days=g.delivery_days, image_url=g.imageUrl, price=g.price,
                                             quantity=q, status='delivered')
                o.recompute()
                Order.objects.filter(pk=o.pk).update(created_at=timezone.now() - timedelta(days=ago, hours=1))
        self.stdout.write(self.style.SUCCESS(f'Seeded: {Gig.objects.count()} gigs, {Order.objects.count()} orders.'))
