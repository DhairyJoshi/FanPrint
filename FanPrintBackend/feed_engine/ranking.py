import math
from django.utils import timezone
from .models import UserProfile, ContentItem, UserEvent, MatchContext

def calculate_feed_scores(user: UserProfile, content_items, active_context: MatchContext = None):
    """
    Ranks content items for a specific user using the formula:
    score = DNA_match + context_match + recency + quality + social_lift - fatigue
    """
    scored_items = []
    
    # Retrieve user settings
    muted_traits = user.get_muted_traits()
    boosted_traits = user.get_boosted_traits()
    
    # Pre-fetch recent events for fatigue calculation
    # We look at the last 20 events in the last 15 minutes to calculate fatigue
    recent_events = UserEvent.objects.filter(
        user=user,
        timestamp__gte=timezone.now() - timezone.timedelta(minutes=15)
    ).order_by('-timestamp')[:20]
    
    # Let's count recently seen content IDs and format types
    seen_content_ids = {}
    seen_formats = {}
    for event in recent_events:
        if event.content_item:
            c_id = event.content_item.id
            seen_content_ids[c_id] = seen_content_ids.get(c_id, 0) + 1
            
            fmt = event.content_item.format
            seen_formats[fmt] = seen_formats.get(fmt, 0) + 1
            
    now = timezone.now()

    for item in content_items:
        # 1. Filter out completely if item has a trait that is muted by the user
        is_muted = False
        item_weights = {
            'tactics': item.tactics_weight,
            'players': item.players_weight,
            'controversy': item.controversy_weight,
            'comedy': item.comedy_weight,
            'fantasy': item.fantasy_weight,
            'narrative': item.narrative_weight
        }
        
        for trait in muted_traits:
            if item_weights.get(trait, 0) > 0.4:  # If the content heavily features a muted trait
                is_muted = True
                break
                
        if is_muted:
            continue # Skip this item entirely!

        # 2. DNA Match (User DNA dot product Content weights)
        # Dimensions: tactics, players, controversy, comedy, fantasy, narrative
        dna_match = 0.0
        dimensions = ['tactics', 'players', 'controversy', 'comedy', 'fantasy', 'narrative']
        
        for dim in dimensions:
            user_affinity = getattr(user, dim, 0.5)
            content_weight = item_weights.get(dim, 0.0)
            
            # Apply boost to the user affinity if this trait is explicitly boosted
            if dim in boosted_traits:
                user_affinity = min(1.0, user_affinity * 1.5 + 0.2)
                
            dna_match += user_affinity * content_weight

        # Scale DNA match to make it a major factor (up to 5 points)
        dna_match = dna_match * 5.0

        # 3. Context Match
        context_match = 0.0
        context_reason = ""
        if active_context:
            # Check timing category match (pre-match, live, innings_break, post-match)
            if item.timing == active_context.status:
                context_match += 1.5
                context_reason = f"Fits the live match state ({active_context.status})."
                
            if item.timing == active_context.phase:
                context_match += 2.0
                context_reason = f"Matches the current match phase ({active_context.phase})."
            
            # Match-specific rules to show immediate divergence:
            # - VAR review boosts controversy content
            if active_context.phase == 'VAR_review' and item.controversy_weight > 0.4:
                context_match += 3.0
                context_reason = "VAR Review active: controversy items boosted."
            # - Toss boosts fantasy swaps and line-up tactics
            elif active_context.phase == 'toss':
                if item.fantasy_weight > 0.4:
                    context_match += 2.5
                    context_reason = "Toss complete: fantasy swaps boosted."
                elif item.tactics_weight > 0.4:
                    context_match += 2.0
                    context_reason = "Toss complete: tactical lineups boosted."
            # - Celebrations boost comedy and narrative recap clips
            elif active_context.phase == 'celebrations':
                if item.comedy_weight > 0.4:
                    context_match += 2.5
                    context_reason = "Post-match celebrations: comedy clips boosted."
                elif item.narrative_weight > 0.4:
                    context_match += 2.0
                    context_reason = "Post-match celebrations: emotional stories boosted."

        # 4. Recency
        # Calculate time difference in hours
        time_diff = now - item.created_at
        age_hours = max(0.01, time_diff.total_seconds() / 3600.0)
        
        # Freshness multiplier based on user profile preferences
        freshness_pref = user.freshness_tolerance # 0 to 1
        # If user has high freshness tolerance, decay scores much faster
        decay_rate = 0.5 + (freshness_pref * 1.5) # decays faster if they want only fresh updates
        
        recency = 3.0 / (1.0 + (decay_rate * age_hours))

        # 5. Quality
        quality = item.quality_score * 1.5

        # 6. Social Lift
        social_lift = item.social_lift * 1.5

        # 7. Fatigue
        fatigue = 0.0
        # Penalty for exact same content shown multiple times
        times_seen = seen_content_ids.get(item.id, 0)
        if times_seen > 0:
            fatigue += times_seen * 3.0 # Subtract 3 points per impression

        # Format fatigue: if the user keeps seeing short videos, reduce score of subsequent short videos
        format_seen_count = seen_formats.get(item.format, 0)
        if format_seen_count > 0:
            fatigue += min(2.5, format_seen_count * 0.5)

        # 8. Intensity axis match (Secondary Axis)
        # Content has intensity weight, User has intensity preference
        # Penalize if there's a big gap between user preference and item intensity
        intensity_gap = abs(user.intensity - item.intensity_weight)
        intensity_penalty = intensity_gap * 1.0 # Max penalty of 1.0

        # 9. Team Affinity Boost
        team_bonus = 0.0
        try:
            content_entities = [e.lower() for e in item.get_entities()]
            favorite_teams = [t.lower() for t in user.get_favorite_teams()]
            rival_teams = [t.lower() for t in user.get_rival_teams()]
            for team in favorite_teams:
                if any(team in ent or ent in team for ent in content_entities):
                    team_bonus += 1.0
                    break
            for team in rival_teams:
                if any(team in ent or ent in team for ent in content_entities):
                    team_bonus -= 0.5
                    break
        except Exception:
            pass

        # Calculate final score
        final_score = dna_match + context_match + recency + quality + social_lift - fatigue - intensity_penalty + team_bonus

        
        # Generate explainability details
        # Find dominant dimension that caused the match
        matched_dims = []
        for dim in dimensions:
            w = item_weights[dim]
            aff = getattr(user, dim, 0.5)
            if dim in boosted_traits:
                aff = min(1.0, aff * 1.5 + 0.2)
            if w > 0.4 and aff > 0.4:
                matched_dims.append(dim)
                
        primary_dim = matched_dims[0] if matched_dims else "general interests"
        
        explain_label = ""
        if context_match > 2.0 and context_reason:
            explain_label = f"Highly relevant: {context_reason}"
        elif primary_dim != "general interests":
            explain_label = f"Recommended because of your high interest in {primary_dim} ({getattr(user, primary_dim, 0.5):.2f})"
        else:
            explain_label = "Recommended based on your recent activity"
            
        scored_items.append({
            'item': item.to_dict(),
            'score': round(final_score, 2),
            'breakdown': {
                'dna_match': round(dna_match, 2),
                'context_match': round(context_match, 2),
                'recency': round(recency, 2),
                'quality': round(quality, 2),
                'social_lift': round(social_lift, 2),
                'fatigue': round(fatigue, 2),
                'intensity_penalty': round(intensity_penalty, 2),
            },
            'explain_label': explain_label
        })
        
    # Sort items by final score descending
    scored_items.sort(key=lambda x: x['score'], reverse=True)
    return scored_items
