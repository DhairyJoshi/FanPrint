import os
import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.utils import timezone
from django.contrib.auth.hashers import make_password, check_password
from .models import UserProfile, ContentItem, UserEvent, MatchContext, DNASnapshot
from .ranking import calculate_feed_scores
from .ai_helper import auto_tag_content, generate_personalized_summary, generate_personalized_card_description
from .jwt_auth import jwt_required, encode_token, admin_required

def get_or_create_user(username):
    """Helper to fetch or instantiate default user profiles"""
    try:
        user = UserProfile.objects.get(username=username)
    except UserProfile.DoesNotExist:
        default_pwd_hash = make_password('password123')
        if username == 'stat_nerd':
            user = UserProfile.objects.create(
                username='stat_nerd',
                display_name='Stat Nerd',
                email='stat_nerd@fanprint.com',
                password_hash=default_pwd_hash,
                tactics=0.85, players=0.6, controversy=0.1, comedy=0.15, fantasy=0.9, narrative=0.3,
                intensity=0.8, freshness_tolerance=0.4
            )
        elif username == 'meme_fan':
            user = UserProfile.objects.create(
                username='meme_fan',
                display_name='Meme Fan',
                email='meme_fan@fanprint.com',
                password_hash=default_pwd_hash,
                tactics=0.15, players=0.5, controversy=0.75, comedy=0.95, fantasy=0.2, narrative=0.6,
                intensity=0.2, freshness_tolerance=0.9
            )
        elif username == 'admin':
            user = UserProfile.objects.create(
                username='admin',
                display_name='System Admin',
                email='admin@fanprint.com',
                password_hash=default_pwd_hash,
                is_admin=True,
                tactics=0.5, players=0.5, controversy=0.5, comedy=0.5, fantasy=0.5, narrative=0.5,
                intensity=0.5, freshness_tolerance=0.5
            )
        else:
            user = UserProfile.objects.create(
                username=username,
                display_name=f"Fan {username.capitalize()}",
                email=f"{username}@fanprint.com",
                password_hash=default_pwd_hash,
                tactics=0.5, players=0.5, controversy=0.5, comedy=0.5, fantasy=0.5, narrative=0.5,
                intensity=0.5, freshness_tolerance=0.5
            )
    return user

@csrf_exempt
@jwt_required
def get_user_profile(request, username):
    if request.user_profile.username != username:
        return JsonResponse({'error': 'Unauthorized profile access'}, status=403)
    return JsonResponse(request.user_profile.to_dict())

@csrf_exempt
def api_signup(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'POST method required'}, status=400)
    try:
        data = json.loads(request.body)
        username = data.get('username', '').strip().lower()
        display_name = data.get('display_name', '').strip()
        email = data.get('email', '').strip().lower()
        password = data.get('password', '')

        if not username or not display_name or not email or not password:
            return JsonResponse({'error': 'All fields (username, display name, email, password) are required.'}, status=400)

        # Simple email validation
        if '@' not in email or '.' not in email:
            return JsonResponse({'error': 'Invalid email format.'}, status=400)

        if UserProfile.objects.filter(username=username).exists():
            return JsonResponse({'error': 'Username already exists.'}, status=400)

        # Create user with default neutral values and hashed password
        user = UserProfile.objects.create(
            username=username,
            display_name=display_name,
            email=email,
            password_hash=make_password(password),
            tactics=0.5, players=0.5, controversy=0.5, comedy=0.5, fantasy=0.5, narrative=0.5,
            intensity=0.5, freshness_tolerance=0.5
        )
        
        token = encode_token({'username': user.username})
        return JsonResponse({'status': 'success', 'user': user.to_dict(), 'token': token})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

@csrf_exempt
def api_login(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'POST method required'}, status=400)
    try:
        data = json.loads(request.body)
        username = data.get('username', '').strip().lower()
        password = data.get('password', '')

        if not username or not password:
            return JsonResponse({'error': 'Username and password are required.'}, status=400)

        try:
            user = UserProfile.objects.get(username=username)
        except UserProfile.DoesNotExist:
            return JsonResponse({'error': 'Invalid username or password.'}, status=400)

        if not user.password_hash or not check_password(password, user.password_hash):
            return JsonResponse({'error': 'Invalid username or password.'}, status=400)

        token = encode_token({'username': user.username})
        return JsonResponse({'status': 'success', 'user': user.to_dict(), 'token': token})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

