from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import login, logout, authenticate
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from .models import Post, Profile, Comment, Like, Follow
from .forms import UserRegisterForm, PostForm, CommentForm, ProfileForm
from django.contrib.auth.models import User
from django.db.models import Q

def register(request):
    if request.method == 'POST':
        form = UserRegisterForm(request.POST)
        if form.is_valid():
            user = form.save()
            Profile.objects.create(user=user)
            login(request, user)
            messages.success(request, f'Welcome, {user.username}!')
            return redirect('index')
    else:
        form = UserRegisterForm()
    return render(request, 'network/register.html', {'form': form})

def logout_view(request):
    logout(request)
    messages.info(request, "Logged out successfully.")
    return redirect('index')

def index(request):
    form = PostForm()
    if request.user.is_authenticated:
        if request.method == 'POST':
            form = PostForm(request.POST, request.FILES)
            if form.is_valid():
                post = form.save(commit=False)
                post.user = request.user
                post.save()
                messages.success(request, 'Post created!')
                return redirect('index')

        # Get posts from people user is following plus their own
        following_ids = request.user.following.values_list('following_id', flat=True)
        posts = Post.objects.filter(
            Q(user__id__in=following_ids) | Q(user=request.user)
        ).distinct()
    else:
        # Show all posts for anonymous users
        posts = Post.objects.all()
    
    # If no followers or empty feed, show some global posts? Or just stick to Following model
    # Let's show all posts if following nothing? No, let's strictly follow the graph, 
    # but maybe recommend users?
    # For "Mini" social media, let's just show All Posts if user follows no one, or maybe 
    # a separate "Explore" tab. For simplicity: The main feed dictates strict following content. 
    # But if empty, we can just show "Follow people to see posts". 
    # Actually, let's show ALL posts for now to make it lively since it's a demo.
    posts = Post.objects.all()

    return render(request, 'network/index.html', {'posts': posts, 'form': form})

def profile(request, username):
    user_obj = get_object_or_404(User, username=username)
    posts = user_obj.posts.all()
    
    is_following = False
    if request.user.is_authenticated:
        is_following = Follow.objects.filter(follower=request.user, following=user_obj).exists()
    
    followers_count = user_obj.followers.count()
    following_count = user_obj.following.count()

    return render(request, 'network/profile.html', {
        'profile_user': user_obj,
        'posts': posts,
        'is_following': is_following,
        'followers_count': followers_count,
        'following_count': following_count
    })

@login_required
def edit_profile(request):
    if request.method == 'POST':
        form = ProfileForm(request.POST, request.FILES, instance=request.user.profile)
        if form.is_valid():
            form.save()
            messages.success(request, 'Profile updated.')
            return redirect('profile', username=request.user.username)
    else:
        # Ensure profile exists
        Profile.objects.get_or_create(user=request.user)
        form = ProfileForm(instance=request.user.profile)
    return render(request, 'network/edit_profile.html', {'form': form})

def post_detail(request, pk):
    post = get_object_or_404(Post, pk=pk)
    if request.method == 'POST' and request.user.is_authenticated:
        form = CommentForm(request.POST)
        if form.is_valid():
            comment = form.save(commit=False)
            comment.user = request.user
            comment.post = post
            comment.save()
            return redirect('post_detail', pk=pk)
    else:
        form = CommentForm()

    return render(request, 'network/post_detail.html', {'post': post, 'form': form})

@login_required
def like_post(request, pk):
    post = get_object_or_404(Post, pk=pk)
    like_qs = Like.objects.filter(user=request.user, post=post)
    if like_qs.exists():
        like_qs.delete()
    else:
        Like.objects.create(user=request.user, post=post)
    return redirect(request.META.get('HTTP_REFERER', 'index'))

@login_required
def follow_user(request, username):
    target_user = get_object_or_404(User, username=username)
    if target_user != request.user:
        follow_qs = Follow.objects.filter(follower=request.user, following=target_user)
        if follow_qs.exists():
            follow_qs.delete()
        else:
            Follow.objects.create(follower=request.user, following=target_user)
    return redirect('profile', username=username)
