# Generated data migration for populating sample pages

from django.db import migrations


def create_sample_pages(apps, schema_editor):
    """
    Create initial sample pages: About Us, Privacy Policy, and Terms and Conditions.
    All pages are set as published.
    """
    Page = apps.get_model('pages', 'Page')
    
    # About Us page
    Page.objects.create(
        title='About Us',
        slug='about-us',
        content='''
            <h1>About Us</h1>
            <p>Welcome to our platform! We are dedicated to providing the best experience for our users.</p>
            <h2>Our Mission</h2>
            <p>Our mission is to create a community where users can connect, share, and engage with content that matters to them.</p>
            <h2>Our Team</h2>
            <p>We are a passionate team of developers, designers, and community managers working together to build something special.</p>
            <h2>Contact Us</h2>
            <p>Have questions or feedback? We'd love to hear from you! Reach out to us through our support channels.</p>
        ''',
        meta_description='Learn more about our platform, mission, and the team behind it.',
        is_published=True
    )
    
    # Privacy Policy page
    Page.objects.create(
        title='Privacy Policy',
        slug='privacy-policy',
        content='''
            <h1>Privacy Policy</h1>
            <p><em>Last updated: [Date]</em></p>
            <h2>Introduction</h2>
            <p>This Privacy Policy describes how we collect, use, and protect your personal information when you use our platform.</p>
            <h2>Information We Collect</h2>
            <p>We collect information that you provide directly to us, including:</p>
            <ul>
                <li>Account information (email, username, password)</li>
                <li>Profile information</li>
                <li>Content you create and share</li>
                <li>Communications with us</li>
            </ul>
            <h2>How We Use Your Information</h2>
            <p>We use the information we collect to:</p>
            <ul>
                <li>Provide, maintain, and improve our services</li>
                <li>Communicate with you</li>
                <li>Ensure security and prevent fraud</li>
                <li>Comply with legal obligations</li>
            </ul>
            <h2>Data Security</h2>
            <p>We implement appropriate technical and organizational measures to protect your personal information.</p>
            <h2>Your Rights</h2>
            <p>You have the right to access, correct, or delete your personal information. Contact us to exercise these rights.</p>
            <h2>Changes to This Policy</h2>
            <p>We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new policy on this page.</p>
        ''',
        meta_description='Our privacy policy explains how we collect, use, and protect your personal information.',
        is_published=True
    )
    
    # Terms and Conditions page
    Page.objects.create(
        title='Terms and Conditions',
        slug='terms-and-conditions',
        content='''
            <h1>Terms and Conditions</h1>
            <p><em>Last updated: [Date]</em></p>
            <h2>Acceptance of Terms</h2>
            <p>By accessing and using this platform, you accept and agree to be bound by the terms and conditions of this agreement.</p>
            <h2>User Accounts</h2>
            <p>To use certain features of our platform, you must register for an account. You are responsible for:</p>
            <ul>
                <li>Maintaining the confidentiality of your account credentials</li>
                <li>All activities that occur under your account</li>
                <li>Notifying us immediately of any unauthorized use</li>
            </ul>
            <h2>User Conduct</h2>
            <p>You agree not to:</p>
            <ul>
                <li>Violate any applicable laws or regulations</li>
                <li>Infringe on the rights of others</li>
                <li>Post harmful, offensive, or inappropriate content</li>
                <li>Attempt to gain unauthorized access to our systems</li>
                <li>Interfere with the proper functioning of the platform</li>
            </ul>
            <h2>Content Ownership</h2>
            <p>You retain ownership of content you create and share on our platform. By posting content, you grant us a license to use, display, and distribute that content.</p>
            <h2>Termination</h2>
            <p>We reserve the right to suspend or terminate your account if you violate these terms or engage in conduct that we deem inappropriate.</p>
            <h2>Disclaimer of Warranties</h2>
            <p>Our platform is provided "as is" without warranties of any kind, either express or implied.</p>
            <h2>Limitation of Liability</h2>
            <p>We shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of the platform.</p>
            <h2>Changes to Terms</h2>
            <p>We reserve the right to modify these terms at any time. Continued use of the platform after changes constitutes acceptance of the new terms.</p>
        ''',
        meta_description='Read our terms and conditions to understand the rules and guidelines for using our platform.',
        is_published=True
    )


def remove_sample_pages(apps, schema_editor):
    """
    Reverse migration: Remove the sample pages.
    """
    Page = apps.get_model('pages', 'Page')
    Page.objects.filter(slug__in=['about-us', 'privacy-policy', 'terms-and-conditions']).delete()


class Migration(migrations.Migration):

    dependencies = [
        ('pages', '0001_initial'),
    ]

    operations = [
        migrations.RunPython(create_sample_pages, remove_sample_pages),
    ]