@csrf_exempt
@jwt_required
def get_ranked_feed(request, username):
    if request.user_profile.username != username:
        return JsonResponse({'error': 'Unauthorized feed access'}, status=403)
    user = request.user_profile
    
    # Fetch active match context, or create a default pre-match state if empty
    active_context = MatchContext.objects.filter(is_active=True).first()
    if not active_context:
        active_context = MatchContext.objects.create(
            match_name="CSK vs RCB, IPL Clash",
            status="pre-match",
            phase="toss",
            event_description="The captains are walking out for the toss.",
            is_active=True
        )

    # Get all content items
    items = ContentItem.objects.all()
    
    # Calculate ranking scores
    ranked_feed = calculate_feed_scores(user, items, active_context)
    
    # Generate AI Personalized Summary
    ai_summary = generate_personalized_summary(user, active_context)
    
    return JsonResponse({
        'user': user.to_dict(),
        'active_context': active_context.to_dict(),
        'ai_summary': ai_summary,
        'feed': ranked_feed
    })

@csrf_exempt
@jwt_required
def ingest_event(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'POST required'}, status=400)
        
    try:
        data = json.loads(request.body)
        username = data.get('username')
        content_id = data.get('content_id')
        event_type = data.get('event_type')  # click, dwell_time, completion, save, share, react, hide
        duration = float(data.get('duration', 0.0))
        
        if request.user_profile.username != username:
            return JsonResponse({'error': 'Unauthorized event submission'}, status=403)
            
        user = request.user_profile
        content_item = ContentItem.objects.filter(id=content_id).first() if content_id else None
        
        # Log the event
        event = UserEvent.objects.create(
            user=user,
            content_item=content_item,
            event_type=event_type,
            duration=duration,
            metadata=json.dumps(data.get('metadata', {}))
        )
        
        # Real-time DNA update via Exponential Moving Average (EMA)
        # val = val * (1 - alpha) + tag_weight * alpha
        # Hides / negative signals decay val towards zero
        if content_item and event_type != 'impression':
            alpha = 0.15  # Default learning rate
            
            # Stronger actions have higher learning rates
            if event_type in ['save', 'share', 'react']:
                alpha = 0.30
            elif event_type == 'hide':
                alpha = 0.40 # Quickly suppress muted topics
                
            dimensions = ['tactics', 'players', 'controversy', 'comedy', 'fantasy', 'narrative']
            for dim in dimensions:
                old_val = getattr(user, dim)
                item_w = getattr(content_item, f"{dim}_weight", 0.0)
                
                if event_type == 'hide':
                    # Decays the user profile value for this category toward 0
                    new_val = old_val * (1 - alpha) + 0.0 * alpha
                else:
                    # Updates the user profile value toward the content's category weight
                    new_val = old_val * (1 - alpha) + item_w * alpha
                    
                setattr(user, dim, round(new_val, 3))
                
            # Update intensity axis preference if it was a dwell time or click
            if event_type in ['click', 'dwell_time']:
                user.intensity = round(user.intensity * 0.9 + content_item.intensity_weight * 0.1, 3)
                
            user.save()

            # Record a DNA snapshot for history visualization
            DNASnapshot.objects.create(
                user=user,
                triggered_by=event_type,
                tactics=user.tactics,
                players=user.players,
                controversy=user.controversy,
                comedy=user.comedy,
                fantasy=user.fantasy,
                narrative=user.narrative,
            )
            
        return JsonResponse({
            'status': 'success',
            'updated_user': user.to_dict(),
            'event': {
                'id': event.id,
                'type': event.event_type,
                'content_id': content_id
            }
        })
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

