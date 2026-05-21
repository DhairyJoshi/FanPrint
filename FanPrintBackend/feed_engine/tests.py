import json
from django.test import TestCase, Client
from django.contrib.auth.hashers import make_password
from .models import UserProfile, ContentItem, MatchContext
from .jwt_auth import encode_token

class JWTSecurityTestCase(TestCase):
    def setUp(self):
        self.client = Client()
        self.password = "password123"
        self.user = UserProfile.objects.create(
            username="test_fan",
            display_name="Test Fan",
            email="test_fan@fanprint.com",
            password_hash=make_password(self.password),
            tactics=0.5, players=0.5, controversy=0.5, comedy=0.5, fantasy=0.5, narrative=0.5
        )
        self.token = encode_token({"username": self.user.username})
        
        # Create match context and dummy content
        self.context = MatchContext.objects.create(
            match_name="Test Match",
            status="live",
            phase="toss",
            event_description="Toss done",
            is_active=True
        )
        self.content_item = ContentItem.objects.create(
            title="Tactical Breakdown",
            description="A breakdown",
            format="article",
            media_url="media_url",
            media_type="image",
            tactics_weight=0.9, players_weight=0.1, controversy_weight=0.1, comedy_weight=0.1, fantasy_weight=0.1, narrative_weight=0.1
        )

    def test_signup_validation_and_token(self):
        # Successful Signup
        payload = {
            "username": "new_fan",
            "display_name": "New Fan",
            "email": "new_fan@fanprint.com",
            "password": "securepassword"
        }
        response = self.client.post("/api/signup/", data=json.dumps(payload), content_type="application/json")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "success")
        self.assertIn("token", data)
        self.assertEqual(data["user"]["email"], "new_fan@fanprint.com")

        # Signup validation errors
        payload_bad_email = {
            "username": "bad_email_fan",
            "display_name": "Bad Email Fan",
            "email": "bad_email",
            "password": "securepassword"
        }
        response = self.client.post("/api/signup/", data=json.dumps(payload_bad_email), content_type="application/json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.json())

    def test_login_and_token(self):
        # Successful Login
        payload = {
            "username": self.user.username,
            "password": self.password
        }
        response = self.client.post("/api/login/", data=json.dumps(payload), content_type="application/json")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "success")
        self.assertIn("token", data)
        self.assertEqual(data["user"]["email"], "test_fan@fanprint.com")

        # Unsuccessful Login
        payload_bad = {
            "username": self.user.username,
            "password": "wrongpassword"
        }
        response = self.client.post("/api/login/", data=json.dumps(payload_bad), content_type="application/json")
        self.assertEqual(response.status_code, 400)

    def test_secured_endpoints_without_jwt(self):
        # Get Feed without header
        response = self.client.get(f"/api/feed/{self.user.username}/")
        self.assertEqual(response.status_code, 401)
        self.assertIn("error", response.json())

        # Ingest event without header
        payload = {"username": self.user.username, "content_id": self.content_item.id, "event_type": "click"}
        response = self.client.post("/api/events/", data=json.dumps(payload), content_type="application/json")
        self.assertEqual(response.status_code, 401)

    def test_secured_endpoints_with_jwt(self):
        # Get Feed with header
        headers = {"HTTP_AUTHORIZATION": f"Bearer {self.token}"}
        response = self.client.get(f"/api/feed/{self.user.username}/", **headers)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("feed", data)
        self.assertEqual(data["user"]["email"], "test_fan@fanprint.com")

        # Ingest event with header
        payload = {"username": self.user.username, "content_id": self.content_item.id, "event_type": "click"}
        response = self.client.post("/api/events/", data=json.dumps(payload), content_type="application/json", **headers)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "success")

