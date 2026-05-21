import os
import json
import google.generativeai as genai

def auto_tag_content(title, description):
    """
    Uses Google Gemini API to classify sports content into DNA dimensions.
    Returns weights for: tactics, players, controversy, comedy, fantasy, narrative.
    Falls back to keyword-based classifier if API fails.
    """
    api_key = os.environ.get('GEMINI_API_KEY', '')
    
    if api_key:
        try:
            genai.configure(api_key=api_key)
            model = genai.GenerativeModel('gemini-1.5-flash')
            
            prompt = f"""Analyze this sports content and tag it with weights (0.0 to 1.0) for each dimension.
            
Content Title: {title}
Content Description: {description}

Return a JSON object with these fields:
- tactics: How much does this focus on tactical analysis, formations, strategies?
- players: How much does this focus on individual players, their milestones, statistics?
- controversy: How much does this involve controversial moments, referee decisions, debates?
- comedy: How much humor, entertainment, or lighthearted moments does this contain?
- fantasy: How much is this relevant to fantasy cricket/sports?
- narrative: How much does this tell a story about rivalries, comebacks, emotional arcs?

Respond ONLY with valid JSON."""

            response = model.generate_content(prompt)
            response_text = response.text.strip()
            
            # Extract JSON from response
            if response_text.startswith('```json'):
                response_text = response_text[7:]
            if response_text.startswith('```'):
                response_text = response_text[3:]
            if response_text.endswith('```'):
                response_text = response_text[:-3]
            
            data = json.loads(response_text.strip())
            return {
                'tactics': min(1.0, max(0.0, float(data.get('tactics', 0.0)))),
                'players': min(1.0, max(0.0, float(data.get('players', 0.0)))),
                'controversy': min(1.0, max(0.0, float(data.get('controversy', 0.0)))),
                'comedy': min(1.0, max(0.0, float(data.get('comedy', 0.0)))),
                'fantasy': min(1.0, max(0.0, float(data.get('fantasy', 0.0)))),
                'narrative': min(1.0, max(0.0, float(data.get('narrative', 0.0))))
            }
        except Exception as e:
            print(f"Gemini API error: {str(e)}")
            # Fall through to keyword-based fallback

    # High-quality keyword-based fallback classifier
    text = (title + " " + description).lower()
    
    weights = {
        'tactics': 0.0,
        'players': 0.0,
        'controversy': 0.0,
        'comedy': 0.0,
        'fantasy': 0.0,
        'narrative': 0.0
    }
    
    # Keyword associations
    keywords = {
        'tactics': ['tactical', 'formation', 'analysis', 'heatmap', 'lineup', 'line-up', 'position', 'diagram', 'strategy', 'defense', 'press', 'manager', 'board'],
        'players': ['player', 'mvp', 'interview', 'milestone', 'run-chase', 'century', 'captain', 'wicket', 'striker', 'kohli', 'dhoni', 'rohit', 'star', 'hero'],
        'controversy': ['var', 'umpire', 'referee', 'controversial', 'review', 'debate', 'clash', 'dispute', 'decision', 'outrage', 'argument', 'drama', 'fight'],
        'comedy': ['funny', 'meme', 'comedy', 'laugh', 'dressing room', 'blooper', 'joke', 'troll', 'celebration', 'dance', 'banter', 'prank'],
        'fantasy': ['fantasy', 'draft', 'squad', 'selection', 'points', 'captains', 'credits', 'injury', 'roster', 'predictions', 'betting', 'odds', 'ipl'],
        'narrative': ['comeback', 'rivalry', 'history', 'captaincy', 'pressure', 'story', 'journey', 'emotional', 'tear', 'fairytale', 'legacy', 'clash of titans']
    }
    
    # Calculate keyword scores
    for category, words in keywords.items():
        score = 0
        for word in words:
            score += text.count(word) * 0.3
        weights[category] = min(1.0, score)
        
    # Ensure there is at least one dominant tag
    max_cat = max(weights, key=weights.get)
    if weights[max_cat] == 0:
        # Default fallback
        weights['narrative'] = 0.5
        weights['players'] = 0.3
        
    return weights


