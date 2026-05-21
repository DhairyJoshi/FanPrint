from django.db import models
import json

class UserProfile(models.Model):
    username = models.CharField(max_length=150, unique=True)
    display_name = models.CharField(max_length=150)
    email = models.EmailField(max_length=255, blank=True, null=True)
    password_hash = models.CharField(max_length=255, blank=True, null=True)
    is_admin = models.BooleanField(default=False)
    
    # Fan DNA weights (0.0 to 1.0)
    tactics = models.FloatField(default=0.5)
    players = models.FloatField(default=0.5)
    controversy = models.FloatField(default=0.5)
    comedy = models.FloatField(default=0.5)
    fantasy = models.FloatField(default=0.5)
    narrative = models.FloatField(default=0.5)
    
    # Secondary axes (0.0 to 1.0)
    intensity = models.FloatField(default=0.5) # dense analysis vs lightweight snackable
    freshness_tolerance = models.FloatField(default=0.5) # breaking news vs polished evergreen
    
    # Quick Tuning (JSON fields stored as strings for simplicity)
    muted_traits = models.TextField(default='[]')  # list of strings: e.g. '["controversy"]'
    boosted_traits = models.TextField(default='[]')  # list of strings: e.g. '["comedy"]'

    # Team Affinity — JSON arrays of team/entity name strings
    favorite_teams = models.TextField(default='[]')  # e.g. '["RCB", "India"]'
    rival_teams = models.TextField(default='[]')     # e.g. '["CSK"]'
    
    def get_muted_traits(self):
        try:
            return json.loads(self.muted_traits)
        except Exception:
            return []
            
    def set_muted_traits(self, traits_list):
        self.muted_traits = json.dumps(traits_list)
        
    def get_boosted_traits(self):
        try:
            return json.loads(self.boosted_traits)
        except Exception:
            return []
            
    def set_boosted_traits(self, traits_list):
        self.boosted_traits = json.dumps(traits_list)

    def get_favorite_teams(self):
        try:
            return json.loads(self.favorite_teams)
        except Exception:
            return []

    def set_favorite_teams(self, teams_list):
        self.favorite_teams = json.dumps(teams_list)

    def get_rival_teams(self):
        try:
            return json.loads(self.rival_teams)
        except Exception:
            return []

    def set_rival_teams(self, teams_list):
        self.rival_teams = json.dumps(teams_list)

    def to_dict(self):
        return {
            'username': self.username,
            'display_name': self.display_name,
            'email': self.email or '',
            'is_admin': self.is_admin,
            'dna': {
                'tactics': self.tactics,
                'players': self.players,
                'controversy': self.controversy,
                'comedy': self.comedy,
                'fantasy': self.fantasy,
                'narrative': self.narrative,
            },
            'secondary': {
                'intensity': self.intensity,
                'freshness_tolerance': self.freshness_tolerance,
            },
            'muted_traits': self.get_muted_traits(),
            'boosted_traits': self.get_boosted_traits(),
            'favorite_teams': self.get_favorite_teams(),
            'rival_teams': self.get_rival_teams(),
        }

    def __str__(self):
        return f"{self.display_name} (@{self.username})"


