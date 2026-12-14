from decimal import Decimal
from django.core.management.base import BaseCommand
from django.core.management.color import no_style
from django.db import connection
from gigs.models import Gig
from users.models import User

# Marker text of the placeholder description the seed script wrote.
GENERIC = 'Send a short brief at checkout'

DESCRIPTIONS = {
    # ---- Design ----
    'Business Card Design': "A clean, print-ready business card built around your brand. You get front and back layouts, a matching colour palette and final files in PDF and PNG, ready to hand to any printer.",
    'Social Media Post Pack': "A set of on-brand post templates for Instagram, Facebook and LinkedIn. Includes editable source files, consistent fonts and colours, and sizes for both feed and story formats.",
    'Flyer and Poster Design': "An eye-catching flyer or poster for your event, sale or launch. Delivered as a print-ready PDF with bleed, plus a web-sized version for sharing online.",
    'Instagram Story Templates': "Reusable vertical story templates for announcements, offers and quotes. Fully editable in Canva or Figma, so you can update them yourself whenever you need.",
    'Packaging Label Design': "Label designs for bottles, jars, boxes or pouches, with your logo, ingredients and barcode space laid out clearly. Print-ready files with correct dimensions and bleed.",
    'Infographic Design': "Turn data, steps or ideas into a clear, shareable infographic. Includes custom icons and charts, with files for both web and print.",
    'Book Cover Design': "A professional cover for your paperback or ebook, with front, spine and back for print. Genre-appropriate typography and imagery, plus a flat ebook version.",
    'Minimal Logo Design': "A simple, memorable logo built to work at any size. You receive it in colour, black and white, and on light and dark backgrounds, with vector source files.",
    'Brand Identity Package': "A complete brand starter kit: logo, colour palette, typography, business card and social media profile kit, plus a short brand guideline PDF.",
    'YouTube Thumbnail Set': "Bold, high-click thumbnails designed for your channel's style. A consistent set at 1280x720, with source files so future thumbnails match.",
    'Mascot Illustration': "A custom character mascot drawn from your brief, in the style you choose. Delivered as high-resolution PNG and vector files with a transparent background.",
    'Website UI Mockup': "A polished desktop and mobile mockup of your website's key pages, designed in Figma. Clean layout, spacing and components your developer can build from.",
    'Mobile App UI Screens': "Modern app screens for the core flow of your app, designed for iOS and Android in Figma. Includes a clickable prototype and a reusable component set.",
    'Pitch Deck Design': "A clean, investor-ready slide deck built from your content. Consistent layouts, charts and visuals in PowerPoint or Google Slides, ready to present.",
    'Menu Card Design': "A clear, appetising menu for your restaurant or cafe, with organised sections, prices and your branding. Print-ready file plus a mobile-friendly version for QR codes.",
    # ---- Writing ----
    'Blog Article 1000 Words': "A well-researched, original article of around 1000 words on your topic, written in your tone with clear headings and a strong introduction and conclusion.",
    'SEO Product Descriptions': "Persuasive product descriptions written for readers and search engines. Each one has a keyword-friendly title, scannable benefits and a clear call to action.",
    'Website Copywriting': "Clear, convincing copy for your homepage, about and services pages. Written to explain what you do quickly and guide visitors to take action.",
    'Newsletter Writing': "An engaging email newsletter written around your news, offers or content, with a catchy subject line, readable sections and a clear call to action.",
    'Press Release': "A professional press release in standard format, with headline, summary, quotes and boilerplate, ready to send to journalists and publish on your site.",
    'LinkedIn Profile Rewrite': "A refreshed headline, About section and experience bullets that highlight your strengths and make recruiters and clients want to reach out.",
    'Resume and Cover Letter': "A tidy, ATS-friendly resume and a tailored cover letter written for your target role. Delivered in Word and PDF.",
    'Case Study Writing': "A persuasive customer case study that tells the story: the problem, your solution and the measurable results, with a pull-quote and a clear takeaway.",
    'Email Sequence': "A set of connected emails for a welcome series, product launch or follow-up, with subject lines and calls to action written to keep readers engaged.",
    'Explainer Video Script': "A concise, conversational script for an explainer video, with a strong hook, a simple explanation and a call to action, timed for your target length.",
    'Ebook Ghostwriting': "An ebook written chapter by chapter in your voice from your outline and ideas, then edited and formatted so it is ready to publish.",
    'Technical Documentation': "Clear, well-organised documentation for your product or code, such as user guides, API references or setup instructions that beginners can follow.",
    'Social Media Captions': "A batch of creative captions with hashtags and calls to action, matched to your brand voice and your platforms.",
    'Proofreading and Editing': "A careful pass for spelling, grammar, punctuation and clarity, with tracked changes so you can see every edit, plus a short note on style.",
    # ---- Development ----
    'React Landing Page': "A fast, responsive landing page built in React from your design or brief, with a contact form, clean code and a deploy-ready build.",
    'Django REST API': "A secure REST API built with Django REST Framework, including models, authentication, endpoints and basic documentation.",
    'WordPress Site Setup': "A WordPress site installed and configured with your theme, essential plugins, pages and menus, set up so you can manage the content yourself.",
    'Bug Fixing Sprint': "Focused time to track down and fix bugs in your web or app code. Each fix comes with a short note on the cause and what changed.",
    'Python Automation Script': "A script that automates a repetitive task such as renaming files, processing spreadsheets or sending reports, with clear instructions to run it.",
    'Web Scraper': "A reliable scraper that collects the data you need from a website and exports it to CSV or Excel, with notes on how to run and update it.",
    'Portfolio Website': "A clean, responsive personal portfolio that showcases your work, with project pages plus about and contact sections.",
    'Shopify Store Setup': "A Shopify store set up with your theme, products, payment and shipping settings, ready to take its first order.",
    'Flask Backend': "A lightweight Flask backend with the routes, database and authentication your app needs, structured so it is easy to extend.",
    'SQL Database Design': "A well-structured database schema designed around your data, with tables, relationships, indexes and sample queries, plus a diagram.",
    'Chrome Extension': "A custom Chrome extension that adds the feature you need, built with Manifest V3 and packaged for installing or publishing.",
    'React Native App': "A cross-platform mobile app built with React Native for iOS and Android, covering the screens and features in your brief.",
    'API Integration': "Connect your app to a third-party service such as payments, maps or messaging, with error handling and clear setup notes.",
    # ---- Video ----
    'Explainer Video 60s': "A 60-second animated explainer that presents your product simply, with a polished script, voice-over support, music and your branding.",
    'Reels Editing': "Fast-paced, scroll-stopping Reels and Shorts edited from your footage, with captions, transitions and music in vertical format.",
    'YouTube Video Editing': "Clean, engaging edits of your YouTube video with tight cuts, pacing, music, titles and captions, ready to upload.",
    'Logo Animation': "A short, polished animation of your logo for intros and outros, delivered as an MP4 and a version with a transparent background.",
    'Product Promo Video': "A snappy promo that shows off your product's best features, with motion graphics, music and a clear call to action.",
    'Wedding Highlight Reel': "A cinematic highlight reel of your wedding day, cut to music with the best moments, colour-graded and ready to share.",
    'Podcast Clip Editing': "Short, shareable clips pulled from your podcast episodes, with captions, waveform visuals and your branding.",
    'Motion Graphics Intro': "A stylish animated intro for your videos or brand, with custom text, shapes and sound to match your look.",
    'Subtitles and Captions': "Accurate, well-timed subtitles for your video, delivered as an SRT file or burned in, and checked for spelling and readability.",
    'Screen Recording Tutorial': "A clear step-by-step tutorial made from your screen recording, edited with zooms, callouts and captions to guide viewers.",
    'Whiteboard Animation': "A hand-drawn whiteboard animation that explains your idea in a simple, memorable way, with script and voice-over in sync.",
    'Testimonial Video Edit': "Customer interviews turned into a polished testimonial video, with the best quotes, name captions, music and your logo.",
}