@csrf_exempt
@jwt_required
def tune_preferences(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'POST required'}, status=400)
        
    try:
        data = json.loads(request.body)
        username = data.get('username')
        
        if request.user_profile.username != username:
            return JsonResponse({'error': 'Unauthorized preferences tuning'}, status=403)
            
        user = request.user_profile
        
        # Manual sliders
        sliders = data.get('dna', {})
        for key, val in sliders.items():
            if hasattr(user, key):
                setattr(user, key, min(1.0, max(0.0, float(val))))
                
        # Secondary sliders
        secondary = data.get('secondary', {})
        if 'intensity' in secondary:
            user.intensity = min(1.0, max(0.0, float(secondary['intensity'])))
        if 'freshness_tolerance' in secondary:
            user.freshness_tolerance = min(1.0, max(0.0, float(secondary['freshness_tolerance'])))
            
        # Mute/Boost Toggles
        if 'muted_traits' in data:
            user.set_muted_traits(data['muted_traits'])
        if 'boosted_traits' in data:
            user.set_boosted_traits(data['boosted_traits'])

        # Team Affinity
        if 'favorite_teams' in data:
            user.set_favorite_teams(data['favorite_teams'])
        if 'rival_teams' in data:
            user.set_rival_teams(data['rival_teams'])
            
        user.save()

        # Record DNA snapshot when preferences are manually tuned
        DNASnapshot.objects.create(
            user=user,
            triggered_by='tune',
            tactics=user.tactics,
            players=user.players,
            controversy=user.controversy,
            comedy=user.comedy,
            fantasy=user.fantasy,
            narrative=user.narrative,
        )

        return JsonResponse({'status': 'success', 'user': user.to_dict()})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