class ContentItem(models.Model):
    title = models.CharField(max_length=255)
    description = models.TextField()
    personalized_description = models.TextField(blank=True, null=True)  # AI-generated personalized description
    format = models.CharField(max_length=50)  # short_video, stat_card, article, poll, meme, thread
    media_url = models.CharField(max_length=500, blank=True, null=True)
    media_type = models.CharField(max_length=50, default='image') # image, video, tactics_board
    
    # DNA weights for tagging this content (0.0 to 1.0)
    tactics_weight = models.FloatField(default=0.0)
    players_weight = models.FloatField(default=0.0)
    controversy_weight = models.FloatField(default=0.0)
    comedy_weight = models.FloatField(default=0.0)
    fantasy_weight = models.FloatField(default=0.0)
    narrative_weight = models.FloatField(default=0.0)
    
    # Secondary weight markers
    intensity_weight = models.FloatField(default=0.5) # how analytical/dense it is
    freshness_weight = models.FloatField(default=0.5) # how urgent/time-sensitive it is
    
    # Metadata
    entities = models.TextField(default='[]')  # JSON array of strings e.g. '["Virat Kohli", "RCB"]'
    timing = models.CharField(max_length=50, default='live')  # pre-match, live, innings_break, post-match
    created_at = models.DateTimeField(auto_now_add=True)
    quality_score = models.FloatField(default=0.5) # 0.0 to 1.0 (editor rank / completion rate)
    social_lift = models.FloatField(default=0.0)   # 0.0 to 1.0 (shares, saves boost)
    shelf_life_minutes = models.IntegerField(default=60) # expires in x minutes (e.g. 5, 60, 1440=evergreen)
    
    def get_entities(self):
        try:
            return json.loads(self.entities)
        except Exception:
            return []
            
    def set_entities(self, entities_list):
        self.entities = json.dumps(entities_list)

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'description': self.description,
            'personalized_description': self.personalized_description or self.description,
            'format': self.format,
            'media_url': self.media_url,
            'media_type': self.media_type,
            'weights': {
                'tactics': self.tactics_weight,
                'players': self.players_weight,
                'controversy': self.controversy_weight,
                'comedy': self.comedy_weight,
                'fantasy': self.fantasy_weight,
                'narrative': self.narrative_weight,
            },
            'secondary': {
                'intensity': self.intensity_weight,
                'freshness': self.freshness_weight,
            },
            'entities': self.get_entities(),
            'timing': self.timing,
            'created_at': self.created_at.isoformat(),
            'quality_score': self.quality_score,
            'social_lift': self.social_lift,
        }

    def __str__(self):
        return self.title


class UserEvent(models.Model):
    user = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='events')
    content_item = models.ForeignKey(ContentItem, on_delete=models.SET_NULL, null=True, blank=True)
    event_type = models.CharField(max_length=50) # impression, click, dwell_time, completion, save, share, react, hide, follow
    duration = models.FloatField(default=0.0) # dwell time in seconds, or completion percentage
    metadata = models.TextField(default='{}')  # JSON object containing context details (e.g. match state at the time)
    timestamp = models.DateTimeField(auto_now_add=True)
    
    def get_metadata(self):
        try:
            return json.loads(self.metadata)
        except Exception:
            return {}

    def __str__(self):
        return f"{self.user.display_name} -> {self.event_type} on {self.content_item.title if self.content_item else 'General'}"


class MatchContext(models.Model):
    match_name = models.CharField(max_length=255)
    status = models.CharField(max_length=50, default='live')  # pre-match, live, post-match
    phase = models.CharField(max_length=50, default='live')   # toss, powerplay, innings_break, VAR_review, last_over, celebrations
    event_description = models.TextField()
    is_active = models.BooleanField(default=True)
    
    def to_dict(self):
        return {
            'id': self.id,
            'match_name': self.match_name,
            'status': self.status,
            'phase': self.phase,
            'event_description': self.event_description,
            'is_active': self.is_active,
        }

    def __str__(self):
        return f"{self.match_name} ({self.phase})"


class DNASnapshot(models.Model):
    """Records a user's DNA values at a point in time for history visualization."""
    user = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='dna_snapshots')
    timestamp = models.DateTimeField(auto_now_add=True)
    triggered_by = models.CharField(max_length=50, default='event')  # event, tune, onboarding
    tactics = models.FloatField()
    players = models.FloatField()
    controversy = models.FloatField()
    comedy = models.FloatField()
    fantasy = models.FloatField()
    narrative = models.FloatField()

    def to_dict(self):
        return {
            'timestamp': self.timestamp.isoformat(),
            'triggered_by': self.triggered_by,
            'dna': {
                'tactics': self.tactics,
                'players': self.players,
                'controversy': self.controversy,
                'comedy': self.comedy,
                'fantasy': self.fantasy,
                'narrative': self.narrative,
            }
        }

    def __str__(self):
        return f"{self.user.username} DNA @ {self.timestamp.strftime('%H:%M:%S')}"