# (title, category, studio, price, delivery_days, revisions, rating, total_reviews, description)
NEW_GIGS = [
    ('English to Hindi Translation (1000 words)', 'Translation', 'Lumen Works', 1499, 3, 2, 4.7, 64,
     "Accurate, natural-sounding English to Hindi translation of up to 1000 words. Tone and meaning are kept intact, and the text is proofread before delivery. Send your content in the brief at checkout."),
    ('English to Telugu Translation', 'Translation', 'Inkwell Collective', 1799, 3, 2, 4.6, 41,
     "Fluent English to Telugu translation of up to 1000 words, written the way native speakers read and speak. Ideal for websites, brochures, notices and social posts."),
    ('Legal Document Translation', 'Translation', 'Northwind Creative', 3999, 5, 1, 4.8, 27,
     "Careful translation of agreements, certificates and official documents, keeping legal terms precise and the layout consistent. Delivered as an editable file and a PDF."),
    ('Website Localization', 'Translation', 'CodeCraft Labs', 8999, 10, 2, 4.5, 18,
     "Adapt your website for a new language and audience. Covers page text, menus, buttons and error messages, with culturally suitable wording and files ready to drop into your site."),
    ('Video Subtitle Translation', 'Translation', 'FrameForge Films', 2499, 4, 2, 4.6, 52,
     "Translated subtitles for your video, timed to the speech and delivered as SRT files. Checked for spelling and readability so viewers can follow easily."),
    ('Audio Transcription and Translation', 'Translation', 'Lumen Works', 2999, 5, 1, 4.4, 33,
     "Your recording transcribed word for word, then translated into the language you choose. Works for interviews, lectures, meetings and podcasts, with timestamps if you ask."),
    ('Logo Design Pack', 'Design', 'PixelPeak Studio', 3499, 4, 3, 4.7, 96,
     "Three logo concepts to choose from, with one refined to completion. Includes colour, black and white and transparent versions, plus vector source files."),
    ('Product Photo Retouching', 'Design', 'PixelPeak Studio', 1999, 2, 2, 4.5, 78,
     "Clean, consistent product photos with background removal, colour correction, shadows and blemish clean-up, ready for your online store or catalogue."),
    ('Google Ads Copywriting', 'Writing', 'Inkwell Collective', 2499, 3, 2, 4.6, 39,
     "Headlines and descriptions written to fit Google Ads limits and win clicks. You get multiple ad variations for testing, based on your offer and target keywords."),
    ('Full-Stack MERN Website', 'Development', 'CodeCraft Labs', 14999, 14, 3, 4.8, 22,
     "A complete website built with MongoDB, Express, React and Node. Includes user login, a working admin area and deployment help, with clean, documented code."),
    ('Instagram Reel Edit Pack', 'Video', 'FrameForge Films', 4999, 5, 2, 4.7, 58,
     "A pack of five edited Reels from your raw clips, with trending-style cuts, captions, music and your branding, exported in vertical format."),
]


