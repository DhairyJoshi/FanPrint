from django.urls import path
from . import views

urlpatterns = [
    path('profile/<str:username>/', views.get_user_profile, name='get_user_profile'),
    path('feed/<str:username>/', views.get_ranked_feed, name='get_ranked_feed'),
    path('events/', views.ingest_event, name='ingest_event'),
    path('tune/', views.tune_preferences, name='tune_preferences'),
    path('demo/', views.demo_control, name='demo_control'),
    path('login/', views.api_login, name='api_login'),
    path('signup/', views.api_signup, name='api_signup'),
    path('dna-history/<str:username>/', views.api_dna_history, name='api_dna_history'),

    # Admin Panel routes
    path('admin/status/', views.api_admin_system_status, name='admin_system_status'),
    path('admin/content/', views.api_admin_list_content, name='admin_list_content'),
    path('admin/content/create/', views.api_admin_create_content, name='admin_create_content'),
    path('admin/content/<int:pk>/', views.api_admin_update_content, name='admin_update_content'),
    path('admin/content/<int:pk>/delete/', views.api_admin_delete_content, name='admin_delete_content'),
    path('admin/match-context/', views.api_admin_set_match_context, name='admin_set_match_context'),
    path('admin/users/', views.api_admin_list_users, name='admin_list_users'),
    path('admin/simulate-feed/', views.api_admin_simulate_feed, name='admin_simulate_feed'),
    path('admin/platform-analytics/', views.api_admin_platform_analytics, name='admin_platform_analytics'),
    
    # AI-powered admin endpoints
    path('admin/auto-tag-content/', views.api_admin_auto_tag_content, name='admin_auto_tag_content'),
    path('admin/generate-descriptions/', views.api_admin_generate_descriptions, name='admin_generate_descriptions'),
]