@csrf_exempt
@admin_required
def demo_control(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'POST required'}, status=400)
        
    try:
        data = json.loads(request.body)
        action = data.get('action')
        
        if action == 'reset':
            # Clear existing data
            UserProfile.objects.all().delete()
            ContentItem.objects.all().delete()
            UserEvent.objects.all().delete()
            MatchContext.objects.all().delete()
            
            # Recreate profiles
            get_or_create_user('stat_nerd')
            get_or_create_user('meme_fan')
            get_or_create_user('custom_fan')
            get_or_create_user('admin')
            
            # Create a default match context
            active_context = MatchContext.objects.create(
                match_name="CSK vs RCB, IPL Match",
                status="live",
                phase="toss",
                event_description="Toss completed. CSK chose to bowl. Teams are announcing tactical lineup shifts.",
                is_active=True
            )
            
            # Seed Content Items
            content_items = data.get('content_items')
            seed_content_items(custom_items=content_items)
            
            return JsonResponse({'status': 'reset_complete', 'active_context': active_context.to_dict()})
            
        elif action == 'set_context':
            phase = data.get('phase')
            
            # Delete old context
            MatchContext.objects.all().delete()
            
            # Define mock events for phases
            phase_events = {
                'toss': {
                    'status': 'pre-match',
                    'desc': "Toss completed. CSK elected to bowl. Captain Ruturaj Gaikwad announces 2 tactical changes."
                },
                'powerplay': {
                    'status': 'live',
                    'desc': "Powerplay underway! Match Intensity high. Faf du Plessis is targeting short boundaries."
                },
                'VAR_review': {
                    'status': 'live',
                    'desc': "VAR Review in progress! Controversial run-out decision of Virat Kohli. Stumping looked extremely close!"
                },
                'innings_break': {
                    'status': 'innings_break',
                    'desc': "Innings Break. RCB scores 178/6. Mid-match fantasy point swaps and statistics analysis open."
                },
                'celebrations': {
                    'status': 'post-match',
                    'desc': "Match completed! RCB wins by 4 runs in a nail-biting finish. Captain and team dancing in the locker room!"
                }
            }
            
            state = phase_events.get(phase, {
                'status': 'live',
                'desc': "Match continues in standard play. Regular stadium feeds updating."
            })
            
            active_context = MatchContext.objects.create(
                match_name="CSK vs RCB, IPL Match",
                status=state['status'],
                phase=phase,
                event_description=state['desc'],
                is_active=True
            )
            return JsonResponse({'status': 'context_updated', 'active_context': active_context.to_dict()})
            
        elif action == 'simulate_behavior':
            username = data.get('username')
            user = get_or_create_user(username)
            scenario = data.get('scenario') # 'stat_nerd_clicks' or 'meme_fan_clicks'
            
            events_created = []
            if scenario == 'stat_nerd_clicks':
                # Stat nerd opens tactics heatmaps, fantasy predictors
                tactics_items = ContentItem.objects.filter(tactics_weight__gte=0.6)[:2]
                fantasy_items = ContentItem.objects.filter(fantasy_weight__gte=0.6)[:1]
                
                for item in tactics_items:
                    events_created.append(simulate_event(user, item, 'click'))
                    events_created.append(simulate_event(user, item, 'dwell_time', 18.5)) # Dwell 18.5s
                for item in fantasy_items:
                    events_created.append(simulate_event(user, item, 'click'))
                    events_created.append(simulate_event(user, item, 'save')) # Save fantasy squad
                    
            elif scenario == 'meme_fan_clicks':
                # Meme fan watches funny memes, videos, debate polls
                comedy_items = ContentItem.objects.filter(comedy_weight__gte=0.6)[:2]
                controversy_items = ContentItem.objects.filter(controversy_weight__gte=0.6)[:1]
                
                for item in comedy_items:
                    events_created.append(simulate_event(user, item, 'click'))
                    events_created.append(simulate_event(user, item, 'completion', 100)) # Video complete
                for item in controversy_items:
                    events_created.append(simulate_event(user, item, 'click'))
                    events_created.append(simulate_event(user, item, 'react', metadata={'reaction': 'angry'}))
                    
            return JsonResponse({
                'status': 'simulation_complete',
                'user': user.to_dict(),
                'events_triggered': len(events_created)
            })
            
        return JsonResponse({'error': 'Invalid action'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

def simulate_event(user, item, event_type, duration=0.0, metadata=None):
    """Helper to simulate behavioral actions and update DNA model"""
    event = UserEvent.objects.create(
        user=user,
        content_item=item,
        event_type=event_type,
        duration=duration,
        metadata=json.dumps(metadata or {})
    )
    
    alpha = 0.20
    if event_type in ['save', 'react', 'completion']:
        alpha = 0.35
        
    dimensions = ['tactics', 'players', 'controversy', 'comedy', 'fantasy', 'narrative']
    for dim in dimensions:
        old_val = getattr(user, dim)
        item_w = getattr(item, f"{dim}_weight", 0.0)
        new_val = old_val * (1 - alpha) + item_w * alpha
        setattr(user, dim, round(new_val, 3))
        
    user.save()
    return event.id

def seed_content_items(custom_items=None):
    """Seeds content items from a custom list or from the default JSON seed file"""
    if custom_items is not None:
        items = custom_items
    else:
        dir_path = os.path.dirname(os.path.realpath(__file__))
        seeds_path = os.path.join(dir_path, 'data', 'content_seeds.json')
        try:
            with open(seeds_path, 'r', encoding='utf-8') as f:
                items = json.load(f)
        except Exception as e:
            print(f"Error loading seed file: {e}")
            items = []
            
    for item in items:
        db_fields = {}
        for fld in ['title', 'description', 'format', 'media_url', 'media_type', 'timing', 'shelf_life_minutes']:
            if fld in item:
                db_fields[fld] = item[fld]
                
        weights = item.get('weights', {})
        secondary = item.get('secondary', {})
        
        dims = ['tactics', 'players', 'controversy', 'comedy', 'fantasy', 'narrative']
        for dim in dims:
            flat_key = f"{dim}_weight"
            if flat_key in item:
                db_fields[flat_key] = float(item[flat_key])
            elif dim in weights:
                db_fields[flat_key] = float(weights[dim])
            else:
                db_fields[flat_key] = 0.0
                
        for sec in ['intensity', 'freshness']:
            flat_key = f"{sec}_weight"
            if flat_key in item:
                db_fields[flat_key] = float(item[flat_key])
            elif sec in secondary:
                db_fields[flat_key] = float(secondary[sec])
            else:
                db_fields[flat_key] = 0.5
                
        for fld in ['quality_score', 'social_lift']:
            if fld in item:
                db_fields[fld] = float(item[fld])
                
        entities_val = item.get('entities', [])
        if isinstance(entities_val, list):
            db_fields['entities'] = json.dumps(entities_val)
        else:
            db_fields['entities'] = str(entities_val)
            
        ContentItem.objects.create(**db_fields)


@csrf_exempt
@admin_required
def api_admin_list_content(request):
    if request.method != 'GET':
        return JsonResponse({'error': 'GET method required'}, status=405)
    try:
        items = ContentItem.objects.all().order_by('-created_at')
        return JsonResponse({'status': 'success', 'items': [item.to_dict() for item in items]})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@admin_required
def api_admin_create_content(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'POST method required'}, status=405)
    try:
        data = json.loads(request.body)
        title = data.get('title', '').strip()
        description = data.get('description', '').strip()
        if not title or not description:
            return JsonResponse({'error': 'Title and description are required'}, status=400)
            
        weights = data.get('weights', {})
        tactics_weight = float(weights.get('tactics', 0.0))
        players_weight = float(weights.get('players', 0.0))
        controversy_weight = float(weights.get('controversy', 0.0))
        comedy_weight = float(weights.get('comedy', 0.0))
        fantasy_weight = float(weights.get('fantasy', 0.0))
        narrative_weight = float(weights.get('narrative', 0.0))
        
        secondary = data.get('secondary', {})
        intensity_weight = float(secondary.get('intensity', 0.5))
        freshness_weight = float(secondary.get('freshness', 0.5))
        
        entities_list = data.get('entities', [])
        if isinstance(entities_list, str):
            entities_list = [e.strip() for e in entities_list.split(',') if e.strip()]
            
        item = ContentItem.objects.create(
            title=title,
            description=description,
            format=data.get('format', 'article'),
            media_url=data.get('media_url', ''),
            media_type=data.get('media_type', 'image'),
            tactics_weight=tactics_weight,
            players_weight=players_weight,
            controversy_weight=controversy_weight,
            comedy_weight=comedy_weight,
            fantasy_weight=fantasy_weight,
            narrative_weight=narrative_weight,
            intensity_weight=intensity_weight,
            freshness_weight=freshness_weight,
            entities=json.dumps(entities_list),
            timing=data.get('timing', 'live'),
            quality_score=float(data.get('quality_score', 0.5)),
            social_lift=float(data.get('social_lift', 0.0)),
            shelf_life_minutes=int(data.get('shelf_life_minutes', 60))
        )
        return JsonResponse({'status': 'success', 'item': item.to_dict()}, status=201)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@admin_required
def api_admin_update_content(request, pk):
    if request.method not in ['PUT', 'POST']:
        return JsonResponse({'error': 'PUT or POST method required'}, status=405)
    try:
        item = ContentItem.objects.get(pk=pk)
        data = json.loads(request.body)
        
        if 'title' in data:
            item.title = data['title'].strip()
        if 'description' in data:
            item.description = data['description'].strip()
        if 'format' in data:
            item.format = data['format']
        if 'media_url' in data:
            item.media_url = data['media_url']
        if 'media_type' in data:
            item.media_type = data['media_type']
            
        if 'weights' in data:
            weights = data['weights']
            if 'tactics' in weights: item.tactics_weight = float(weights['tactics'])
            if 'players' in weights: item.players_weight = float(weights['players'])
            if 'controversy' in weights: item.controversy_weight = float(weights['controversy'])
            if 'comedy' in weights: item.comedy_weight = float(weights['comedy'])
            if 'fantasy' in weights: item.fantasy_weight = float(weights['fantasy'])
            if 'narrative' in weights: item.narrative_weight = float(weights['narrative'])
            
        if 'secondary' in data:
            secondary = data['secondary']
            if 'intensity' in secondary: item.intensity_weight = float(secondary['intensity'])
            if 'freshness' in secondary: item.freshness_weight = float(secondary['freshness'])
            
        if 'entities' in data:
            entities_list = data['entities']
            if isinstance(entities_list, str):
                entities_list = [e.strip() for e in entities_list.split(',') if e.strip()]
            item.entities = json.dumps(entities_list)
            
        if 'timing' in data:
            item.timing = data['timing']
        if 'quality_score' in data:
            item.quality_score = float(data['quality_score'])
        if 'social_lift' in data:
            item.social_lift = float(data['social_lift'])
        if 'shelf_life_minutes' in data:
            item.shelf_life_minutes = int(data['shelf_life_minutes'])
            
        item.save()
        return JsonResponse({'status': 'success', 'item': item.to_dict()})
    except ContentItem.DoesNotExist:
        return JsonResponse({'error': 'Content item not found'}, status=404)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@admin_required
def api_admin_delete_content(request, pk):
    if request.method != 'DELETE':
        return JsonResponse({'error': 'DELETE method required'}, status=405)
    try:
        item = ContentItem.objects.get(pk=pk)
        item.delete()
        return JsonResponse({'status': 'success', 'message': f'Item {pk} deleted successfully'})
    except ContentItem.DoesNotExist:
        return JsonResponse({'error': 'Content item not found'}, status=404)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@admin_required
def api_admin_system_status(request):
    if request.method != 'GET':
        return JsonResponse({'error': 'GET method required'}, status=405)
    try:
        content_count = ContentItem.objects.count()
        user_count = UserProfile.objects.count()
        event_count = UserEvent.objects.count()
        active_context = MatchContext.objects.filter(is_active=True).first()
        
        return JsonResponse({
            'status': 'success',
            'stats': {
                'content_count': content_count,
                'user_count': user_count,
                'event_count': event_count,
                'active_context': active_context.to_dict() if active_context else None
            }
        })
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@admin_required
def api_admin_set_match_context(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'POST method required'}, status=405)
    try:
        data = json.loads(request.body)
        match_name = data.get('match_name', 'CSK vs RCB, IPL Match').strip()
        status = data.get('status', 'live').strip()
        phase = data.get('phase', 'live').strip()
        event_description = data.get('event_description', '').strip()
        
        # Deactivate/delete all existing contexts
        MatchContext.objects.all().delete()
        
        context = MatchContext.objects.create(
            match_name=match_name,
            status=status,
            phase=phase,
            event_description=event_description,
            is_active=True
        )
        return JsonResponse({'status': 'success', 'active_context': context.to_dict()})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@admin_required