def fix_id_counter():
    """seed_gigs saves gigs with fixed ids (1-54). PostgreSQL then still hands out id 1 to the next
    new gig and crashes with 'duplicate key'. This moves the counter past the highest id. SQLite needs nothing."""
    with connection.cursor() as cursor:
        for sql in connection.ops.sequence_reset_sql(no_style(), [Gig]):
            cursor.execute(sql)


class Command(BaseCommand):
    help = 'Write real descriptions for every gig and add the new Translation and other gigs. Safe to run twice.'

    def handle(self, *args, **opts):
        updated = 0
        for gig in Gig.objects.all():
            text = DESCRIPTIONS.get(gig.title)
            # Only replace the placeholder text, never a description someone wrote by hand.
            if text and (not gig.description or GENERIC in gig.description):
                gig.description = text
                gig.save(update_fields=['description'])
                updated += 1

        owner = (User.objects.filter(username='Priya', user_type='freelancer').first()
                 or User.objects.filter(user_type='freelancer').first())
        created = 0
        fix_id_counter()
        if owner is None:
            self.stdout.write(self.style.WARNING('No freelancer account found, so no new gigs were added.'))
        else:
            for i, (title, cat, studio, price, days, revs, rating, reviews, desc) in enumerate(NEW_GIGS, start=1):
                if Gig.objects.filter(title=title).exists():
                    continue
                Gig.objects.create(
                    title=title, category=cat, studio=studio, price=Decimal(price), delivery_days=days,
                    revisions=revs, rating=rating, total_reviews=reviews, description=desc,
                    imageUrl=f'https://picsum.photos/seed/newgig{i}/400/300', freelancer=owner)
                created += 1
        self.stdout.write(self.style.SUCCESS(f'Descriptions updated: {updated}. New gigs added: {created}. Total gigs: {Gig.objects.count()}.'))