def generate_personalized_card_description(user_profile, content_item):
    """
    Generates a personalized description for a content card based on user's DNA preferences.
    Uses Gemini API to create context-aware, engaging descriptions.
    Falls back to original description if API fails.
    """
    api_key = os.environ.get('GEMINI_API_KEY', '')
    
    if api_key:
        try:
            genai.configure(api_key=api_key)
            model = genai.GenerativeModel('gemini-1.5-flash')
            
            # Build user DNA profile
            dna_interests = []
            dna_dict = {
                'tactics': user_profile.tactics,
                'players': user_profile.players,
                'controversy': user_profile.controversy,
                'comedy': user_profile.comedy,
                'fantasy': user_profile.fantasy,
                'narrative': user_profile.narrative
            }
            
            # Get top 3 interests
            sorted_dna = sorted(dna_dict.items(), key=lambda x: x[1], reverse=True)[:3]
            for trait, value in sorted_dna:
                if value >= 0.5:
                    dna_interests.append(trait)
            
            # Get content weights
            content_focus = []
            weights_dict = {
                'tactics': content_item.tactics_weight,
                'players': content_item.players_weight,
                'controversy': content_item.controversy_weight,
                'comedy': content_item.comedy_weight,
                'fantasy': content_item.fantasy_weight,
                'narrative': content_item.narrative_weight
            }
            sorted_weights = sorted(weights_dict.items(), key=lambda x: x[1], reverse=True)[:2]
            for focus, weight in sorted_weights:
                if weight >= 0.5:
                    content_focus.append(focus)
            
            entities = content_item.get_entities() or []
            entities_str = ", ".join(entities[:5]) if entities else "the match"
            
            prompt = f"""Generate a personalized, engaging description for a sports content card.

User Profile:
- Top interests: {', '.join(dna_interests) if dna_interests else 'general sports'}
- Favorite teams: {user_profile.get_favorite_teams() or 'multiple teams'}

Content Details:
- Title: {content_item.title}
- Original Description: {content_item.description}
- Format: {content_item.format}
- Focus areas: {', '.join(content_focus) if content_focus else 'general'}
- Key entities: {entities_str}

Write a 1-2 sentence personalized description that:
1. Highlights the aspects most relevant to this user's interests
2. Is engaging and specific (mentions players/teams if relevant)
3. Makes clear why THIS user should care about THIS content
4. Keeps the tone conversational and energetic

Just provide the personalized description text, nothing else."""

            response = model.generate_content(prompt)
            description = response.text.strip()
            
            if description and len(description) > 10:
                return description
        except Exception as e:
            print(f"Gemini personalization error: {str(e)}")
    
    # Fallback: Return original description
    return content_item.description


def generate_personalized_summary(user_profile, active_context=None):
    """
    Generates a personalized "Why you see this" executive summary paragraph.
    Looks at user DNA preferences and active match status to assemble a narrative explanation.
    """
    dna = {
        'tactics': user_profile.tactics,
        'players': user_profile.players,
        'controversy': user_profile.controversy,
        'comedy': user_profile.comedy,
        'fantasy': user_profile.fantasy,
        'narrative': user_profile.narrative
    }
    
    # Get top 2 traits
    sorted_traits = sorted(dna.items(), key=lambda x: x[1], reverse=True)
    top1, val1 = sorted_traits[0]
    top2, val2 = sorted_traits[1]
    
    # Base text hooks depending on traits
    trait_descriptions = {
        'tactics': "analyzing detailed formations, player heatmaps, and pitch strategies",
        'players': "following individual player milestones, statistics, and profile stories",
        'controversy': "engaging with umpire reviews, referee calls, and debate points",
        'comedy': "enjoying funny dressing-room moments, lighthearted reels, and memes",
        'fantasy': "optimizing fantasy roster picks, transfers, and point projections",
        'narrative': "tracking rivalries, emotional captaincy arcs, and comeback narratives"
    }

    desc1 = trait_descriptions[top1]
    desc2 = trait_descriptions[top2]
    
    summary = f"Based on your recent interest in {desc1} and {desc2}, we've customized your feed. "
    
    # Add context hook
    if active_context:
        if active_context.phase == 'VAR_review':
            summary += "With an active VAR review unfolding, we have elevated live debate cards and expert referee panels to your top slots."
        elif active_context.phase == 'toss':
            summary += "Since the toss just took place, tactical lineup charts and crucial fantasy transfers are temporarily boosted to prepare you for match start."
        elif active_context.phase == 'celebrations':
            summary += "As post-match celebrations are underway, the engine has prioritized team react videos, locker room footage, and meme capsules."
        else:
            summary += f"We are currently synchronizing with the live match event: '{active_context.event_description}'."
    else:
        summary += "Explore the items below, or use the DNA sliders to manually dial in your experience."
        
    return summary