def api_admin_list_users(request):
    if request.method != 'GET':
        return JsonResponse({'error': 'GET method required'}, status=405)
    try:
        users = UserProfile.objects.all().order_by('username')
        return JsonResponse({'status': 'success', 'users': [user.to_dict() for user in users]})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@jwt_required
def api_dna_history(request, username):
    if request.user_profile.username != username:
        return JsonResponse({'error': 'Unauthorized'}, status=403)
    try:
        snapshots = DNASnapshot.objects.filter(
            user=request.user_profile
        ).order_by('timestamp')[:50]  # last 50 snapshots
        return JsonResponse({
            'status': 'success',
            'history': [s.to_dict() for s in snapshots]
        })
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@admin_required
def api_admin_simulate_feed(request):
    """Simulate how a hypothetical content item would rank across all users."""
    if request.method != 'POST':
        return JsonResponse({'error': 'POST method required'}, status=405)
    try:
        data = json.loads(request.body)
        weights = data.get('weights', {})

        # Build a temporary in-memory ContentItem-like dict
        class MockContent:
            id = -1
            title = data.get('title', 'Simulated Content')
            description = ''
            format = data.get('format', 'article')
            media_url = ''
            media_type = 'image'
            timing = data.get('timing', 'live')
            quality_score = float(data.get('quality_score', 0.7))
            social_lift = float(data.get('social_lift', 0.5))
            intensity_weight = float(data.get('secondary', {}).get('intensity', 0.5))
            freshness_weight = float(data.get('secondary', {}).get('freshness', 0.5))
            tactics_weight = float(weights.get('tactics', 0.0))
            players_weight = float(weights.get('players', 0.0))
            controversy_weight = float(weights.get('controversy', 0.0))
            comedy_weight = float(weights.get('comedy', 0.0))
            fantasy_weight = float(weights.get('fantasy', 0.0))
            narrative_weight = float(weights.get('narrative', 0.0))
            created_at = timezone.now()
            def get_entities(self): return []

        mock = MockContent()
        active_context = MatchContext.objects.filter(is_active=True).first()
        users = UserProfile.objects.all()

        results = []
        top5_count = 0
        muted_count = 0

        for user in users:
            # Check if muted
            muted = False
            for trait in user.get_muted_traits():
                w = getattr(mock, f"{trait}_weight", 0.0)
                if w > 0.4:
                    muted = True
                    break

            if muted:
                muted_count += 1
                results.append({'username': user.username, 'display_name': user.display_name, 'status': 'muted', 'score': None})
                continue

            # Score just this item for this user
            scored = calculate_feed_scores(user, [mock], active_context)
            if scored:
                score = scored[0]['score']
                # Count how many real items score higher
                real_items = list(ContentItem.objects.all())
                real_scored = calculate_feed_scores(user, real_items, active_context)
                rank = sum(1 for r in real_scored if r['score'] > score) + 1
                in_top5 = rank <= 5
                if in_top5:
                    top5_count += 1
                results.append({'username': user.username, 'display_name': user.display_name, 'status': 'shown', 'score': round(score, 2), 'rank': rank, 'in_top5': in_top5})
            else:
                results.append({'username': user.username, 'display_name': user.display_name, 'status': 'filtered', 'score': None})

        total = users.count()
        return JsonResponse({
            'status': 'success',
            'total_users': total,
            'top5_reach': top5_count,
            'muted_by': muted_count,
            'top5_reach_pct': round(top5_count / total * 100, 1) if total > 0 else 0,
            'results': results
        })
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@admin_required
def api_admin_platform_analytics(request):
    """Returns aggregate DNA heatmap data: avg user affinities vs avg content weights."""
    if request.method != 'GET':
        return JsonResponse({'error': 'GET method required'}, status=405)
    try:
        dims = ['tactics', 'players', 'controversy', 'comedy', 'fantasy', 'narrative']
        users = list(UserProfile.objects.all())
        content = list(ContentItem.objects.all())

        user_avgs = {}
        content_avgs = {}

        for dim in dims:
            if users:
                user_avgs[dim] = round(sum(getattr(u, dim) for u in users) / len(users), 3)
            else:
                user_avgs[dim] = 0.0

            if content:
                content_avgs[dim] = round(sum(getattr(c, f"{dim}_weight") for c in content) / len(content), 3)
            else:
                content_avgs[dim] = 0.0

        # Identify gaps (user demand > content supply)
        gaps = []
        for dim in dims:
            gap = round(user_avgs[dim] - content_avgs[dim], 3)
            if gap > 0.1:
                gaps.append({'trait': dim, 'gap': gap, 'severity': 'high' if gap > 0.3 else 'medium'})

        # DNA shift trend (last 20 snapshots grouped by trait)
        recent_snapshots = DNASnapshot.objects.order_by('-timestamp')[:100]
        trend_data = [{s.timestamp.isoformat(): {d: getattr(s, d) for d in dims}} for s in reversed(list(recent_snapshots))]

        return JsonResponse({
            'status': 'success',
            'user_count': len(users),
            'content_count': len(content),
            'user_avg_dna': user_avgs,
            'content_avg_weights': content_avgs,
            'content_gaps': gaps,
            'recent_trend': trend_data
        })
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@admin_required
def api_admin_auto_tag_content(request):
    """
    Auto-tags content using Gemini API.
    Supports tagging a single item or bulk tagging all untagged items.
    
    POST body:
    - action: 'tag_one' or 'tag_all'
    - content_id: (required for tag_one) ID of content to tag
    """
    if request.method != 'POST':
        return JsonResponse({'error': 'POST method required'}, status=405)
    
    try:
        data = json.loads(request.body)
        action = data.get('action', 'tag_all')
        
        tagged_items = []
        failed_items = []
        
        if action == 'tag_one':
            content_id = data.get('content_id')
            if not content_id:
                return JsonResponse({'error': 'content_id required for tag_one'}, status=400)
            
            try:
                item = ContentItem.objects.get(id=content_id)
                weights = auto_tag_content(item.title, item.description)
                
                # Update content item with new weights
                item.tactics_weight = weights['tactics']
                item.players_weight = weights['players']
                item.controversy_weight = weights['controversy']
                item.comedy_weight = weights['comedy']
                item.fantasy_weight = weights['fantasy']
                item.narrative_weight = weights['narrative']
                item.save()
                
                tagged_items.append({
                    'id': item.id,
                    'title': item.title,
                    'weights': weights
                })
            except ContentItem.DoesNotExist:
                failed_items.append({'id': content_id, 'error': 'Content not found'})
            except Exception as e:
                failed_items.append({'id': content_id, 'error': str(e)})
        
        elif action == 'tag_all':
            # Tag all content items
            items = ContentItem.objects.all()
            
            for item in items:
                try:
                    weights = auto_tag_content(item.title, item.description)
                    
                    item.tactics_weight = weights['tactics']
                    item.players_weight = weights['players']
                    item.controversy_weight = weights['controversy']
                    item.comedy_weight = weights['comedy']
                    item.fantasy_weight = weights['fantasy']
                    item.narrative_weight = weights['narrative']
                    item.save()
                    
                    tagged_items.append({
                        'id': item.id,
                        'title': item.title,
                        'weights': weights
                    })
                except Exception as e:
                    failed_items.append({'id': item.id, 'title': item.title, 'error': str(e)})
        
        return JsonResponse({
            'status': 'success',
            'tagged_count': len(tagged_items),
            'failed_count': len(failed_items),
            'tagged_items': tagged_items[:10],  # Return first 10 for display
            'failed_items': failed_items[:10]
        })
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@admin_required
def api_admin_generate_descriptions(request):
    """
    Generates personalized card descriptions for content.
    Quality-of-life feature for admin panel.
    
    POST body:
    - action: 'generate_one' or 'generate_all'
    - content_id: (required for generate_one) ID of content
    - username: (optional) User to personalize for; if not provided, generates generic version
    """
    if request.method != 'POST':
        return JsonResponse({'error': 'POST method required'}, status=405)
    
    try:
        data = json.loads(request.body)
        action = data.get('action', 'generate_all')
        username = data.get('username')
        
        # Get user profile if username provided
        user_profile = None
        if username:
            try:
                user_profile = UserProfile.objects.get(username=username)
            except UserProfile.DoesNotExist:
                return JsonResponse({'error': f'User {username} not found'}, status=404)
        else:
            # Use admin user as default reference
            user_profile = request.user_profile
        
        generated_items = []
        failed_items = []
        
        if action == 'generate_one':
            content_id = data.get('content_id')
            if not content_id:
                return JsonResponse({'error': 'content_id required for generate_one'}, status=400)
            
            try:
                item = ContentItem.objects.get(id=content_id)
                description = generate_personalized_card_description(user_profile, item)
                
                item.personalized_description = description
                item.save()
                
                generated_items.append({
                    'id': item.id,
                    'title': item.title,
                    'personalized_description': description
                })
            except ContentItem.DoesNotExist:
                failed_items.append({'id': content_id, 'error': 'Content not found'})
            except Exception as e:
                failed_items.append({'id': content_id, 'error': str(e)})
        
        elif action == 'generate_all':
            # Generate descriptions for all content items
            items = ContentItem.objects.all()
            
            for item in items:
                try:
                    description = generate_personalized_card_description(user_profile, item)
                    
                    item.personalized_description = description
                    item.save()
                    
                    generated_items.append({
                        'id': item.id,
                        'title': item.title,
                        'personalized_description': description
                    })
                except Exception as e:
                    failed_items.append({'id': item.id, 'title': item.title, 'error': str(e)})
        
        return JsonResponse({
            'status': 'success',
            'generated_count': len(generated_items),
            'failed_count': len(failed_items),
            'generated_for_user': username or 'admin',
            'generated_items': generated_items[:10],  # Return first 10 for display
            'failed_items': failed_items[:10]
        })
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)
