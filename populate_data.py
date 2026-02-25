import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'myshop.settings')
django.setup()

from store.models import Product

def create_products():
    if Product.objects.count() > 0:
        print("Products already exist.")
        return

    products = [
        {
            'name': 'Neon Cyber-Deck',
            'price': 1200.00,
            'description': 'High-performance computing interface for the modern netrunner.',
            'image_url': 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
        },
        {
            'name': 'Holographic Visor',
            'price': 450.50,
            'description': 'Augmented reality overlay with 120Hz refresh rate.',
            'image_url': 'https://images.unsplash.com/photo-1549439602-43ebca2327af?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
        },
        {
            'name': 'Quantum Core',
            'price': 9999.99,
            'description': 'Portable quantum processor for encrypted communications.',
            'image_url': 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
        },
        {
            'name': 'Neural Link Interface',
            'price': 299.00,
            'description': 'Direct neural connection kit based on BCI standards.',
            'image_url': 'https://images.unsplash.com/photo-1555664424-778a1e5e1b48?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
        }
    ]

    for p in products:
        Product.objects.create(**p)
        print(f"Created {p['name']}")

if __name__ == "__main__":
    create_products()