class AdminPanelTestCase(TestCase):
    def setUp(self):
        self.client = Client()
        self.admin_pwd = "adminpassword"
        self.non_admin_pwd = "userpassword"
        
        self.admin_user = UserProfile.objects.create(
            username="test_admin",
            display_name="Test Admin",
            email="admin@fanprint.com",
            password_hash=make_password(self.admin_pwd),
            is_admin=True,
            tactics=0.5, players=0.5, controversy=0.5, comedy=0.5, fantasy=0.5, narrative=0.5
        )
        
        self.regular_user = UserProfile.objects.create(
            username="test_user",
            display_name="Test User",
            email="user@fanprint.com",
            password_hash=make_password(self.non_admin_pwd),
            is_admin=False,
            tactics=0.5, players=0.5, controversy=0.5, comedy=0.5, fantasy=0.5, narrative=0.5
        )
        
        self.admin_token = encode_token({"username": self.admin_user.username})
        self.user_token = encode_token({"username": self.regular_user.username})

    def test_admin_endpoints_authorization(self):
        # 1. Accessing status without token should fail with 401
        res = self.client.get("/api/admin/status/")
        self.assertEqual(res.status_code, 401)
        
        # 2. Accessing status with regular user token should fail with 403
        headers = {"HTTP_AUTHORIZATION": f"Bearer {self.user_token}"}
        res = self.client.get("/api/admin/status/", **headers)
        self.assertEqual(res.status_code, 403)
        
        # 3. Accessing status with admin token should succeed with 200
        headers_admin = {"HTTP_AUTHORIZATION": f"Bearer {self.admin_token}"}
        res = self.client.get("/api/admin/status/", **headers_admin)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "success")
        self.assertIn("stats", data)

    def test_admin_content_crud(self):
        headers_admin = {"HTTP_AUTHORIZATION": f"Bearer {self.admin_token}"}
        
        # Create Content Item
        payload = {
            "title": "Admin Created Title",
            "description": "Admin Created Description",
            "format": "stat_card",
            "media_url": "test_url",
            "media_type": "image",
            "weights": {
                "tactics": 0.8,
                "players": 0.2,
                "controversy": 0.1,
                "comedy": 0.0,
                "fantasy": 0.5,
                "narrative": 0.3
            },
            "secondary": {
                "intensity": 0.7,
                "freshness": 0.6
            },
            "entities": "Test Player, Test Team",
            "timing": "live",
            "quality_score": 0.9,
            "social_lift": 0.1,
            "shelf_life_minutes": 120
        }
        
        res = self.client.post("/api/admin/content/create/", data=json.dumps(payload), content_type="application/json", **headers_admin)
        self.assertEqual(res.status_code, 201)
        data = res.json()
        self.assertEqual(data["status"], "success")
        item_id = data["item"]["id"]
        self.assertEqual(data["item"]["title"], "Admin Created Title")
        
        # List Content Items
        res = self.client.get("/api/admin/content/", **headers_admin)
        self.assertEqual(res.status_code, 200)
        list_data = res.json()
        self.assertTrue(len(list_data["items"]) > 0)
        
        # Update Content Item
        update_payload = {
            "title": "Updated Title",
            "weights": {
                "tactics": 0.4
            }
        }
        res = self.client.post(f"/api/admin/content/{item_id}/", data=json.dumps(update_payload), content_type="application/json", **headers_admin)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["item"]["title"], "Updated Title")
        self.assertEqual(res.json()["item"]["weights"]["tactics"], 0.4)
        
        # Delete Content Item
        res = self.client.delete(f"/api/admin/content/{item_id}/delete/", **headers_admin)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "success")
        
        # Confirm it's deleted
        res = self.client.post(f"/api/admin/content/{item_id}/", data=json.dumps(update_payload), content_type="application/json", **headers_admin)
        self.assertEqual(res.status_code, 404)

    def test_admin_match_context(self):
        headers_admin = {"HTTP_AUTHORIZATION": f"Bearer {self.admin_token}"}
        
        payload = {
            "match_name": "Derby Match",
            "status": "live",
            "phase": "powerplay",
            "event_description": "Bowlers are under immense pressure."
        }
        
        res = self.client.post("/api/admin/match-context/", data=json.dumps(payload), content_type="application/json", **headers_admin)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "success")
        self.assertEqual(data["active_context"]["match_name"], "Derby Match")
        self.assertEqual(data["active_context"]["phase"], "powerplay")

    def test_admin_list_users(self):
        headers_admin = {"HTTP_AUTHORIZATION": f"Bearer {self.admin_token}"}
        
        res = self.client.get("/api/admin/users/", **headers_admin)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "success")
        usernames = [u["username"] for u in data["users"]]
        self.assertIn("test_admin", usernames)
        self.assertIn("test_user", usernames)
        
        # Test non-admin authorization denial
        headers_user = {"HTTP_AUTHORIZATION": f"Bearer {self.user_token}"}
        res = self.client.get("/api/admin/users/", **headers_user)
        self.assertEqual(res.status_code, 403)

    def test_admin_reset_with_custom_seed(self):
        headers_admin = {"HTTP_AUTHORIZATION": f"Bearer {self.admin_token}"}
        
        custom_content = [
            {
                "title": "Custom JSON Seed Card",
                "description": "Seeded via custom JSON upload",
                "format": "meme",
                "media_url": "custom_url",
                "media_type": "image",
                "weights": {
                    "tactics": 0.1,
                    "players": 0.2,
                    "controversy": 0.3,
                    "comedy": 0.4,
                    "fantasy": 0.5,
                    "narrative": 0.6
                },
                "secondary": {
                    "intensity": 0.7,
                    "freshness": 0.8
                },
                "entities": ["Custom Entity"],
                "timing": "live",
                "quality_score": 0.9,
                "social_lift": 0.9,
                "shelf_life_minutes": 30
            }
        ]
        
        payload = {
            "action": "reset",
            "content_items": custom_content
        }
        
        res = self.client.post("/api/demo/", data=json.dumps(payload), content_type="application/json", **headers_admin)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "reset_complete")
        
        # Verify content library has exactly our custom card
        all_items = ContentItem.objects.all()
        self.assertEqual(all_items.count(), 1)
        card = all_items.first()
        self.assertEqual(card.title, "Custom JSON Seed Card")
        self.assertEqual(card.tactics_weight, 0.1)
        self.assertEqual(card.players_weight, 0.2)
        self.assertEqual(card.intensity_weight, 0.7)
        self.assertEqual(json.loads(card.entities), ["Custom Entity"])


