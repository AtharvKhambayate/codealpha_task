from django.shortcuts import render, get_object_or_404, redirect
from django.contrib.auth.decorators import login_required
from django.contrib.auth import login, logout, authenticate
from django.contrib.auth.forms import AuthenticationForm, UserCreationForm
from django.contrib import messages
from .models import Product, Cart, CartItem, Order

def get_cart(request):
    if request.user.is_authenticated:
        cart, created = Cart.objects.get_or_create(user=request.user)
    else:
        cart_id = request.session.get('cart_id')
        if cart_id:
            cart = Cart.objects.filter(id=cart_id).first()
            if not cart:
                cart = Cart.objects.create()
                request.session['cart_id'] = cart.id
        else:
            cart = Cart.objects.create()
            request.session['cart_id'] = cart.id
    return cart

def product_list(request):
    products = Product.objects.all()
    return render(request, 'store/product_list.html', {'products': products})

def product_detail(request, product_id):
    product = get_object_or_404(Product, id=product_id)
    return render(request, 'store/product_detail.html', {'product': product})

def cart_detail(request):
    cart = get_cart(request)
    items = cart.items.select_related('product').all()
    
    # Calc totals
    for item in items:
        item.total_price = item.quantity * item.product.price
    
    total = sum(item.total_price for item in items)
    
    return render(request, 'store/cart.html', {'cart_items': items, 'total': total})

def add_to_cart(request, product_id):
    product = get_object_or_404(Product, id=product_id)
    cart = get_cart(request)
    quantity = int(request.POST.get('quantity', 1))
    
    cart_item, created = CartItem.objects.get_or_create(cart=cart, product=product)
    if not created:
        cart_item.quantity += quantity
    else:
        cart_item.quantity = quantity
    cart_item.save()
    
    messages.success(request, f"{product.name} added to cart.")
    return redirect('cart_detail')

def remove_from_cart(request, item_id):
    cart = get_cart(request)
    item = get_object_or_404(CartItem, id=item_id, cart=cart)
    item.delete()
    messages.info(request, "Item removed from cart.")
    return redirect('cart_detail')

def checkout(request):
    cart = get_cart(request)
    items = cart.items.all()
    if not items:
        messages.warning(request, "Cart is empty.")
        return redirect('product_list')
        
    total = sum(item.quantity * item.product.price for item in items)
    
    if request.method == 'POST':
        # Simple order creation
        # user might be None if anonymous
        order = Order.objects.create(
            user=request.user if request.user.is_authenticated else None,
            full_name=request.POST.get('full_name', 'Guest'),
            address=request.POST.get('address', 'N/A'),
            total_price=total
        )
        # Clear cart
        items.delete()
        # If anonymous, maybe delete cart from session? 
        # For now just clearing items is enough to empty it.
        
        messages.success(request, f"Order #{order.id} placed successfully!")
        return redirect('product_list')
        
    return render(request, 'store/checkout.html', {'total': total}) # Need checkout template

def register_view(request):
    if request.method == 'POST':
        form = UserCreationForm(request.POST)
        if form.is_valid():
            user = form.save()
            login(request, user)
            messages.success(request, "Registration successful.")
            return redirect('product_list')
    else:
        form = UserCreationForm()
    return render(request, 'store/register.html', {'form': form})

def login_view(request):
    if request.method == 'POST':
        form = AuthenticationForm(request, data=request.POST)
        if form.is_valid():
            user = form.get_user()
            login(request, user)
            # Merge session cart to user cart logic could go here but skipping for simplicity
            messages.success(request, f"Welcome back, {user.username}!")
            return redirect('product_list')
    else:
        form = AuthenticationForm()
    return render(request, 'store/login.html', {'form': form})

def logout_view(request):
    logout(request)
    messages.info(request, "Logged out.")
    return redirect('product_list')
